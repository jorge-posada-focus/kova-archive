/* ============================================================================
   KOVA® · Worldflight controller + Ritual de entrada + Capas 3D + Dual-Look
   ============================================================================ */
(function () {
  'use strict';

  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 0. Ritual de entrada al abrir la página (lento y por luz, sin rebote)
  var introEl = document.getElementById('kv-intro');
  var introCounter = document.getElementById('kv-intro-counter');

  function finishIntroImmediate() {
    document.body.classList.remove('is-entering');
    document.body.classList.add('is-entered');
    if (introEl) introEl.classList.add('is-done');
  }

  if (prefersReduced || !introEl) {
    finishIntroImmediate();
  } else {
    var startTs = performance.now();
    var countDur = 560;
    function tickCounter(now) {
      var p = Math.min((now - startTs) / countDur, 1);
      if (introCounter) {
        introCounter.textContent = p >= 1 ? '01' : '00';
      }
      if (p < 1) {
        requestAnimationFrame(tickCounter);
      } else {
        introEl.classList.add('is-opening');
        document.body.classList.remove('is-entering');
        document.body.classList.add('is-entered');
        setTimeout(function () {
          introEl.classList.add('is-done');
        }, 840);
      }
    }
    requestAnimationFrame(tickCounter);

    // Permitir saltar la cortina si el usuario toca o hace clic
    introEl.addEventListener('click', finishIntroImmediate, { once: true });
  }

  // 1. Montar ScrollCraft en modo worldflight
  ScrollCraft.mount(document.body);

  // 2. Relayout obligado tras carga de fuentes
  function relayout() {
    window.dispatchEvent(new Event('resize'));
  }
  window.addEventListener('load', relayout);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(relayout);
  }

  // 2b. Sincronización de capas 3D por scroll (Hero KO/VA + Obsidiana + Finale)
  var splitLayer = document.getElementById('hero-split-layer');
  var obsSeg = document.getElementById('seg-obsidiana');
  var segments = Array.prototype.slice.call(document.querySelectorAll('[data-sc-segment]'));

  function syncScrollLayers() {
    var y = window.scrollY || 0;
    var vh = window.innerHeight || 900;
    var maxScroll = Math.max(document.documentElement.scrollHeight - vh, 1);
    var pGlobal = Math.min(Math.max(y / maxScroll, 0), 1);

    // Hero KO/VA: se abre suavemente y se disuelve en leg1.mp4
    if (splitLayer) {
      var tHero = Math.min(Math.max(y / (vh * 0.38), 0), 1);
      var opacity = Math.max(0, 1 - tHero * 1.15);
      splitLayer.style.setProperty('--kv-hero-split-o', opacity.toFixed(3));
      splitLayer.style.setProperty('--kv-hero-split-d', tHero.toFixed(3));
    }

    // Acto 03 Obsidiana (ventana aprox 0.38 -> 0.68): parallax de OBSI / DIANA + zoom sutil del cuero
    if (obsSeg) {
      var tObs = Math.min(Math.max((pGlobal - 0.36) / 0.32, 0), 1);
      obsSeg.style.setProperty('--kv-obs-p', tObs.toFixed(3));
    }

    // Acto 04 Dual-Look (0.62 -> 0.88): drift suave en la foto agachada
    if (segDual) {
      var tDual = Math.min(Math.max((pGlobal - 0.62) / 0.26, 0), 1);
      segDual.style.setProperty('--kv-dual-p', tDual.toFixed(3));
    }

    // Acto 05 Finale (0.82 -> 1.0): zoom lento de salida en la foto nocturna
    var tFin = Math.min(Math.max((pGlobal - 0.82) / 0.18, 0), 1);
    document.documentElement.style.setProperty('--kv-fin-p', tFin.toFixed(3));
  }

  window.addEventListener('scroll', syncScrollLayers, { passive: true });
  syncScrollLayers();

  // 2c. Parallax sutil al puntero en escritorio solo en el Hero (cero trabajo en reposo)
  if (!prefersReduced && splitLayer && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    window.addEventListener('pointermove', function (e) {
      if ((window.scrollY || 0) > window.innerHeight * 0.5) return;
      var nx = (e.clientX / window.innerWidth - 0.5) * 2;
      var ny = (e.clientY / window.innerHeight - 0.5) * 2;
      splitLayer.style.setProperty('--kv-px', nx.toFixed(3));
      splitLayer.style.setProperty('--kv-py', ny.toFixed(3));
    }, { passive: true });
  }

  // 3. Sincronización del Dock inferior con sc:waypoint + salto exacto por tramo
  var dockItems = Array.prototype.slice.call(document.querySelectorAll('.kv-dock__item'));

  window.addEventListener('sc:waypoint', function (e) {
    if (!e.detail) return;
    var active = e.detail.index;
    dockItems.forEach(function (item) {
      item.setAttribute('aria-current', String(Number(item.dataset.leg) === active));
    });
  });

  function scrollToLeg(legIndex) {
    var weights = segments.map(function (el) { return parseFloat(el.dataset.scW || '1.15'); });
    var total = weights.reduce(function (a, b) { return a + b; }, 0);
    var offset = 0;
    for (var i = 0; i < legIndex && i < weights.length; i++) {
      offset += weights[i];
    }
    var targetVh = legIndex === 0
      ? 0
      : legIndex === weights.length - 1
        ? total
        : offset + weights[legIndex] * 0.46;

    var maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    var ratio = total > 0 ? Math.min(Math.max(targetVh / total, 0), 1) : 0;
    window.scrollTo({ top: Math.round(ratio * maxScroll), behavior: prefersReduced ? 'auto' : 'smooth' });
  }

  document.querySelectorAll('[data-jump-leg]').forEach(function (el) {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      var idx = Number(el.getAttribute('data-jump-leg') || 0);
      scrollToLeg(idx);
    });
  });

  // 4. Dual-Look Switcher en Acto 04 (Cargo Hebillas <-> Denim Raver)
  var dualData = {
    cargo: {
      tag: '03A / SILUETA INFERIOR',
      title: 'Cargo Hebillas',
      price: 260,
      spec: 'Hebillas metálicas · Bota amplia · Algodón pesado',
      img: 'assets/drop-cargo.webp'
    },
    denim: {
      tag: '03B / CORTE EXTREMO',
      title: 'Denim Raver',
      price: 240,
      spec: 'Denim lavado oscuro · Salpicadura blanca · Hebilla gótica',
      img: 'assets/drop-denim.webp'
    }
  };

  var segDual = document.getElementById('seg-dual');
  var dualTag = document.getElementById('dual-tag');
  var dualTitle = document.getElementById('dual-title');
  var dualPrice = document.getElementById('dual-price');
  var dualSpec = document.getElementById('dual-spec');
  var dualAddBtn = document.getElementById('dual-add-btn');
  var switchTabs = Array.prototype.slice.call(document.querySelectorAll('[data-dual-target]'));

  switchTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var key = tab.getAttribute('data-dual-target');
      var item = dualData[key];
      if (!item) return;

      switchTabs.forEach(function (t) {
        var active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });

      if (segDual) segDual.classList.toggle('is-denim', key === 'denim');
      if (dualTag) dualTag.textContent = item.tag;
      if (dualTitle) dualTitle.textContent = item.title;
      if (dualPrice) dualPrice.textContent = '$' + item.price;
      if (dualSpec) dualSpec.textContent = item.spec;
      if (dualAddBtn) {
        dualAddBtn.setAttribute('data-name', item.title);
        dualAddBtn.setAttribute('data-price', String(item.price));
        dualAddBtn.setAttribute('data-img', item.img);
      }
    });
  });

  // 5. Modo RAW 0.5x global
  var rawBtn = document.getElementById('raw-toggle');
  if (rawBtn) {
    rawBtn.addEventListener('click', function () {
      var next = !document.body.classList.contains('is-raw');
      document.body.classList.toggle('is-raw', next);
      rawBtn.setAttribute('aria-pressed', String(next));
    });
  }

  // 6. Drawers y Modal Macro 925 (Emil Kowalski: scale 0.96 -> 1, 420ms)
  function openOverlay(el) {
    if (!el) return;
    el.removeAttribute('hidden');
    requestAnimationFrame(function () {
      el.classList.add('is-open');
    });
    document.body.style.overflow = 'hidden';
  }

  function closeOverlay(el) {
    if (!el) return;
    el.classList.remove('is-open');
    document.body.style.overflow = '';
    setTimeout(function () {
      if (!el.classList.contains('is-open')) {
        el.setAttribute('hidden', '');
      }
    }, 360);
  }

  var bagDrawer = document.getElementById('bag-drawer');
  var catalogDrawer = document.getElementById('catalog-drawer');
  var macroModal = document.getElementById('macro-modal');

  var bagOpenBtn = document.getElementById('bag-open');
  var catalogOpenBtn = document.getElementById('catalog-open');
  var macroOpenBtn = document.getElementById('open-macro');

  if (bagOpenBtn) bagOpenBtn.addEventListener('click', function () { openOverlay(bagDrawer); });
  if (catalogOpenBtn) catalogOpenBtn.addEventListener('click', function () { openOverlay(catalogDrawer); });
  if (macroOpenBtn) macroOpenBtn.addEventListener('click', function () { openOverlay(macroModal); });

  document.querySelectorAll('[data-open-catalog]').forEach(function (btn) {
    btn.addEventListener('click', function () { openOverlay(catalogDrawer); });
  });
  document.querySelectorAll('[data-close-bag]').forEach(function (el) {
    el.addEventListener('click', function () { closeOverlay(bagDrawer); });
  });
  document.querySelectorAll('[data-close-catalog]').forEach(function (el) {
    el.addEventListener('click', function () { closeOverlay(catalogDrawer); });
  });
  document.querySelectorAll('[data-close-macro]').forEach(function (el) {
    el.addEventListener('click', function () { closeOverlay(macroModal); });
  });

  window.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (macroModal && macroModal.classList.contains('is-open')) closeOverlay(macroModal);
    if (bagDrawer && bagDrawer.classList.contains('is-open')) closeOverlay(bagDrawer);
    if (catalogDrawer && catalogDrawer.classList.contains('is-open')) closeOverlay(catalogDrawer);
  });

  // 7. Selector de tallas y Bolsa interactiva
  var bag = [];
  var bagCount = document.getElementById('bag-count');
  var drawerCount = document.getElementById('drawer-count');
  var bagItemsEl = document.getElementById('bag-items');
  var bagTotalEl = document.getElementById('bag-total');
  var bagCheckoutBtn = document.getElementById('bag-checkout');
  var bagCheckoutMsg = document.getElementById('bag-checkout-msg');

  document.addEventListener('click', function (e) {
    var sizeBtn = e.target.closest('.kv-size');
    if (sizeBtn) {
      var group = sizeBtn.closest('.kv-sizes');
      if (group) {
        group.querySelectorAll('.kv-size').forEach(function (b) { b.classList.remove('is-selected'); });
        sizeBtn.classList.add('is-selected');
      }
      return;
    }

    var addBtn = e.target.closest('[data-add-bag]');
    if (addBtn) {
      var host = addBtn.closest('[data-piece-id]');
      var sel = host ? host.querySelector('.kv-size.is-selected') : null;
      var size = sel ? sel.getAttribute('data-size') : 'M';
      bag.push({
        name: addBtn.getAttribute('data-name') || 'Prenda KOVA',
        price: Number(addBtn.getAttribute('data-price') || 0),
        img: addBtn.getAttribute('data-img') || '',
        size: size
      });
      renderBag();
      var prev = addBtn.textContent;
      addBtn.textContent = 'En bolsa';
      addBtn.classList.add('is-added');
      setTimeout(function () {
        addBtn.textContent = prev;
        addBtn.classList.remove('is-added');
      }, 900);
      return;
    }

    var rmBtn = e.target.closest('[data-remove-idx]');
    if (rmBtn) {
      bag.splice(Number(rmBtn.getAttribute('data-remove-idx')), 1);
      if (bagCheckoutMsg) bagCheckoutMsg.textContent = '';
      renderBag();
    }
  });

  function renderBag() {
    var total = bag.reduce(function (s, i) { return s + i.price; }, 0);
    if (bagCount) bagCount.textContent = String(bag.length);
    if (drawerCount) drawerCount.textContent = String(bag.length);
    if (bagTotalEl) bagTotalEl.textContent = '$' + total + ' USD';
    if (bagCheckoutBtn) bagCheckoutBtn.disabled = bag.length === 0;
    if (!bagItemsEl) return;

    if (bag.length === 0) {
      bagItemsEl.innerHTML =
        '<div class="kv-drawer__empty">' +
        '<p>Tu bolsa está vacía.</p>' +
        '<span>Selecciona una talla en cualquier prenda para reservarla.</span>' +
        '</div>';
      return;
    }

    bagItemsEl.innerHTML = bag.map(function (item, idx) {
      return (
        '<div class="kv-bag-item">' +
          '<img src="' + item.img + '" alt="' + item.name + '">' +
          '<div class="kv-bag-item__meta">' +
            '<h4>' + item.name + '</h4>' +
            '<p>Talla ' + item.size + ' · $' + item.price + ' USD</p>' +
          '</div>' +
          '<button type="button" class="kv-bag-item__remove" data-remove-idx="' + idx + '">Quitar</button>' +
        '</div>'
      );
    }).join('');
  }

  if (bagCheckoutBtn) {
    bagCheckoutBtn.addEventListener('click', function () {
      if (bag.length === 0) return;
      if (bagCheckoutMsg) {
        bagCheckoutMsg.textContent = 'Selección guardada (' + bag.length + ' piezas). Lista para conectar a checkout o WhatsApp.';
      }
    });
  }

  // 8. Formulario de acceso privado
  var form = document.getElementById('drop-form');
  var email = document.getElementById('drop-email');
  var msg = document.getElementById('drop-form-msg');

  if (form && email && msg) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var val = email.value.trim();
      var ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
      msg.classList.remove('is-error');
      if (!ok) {
        msg.textContent = 'Ingresa un correo válido.';
        msg.classList.add('is-error');
        email.focus();
        return;
      }
      msg.textContent = 'Registro confirmado. Recibirás acceso antes del lanzamiento.';
      email.value = '';
    });
  }
})();
