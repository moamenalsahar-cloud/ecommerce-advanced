import { state, persist, read, write, getTotals, COUPONS } from "./store.js";
import { fetchProducts } from "./api.js";
import { register, login, logout, validateForm } from "./auth.js";
import { $, esc, formatPrice, showToast, showErrors, productCard, cartItem, totalsHtml } from "./ui.js";

const filters = { search: "", category: "All", sort: "default" };
const ROUTES = ["home", "wishlist", "cart", "checkout", "login", "register"];

const getProduct = (id) => state.products.find((p) => p.id === id) ?? state.wishlist.find((p) => p.id === id);
const isLiked = (id) => state.wishlist.some((p) => p.id === id);

/* ---------- Products ---------- */
function visibleProducts() {
  const list = state.products.filter(
    (p) => (filters.category === "All" || p.category === filters.category) && p.name.toLowerCase().includes(filters.search)
  );
  if (filters.sort === "asc") list.sort((a, b) => a.price - b.price);
  if (filters.sort === "desc") list.sort((a, b) => b.price - a.price);
  return list;
}

function renderFilters() {
  const categories = ["All", ...new Set(state.products.map((p) => p.category))];
  $("filters").innerHTML = categories
    .map((c) => `<button class="chip ${c === filters.category ? "active" : ""}" data-category="${c}">${c}</button>`)
    .join("");
}

function renderProducts() {
  if (!state.products.length) return;
  const list = visibleProducts();
  $("productGrid").innerHTML = list.map((p) => productCard(p, isLiked(p.id))).join("");
  $("status").textContent = list.length ? "" : "No products match your search. Try another name or category.";
}

async function loadProducts() {
  $("status").innerHTML = '<span class="spinner"></span> Loading products...';
  try {
    state.products = await fetchProducts();
    renderFilters();
    renderProducts();
  } catch (error) {
    console.error(error);
    $("status").innerHTML = '<p>Could not load products. Please check your internet connection.</p><button class="btn" data-action="retry">Try Again</button>';
  }
}

function openDetails(id) {
  const p = getProduct(id);
  $("productDialog").innerHTML = `
    <img class="detail-img" src="${p.image}" alt="${esc(p.name)}">
    <span class="tag">${esc(p.category)}</span>
    <h3>${esc(p.name)}</h3>
    <p>${esc(p.description)}</p>
    <p class="price">${formatPrice(p.price)}</p>
    <div class="card__actions">
      <button class="btn btn--ghost" data-action="close">Close</button>
      <button class="btn" data-action="add" data-id="${p.id}">Add to Cart</button>
    </div>`;
  $("productDialog").showModal();
}

/* ---------- Wishlist ---------- */
function toggleWish(id) {
  const liked = isLiked(id);
  state.wishlist = liked ? state.wishlist.filter((p) => p.id !== id) : [...state.wishlist, getProduct(id)];
  refresh();
  showToast(liked ? "Removed from wishlist." : "Added to wishlist.");
}

function renderWishlist() {
  $("wishEmpty").hidden = state.wishlist.length > 0;
  $("wishGrid").innerHTML = state.wishlist.map((p) => productCard(p, true)).join("");
}

/* ---------- Cart ---------- */
function addToCart(id) {
  const item = state.cart.find((i) => i.id === id);
  if (item) item.qty += 1;
  else {
    const { name, price, image } = getProduct(id);
    state.cart.push({ id, name, price, image, qty: 1 });
  }
  refresh();
  showToast("Added to cart.");
}

function changeQty(id, change) {
  const item = state.cart.find((i) => i.id === id);
  if (!item) return;
  item.qty += change;
  if (item.qty <= 0) removeFromCart(id);
  else refresh();
}

function removeFromCart(id) {
  state.cart = state.cart.filter((i) => i.id !== id);
  refresh();
}

function renderCart() {
  const empty = state.cart.length === 0;
  const totals = totalsHtml(getTotals());
  $("cartEmpty").hidden = !empty;
  $("cartContent").hidden = empty;
  $("cartItems").innerHTML = state.cart.map(cartItem).join("");
  $("cartTotals").innerHTML = totals;
  $("couponInput").value = state.coupon ?? "";
  $("orderSummary").innerHTML = `<h2>Order Review</h2>
    <ul class="review">${state.cart.map((i) => `<li><span>${esc(i.name)} &times; ${i.qty}</span><span>${formatPrice(i.price * i.qty)}</span></li>`).join("")}</ul>${totals}`;
}

