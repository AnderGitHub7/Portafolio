'use strict';

// ── Constants ──────────────────────────────────────────
const STORAGE_KEY_PRODUCTS = 'invpos_products';
const STORAGE_KEY_NEXT_ID  = 'invpos_nextId';
const STORAGE_KEY_SALES    = 'invpos_sales';

// ── State ──────────────────────────────────────────────
let products = JSON.parse(localStorage.getItem(STORAGE_KEY_PRODUCTS) || '[]');
let nextId   = parseInt(localStorage.getItem(STORAGE_KEY_NEXT_ID) || '1', 10);
let sales    = JSON.parse(localStorage.getItem(STORAGE_KEY_SALES) || '[]');

// Current product being sold (in modal)
let currentSellId = null;

// ── Category config ────────────────────────────────────
const categoryConfig = {
  'Alimentos':   { badge: 'badge-green',  emoji: '🍎' },
  'Bebidas':     { badge: 'badge-blue',   emoji: '🥤' },
  'Limpieza':    { badge: 'badge-yellow', emoji: '🧹' },
  'Electrónica': { badge: 'badge-blue',   emoji: '💻' },
  'Ropa':        { badge: 'badge-purple', emoji: '👕' },
  'Hogar':       { badge: 'badge-orange', emoji: '🏠' },
  'Oficina':     { badge: 'badge-gray',   emoji: '📎' },
  'Salud':       { badge: 'badge-red',    emoji: '💊' },
  'Otro':        { badge: 'badge-gray',   emoji: '📦' },
};

// ── Currency formatter ─────────────────────────────────
function sol(amount) {
  return 'S/ ' + Number(amount).toLocaleString('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// ── Persist ────────────────────────────────────────────
function save() {
  localStorage.setItem(STORAGE_KEY_PRODUCTS, JSON.stringify(products));
  localStorage.setItem(STORAGE_KEY_NEXT_ID,  String(nextId));
  localStorage.setItem(STORAGE_KEY_SALES,    JSON.stringify(sales));
}

// ── Escape HTML ────────────────────────────────────────
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ══════════════════════════════════════════════════════
//  NAVIGATION
// ══════════════════════════════════════════════════════
function switchView(viewId) {
  // Hide all views
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  // Deactivate all nav buttons
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));

  // Show target view
  document.getElementById(viewId).classList.add('active');
  // Activate matching nav button
  const btn = document.querySelector(`.nav-btn[data-view="${viewId}"]`);
  if (btn) btn.classList.add('active');

  // Refresh the view that just became active
  if (viewId === 'inventoryView') {
    renderInventoryTable();
    updateDashboard();
  } else if (viewId === 'posView') {
    renderPosGrid();
    updatePosSummary();
  }
}

// ══════════════════════════════════════════════════════
//  REGISTRATION MODULE
// ══════════════════════════════════════════════════════
function addProduct() {
  const name     = document.getElementById('prodName').value.trim();
  const category = document.getElementById('prodCategory').value;
  const qty      = parseFloat(document.getElementById('prodQty').value);
  const buyPrice = parseFloat(document.getElementById('prodBuy').value);
  const sellPrice= parseFloat(document.getElementById('prodSell').value);

  if (!name)                          return showToast('⚠️ Ingresa el nombre del producto.');
  if (!category)                      return showToast('⚠️ Selecciona una categoría.');
  if (isNaN(qty) || qty < 0)          return showToast('⚠️ Ingresa un stock válido.');
  if (isNaN(buyPrice) || buyPrice < 0) return showToast('⚠️ Ingresa un precio de compra válido.');
  if (isNaN(sellPrice) || sellPrice < 0) return showToast('⚠️ Ingresa un precio de venta válido.');
  if (sellPrice < buyPrice)           return showToast('⚠️ El precio de venta no puede ser menor al de compra.');

  products.push({
    id: nextId++,
    name,
    category,
    qty,
    buyPrice,
    sellPrice,
  });

  save();
  clearForm();
  showToast('✅ Producto "' + name + '" agregado correctamente.');
}

function clearForm() {
  ['prodName', 'prodQty', 'prodBuy', 'prodSell'].forEach(id => {
    document.getElementById(id).value = '';
  });
  document.getElementById('prodCategory').value = '';
  updateFormPreview();
}

function updateFormPreview() {
  const buy  = parseFloat(document.getElementById('prodBuy').value)  || 0;
  const sell = parseFloat(document.getElementById('prodSell').value) || 0;
  const qty  = parseFloat(document.getElementById('prodQty').value)  || 0;

  const ganancia  = sell - buy;
  const margen    = buy > 0 ? ((ganancia / buy) * 100) : 0;
  const inversion = buy * qty;

  document.getElementById('previewGanancia').textContent = sol(ganancia);
  document.getElementById('previewMargen').textContent   = margen.toFixed(1) + '%';
  document.getElementById('previewInversion').textContent = sol(inversion);

  // Color feedback
  const gEl = document.getElementById('previewGanancia');
  gEl.style.color = ganancia >= 0 ? 'var(--success)' : 'var(--danger)';
}

