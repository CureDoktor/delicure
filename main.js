/* DeliCure — interactions & ordering
   Email sending (EmailJS service/template + template params) is kept
   identical to the previous version of the site. */
(function () {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';

  /* ------------------------------------------------------------------
     Data
     ------------------------------------------------------------------ */
  // Product prices (in RSD)
  const prices = {
    mala1: 4000,
    mala2: 4000,
    srednja: 8000,
    velika: 12000
  };

  const BOXES = [
    {
      id: 'mala1',
      tier: 'Mini',
      title: 'Box No.1',
      emailName: 'Box No.1-mini',
      people: '2–4 osobe',
      size: '22 × 22 cm',
      img: 'images/web/mala_1.webp',
      emailImg: 'https://delicure.rs/images/porudzbina/mala_1.jpg',
      contents: 'U sebi sadrži 100g suvog vrata, 100g svinjske pršute, 100g gorgonzole, 60g parmezana, i pored toga krekere, suve kajsije, pistace, orahe, grožđe i med sa liofilizovanim limunom.'
    },
    {
      id: 'mala2',
      tier: 'Mini',
      title: 'Box No.2',
      emailName: 'Box No.2-mini',
      people: '2–4 osobe',
      size: '22 × 22 cm',
      img: 'images/web/mala_2.webp',
      emailImg: 'https://delicure.rs/images/porudzbina/mala_2.jpg',
      contents: 'U sebi sadrži 100g goveđe pršute, 100g španske kobasice, 100g gaude, 60g bria, i pored toga krekere, crnu čokoladu, bademe, indijske orahe, grožđe i med sa liofilizovanim borovnicama.'
    },
    {
      id: 'srednja',
      tier: 'Medium',
      title: 'Box No.3',
      emailName: 'Box No.3-medium',
      people: '5–7 osoba',
      size: '33 × 33 cm',
      img: 'images/web/srednja.webp',
      emailImg: 'https://delicure.rs/images/porudzbina/srednja.jpg',
      contents: 'U sebi sadrži 120g suvog vrata, 120g svinjske pršute, 150g španske kobasice, 120g goveđe pršute, 100g gorgonzole, 100g parmezana, 125g bri, 150g gaude i pored toga krekere, masline, crnu čokoladu, suve kajsije, bademe, indijske orahe, pistace, orahe, grožđe, med sa liofilizovanim borovnicama.'
    },
    {
      id: 'velika',
      tier: 'Large',
      title: 'Box No.4',
      emailName: 'Box No.4-large',
      people: '9–12 osoba',
      size: '44 × 44 cm',
      img: 'images/web/velika.webp',
      emailImg: 'https://delicure.rs/images/porudzbina/velika.jpg',
      contents: 'U sebi sadrži 200g suvog vrata, 200g svinjske pršute, 150g španske kobasice, 150g goveđe pršute, 200g gorgonzole, 125g parmezana, 125g bri, 250g gaude i pored toga krekere, masline, crnu čokoladu, suve kajsije, bademe, indijske orahe, pistace, orahe, grožđe, med sa liofilizovanim borovnicama i limunom.'
    }
  ];

  const MAX_QTY = 20;
  const quantities = { mala1: 0, mala2: 0, srednja: 0, velika: 0 };
  const fmt = (n) => n.toLocaleString('sr-RS') + ' RSD';

  /* ------------------------------------------------------------------
     Hero: split title into words with a non-uniform stagger
     (gaps shrink as the wave goes on, so it reads organic, not metronomic)
     ------------------------------------------------------------------ */
  function splitHeroTitle() {
    const el = document.querySelector('[data-split]');
    if (!el) return;
    let i = 0;
    let delay = 0;
    const wrap = (text, parent) => {
      text.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          parent.appendChild(document.createTextNode(' '));
          return;
        }
        const span = document.createElement('span');
        span.className = 'w';
        span.textContent = part;
        span.style.setProperty('--i-delay', Math.round(delay) + 'ms');
        // 95ms → ~45ms, eased
        delay += Math.max(45, 95 - i * 6);
        i++;
        parent.appendChild(span);
      });
    };
    const nodes = Array.from(el.childNodes);
    el.textContent = '';
    el.setAttribute('aria-label', nodes.map((n) => n.textContent).join('').replace(/\s+/g, ' ').trim());
    nodes.forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        wrap(node.textContent, el);
      } else {
        const clone = node.cloneNode(false);
        wrap(node.textContent, clone);
        el.appendChild(clone);
      }
    });
    Array.from(el.children).forEach((c) => c.setAttribute('aria-hidden', 'true'));
  }

  /* ------------------------------------------------------------------
     Nav: scrolled state, active-section indicator, mobile menu
     ------------------------------------------------------------------ */
  function initNav() {
    const nav = document.querySelector('.nav');
    const hero = document.querySelector('.hero');
    const burger = document.querySelector('.nav-burger');
    const links = Array.from(document.querySelectorAll('.nav-links a'));
    const linksWrap = document.querySelector('.nav-links');
    const indicator = document.querySelector('.nav-indicator');

    const setScrolled = () => {
      const threshold = hero ? hero.offsetHeight - 120 : 40;
      nav.dataset.scrolled = String(window.scrollY > threshold);
    };
    setScrolled();
    window.addEventListener('scroll', setScrolled, { passive: true });
    window.addEventListener('resize', setScrolled);

    // Moving indicator
    const moveIndicator = (link) => {
      if (!link) {
        linksWrap.dataset.hasActive = 'false';
        links.forEach((l) => l.removeAttribute('aria-current'));
        return;
      }
      const wrapRect = linksWrap.getBoundingClientRect();
      const r = link.getBoundingClientRect();
      // First placement should not slide in from x=0
      if (linksWrap.dataset.hasActive !== 'true') {
        indicator.style.transition = 'none';
        indicator.style.setProperty('--x', r.left - wrapRect.left + 'px');
        indicator.style.setProperty('--w', r.width + 'px');
        indicator.offsetWidth; // commit
        indicator.style.transition = '';
      } else {
        indicator.style.setProperty('--x', r.left - wrapRect.left + 'px');
        indicator.style.setProperty('--w', r.width + 'px');
      }
      linksWrap.dataset.hasActive = 'true';
      links.forEach((l) => l.toggleAttribute('aria-current', l === link));
      if (link) link.setAttribute('aria-current', 'true');
    };

    const sections = links
      .map((l) => document.getElementById(l.dataset.section))
      .filter(Boolean);
    let current = null;
    const pickActive = () => {
      const line = window.innerHeight * 0.4;
      let active = null;
      sections.forEach((s) => {
        const r = s.getBoundingClientRect();
        if (r.top <= line && r.bottom > line) active = s;
      });
      if (active !== current) {
        current = active;
        moveIndicator(active ? links.find((l) => l.dataset.section === active.id) : null);
      }
    };
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        pickActive();
        ticking = false;
      });
    }, { passive: true });
    window.addEventListener('resize', () => {
      const link = links.find((l) => l.hasAttribute('aria-current'));
      if (link) {
        linksWrap.dataset.hasActive = 'false';
        moveIndicator(link);
      }
    });
    pickActive();

    // Mobile menu
    const setMenu = (open) => {
      nav.dataset.menu = open ? 'open' : 'closed';
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Zatvori meni' : 'Otvori meni');
    };
    burger.addEventListener('click', () => setMenu(nav.dataset.menu !== 'open'));
    document.querySelectorAll('.mobile-menu a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.dataset.menu === 'open') setMenu(false);
    });
  }

  /* ------------------------------------------------------------------
     Scroll reveals (one-shot) + subtle parallax
     ------------------------------------------------------------------ */
  function initReveals() {
    const targets = document.querySelectorAll('[data-reveal], [data-clip]');
    if (!('IntersectionObserver' in window)) {
      targets.forEach((t) => t.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const t = entry.target;
          // Clipped elements are observed through their parent (a fully
          // clipped target never reports as intersecting in Chrome)
          if (t.dataset.clipHost) {
            t.querySelectorAll(':scope > [data-clip]').forEach((c) => c.classList.add('is-in'));
          } else {
            t.classList.add('is-in');
          }
          io.unobserve(t);
        }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    document.querySelectorAll('[data-reveal]').forEach((t) => io.observe(t));

    // Fallback for iOS Safari, where the observer sometimes never fires for
    // the JS-rendered box cards: reveal anything already on screen on scroll
    let pending = 0;
    const sweep = () => {
      pending = 0;
      const vh = window.innerHeight;
      document.querySelectorAll('[data-reveal]:not(.is-in)').forEach((t) => {
        const r = t.getBoundingClientRect();
        if (r.top < vh * 0.92 && r.bottom > 0) {
          t.classList.add('is-in');
          io.unobserve(t);
        }
      });
    };
    const onScroll = () => {
      if (!pending) pending = requestAnimationFrame(sweep);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('load', onScroll);
    setTimeout(sweep, 1200);

    const hosts = new Set();
    document.querySelectorAll('[data-clip]').forEach((c) => hosts.add(c.parentElement));
    hosts.forEach((h) => {
      h.dataset.clipHost = 'true';
      io.observe(h);
    });
  }

  function initParallax() {
    const items = Array.from(document.querySelectorAll('[data-parallax]'));
    if (!items.length) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      if (reduceMotion.matches) {
        items.forEach((el) => (el.style.transform = ''));
        return;
      }
      const vh = window.innerHeight;
      items.forEach((el) => {
        const r = el.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        const speed = parseFloat(el.dataset.parallax) || 0;
        const offset = (r.top + r.height / 2 - vh / 2) * speed;
        el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
      });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }

  /* ------------------------------------------------------------------
     Box cards + stepper with rolling digits
     ------------------------------------------------------------------ */
  function renderBoxes() {
    const grid = document.querySelector('.box-grid');
    const delays = [0, 80, 140, 190];
    grid.innerHTML = BOXES.map((b, i) => `
      <article class="box-card" data-id="${b.id}" data-selected="false" data-reveal style="--delay:${delays[i]}ms">
        <div class="box-media">
          <img src="${b.img}" alt="${b.title} ${b.tier}" loading="lazy" decoding="async" width="1000" height="1000" />
          <span class="box-badge">${b.people}</span>
          <span class="box-count" aria-hidden="true">0</span>
        </div>
        <div class="box-body">
          <span class="box-tier">${b.tier}</span>
          <h3 class="box-name">${b.title}</h3>
          <span class="box-size">${b.size}</span>
          <button type="button" class="box-details-btn" data-details="${b.id}">Šta je u kutiji?</button>
          <div class="box-foot">
            <span class="box-price">${prices[b.id].toLocaleString('sr-RS')}<small>RSD</small></span>
            <div class="stepper" role="group" aria-label="Količina za ${b.title}">
              <button type="button" data-step="-1" aria-label="Smanji količinu" disabled>−</button>
              <span class="qty" id="${b.id}" aria-live="polite"><span>0</span></span>
              <button type="button" data-step="1" aria-label="Povećaj količinu">+</button>
            </div>
          </div>
        </div>
      </article>`).join('');

    grid.addEventListener('click', (e) => {
      const stepBtn = e.target.closest('[data-step]');
      if (stepBtn) {
        const id = stepBtn.closest('.box-card').dataset.id;
        updateQuantity(id, parseInt(stepBtn.dataset.step, 10));
        return;
      }
      const det = e.target.closest('[data-details]');
      if (det) openBoxDialog(det.dataset.details, det);
    });
  }

  function rollDigit(container, value, dir) {
    const old = container.querySelectorAll('span');
    const next = document.createElement('span');
    next.textContent = value;
    container.appendChild(next);
    if (reduceMotion.matches || !next.animate) {
      old.forEach((o) => o.remove());
      return;
    }
    const d = dir > 0 ? 1 : -1;
    const opts = { duration: 220, easing: EASE_OUT, fill: 'both' };
    old.forEach((o) => {
      o.getAnimations().forEach((a) => a.cancel());
      const anim = o.animate(
        [{ transform: 'translateY(0)', opacity: 1 }, { transform: `translateY(${-70 * d}%)`, opacity: 0 }],
        opts
      );
      anim.onfinish = () => o.remove();
    });
    next.animate(
      [{ transform: `translateY(${70 * d}%)`, opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }],
      opts
    );
  }

  // Kept as a global for compatibility with the previous markup
  window.updateQuantity = updateQuantity;
  function updateQuantity(id, change) {
    if (!(id in quantities)) return;
    const prev = quantities[id];
    const next = Math.min(MAX_QTY, Math.max(0, prev + change));
    if (next === prev) return;
    quantities[id] = next;

    const card = document.querySelector(`.box-card[data-id="${id}"]`);
    if (card) {
      rollDigit(card.querySelector('.qty'), next, change);
      card.dataset.selected = String(next > 0);
      card.querySelector('.box-count').textContent = next;
      card.querySelector('[data-step="-1"]').disabled = next === 0;
      card.querySelector('[data-step="1"]').disabled = next === MAX_QTY;
    }
    const hidden = document.querySelector(`input[name="${id}_quantity"]`);
    if (hidden) hidden.value = next;

    updateCheckoutSummary();
  }

  /* ------------------------------------------------------------------
     Summary: rows grow/shrink, total counts up
     ------------------------------------------------------------------ */
  let shownTotal = 0;
  let totalRaf = 0;
  function tweenTotal(el, to) {
    cancelAnimationFrame(totalRaf);
    const from = shownTotal;
    if (reduceMotion.matches || from === to) {
      shownTotal = to;
      el.textContent = fmt(to);
      return;
    }
    const start = performance.now();
    const dur = 420;
    const step = (now) => {
      const t = Math.min(1, (now - start) / dur);
      const e = 1 - Math.pow(1 - t, 4);
      shownTotal = Math.round(from + (to - from) * e);
      el.textContent = fmt(shownTotal);
      if (t < 1) totalRaf = requestAnimationFrame(step);
    };
    totalRaf = requestAnimationFrame(step);
  }

  function getTotal() {
    return Object.keys(quantities).reduce((sum, id) => sum + quantities[id] * prices[id], 0);
  }

  function updateCheckoutSummary() {
    const summary = document.querySelector('.summary');
    const list = summary.querySelector('.summary-items');
    const total = getTotal();
    const count = Object.values(quantities).reduce((a, b) => a + b, 0);

    BOXES.forEach((b) => {
      const q = quantities[b.id];
      let row = list.querySelector(`[data-row="${b.id}"]`);
      if (q > 0) {
        if (!row || row.dataset.state === 'exit') {
          if (row) row.remove();
          row = document.createElement('li');
          row.className = 'summary-item';
          row.dataset.row = b.id;
          row.dataset.state = 'enter';
          row.innerHTML = `<div><div class="summary-row">
              <img src="${b.img}" alt="" />
              <div><strong>${b.title} · ${b.tier}</strong><span data-q></span></div>
              <b data-sub></b>
            </div></div>`;
          // keep rows in product order
          const after = BOXES.slice(BOXES.indexOf(b) + 1)
            .map((x) => list.querySelector(`[data-row="${x.id}"]`))
            .find(Boolean);
          list.insertBefore(row, after || null);
          row.offsetHeight; // commit start state
          requestAnimationFrame(() => (row.dataset.state = 'idle'));
        }
        row.querySelector('[data-q]').textContent = `${q} × ${prices[b.id].toLocaleString('sr-RS')} RSD`;
        row.querySelector('[data-sub]').textContent = fmt(q * prices[b.id]);
      } else if (row && row.dataset.state !== 'exit') {
        row.dataset.state = 'exit';
        const done = () => row.dataset.state === 'exit' && row.remove();
        row.addEventListener('transitionend', done, { once: true });
        setTimeout(done, reduceMotion.matches ? 0 : 400);
      }
    });

    summary.dataset.hasItems = String(count > 0);
    tweenTotal(summary.querySelector('.total-amount'), total);
    if (count > 0) hideError();

    // Nav + mobile cart bar
    document.querySelectorAll('[data-cart-count]').forEach((el) => (el.textContent = count));
    const navCta = document.querySelector('.nav-cta');
    if (navCta) navCta.dataset.hasItems = String(count > 0);
    const bar = document.querySelector('.cart-bar');
    bar.querySelector('.cart-bar-total').textContent = fmt(total);
    cartHasItems = count > 0;
    syncCartBar();
  }

  let cartHasItems = false;
  let checkoutVisible = false;
  function syncCartBar() {
    const bar = document.querySelector('.cart-bar');
    const show = cartHasItems && !checkoutVisible;
    bar.dataset.visible = String(show);
    bar.setAttribute('aria-hidden', String(!show));
    bar.tabIndex = show ? 0 : -1;
  }
  function initCartBar() {
    const target = document.querySelector('.checkout');
    if (!target || !('IntersectionObserver' in window)) return;
    new IntersectionObserver((entries) => {
      checkoutVisible = entries[0].isIntersecting;
      syncCartBar();
    }, { threshold: 0.05 }).observe(target);
  }

  /* ------------------------------------------------------------------
     Dialogs (WAAPI so open/close can interrupt each other cleanly)
     ------------------------------------------------------------------ */
  function animateOpen(dialog) {
    dialog.showModal();
    if (reduceMotion.matches || !dialog.animate) return;
    const isSheet = window.matchMedia('(max-width: 640px)').matches && !dialog.classList.contains('success');
    dialog.getAnimations().forEach((a) => a.cancel());
    dialog.animate(
      isSheet
        ? [{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }]
        : [{ opacity: 0, transform: 'scale(0.96) translateY(8px)' }, { opacity: 1, transform: 'none' }],
      { duration: isSheet ? 420 : 280, easing: isSheet ? 'cubic-bezier(0.32, 0.72, 0, 1)' : EASE_OUT }
    );
  }
  function animateClose(dialog) {
    if (!dialog.open) return;
    if (reduceMotion.matches || !dialog.animate) {
      dialog.close();
      return;
    }
    const isSheet = window.matchMedia('(max-width: 640px)').matches && !dialog.classList.contains('success');
    const anim = dialog.animate(
      isSheet
        ? [{ transform: 'translateY(0)' }, { transform: 'translateY(100%)' }]
        : [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.97)' }],
      { duration: isSheet ? 260 : 160, easing: EASE_OUT, fill: 'forwards' }
    );
    anim.onfinish = () => {
      dialog.close();
      anim.cancel();
    };
  }
  function wireDialog(dialog) {
    dialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      animateClose(dialog);
    });
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog || e.target.closest('[data-close]')) animateClose(dialog);
    });
  }

  let activeBox = null;
  function openBoxDialog(id, trigger) {
    const b = BOXES.find((x) => x.id === id);
    const dialog = document.getElementById('boxDialog');
    if (!b || !dialog) return;
    activeBox = b.id;
    const img = dialog.querySelector('.sheet-media img');
    img.src = b.img;
    img.alt = `${b.title} ${b.tier}`;
    dialog.querySelector('.sheet-eyebrow').textContent = b.tier;
    dialog.querySelector('.sheet-title').textContent = b.title;
    dialog.querySelector('.sheet-meta').innerHTML = `<li>${b.people}</li><li>${b.size}</li>`;
    dialog.querySelector('.sheet-contents').textContent = b.contents;
    dialog.querySelector('.sheet-price').textContent = fmt(prices[b.id]);
    dialog._trigger = trigger;
    animateOpen(dialog);
  }

  /* ------------------------------------------------------------------
     Form helpers
     ------------------------------------------------------------------ */
  function showError(msg) {
    const el = document.querySelector('.form-error');
    el.textContent = msg;
    el.hidden = false;
    if (!reduceMotion.matches && el.animate) {
      el.animate([{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: EASE_OUT });
    }
  }
  function hideError() {
    const el = document.querySelector('.form-error');
    if (el) el.hidden = true;
  }
  function nudge(el) {
    el.classList.remove('nudge');
    el.offsetWidth;
    el.classList.add('nudge');
  }

  function validate(form) {
    let firstInvalid = null;
    form.querySelectorAll('.field input[required]').forEach((input) => {
      const field = input.closest('.field');
      const ok = input.value.trim() !== '' && input.checkValidity();
      field.dataset.invalid = String(!ok);
      if (!ok && !firstInvalid) firstInvalid = input;
    });
    return firstInvalid;
  }

  // Function to generate a professional order ID
  function generateOrderId() {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return `DC${year}${month}${day}-${random}`;
  }

  /* ------------------------------------------------------------------
     Order submit — EmailJS call and template params unchanged
     ------------------------------------------------------------------ */
  let flatpickrInstance = null;

  function initForm() {
    const orderForm = document.getElementById('orderForm');
    if (!orderForm) return;

    orderForm.querySelectorAll('.field input').forEach((input) => {
      input.addEventListener('input', () => {
        hideError();
        if (input.closest('.field').dataset.invalid === 'true' && input.value.trim()) {
          input.closest('.field').dataset.invalid = 'false';
        }
      });
    });

    orderForm.addEventListener('submit', function (e) {
      e.preventDefault();

      const submitBtn = this.querySelector('button[type="submit"]');
      if (!submitBtn || submitBtn.dataset.loading === 'true') return;

      if (getTotal() === 0) {
        showError('Izaberite bar jednu kutiju.');
        nudge(document.querySelector('.box-grid'));
        document.getElementById('kutije').scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth' });
        return;
      }
      const invalid = validate(this);
      if (invalid) {
        showError('Molimo popunite sva polja ispravno.');
        nudge(invalid.closest('.field'));
        invalid.focus({ preventScroll: false });
        return;
      }
      hideError();

      // Show loading state
      submitBtn.dataset.loading = 'true';
      submitBtn.setAttribute('aria-busy', 'true');

      // Collect form data
      const formData = new FormData(this);

      // Create order data object
      const orderData = {
        order_id: generateOrderId(),
        customer: {
          ime: formData.get('ime'),
          prezime: formData.get('prezime'),
          adresa: formData.get('adresa'),
          telefon: formData.get('telefon'),
          email: formData.get('email')
        },
        delivery: {
          datetime: formData.get('delivery_datetime')
        },
        items: {},
        total: getTotal()
      };
      BOXES.forEach((b) => {
        orderData.items[b.id] = { quantity: quantities[b.id], total: quantities[b.id] * prices[b.id] };
      });

      // Create order items array for template
      const orderItems = [];
      BOXES.forEach((b) => {
        if (orderData.items[b.id].quantity > 0) {
          orderItems.push({
            name: b.emailName,
            units: orderData.items[b.id].quantity,
            price: prices[b.id],
            image_url: b.emailImg
          });
        }
      });

      const orderTotal = orderData.total;

      // Prepare template parameters
      const templateParams = {
        order_id: orderData.order_id,
        orders: orderItems,
        cost: {
          total: orderTotal
        },
        ime_prezime: orderData.customer.ime + ' ' + orderData.customer.prezime,
        email: orderData.customer.email,
        delivery_time: orderData.delivery.datetime,
        delivery_address: orderData.customer.adresa,
        phone_number: orderData.customer.telefon
      };

      // Send email using EmailJS
      emailjs.send("service_gsq4kv5", "template_u01zony", templateParams)
        .then(() => {
          const success = document.getElementById('successDialog');
          success.querySelector('[data-order-id]').textContent = orderData.order_id;
          animateOpen(success);

          // Reset form
          orderForm.reset();
          if (flatpickrInstance) flatpickrInstance.clear();
          orderForm.querySelectorAll('.field').forEach((f) => (f.dataset.invalid = 'false'));

          // Reset quantities
          Object.keys(quantities).forEach((id) => {
            if (quantities[id] > 0) updateQuantity(id, -quantities[id]);
          });
        }, (error) => {
          console.error('Email error:', error);
          showError('Došlo je do greške prilikom slanja porudžbine. Molimo pokušajte ponovo.');
        })
        .finally(() => {
          submitBtn.dataset.loading = 'false';
          submitBtn.removeAttribute('aria-busy');
        });
    });
  }

  function initDatePicker() {
    if (typeof flatpickr === 'undefined') return;
    flatpickrInstance = flatpickr('#delivery_datetime', {
      enableTime: true,
      dateFormat: 'd.m.Y H:i',
      minDate: 'today',
      time_24hr: true,
      minuteIncrement: 30,
      locale: 'sr',
      disableMobile: true,
      onChange: (dates, str, inst) => {
        const field = inst.input.closest('.field');
        if (str) field.dataset.invalid = 'false';
      }
    });
  }

  /* ------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', () => {
    splitHeroTitle();
    renderBoxes();
    initNav();
    initReveals();
    initParallax();
    initCartBar();
    initForm();
    initDatePicker();

    const boxDialog = document.getElementById('boxDialog');
    wireDialog(boxDialog);
    wireDialog(document.getElementById('successDialog'));
    boxDialog.querySelector('.sheet-add').addEventListener('click', () => {
      if (activeBox) updateQuantity(activeBox, 1);
      animateClose(boxDialog);
    });

    updateCheckoutSummary();
  });
})();
