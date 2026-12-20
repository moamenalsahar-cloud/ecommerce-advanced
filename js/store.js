// Shared state, LocalStorage helpers and price calculations
const KEYS = { cart: "dafa-cart", wishlist: "dafa-wishlist", coupon: "dafa-coupon", user: "dafa-session", users: "dafa-users", orders: "dafa-orders" };

export const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(KEYS[key])) ?? fallback;
  } catch {
    return fallback;
  }
};

export const write = (key, value) => {
  try {
    localStorage.setItem(KEYS[key], JSON.stringify(value));
  } catch (error) {
    console.error("Storage error:", error);
  }
};

export const state = {
  products: [],
  cart: read("cart", []),
  wishlist: read("wishlist", []),
  coupon: read("coupon", null),
  user: read("user", null)
};

export const persist = () => ["cart", "wishlist", "coupon", "user"].forEach((key) => write(key, state[key]));

export const COUPONS = { DAFA10: 0.1 };
export const SHIPPING = { fee: 5, freeOver: 150 };

export function getTotals() {
  const subtotal = state.cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const shipping = subtotal === 0 || subtotal >= SHIPPING.freeOver ? 0 : SHIPPING.fee;
  const discount = state.coupon ? subtotal * COUPONS[state.coupon] : 0;
  return { subtotal, shipping, discount, total: subtotal - discount + shipping };
}