// ══════════════════════════════════════════════════════
//  INVENTORY VIEW
// ══════════════════════════════════════════════════════
function renderInventoryTable() {
  const query    = document.getElementById('invSearchInput').value.trim().toLowerCase();
  const filtered = query
    ? products.filter(p => p.name.toLowerCase().includes(query) || p.category.toLowerCase().includes(query))
    : products;

  const tbody = document.getElementById('invTableBody');
  const empty = document.getElementById('invEmptyState');

  if (filtered.length === 0) {
    tbody.innerHTML = '';
    empty.style.display = 'block';
    empty.querySelector('p').innerHTML = query
      ? `Sin resultados para "<strong>${escapeHtml(query)}</strong>".`
      : 'No hay productos. Ve a <strong>Registro</strong> para agregar el primero.';
    return;
  }

  empty.style.display = 'none';
  tbody.innerHTML = filtered.map((p, i) => {
    const cfg       = categoryConfig[p.category] || { badge: 'badge-gray', emoji: '📦' };
    const ganancia  = p.sellPrice - p.buyPrice;
    const inversion = p.buyPrice * p.qty;

    let stockClass = 'stock-ok';
    if (p.qty === 0)      stockClass = 'stock-zero';
    else if (p.qty <= 5)  stockClass = 'stock-low';

    return `
      <tr>
        <td style="color:var(--text-muted);font-size:0.78rem;">${i + 1}</td>
        <td class="td-name">${escapeHtml(p.name)}</td>
        <td><span class="badge ${cfg.badge}">${cfg.emoji} ${escapeHtml(p.category)}</span></td>
        <td class="${stockClass} td-num">${p.qty.toLocaleString('es-PE')}</td>
        <td class="td-num">${sol(p.buyPrice)}</td>
        <td class="td-num">${sol(p.sellPrice)}</td>
        <td class="td-profit td-num">${sol(ganancia)}</td>
        <td class="td-invest td-num">${sol(inversion)}</td>
        <td>
          <button class="btn-danger-sm" onclick="deleteProduct(${p.id})">Eliminar</button>
        </td>
      </tr>`;
  }).join('');
}

function updateDashboard() {
  const inversion       = products.reduce((s, p) => s + p.buyPrice  * p.qty, 0);
  const ventaPotencial  = products.reduce((s, p) => s + p.sellPrice * p.qty, 0);
  const utilidad        = ventaPotencial - inversion;
  const categories      = new Set(products.map(p => p.category)).size;

  document.getElementById('statInversion').textContent      = sol(inversion);
  document.getElementById('statVentaPotencial').textContent = sol(ventaPotencial);
  document.getElementById('statUtilidad').textContent       = sol(utilidad);
  document.getElementById('statTotal').textContent          = products.length.toLocaleString('es-PE');
  document.getElementById('statCategories').textContent     = categories + ' categoría' + (categories !== 1 ? 's' : '');

  // Color utilidad
  const uEl = document.getElementById('statUtilidad');
  uEl.style.color = utilidad >= 0 ? 'var(--success)' : 'var(--danger)';
}

function deleteProduct(id) {
  const p = products.find(x => x.id === id);
  if (!p) return;
  products = products.filter(x => x.id !== id);
  save();
  renderInventoryTable();
  updateDashboard();
  showToast('🗑️ "' + p.name + '" eliminado del inventario.');
}

// ══════════════════════════════════════════════════════
//  POINT OF SALE (POS)
// ══════════════════════════════════════════════════════
function renderPosGrid() {
  const query    = document.getElementById('posSearchInput').value.trim().toLowerCase();
  const filtered = query
    ? products.filter(p => p.name.toLowerCase().includes(query) || p.category.toLowerCase().includes(query))
    : products;

  const grid  = document.getElementById('posGrid');
  const empty = document.getElementById('posEmptyState');
  const emptyMsg = document.getElementById('posEmptyMsg');

  if (filtered.length === 0) {
    grid.innerHTML = '';
    empty.style.display = 'block';
    emptyMsg.innerHTML = query
      ? `Sin resultados para "<strong>${escapeHtml(query)}</strong>".`
      : 'No hay productos en inventario. Ve a <strong>Registro</strong> para agregar.';
    return;
  }

  empty.style.display = 'none';
  grid.innerHTML = filtered.map(p => {
    const cfg      = categoryConfig[p.category] || { badge: 'badge-gray', emoji: '📦' };
    const outStock = p.qty === 0;

    let stockLabel = '';
    if (p.qty === 0)      stockLabel = `<span class="stock-zero">Sin stock</span>`;
    else if (p.qty <= 5)  stockLabel = `<span class="stock-low">⚠️ Stock bajo: ${p.qty}</span>`;
    else                  stockLabel = `<span class="stock-ok">Stock: ${p.qty.toLocaleString('es-PE')}</span>`;

    return `
      <div class="pos-card ${outStock ? 'out-of-stock' : ''}" onclick="${outStock ? '' : `openSellModal(${p.id})`}">
        <div class="pos-card-emoji">${cfg.emoji}</div>
        <div class="pos-card-name">${escapeHtml(p.name)}</div>
        <div class="pos-card-category">${escapeHtml(p.category)}</div>
        <div class="pos-card-price">${sol(p.sellPrice)}</div>
        <div class="pos-card-stock">${stockLabel}</div>
        <button class="pos-card-btn ${outStock ? 'disabled' : ''}"
          onclick="event.stopPropagation(); ${outStock ? '' : `openSellModal(${p.id})`}"
          ${outStock ? 'disabled' : ''}>
          ${outStock ? 'Sin stock' : '🛒 Vender'}
        </button>
      </div>`;
  }).join('');
}

