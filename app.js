/* Pegasus 43 – page logic. Data: window.PEGASUS_SIZES (data.js). */
(() => {
  'use strict';

  const LOW_STOCK_MAX = 5;
  const SIZES = [...(window.PEGASUS_SIZES || [])]
    .map(s => ({ ...s }))
    .sort((a, b) => a.display_order - b.display_order);

  const state = { unit: 'US', selected: null, bag: 0, fav: false };
  const $ = (sel) => document.querySelector(sel);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scrollBehavior = reducedMotion ? 'auto' : 'smooth';

  const els = {
    topbar: $('#topbar'),
    grid: $('#size-grid'),
    status: $('#size-status'),
    sizeSection: $('#size-section'),
    addBtn: $('#add-btn'),
    favBtn: $('#fav-btn'),
    favLabel: $('#fav-label'),
    favHeart: $('#fav-heart'),
    cta: $('#cta'),
    buybar: $('#buybar'),
    buyBtn: $('#buybar-btn'),
    buySize: $('#buybar-size'),
    badge: $('#bag-badge'),
    bagBtn: $('#bag-btn'),
    toast: $('#toast'),
    track: $('#gallery-track'),
    dots: $('#dots'),
    zoom: $('#zoom'),
    zoomStage: $('#zoom-stage'),
  };

  /* ---------- Block pinch-zoom (iOS Safari ignores user-scalable=no) ---------- */
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(t =>
    document.addEventListener(t, e => e.preventDefault(), { passive: false }));
  document.addEventListener('touchmove', e => {
    if (e.touches && e.touches.length > 1) e.preventDefault();
  }, { passive: false });

  /* ---------- Product details from the data file ---------- */
  if (SIZES.length) {
    const p = SIZES[0];
    const price = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(p.price);
    $('#product-name').textContent = p.product_name;
    $('#product-color').textContent = p.colorway;
    $('#price').textContent = price;
    $('#style-code').textContent = `Style ${p.style_code}`;
    document.querySelector('.buybar-name').textContent = `${p.product_name} · ${price}`;
  }

  /* ---------- Size labels ---------- */
  const num = v => String(Number(v));
  const shortLabel = s => state.unit === 'US' ? `US M ${num(s.size_us_men)}` : `EU ${s.size_eu}`;
  const spokenLabel = s => state.unit === 'US'
    ? `US men's ${num(s.size_us_men)}, women's ${num(s.size_us_women)}`
    : `EU ${s.size_eu}`;
  const current = () => SIZES.find(s => s.sku === state.selected) || null;

  function labelHTML(s) {
    if (state.unit === 'EU') return `<span class="lbl"><span class="part">${s.size_eu}</span></span>`;
    return `<span class="lbl"><span class="part">M ${num(s.size_us_men)}</span><span class="sep"> / </span><span class="part">W ${num(s.size_us_women)}</span></span>`;
  }

  function renderGrid() {
    els.grid.innerHTML = SIZES.map(s => {
      const sold = s.stock_status === 'sold_out';
      const aria = `${spokenLabel(s)}${sold ? ', sold out' : ''}`;
      return `<button type="button" class="size-btn${sold ? ' is-soldout' : ''}" data-testid="${sold ? 'size-button-sold-out' : 'size-button'}" data-sku="${s.sku}" aria-pressed="${state.selected === s.sku}" aria-label="${aria}">${labelHTML(s)}</button>`;
    }).join('');
    fitLabels();
  }

  /* One line at 14px if it fits inside the button (minus 8px padding each side), otherwise two lines. */
  function fitLabels() {
    els.grid.querySelectorAll('.size-btn').forEach(btn => {
      btn.classList.remove('two-line');
      const lbl = btn.firstElementChild;
      if (lbl.getBoundingClientRect().width > btn.clientWidth - 16 + 0.5) btn.classList.add('two-line');
    });
  }

  /* ---------- State -> UI ---------- */
  function updateUI() {
    els.grid.querySelectorAll('.size-btn').forEach(b =>
      b.setAttribute('aria-pressed', String(b.dataset.sku === state.selected)));

    const s = current();
    let cta = 'Select a size', barCta = 'Add to Bag', barSize = 'Select size', msg = '', cls = '';
    if (s) {
      barSize = shortLabel(s);
      if (s.stock_status === 'sold_out') {
        cta = barCta = 'Notify me';
        msg = 'Sold out – we can tell you when it’s back';
        cls = 'is-muted';
      } else if (s.stock_status === 'low_stock') {
        cta = barCta = 'Add to Bag';
        msg = `Only ${s.stock_quantity} left`;
        cls = 'is-warn';
      } else {
        cta = barCta = 'Add to Bag';
        msg = 'In stock';
        cls = 'is-ok';
      }
    }
    els.addBtn.textContent = cta;
    els.buyBtn.textContent = barCta;
    els.buySize.textContent = barSize;
    els.status.textContent = msg;
    els.status.className = `size-status ${cls}`;
    els.grid.classList.remove('has-error');
  }

  function showSizeError() {
    els.status.textContent = 'Select a size';
    els.status.className = 'size-status is-error';
    els.grid.classList.add('has-error');
    els.sizeSection.scrollIntoView({ behavior: scrollBehavior, block: 'start' });
  }

  function primaryAction() {
    const s = current();
    if (!s) return showSizeError();
    if (s.stock_status === 'sold_out') return toast(`We’ll let you know when ${shortLabel(s)} is back (demo)`);

    // Simulate the purchase reducing stock, so the low-stock / sold-out states can be seen.
    s.stock_quantity = Math.max(0, s.stock_quantity - 1);
    s.in_stock = s.stock_quantity > 0;
    s.stock_status = s.stock_quantity === 0 ? 'sold_out' : s.stock_quantity <= LOW_STOCK_MAX ? 'low_stock' : 'in_stock';

    state.bag += 1;
    els.badge.hidden = false;
    els.badge.textContent = String(state.bag);
    els.bagBtn.setAttribute('aria-label', `Bag, ${state.bag} item${state.bag === 1 ? '' : 's'}`);
    toast(`Added to Bag · ${shortLabel(s)}`);
    renderGrid();
    updateUI();
  }

  /* ---------- Events ---------- */
  els.grid.addEventListener('click', e => {
    const b = e.target.closest('.size-btn');
    if (!b) return;
    state.selected = b.dataset.sku;
    updateUI();
  });

  document.querySelectorAll('.seg').forEach(btn => btn.addEventListener('click', () => {
    state.unit = btn.dataset.unit;
    document.querySelectorAll('.seg').forEach(x => x.setAttribute('aria-pressed', String(x === btn)));
    renderGrid();
    updateUI();
  }));

  els.addBtn.addEventListener('click', primaryAction);
  els.buyBtn.addEventListener('click', primaryAction);

  els.favBtn.addEventListener('click', () => {
    state.fav = !state.fav;
    els.favBtn.setAttribute('aria-pressed', String(state.fav));
    els.favLabel.textContent = state.fav ? 'Favorited' : 'Favorite';
    els.favHeart.textContent = state.fav ? '♥' : '♡';
  });

  const readMore = $('#read-more');
  readMore.addEventListener('click', () => {
    const open = $('#desc-text').classList.toggle('is-open');
    readMore.textContent = open ? 'Read less' : 'Read more';
    readMore.setAttribute('aria-expanded', String(open));
  });

  function openAccordion(id) {
    const d = document.getElementById(id);
    d.open = true;
    d.scrollIntoView({ behavior: scrollBehavior, block: 'start' });
  }
  $('#rating-link').addEventListener('click', () => openAccordion('acc-reviews'));
  $('#size-guide').addEventListener('click', () => openAccordion('acc-fit'));

  // Controls that are outside the scope of this prototype.
  document.querySelectorAll('[data-demo]').forEach(el => el.addEventListener('click', e => {
    e.preventDefault();
    toast(`${el.dataset.demo} – not part of this prototype`);
  }));

  /* ---------- Top bar: shrink on scroll down, grow on scroll up ---------- */
  let lastY = window.scrollY;
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    if (y > lastY + 4 && y > 56) els.topbar.classList.add('is-compact');
    else if (y < lastY - 4 || y <= 56) els.topbar.classList.remove('is-compact');
    lastY = y;
  }, { passive: true });

  /* ---------- Bottom buy bar: only once section 6 has scrolled above the screen ---------- */
  new IntersectionObserver(([entry]) => {
    const passed = !entry.isIntersecting && entry.boundingClientRect.top < 0;
    els.buybar.classList.toggle('is-visible', passed);
  }).observe(els.cta);

  /* ---------- Gallery: dots, double-tap zoom ---------- */
  const slides = [...els.track.children];
  els.dots.innerHTML = slides.map((_, i) => `<span class="dot${i === 0 ? ' is-active' : ''}"></span>`).join('');
  const dots = [...els.dots.children];
  let slideIndex = 0;
  els.track.addEventListener('scroll', () => {
    const i = Math.round(els.track.scrollLeft / els.track.clientWidth);
    if (i !== slideIndex && dots[i]) {
      dots[slideIndex].classList.remove('is-active');
      dots[i].classList.add('is-active');
      slideIndex = i;
    }
  }, { passive: true });

  function openZoom() {
    const svg = slides[slideIndex].querySelector('svg').cloneNode(true);
    els.zoomStage.replaceChildren(svg);
    els.zoomStage.classList.remove('is-zoomed');
    els.zoom.showModal();
  }
  let lastTap = 0;
  els.track.addEventListener('click', () => {
    const now = Date.now();
    if (now - lastTap < 320) { lastTap = 0; openZoom(); } else lastTap = now;
  });
  els.track.addEventListener('keydown', e => { if (e.key === 'Enter') openZoom(); });
  $('#gallery-expand').addEventListener('click', openZoom);
  $('#zoom-close').addEventListener('click', () => els.zoom.close());
  els.zoomStage.addEventListener('click', e => {
    const zoomed = els.zoomStage.classList.toggle('is-zoomed');
    if (zoomed) {
      const st = els.zoomStage;
      requestAnimationFrame(() => {
        st.scrollLeft = (st.scrollWidth - st.clientWidth) / 2;
        st.scrollTop = (st.scrollHeight - st.clientHeight) / 2;
      });
    }
  });

  /* ---------- Delivery estimate: 3–5 business days from today ---------- */
  function addBusinessDays(date, n) {
    const d = new Date(date);
    while (n > 0) { d.setDate(d.getDate() + 1); if (d.getDay() % 6 !== 0) n--; }
    return d;
  }
  const fmt = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  $('#eta').textContent = `Arrives ${fmt.format(addBusinessDays(new Date(), 3))} – ${fmt.format(addBusinessDays(new Date(), 5))}`;

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(text) {
    els.toast.textContent = text;
    els.toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('is-on'), 2400);
  }

  /* ---------- Init ----------
     The 26 buttons are already in index.html (pre-rendered), so the grid is complete at first paint.
     fitLabels() runs here, synchronously, before the first paint; this script sits at the end of <body>.
     It is NOT re-run on document.fonts.ready: the page only uses system fonts, and a late re-run could
     switch labels to two lines after the grid has been drawn. It only re-runs on resize / rotation,
     and a two-line button keeps its 48px height, so even then the grid does not move. */
  fitLabels();
  updateUI();
  window.addEventListener('resize', fitLabels);
})();