function updateHeader() {
  $("cartCount").textContent = state.cart.reduce((sum, i) => sum + i.qty, 0);
  $("wishCount").textContent = state.wishlist.length;
  $("authArea").innerHTML = state.user
    ? `<span class="hello">Hi, ${esc(state.user.name)}</span><button class="btn btn--ghost btn--sm" data-action="logout">Logout</button>`
    : '<a class="btn btn--sm" href="#/login">Login</a>';
}

function refresh() {
  persist();
  renderCart();
  renderWishlist();
  renderProducts();
  updateHeader();
}

/* ---------- Router ---------- */
function route() {
  let name = location.hash.replace("#/", "") || "home";
  if (!ROUTES.includes(name)) name = "home";

  if (name === "checkout") {
    if (!state.user) {
      showToast("Please log in to continue to checkout.", "error");
      location.hash = "#/login";
      return;
    }
    if (state.cart.length) {
      $("orderSuccess").hidden = true;
      $("checkoutLayout").hidden = false;
      const form = $("checkoutForm");
      form.elements.name.value ||= state.user.name;
      form.elements.email.value ||= state.user.email;
    } else if ($("orderSuccess").hidden) {
      location.hash = "#/cart";
      return;
    }
  }
  ROUTES.forEach((r) => ($(`view-${r}`).hidden = r !== name));
  window.scrollTo(0, 0);
}

/* ---------- Events ---------- */
const actions = {
  add: addToCart,
  wish: toggleWish,
  details: openDetails,
  inc: (id) => changeQty(id, 1),
  dec: (id) => changeQty(id, -1),
  remove: removeFromCart,
  close: () => $("productDialog").close(),
  retry: loadProducts,
  logout: () => {
    logout();
    refresh();
    showToast("You have logged out.");
    location.hash = "#/";
  }
};

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (button) actions[button.dataset.action](Number(button.dataset.id));
});

$("productDialog").addEventListener("click", (e) => e.target === e.currentTarget && e.currentTarget.close());
$("searchInput").addEventListener("input", (e) => { filters.search = e.target.value.trim().toLowerCase(); renderProducts(); });
$("sortSelect").addEventListener("change", (e) => { filters.sort = e.target.value; renderProducts(); });
$("filters").addEventListener("click", (e) => {
  const chip = e.target.closest("[data-category]");
  if (!chip) return;
  filters.category = chip.dataset.category;
  renderFilters();
  renderProducts();
});

$("couponForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const code = $("couponInput").value.trim().toUpperCase();
  if (!code) state.coupon = null;
  else if (Object.hasOwn(COUPONS, code)) {
    state.coupon = code;
    showToast("Coupon applied: 10% off.");
  } else showToast("Invalid coupon code.", "error");
  refresh();
});

// Shared handler for the register, login and checkout forms
function handleForm(id, onValid) {
  $(id).addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.target;
    const errors = validateForm(form);
    showErrors(form, errors);
    if (Object.keys(errors).length) return showToast("Please fix the errors in the form.", "error");
    try {
      await onValid(form, Object.fromEntries(new FormData(form)));
    } catch (error) {
      console.error(error);
      showToast("Something went wrong. Please try again.", "error");
    }
  });
}

handleForm("registerForm", async (form, data) => {
  const result = await register(data);
  showToast(result.message, result.ok ? "success" : "error");
  if (result.ok) { form.reset(); location.hash = "#/login"; }
});

handleForm("loginForm", async (form, data) => {
  const result = await login(data);
  showToast(result.message, result.ok ? "success" : "error");
  if (result.ok) { form.reset(); refresh(); location.hash = "#/"; }
});

handleForm("checkoutForm", (form, data) => {
  const order = { id: Date.now(), customer: data, items: state.cart, totals: getTotals(), date: new Date().toISOString() };
  write("orders", [...read("orders", []), order]);
  state.cart = [];
  state.coupon = null;
  refresh();
  $("orderNumber").textContent = order.id;
  $("checkoutLayout").hidden = true;
  $("orderSuccess").hidden = false;
  form.reset();
  showToast("Order confirmed!");
});

window.addEventListener("hashchange", route);

/* ---------- Start ---------- */
refresh();
route();
loadProducts();
