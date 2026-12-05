/* Amelia Passer — site interactivity */
(function () {
  'use strict';

  // Mark JS-enabled — gates the reveal-on-scroll initial-hide.
  document.body.classList.add('js');

  // -------- Mobile nav toggle --------
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('.nav');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    });
    nav.querySelectorAll('a').forEach(a =>
      a.addEventListener('click', () => {
        if (dropdownTriggers.has(a)) return;
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      })
    );
  }

  // -------- Gallery nav dropdown (mobile) --------
  const dropdownTriggers = new Set();
  document.querySelectorAll('.nav-dropdown').forEach(dropdown => {
    const trigger = dropdown.querySelector(':scope > a');
    if (!trigger) return;
    dropdownTriggers.add(trigger);
    trigger.addEventListener('click', function (e) {
      if (window.innerWidth <= 880) {
        e.preventDefault();
        e.stopPropagation();
        dropdown.classList.toggle('is-open');
      }
    });
  });

  // -------- Reveal on scroll --------
  const reveals = document.querySelectorAll('.reveal');
  if (reveals.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    reveals.forEach(el => io.observe(el));
  } else {
    reveals.forEach(el => el.classList.add('is-visible'));
  }

  // -------- Lightbox for gallery --------
  const lightbox = document.querySelector('.lightbox');
  if (lightbox) {
    const content = lightbox.querySelector('.lightbox__content');
    const caption = lightbox.querySelector('.lightbox__caption');
    const close = lightbox.querySelector('.lightbox__close');

    document.querySelectorAll('[data-lightbox]').forEach(trigger => {
      trigger.addEventListener('click', e => {
        e.preventDefault();
        // Source for the lightbox content: prefer the trigger's inner .card__media
        // (cards), otherwise use the trigger's own innerHTML (feature blocks).
        const inner = trigger.querySelector('.card__media') || trigger;
        content.innerHTML = inner.innerHTML;
        // If the trigger declares a higher-res variant, swap the cloned <img>'s
        // src to it so zooming-in shows full detail.
        const largeSrc = trigger.dataset.lightboxSrc;
        if (largeSrc) {
          const img = content.querySelector('img');
          if (img) img.src = largeSrc;
        }
        caption.textContent = trigger.dataset.caption || '';
        lightbox.classList.add('is-open');
        document.body.style.overflow = 'hidden';
      });
    });

    const closeLightbox = () => {
      lightbox.classList.remove('is-open');
      document.body.style.overflow = '';
      content.innerHTML = '';
    };
    close.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', e => {
      if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') closeLightbox();
    });
  }

  // -------- Holiday pop-up (home page) --------
  // Shown once per visitor (remembered in this browser) a few seconds after
  // load, and never after the date in the pop-up's data-ends attribute.
  const pop = document.getElementById('holiday-pop');
  if (pop) {
    const STORE_KEY = 'holidayPetPopSeen';
    const ends = new Date((pop.dataset.ends || '2000-01-01') + 'T00:00:00');
    let seen = false;
    try { seen = localStorage.getItem(STORE_KEY) === '1'; } catch (e) { /* private mode */ }

    if (!seen && new Date() < ends) {
      let lastFocus = null;
      const closeBtn = pop.querySelector('.holiday-pop__close');

      const closePop = () => {
        pop.classList.remove('is-open');
        document.body.style.overflow = '';
        document.removeEventListener('keydown', onKey);
        if (lastFocus && lastFocus.focus) lastFocus.focus();
      };
      const onKey = e => { if (e.key === 'Escape') closePop(); };

      const openPop = () => {
        // Don't interrupt someone who already has the menu or a lightbox open.
        if (document.querySelector('.nav.is-open, .lightbox.is-open')) return;
        lastFocus = document.activeElement;
        pop.hidden = false;
        requestAnimationFrame(() => pop.classList.add('is-open'));
        document.body.style.overflow = 'hidden';
        document.addEventListener('keydown', onKey);
        try { localStorage.setItem(STORE_KEY, '1'); } catch (e) { /* ignore */ }
        if (closeBtn) closeBtn.focus({ preventScroll: true });
      };

      if (closeBtn) closeBtn.addEventListener('click', closePop);
      pop.querySelectorAll('[data-pop-dismiss]').forEach(b => b.addEventListener('click', closePop));
      pop.addEventListener('click', e => { if (e.target === pop) closePop(); });
      setTimeout(openPop, 2500);
    }
  }

  // -------- Pet portrait inquiry form --------
  // The site has no server, so the form composes an email in the visitor's
  // own mail app (where they can also attach photos of their pet).
  const petForm = document.getElementById('pet-form');
  if (petForm) {
    const TO = 'ameliapasser@gmail.com';
    const count = petForm.querySelector('#pf-count');
    const choice = petForm.querySelector('#pf-arrangement');
    const estimate = petForm.querySelector('#pf-estimate');
    const detail = petForm.querySelector('#pf-estimate-detail');
    const status = petForm.querySelector('#pf-status');

    const arrangement = () => {
      const r = petForm.querySelector('input[name="arrangement"]:checked');
      return r ? r.value : 'together';
    };

    // Pricing: $300 for one pet, +$150 for each additional pet in the same
    // portrait, $500 for two separate portraits. Anything else gets a quote.
    const quote = () => {
      const n = parseInt(count.value, 10);
      choice.hidden = n < 2;
      if (n === 1) return ['$300', 'One pet, one portrait'];
      if (arrangement() === 'separate') {
        if (n === 2) return ['$500', 'Two separate portraits'];
        return ['Custom', 'Amelia will send you a quote'];
      }
      if (n >= 4) return ['From $750', 'Four or more pets in one portrait'];
      return ['$' + (300 + 150 * (n - 1)), n + ' pets together in one portrait'];
    };
    const update = () => {
      const [price, text] = quote();
      estimate.textContent = price;
      detail.textContent = text;
    };
    petForm.addEventListener('change', update);
    update();

    petForm.addEventListener('submit', e => {
      e.preventDefault();
      const val = id => (petForm.querySelector(id).value || '').trim();
      const name = petForm.querySelector('#pf-name');
      const email = petForm.querySelector('#pf-email');
      let ok = true;
      [name, email].forEach(f => {
        const bad = !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value.trim()));
        f.classList.toggle('is-invalid', bad);
        if (bad) ok = false;
      });
      if (!ok) {
        status.textContent = 'Please add your name and a valid email address.';
        (name.classList.contains('is-invalid') ? name : email).focus();
        return;
      }

      const [price, text] = quote();
      const n = count.options[count.selectedIndex].text;
      const lines = [
        'Hi Amelia,',
        '',
        "I'd love to commission a pet portrait.",
        '',
        'Name: ' + val('#pf-name'),
        'Email: ' + val('#pf-email'),
        'Number of pets: ' + n,
        parseInt(count.value, 10) > 1 ? 'Arrangement: ' + (arrangement() === 'separate' ? 'Separate portraits' : 'Together in one portrait') : null,
        'Animal(s): ' + (val('#pf-animal') || '-'),
        'Pet name(s): ' + (val('#pf-names') || '-'),
        'Needed by: ' + (val('#pf-date') || '-'),
        'Estimate from the website: ' + price + ' (' + text + ')',
        '',
        val('#pf-message') || null,
        val('#pf-message') ? '' : null,
        "I'm attaching a few photos of my pet.",
      ].filter(l => l !== null);

      const subject = 'Pet Portrait Inquiry: ' + val('#pf-name');
      window.location.href = 'mailto:' + TO +
        '?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(lines.join('\n'));
      status.textContent = 'Your email app should open with everything filled in. Attach a few photos of your pet, then hit send!';
    });
  }

  // -------- Active nav link --------
  const path = location.pathname.replace(/\/index\.html$/, '/');
  document.querySelectorAll('.nav a').forEach(a => {
    const href = a.getAttribute('href');
    if (!href) return;
    const aPath = href.replace(/\/index\.html$/, '/');
    if (
      (aPath === '/' && (path === '/' || path.endsWith('/index.html'))) ||
      (aPath !== '/' && path.endsWith(aPath))
    ) {
      a.classList.add('is-active');
    }
  });
})();
