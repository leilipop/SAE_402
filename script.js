/* ============================================================
   script.js — T-shirt Customizer
   ============================================================ */

// ─── 1. DOM References ────────────────────────────────────────
const root              = document.documentElement;
const hexInput          = document.getElementById("hexInput");
const previewChip       = document.getElementById("previewChip");
const copyBtn           = document.getElementById("copyBtn");
const formatSelect      = document.getElementById("formatSelect");
const formattedOut      = document.getElementById("formattedOut");
const selectedColorText = document.getElementById("selectedColorText");
const bgImage           = document.getElementById("background-image");
const cartCount         = document.getElementById("cartCount");
const addToCartBtn      = document.getElementById("addToCartBtn");
const qtyInput          = document.getElementById("qtyInput");
const qtyMinus          = document.getElementById("qtyMinus");
const qtyPlus           = document.getElementById("qtyPlus");
const swatchBtns        = document.querySelectorAll(".swatch:not(.swatch--custom)");
const customSwatchBtn   = document.getElementById("customSwatchBtn");
const pickerPanel       = document.getElementById("pickerPanel");
const colorDotPreview   = document.getElementById("colorDotPreview");
const toast             = document.getElementById("toast");

// ─── 2. Toast ─────────────────────────────────────────────────
function showToast(msg, duration = 2200) {
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.remove("show"), duration);
}

// ─── 3. Color Picker ──────────────────────────────────────────
const initialColor =
  getComputedStyle(root).getPropertyValue("--shirt-color").trim() || "#070806";

const picker = new iro.ColorPicker("#picker", {
  width: 200,
  color: initialColor,
  layoutDirection: "vertical",
  layout: [
    { component: iro.ui.Box },
    { component: iro.ui.Slider, options: { sliderType: "hue" } },
  ],
});

function getFormattedColor() {
  const fmt = formatSelect.value;
  if (fmt === "rgb") return picker.color.rgbString;
  if (fmt === "hsl") return picker.color.hslString;
  return picker.color.hexString.toUpperCase();
}

function applyColor(hex) {
  // Normalize to valid hex
  if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) return;

  root.style.setProperty("--shirt-color", hex);

  // Update all color indicators
  if (previewChip)      previewChip.style.background = hex;
  if (colorDotPreview)  colorDotPreview.style.background = hex;
  if (hexInput)         hexInput.value = hex.toUpperCase();
  if (selectedColorText) selectedColorText.textContent = hex.toUpperCase();

  // Sync swatches
  swatchBtns.forEach(btn => {
    const match = btn.dataset.color.toUpperCase() === hex.toUpperCase();
    btn.classList.toggle("is-active", match);
  });

  // Update formatted output
  if (formattedOut) formattedOut.textContent = getFormattedColor();
}

// Picker → UI
picker.on("color:change", (color) => applyColor(color.hexString));

// Hex input → picker
hexInput?.addEventListener("change", () => {
  const val = hexInput.value.trim();
  const normalized = val.startsWith("#") ? val : `#${val}`;
  try {
    picker.color.hexString = normalized;
    applyColor(picker.color.hexString);
  } catch {
    hexInput.value = picker.color.hexString.toUpperCase();
  }
});

// Also validate on input (live preview)
hexInput?.addEventListener("input", () => {
  const val = hexInput.value.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
    try {
      picker.color.hexString = val;
      applyColor(picker.color.hexString);
    } catch { /* silent */ }
  }
});

formatSelect?.addEventListener("change", () => {
  if (formattedOut) formattedOut.textContent = getFormattedColor();
});

copyBtn?.addEventListener("click", async () => {
  const value = getFormattedColor();
  try {
    await navigator.clipboard.writeText(value);
    showToast(`Copié : ${value}`);
  } catch {
    hexInput?.select();
    document.execCommand("copy");
    showToast(`Copié : ${value}`);
  }
});

// ─── 4. Quick Swatches ────────────────────────────────────────
swatchBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    const color = btn.dataset.color;
    try {
      picker.color.hexString = color;
      applyColor(color);
    } catch { /* invalid color */ }
  });
});

// Toggle custom picker panel
customSwatchBtn?.addEventListener("click", () => {
  const hidden = pickerPanel.hasAttribute("hidden");
  if (hidden) {
    pickerPanel.removeAttribute("hidden");
    customSwatchBtn.style.outline = "2px solid #111";
  } else {
    pickerPanel.setAttribute("hidden", "");
    customSwatchBtn.style.outline = "";
  }
});

 // ─── 5. Thumbnails ────────────────────────────────────────────
const thumbBtns = document.querySelectorAll(".thumb");
const dotBtns   = document.querySelectorAll(".dot");
const productSvg = document.getElementById("product-svg"); // ← ajoute

function setActiveThumb(idx) {
  thumbBtns.forEach((b, i) => b.classList.toggle("is-active", i === idx));
  dotBtns.forEach((d, i)   => d.classList.toggle("is-active", i === idx));
  const src = thumbBtns[idx]?.dataset.image;
  if (src && bgImage) bgImage.src = src;

  if (productSvg) productSvg.style.display = idx === 0 ? "block" : "none"; // ← ajoute
}

thumbBtns.forEach((btn, idx) => {
  btn.addEventListener("click", () => setActiveThumb(idx));
});

dotBtns.forEach((dot, idx) => {
  dot.addEventListener("click", () => setActiveThumb(idx));
});
// ─── 6. Size selection ────────────────────────────────────────
document.querySelectorAll(".size-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".size-btn").forEach(b => b.classList.remove("is-active"));
    btn.classList.add("is-active");
  });
});

// ─── 7. Quantity control ──────────────────────────────────────
let qty = 1;

function setQty(value) {
  qty = Math.max(1, Math.min(99, value));
  if (qtyInput) qtyInput.value = qty;
}

qtyMinus?.addEventListener("click", () => setQty(qty - 1));
qtyPlus?.addEventListener("click",  () => setQty(qty + 1));

// ─── 8. Add to cart ───────────────────────────────────────────
let cartQty = 0;

addToCartBtn?.addEventListener("click", () => {
  cartQty += qty;
  if (cartCount) {
    cartCount.textContent = cartQty;
    cartCount.classList.remove("bump");
    // Force reflow to restart animation
    void cartCount.offsetWidth;
    cartCount.classList.add("bump");
  }

  const color = hexInput?.value || picker.color.hexString.toUpperCase();
  const size  = document.querySelector(".size-btn.is-active")?.textContent || "S";
  showToast(`✓ ${qty}× T-shirt (${size}, ${color}) ajouté au panier`);

  // Button feedback
  if (addToCartBtn) {
    const original = addToCartBtn.innerHTML;
    addToCartBtn.textContent = "Ajouté ✓";
    addToCartBtn.disabled = true;
    setTimeout(() => {
      addToCartBtn.innerHTML = original;
      addToCartBtn.disabled = false;
    }, 1500);
  }
});

// ─── 9. Init ──────────────────────────────────────────────────
applyColor(initialColor);