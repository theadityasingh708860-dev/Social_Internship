/* ===================================================================
   admin.js — admin.html: login gate, product CRUD, orders view
   NOTE: this password check runs entirely in the browser, so it is
   NOT real security — anyone who reads the page source can see it.
   It's fine for a class project / single-shop demo. For a real
   public deployment, replace this with proper backend authentication
   (see README.md).
   =================================================================== */
const ADMIN_PASSWORD = "harvest123";

const loginBox = document.getElementById("login-box");
const dashboard = document.getElementById("dashboard");

function isLoggedIn() {
  return sessionStorage.getItem(STORE_KEYS.adminAuth) === "true";
}
function setLoggedIn(val) {
  sessionStorage.setItem(STORE_KEYS.adminAuth, val ? "true" : "false");
}

function showDashboardIfLoggedIn() {
  if (isLoggedIn()) {
    loginBox.style.display = "none";
    dashboard.style.display = "block";
    renderProductTable();
    renderOrdersTable();
  } else {
    loginBox.style.display = "block";
    dashboard.style.display = "none";
  }
}

document.getElementById("login-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const pwd = document.getElementById("pwd").value;
  if (pwd === ADMIN_PASSWORD) {
    setLoggedIn(true);
    showDashboardIfLoggedIn();
  } else {
    showToast("Incorrect password");
  }
});

document.getElementById("logout-btn").addEventListener("click", () => {
  setLoggedIn(false);
  showDashboardIfLoggedIn();
});

/* ---------------- Tabs ---------------- */
document.querySelectorAll(".admin-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".admin-tab").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById("tab-products").style.display = tab.dataset.tab === "products" ? "block" : "none";
    document.getElementById("tab-orders").style.display = tab.dataset.tab === "orders" ? "block" : "none";
  });
});

/* ---------------- Product form ---------------- */
const productForm = document.getElementById("product-form");
const submitBtn = document.getElementById("submit-btn");
const cancelEditBtn = document.getElementById("cancel-edit");
const formTitle = document.getElementById("form-title");

function resetForm() {
  productForm.reset();
  document.getElementById("p-id").value = "";
  submitBtn.textContent = "Add product";
  formTitle.textContent = "Add a new product";
  cancelEditBtn.style.display = "none";
}

function fillFormForEdit(product) {
  document.getElementById("p-id").value = product.id;
  document.getElementById("p-name").value = product.name;
  document.getElementById("p-category").value = product.category;
  document.getElementById("p-price").value = product.price;
  document.getElementById("p-unit").value = product.unit;
  document.getElementById("p-stock").value = product.stock;
  document.getElementById("p-image").value = product.image || "";
  document.getElementById("p-desc").value = product.description || "";
  submitBtn.textContent = "Save changes";
  formTitle.textContent = "Edit product";
  cancelEditBtn.style.display = "inline-flex";
  window.scrollTo({ top: productForm.offsetTop - 100, behavior: "smooth" });
}

productForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const id = document.getElementById("p-id").value || makeProductId();
  const product = {
    id,
    name: document.getElementById("p-name").value.trim(),
    category: document.getElementById("p-category").value,
    price: parseFloat(document.getElementById("p-price").value) || 0,
    unit: document.getElementById("p-unit").value.trim() || "unit",
    stock: parseInt(document.getElementById("p-stock").value, 10) || 0,
    image: document.getElementById("p-image").value.trim(),
    description: document.getElementById("p-desc").value.trim(),
  };
  upsertProduct(product);
  showToast("Product saved");
  resetForm();
  renderProductTable();
});

cancelEditBtn.addEventListener("click", resetForm);

function renderProductTable() {
  const tbody = document.getElementById("product-table-body");
  const products = getProducts();
  if (products.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5">No products yet. Add your first one above.</td></tr>`;
    return;
  }
  tbody.innerHTML = products
    .map(
      (p) => `
    <tr>
      <td>${categoryIcon(p.category)} ${escapeHTML(p.name)}</td>
      <td><span class="tag-pill">${escapeHTML(p.category)}</span></td>
      <td>${formatPrice(p.price)} / ${escapeHTML(p.unit)}</td>
      <td>${p.stock}</td>
      <td class="row-actions">
        <button class="btn btn-outline" style="padding:6px 12px;font-size:0.82rem;" data-edit="${p.id}">Edit</button>
        <button class="btn btn-danger" data-delete="${p.id}">Delete</button>
      </td>
    </tr>`
    )
    .join("");

  tbody.querySelectorAll("[data-edit]").forEach((btn) =>
    btn.addEventListener("click", () => fillFormForEdit(getProduct(btn.dataset.edit)))
  );
  tbody.querySelectorAll("[data-delete]").forEach((btn) =>
    btn.addEventListener("click", () => {
      if (confirm("Delete this product? This can't be undone.")) {
        deleteProduct(btn.dataset.delete);
        showToast("Product deleted");
        renderProductTable();
      }
    })
  );
}

/* ---------------- Orders table ---------------- */
function renderOrdersTable() {
  const tbody = document.getElementById("orders-table-body");
  const orders = getOrders();
  if (orders.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6">No orders placed yet.</td></tr>`;
    return;
  }
  tbody.innerHTML = orders
    .map(
      (o) => `
    <tr>
      <td>${o.id}<br><span style="font-size:0.75rem;color:var(--ink-soft);">${new Date(o.date).toLocaleString()}</span></td>
      <td>${escapeHTML(o.customer.name)}<br><span style="font-size:0.75rem;color:var(--ink-soft);">${escapeHTML(o.customer.phone)}</span></td>
      <td>${o.items.map((i) => `${i.qty}× ${escapeHTML(i.name)}`).join("<br>")}</td>
      <td>${formatPrice(o.total)}</td>
      <td><span class="tag-pill">${o.paymentMethod.toUpperCase()}</span></td>
      <td>${escapeHTML(o.status)}</td>
    </tr>`
    )
    .join("");
}

showDashboardIfLoggedIn();