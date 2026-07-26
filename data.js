/* ===================================================================
   data.js — shared storage layer (products, cart, orders)
   Everything here uses localStorage, so it works with zero backend.
   NOTE: localStorage is per-browser. See README.md for how to swap
   this for a real shared database (Firebase) so the owner's changes
   show up on every customer's device.
   =================================================================== */

const STORE_KEYS = {
  products: "hh_products",
  cart: "hh_cart",
  orders: "hh_orders",
  adminAuth: "hh_admin_auth",
};

const CATEGORY_ICON = {
  Fruits: "🍎",
  Vegetables: "🥦",
  Dairy: "🥛",
  Grains: "🌾",
  Snacks: "🍪",
  Beverages: "🥤",
  Bakery: "🍞",
  Other: "🛒",
};

/* ---------- seed data (only used the very first time) ---------- */
const SEED_PRODUCTS = [
  { id: "p1", name: "Alphonso Mangoes", category: "Fruits", price: 180, unit: "kg", stock: 24, image: "", description: "Sweet, fragrant mangoes sourced from local orchards this week." },
  { id: "p2", name: "Vine Tomatoes", category: "Vegetables", price: 40, unit: "kg", stock: 30, image: "", description: "Firm, ripe tomatoes picked fresh every morning." },
  { id: "p3", name: "Farm Paneer", category: "Dairy", price: 90, unit: "block", stock: 12, image: "", description: "Soft, fresh paneer made in-house daily." },
  { id: "p4", name: "Basmati Rice", category: "Grains", price: 120, unit: "kg", stock: 50, image: "", description: "Aged, long-grain basmati with a rich aroma." },
  { id: "p5", name: "Roasted Makhana", category: "Snacks", price: 150, unit: "pack", stock: 18, image: "", description: "Lightly roasted fox nuts, a light and healthy snack." },
  { id: "p6", name: "Fresh Toned Milk", category: "Dairy", price: 32, unit: "litre", stock: 40, image: "", description: "Delivered fresh from a local dairy every morning." },
  { id: "p7", name: "Whole Wheat Bread", category: "Bakery", price: 45, unit: "loaf", stock: 15, image: "", description: "Baked fresh in-store, no preservatives added." },
  { id: "p8", name: "Local Filter Coffee", category: "Beverages", price: 220, unit: "pack", stock: 10, image: "", description: "Traditional South Indian filter coffee blend." },
];

function seedIfEmpty() {
  if (!localStorage.getItem(STORE_KEYS.products)) {
    localStorage.setItem(STORE_KEYS.products, JSON.stringify(SEED_PRODUCTS));
  }
}
seedIfEmpty();

/* ---------------------- Products ---------------------- */
function getProducts() {
  return JSON.parse(localStorage.getItem(STORE_KEYS.products) || "[]");
}
function saveProducts(products) {
  localStorage.setItem(STORE_KEYS.products, JSON.stringify(products));
}
function getProduct(id) {
  return getProducts().find((p) => p.id === id);
}
function upsertProduct(product) {
  const products = getProducts();
  const idx = products.findIndex((p) => p.id === product.id);
  if (idx >= 0) products[idx] = product;
  else products.push(product);
  saveProducts(products);
}
function deleteProduct(id) {
  saveProducts(getProducts().filter((p) => p.id !== id));
}
function makeProductId() {
  return "p" + Date.now().toString(36) + Math.floor(Math.random() * 1000);
}

/* ---------------------- Cart ---------------------- */
function getCart() {
  return JSON.parse(localStorage.getItem(STORE_KEYS.cart) || "[]");
}
function saveCart(cart) {
  localStorage.setItem(STORE_KEYS.cart, JSON.stringify(cart));
  updateCartBadge();
}
function addToCart(productId, qty) {
  const cart = getCart();
  const line = cart.find((c) => c.productId === productId);
  if (line) line.qty += qty;
  else cart.push({ productId, qty });
  saveCart(cart);
}
function setCartQty(productId, qty) {
  let cart = getCart();
  if (qty <= 0) {
    cart = cart.filter((c) => c.productId !== productId);
  } else {
    const line = cart.find((c) => c.productId === productId);
    if (line) line.qty = qty;
  }
  saveCart(cart);
}
function removeFromCart(productId) {
  saveCart(getCart().filter((c) => c.productId !== productId));
}
function clearCart() {
  saveCart([]);
}
function getCartLines() {
  return getCart()
    .map((c) => {
      const product = getProduct(c.productId);
      if (!product) return null;
      return { ...c, product, lineTotal: product.price * c.qty };
    })
    .filter(Boolean);
}
function getCartCount() {
  return getCart().reduce((sum, c) => sum + c.qty, 0);
}
function getCartTotal() {
  return getCartLines().reduce((sum, l) => sum + l.lineTotal, 0);
}
function updateCartBadge() {
  document.querySelectorAll("[data-cart-count]").forEach((el) => {
    el.textContent = getCartCount();
  });
}

/* ---------------------- Orders ---------------------- */
function getOrders() {
  return JSON.parse(localStorage.getItem(STORE_KEYS.orders) || "[]");
}
function saveOrders(orders) {
  localStorage.setItem(STORE_KEYS.orders, JSON.stringify(orders));
}
function makeOrderId() {
  return "HH" + Date.now().toString(36).toUpperCase();
}
function placeOrder({ customer, paymentMethod, lines, total }) {
  const order = {
    id: makeOrderId(),
    date: new Date().toISOString(),
    customer,
    paymentMethod,
    status: paymentMethod === "cod" ? "Pending (Cash on Delivery)" : "Paid",
    items: lines.map((l) => ({
      productId: l.product.id,
      name: l.product.name,
      qty: l.qty,
      price: l.product.price,
      lineTotal: l.lineTotal,
    })),
    total,
  };
  // decrement stock
  const products = getProducts();
  order.items.forEach((item) => {
    const p = products.find((pr) => pr.id === item.productId);
    if (p) p.stock = Math.max(0, p.stock - item.qty);
  });
  saveProducts(products);

  const orders = getOrders();
  orders.unshift(order);
  saveOrders(orders);
  clearCart();
  return order;
}

/* ---------------------- Helpers ---------------------- */
function formatPrice(n) {
  return "₹" + Number(n).toFixed(2).replace(/\.00$/, "");
}
function categoryIcon(cat) {
  return CATEGORY_ICON[cat] || CATEGORY_ICON.Other;
}
function productMediaHTML(product, sizeClass) {
  if (product.image) {
    return `<img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.name)}" loading="lazy">`;
  }
  return categoryIcon(product.category);
}
function escapeHTML(str) {
  const div = document.createElement("div");
  div.textContent = str ?? "";
  return div.innerHTML;
}
function showToast(message) {
  let toast = document.querySelector(".toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "toast";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove("show"), 2200);
}