function updatePosSummary() {
  const today = new Date().toDateString();
  const todaySales = sales.filter(s => new Date(s.date).toDateString() === today);
  const count   = todaySales.reduce((s, x) => s + x.qty, 0);
  const revenue = todaySales.reduce((s, x) => s + x.total, 0);

  document.getElementById('posSalesToday').textContent   = count.toLocaleString('es-PE');
  document.getElementById('posRevenueToday').textContent = sol(revenue);
}

// ── Sell Modal ─────────────────────────────────────────
function openSellModal(id) {
  const p = products.find(x => x.id === id);
  if (!p || p.qty === 0) return;

  currentSellId = id;

  document.getElementById('modalProductName').textContent  = p.name;
  document.getElementById('modalProductPrice').textContent = sol(p.sellPrice);
  document.getElementById('modalStockInfo').textContent    = `Stock disponible: ${p.qty.toLocaleString('es-PE')} unidades`;
  document.getElementById('sellQty').value = 1;
  document.getElementById('sellQty').max   = p.qty;
  updateSellTotal();

  document.getElementById('sellModal').classList.add('open');
}

function closeSellModal(event) {
  // If clicking overlay background (not modal box), close
  if (event && event.target !== document.getElementById('sellModal')) return;
  document.getElementById('sellModal').classList.remove('open');
  currentSellId = null;
}

function changeQty(delta) {
  const input = document.getElementById('sellQty');
  const p     = products.find(x => x.id === currentSellId);
  if (!p) return;

  let val = parseInt(input.value, 10) || 1;
  val = Math.max(1, Math.min(p.qty, val + delta));
  input.value = val;
  updateSellTotal();
}

function updateSellTotal() {
  const p = products.find(x => x.id === currentSellId);
  if (!p) return;

  let qty = parseInt(document.getElementById('sellQty').value, 10) || 1;
  qty = Math.max(1, Math.min(p.qty, qty));
  document.getElementById('sellQty').value = qty;

  const total = qty * p.sellPrice;
  document.getElementById('sellTotal').textContent = sol(total);
}

function confirmSell() {
  const p = products.find(x => x.id === currentSellId);
  if (!p) return;

  const qty = parseInt(document.getElementById('sellQty').value, 10) || 1;
  if (qty > p.qty) return showToast('⚠️ No hay suficiente stock.');

  // Deduct stock
  p.qty -= qty;

  // Record sale
  sales.push({
    productId: p.id,
    productName: p.name,
    qty,
    unitPrice: p.sellPrice,
    total: qty * p.sellPrice,
    date: new Date().toISOString(),
  });

  save();

  // Close modal
  document.getElementById('sellModal').classList.remove('open');
  currentSellId = null;

  // Refresh views
  renderPosGrid();
  updatePosSummary();
  // Also refresh inventory if it's visible
  if (document.getElementById('inventoryView').classList.contains('active')) {
    renderInventoryTable();
    updateDashboard();
  }

  showToast(`✅ Venta registrada: ${qty} × ${p.name} = ${sol(qty * p.sellPrice)}`);
}

// ══════════════════════════════════════════════════════
//  TOAST
// ══════════════════════════════════════════════════════
let toastTimer;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3000);
}

// ══════════════════════════════════════════════════════
//  NAVBAR CLOCK
// ══════════════════════════════════════════════════════
function updateClock() {
  const now = new Date();
  const h   = String(now.getHours()).padStart(2, '0');
  const m   = String(now.getMinutes()).padStart(2, '0');
  const el  = document.getElementById('navTime');
  if (el) el.textContent = h + ':' + m;
}

// ══════════════════════════════════════════════════════
//  FORM LIVE PREVIEW — attach listeners
// ══════════════════════════════════════════════════════
['prodBuy', 'prodSell', 'prodQty'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('input', updateFormPreview);
});

// Enter key on registration form
['prodName', 'prodQty', 'prodBuy', 'prodSell', 'prodCategory'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('keydown', e => { if (e.key === 'Enter') addProduct(); });
});

// ══════════════════════════════════════════════════════
//  INIT
// ══════════════════════════════════════════════════════
renderInventoryTable();
updateDashboard();
updatePosSummary();
updateClock();
setInterval(updateClock, 30000);