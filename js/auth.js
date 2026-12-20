// Register, login, logout and form validation
import { read, write, state, persist } from "./store.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const rules = {
  name: (v) => (v.trim().length >= 3 ? "" : "Name must be at least 3 characters."),
  email: (v) => (EMAIL.test(v.trim()) ? "" : "Enter a valid email address."),
  password: (v) => (v.length >= 6 ? "" : "Password must be at least 6 characters."),
  confirm: (v, form) => (v === form.elements.password.value ? "" : "Passwords do not match."),
  phone: (v) => (/^[0-9+\s-]{7,15}$/.test(v.trim()) ? "" : "Enter a valid phone number."),
  address: (v) => (v.trim().length >= 8 ? "" : "Enter your full address.")
};

// Checks every field of the form that has a rule, returns { field: message }
export function validateForm(form) {
  const errors = {};
  Object.entries(rules).forEach(([field, check]) => {
    const input = form.elements[field];
    const message = input ? check(input.value, form) : "";
    if (message) errors[field] = message;
  });
  return errors;
}

async function hash(text) {
  const buffer = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function register({ name, email, password }) {
  const users = read("users", []);
  const cleanEmail = email.trim().toLowerCase();
  if (users.some((user) => user.email === cleanEmail)) {
    return { ok: false, message: "This email is already registered." };
  }
  users.push({ name: name.trim(), email: cleanEmail, password: await hash(password) });
  write("users", users);
  return { ok: true, message: "Account created. Please log in." };
}

export async function login({ email, password }) {
  const user = read("users", []).find((u) => u.email === email.trim().toLowerCase());
  if (!user || user.password !== (await hash(password))) {
    return { ok: false, message: "Wrong email or password." };
  }
  state.user = { name: user.name, email: user.email };
  persist();
  return { ok: true, message: `Welcome back, ${user.name}!` };
}

export function logout() {
  state.user = null;
  persist();
}
