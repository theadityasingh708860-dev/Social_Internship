/* ===================================================================
   shop.js — products.html: filters, search, add-to-cart
   =================================================================== */
let activeCategory = "All";
let searchTerm = "";
const qtyState = {}; // productId -> chosen qty before adding to cart

function allCategories() {
  const cats = new Set(getProducts().map((p) => p.category));
  return ["All", ...Array.from(cats)];
}

function renderFilterBar() {
  const bar = document.getElementById("filter-bar");
  bar.innerHTML = allCategories()
    .map(
      (cat) =>
        `<button class="filter-chip ${cat === activeCategory ? "active" : ""}" data-cat="${escapeHTML(cat)}">${cat === "All" ? "All" : categoryIcon(cat) + " " + escapeHTML(cat)}</button>`
    )
    .join("");
  bar.querySelectorAll("[data-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCategory = btn.dataset.cat;
      renderFilterBar();
      renderGrid();
    });
  });
}

function filteredProducts() {
  return getProducts().filter((p) => {
    const matchesCat = activeCategory === "All" || p.category === activeCategory;
    const matchesSearch = !searchTerm || p.name.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCat && matchesSearch;
  });
}

function renderGrid() {
  const grid = document.getElementById("product-grid");
  const products = filteredProducts();
  if (products.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><span class="icon">🔍</span>No products match that search.</div>`;
    return;
  }
  grid.innerHTML = products.map(cardHTML).join("");

  grid.querySelectorAll("[data-inc]").forEach((btn) =>
    btn.addEventListener("click", () => stepQty(btn.dataset.inc, 1))
  );
  grid.querySelectorAll("[data-dec]").forEach((btn) =>
    btn.addEventListener("click", () => stepQty(btn.dataset.dec, -1))
  );
  grid.querySelectorAll("[data-add]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const id = btn.dataset.add;
      const qty = qtyState[id] || 1;
      addToCart(id, qty);
      showToast(`Added ${qty} to cart`);
      qtyState[id] = 1;
      renderGrid();
    })
  );
}

function stepQty(id, delta) {
  const product = getProduct(id);
  const current = qtyState[id] || 1;
  const next = Math.min(Math.max(1, current + delta), product.stock || 1);
  qtyState[id] = next;
  renderGrid();
}

function cardHTML(p) {
  const out = p.stock <= 0;
  const low = !out && p.stock <= 5;
  const qty = qtyState[p.id] || 1;
  return `
    <div class="product-card ${out ? "out-of-stock" : ""}">
      <div class="product-media">${productMediaHTML(p)}</div>
      <div class="product-body">
        <span class="stamp product-cat">${categoryIcon(p.category)} ${escapeHTML(p.category)}</span>
        <h3 class="product-name">${escapeHTML(p.name)}</h3>
        <p class="product-desc">${escapeHTML(p.description)}</p>
        ${out ? '<span class="stock-low">Out of stock</span>' : low ? `<span class="stock-low">Only ${p.stock} left</span>` : ""}
        <div class="product-foot">
          <span class="price-tag">${formatPrice(p.price)} <span class="unit">/ ${escapeHTML(p.unit)}</span></span>
        </div>
        ${
          out
            ? `<button class="btn btn-primary btn-block" disabled>Out of stock</button>`
            : `<div class="qty-row" style="justify-content:space-between;">
                <div style="display:flex;align-items:center;gap:8px;">
                  <button class="qty-btn" data-dec="${p.id}" aria-label="Decrease quantity">−</button>
                  <span class="qty-val">${qty}</span>
                  <button class="qty-btn" data-inc="${p.id}" aria-label="Increase quantity">+</button>
                </div>
                <button class="btn btn-primary" style="padding:8px 16px;" data-add="${p.id}">Add</button>
              </div>`
        }
      </div>
    </div>`;
}

document.getElementById("search-input").addEventListener("input", (e) => {
  searchTerm = e.target.value;
  renderGrid();
});

renderFilterBar();
renderGrid();