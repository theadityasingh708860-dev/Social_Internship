/* ===================================================================
   cart.js — cart.html: render items, checkout, place order
   =================================================================== */
function renderCart() {
  const box = document.getElementById("cart-items-box");
  const lines = getCartLines();
  const form = document.getElementById("checkout-form");

  if (lines.length === 0) {
    box.innerHTML = `<div class="empty-state"><span class="icon">🛒</span>Your cart is empty.<br><a href="products.html">Go find something fresh →</a></div>`;
    form.querySelector("button[type=submit]").disabled = true;
  } else {
    box.innerHTML = lines
      .map(
        (l) => `
      <div class="cart-item">
        <div class="cart-item-media">${productMediaHTML(l.product)}</div>
        <div>
          <p class="cart-item-name">${escapeHTML(l.product.name)}</p>
          <span class="cart-item-price">${formatPrice(l.product.price)} / ${escapeHTML(l.product.unit)}</span>
        </div>
        <div class="qty-row">
          <button class="qty-btn" data-dec="${l.productId}" aria-label="Decrease quantity">−</button>
          <span class="qty-val">${l.qty}</span>
          <button class="qty-btn" data-inc="${l.productId}" aria-label="Increase quantity">+</button>
        </div>
        <div style="text-align:right;">
          <p class="price-tag" style="margin:0 0 6px;">${formatPrice(l.lineTotal)}</p>
          <button class="btn btn-danger" data-remove="${l.productId}">Remove</button>
        </div>
      </div>`
      )
      .join("");
    form.querySelector("button[type=submit]").disabled = false;
  }

  box.querySelectorAll("[data-inc]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const line = getCartLines().find((l) => l.productId === btn.dataset.inc);
      if (line && line.qty < line.product.stock) setCartQty(btn.dataset.inc, line.qty + 1);
      renderCart();
    })
  );
  box.querySelectorAll("[data-dec]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const line = getCartLines().find((l) => l.productId === btn.dataset.dec);
      if (line) setCartQty(btn.dataset.dec, line.qty - 1);
      renderCart();
    })
  );
  box.querySelectorAll("[data-remove]").forEach((btn) =>
    btn.addEventListener("click", () => {
      removeFromCart(btn.dataset.remove);
      showToast("Removed from cart");
      renderCart();
    })
  );

  document.getElementById("sum-subtotal").textContent = formatPrice(getCartTotal());
  document.getElementById("sum-total").textContent = formatPrice(getCartTotal());
}

/* payment option UI */
document.querySelectorAll('input[name="payment"]').forEach((radio) => {
  radio.addEventListener("change", () => {
    document.querySelectorAll(".pay-option").forEach((el) => el.classList.remove("selected"));
    radio.closest(".pay-option").classList.add("selected");
    document.getElementById("upi-box").style.display = radio.value === "upi" ? "block" : "none";
  });
});

/* checkout submit */
document.getElementById("checkout-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const lines = getCartLines();
  if (lines.length === 0) return;

  const formData = new FormData(e.target);
  const customer = {
    name: formData.get("name").trim(),
    phone: formData.get("phone").trim(),
    address: formData.get("address").trim(),
  };
  const paymentMethod = formData.get("payment");

  if (paymentMethod === "upi" && !formData.get("upi").trim()) {
    showToast("Please enter your UPI ID");
    return;
  }

  const order = placeOrder({
    customer,
    paymentMethod,
    lines,
    total: getCartTotalFromLines(lines),
  });

  document.getElementById("cart-view").style.display = "none";
  const confirmView = document.getElementById("confirmation-view");
  confirmView.style.display = "block";
  document.getElementById("conf-order-id").textContent = "Order #" + order.id;
  document.getElementById("conf-summary").textContent =
    order.paymentMethod === "cod"
      ? `Pay ${formatPrice(order.total)} in cash when it arrives at your door.`
      : `${formatPrice(order.total)} received via UPI. A confirmation has been noted against your order.`;
  updateCartBadge();
});

function getCartTotalFromLines(lines) {
  return lines.reduce((sum, l) => sum + l.lineTotal, 0);
}

renderCart();