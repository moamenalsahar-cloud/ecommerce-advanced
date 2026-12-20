// Small UI helpers and HTML templates
export const $ = (id) => document.getElementById(id);
export const formatPrice = (n) => `$${n.toFixed(2)}`;
export const esc = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function showToast(message, type = "success") {
  const toast = $("toast");
  toast.textContent = message;
  toast.className = `toast show ${type}`;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2500);
}

export function showErrors(form, errors) {
  form.querySelectorAll(".error").forEach((el) => {
    el.textContent = errors[el.dataset.for] ?? "";
  });
}

export const productCard = (p, liked) => `
  <article class="card">
    <button class="heart ${liked ? "on" : ""}" data-action="wish" data-id="${p.id}" aria-label="Toggle wishlist">${liked ? "&#9829;" : "&#9825;"}</button>
    <div class="thumb"><img src="${p.image}" alt="${esc(p.name)}" loading="lazy"></div>
    <span class="tag">${esc(p.category)}</span>
    <h3>${esc(p.name)}</h3>
    <p class="price">${formatPrice(p.price)}</p>
    <div class="card__actions">
      <button class="btn btn--ghost" data-action="details" data-id="${p.id}">Details</button>
      <button class="btn" data-action="add" data-id="${p.id}">Add to Cart</button>
    </div>
  </article>`;

export const cartItem = (i) => `
  <li class="cart-item">
    <img src="${i.image}" alt="" width="56" height="56">
    <div class="cart-item__info"><strong>${esc(i.name)}</strong><span>${formatPrice(i.price)}</span></div>
    <div class="qty">
      <button data-action="dec" data-id="${i.id}" aria-label="Decrease quantity">&minus;</button>
      <span>${i.qty}</span>
      <button data-action="inc" data-id="${i.id}" aria-label="Increase quantity">+</button>
    </div>
    <strong class="cart-item__sub">${formatPrice(i.price * i.qty)}</strong>
    <button class="remove" data-action="remove" data-id="${i.id}" aria-label="Remove item">&times;</button>
  </li>`;

export const totalsHtml = (t) => `
  <p><span>Subtotal</span><span>${formatPrice(t.subtotal)}</span></p>
  <p><span>Shipping</span><span>${t.shipping ? formatPrice(t.shipping) : "Free"}</span></p>
  ${t.discount ? `<p class="discount"><span>Discount</span><span>-${formatPrice(t.discount)}</span></p>` : ""}
  <p class="grand"><span>Total</span><span>${formatPrice(t.total)}</span></p>`;
