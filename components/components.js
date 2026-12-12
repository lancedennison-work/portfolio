// components.js
// Each page passes its root-relative prefix via data-prefix on the script tag:
//   <script src="./components/components.js" data-prefix="./"></script>    (root pages)
//   <script src="../components/components.js" data-prefix="../"></script>   (projects/ pages)

(function () {
  const script = document.currentScript;
  const prefix = script ? (script.getAttribute('data-prefix') || './') : './';

  // Text size: the nav menu sets --text-scale, which multiplies --p-size.
  // Applied before the nav loads so a saved choice shows as early as possible.
  const TEXT_SCALE_KEY = 'textScale';

  const TEXT_SCALES = ['0.75', '1', '1.5', '2'];

  // Anything outside the current options (e.g. a value saved from an older set) falls back to default.
  function readTextScale() {
    let saved = null;
    try { saved = localStorage.getItem(TEXT_SCALE_KEY); } catch (e) { /* storage blocked */ }
    return TEXT_SCALES.includes(saved) ? saved : '1';
  }

  function applyTextScale(scale) {
    document.documentElement.style.setProperty('--text-scale', scale);
    document.querySelectorAll('[data-text-scale]').forEach(b => {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-text-scale') === scale));
    });
  }

  applyTextScale(readTextScale());

  function closeTextSizeMenu() {
    const toggle = document.getElementById('textSizeToggle');
    const panel  = document.getElementById('textSizeMenu');
    if (panel) panel.hidden = true;
    if (toggle) toggle.setAttribute('aria-expanded', 'false');
  }

  function initTextSize() {
    const toggle = document.getElementById('textSizeToggle');
    const panel  = document.getElementById('textSizeMenu');

    document.querySelectorAll('[data-text-scale]').forEach(b => {
      b.addEventListener('click', () => {
        const scale = b.getAttribute('data-text-scale');
        try { localStorage.setItem(TEXT_SCALE_KEY, scale); } catch (e) { /* storage blocked */ }
        applyTextScale(scale);
      });
    });
    applyTextScale(readTextScale());

    if (!toggle || !panel) return;

    function setOpen(open) {
      panel.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
    }

    toggle.addEventListener('click', () => setOpen(panel.hidden));
    document.addEventListener('click', (e) => {
      if (!panel.hidden && !panel.contains(e.target) && !toggle.contains(e.target)) setOpen(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !panel.hidden) { setOpen(false); toggle.focus(); }
    });
  }

  function resolveLinks(container) {
    container.querySelectorAll('[data-link]').forEach(a => {
      a.href = prefix + a.getAttribute('data-link');
    });
    // Mark the current page link active
    container.querySelectorAll('a[href]').forEach(a => {
      if (a.href === window.location.href) {
        a.classList.add('active');
      }
    });
  }

  function load(url, placeholderId, onDone) {
    fetch(url)
      .then(r => {
        if (!r.ok) throw new Error('Could not load ' + url);
        return r.text();
      })
      .then(html => {
        const el = document.getElementById(placeholderId);
        if (!el) return;
        const tmp = document.createElement('div');
        tmp.innerHTML = html;
        el.replaceWith(...tmp.childNodes);
        if (onDone) onDone();
      })
      .catch(console.error);
  }

  load(prefix + 'components/nav.html', 'nav-placeholder', () => {
    // Use the placeholder's next siblings, not querySelector('nav')
    // which would match the TOC <nav> on loop-factory.html
    const nav  = document.querySelector('nav.site-nav');
    const menu = document.getElementById('mobileMenu');
    if (nav)  resolveLinks(nav);
    if (menu) resolveLinks(menu);

    const btn = document.getElementById('hamburger');
    if (btn && menu) {
      // The hamburger menu covers the text size button's spot, so the nav
      // carries menu-open to hide that button (and its panel) meanwhile.
      const setMenuOpen = (open) => {
        btn.classList.toggle('open', open);
        menu.classList.toggle('open', open);
        if (nav) nav.classList.toggle('menu-open', open);
        if (open) closeTextSizeMenu();
      };
      btn.addEventListener('click', () => setMenuOpen(!menu.classList.contains('open')));
      menu.querySelectorAll('a').forEach(a => {
        a.addEventListener('click', () => setMenuOpen(false));
      });
    }

    initTextSize();

    window.dispatchEvent(new Event('componentsLoaded'));
  });

  load(prefix + 'components/footer.html', 'footer-placeholder', () => {
    const footer = document.querySelector('footer');
    if (footer) resolveLinks(footer);
  });

  // Smooth scrolling is opt-in (see html.smooth-scroll in style.css). Turn it on
  // only for the duration of an anchor jump the user explicitly clicked, so the
  // wheel, keyboard and scrollbar are never animated behind their back.
  const root = document.documentElement;
  let smoothTimer;

  function endSmoothScroll() {
    clearTimeout(smoothTimer);
    root.classList.remove('smooth-scroll');
  }

  document.addEventListener('click', (e) => {
    if (!e.isTrusted) return;
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const href = link.getAttribute('href');
    if (href.length < 2 || !document.querySelector(href)) return;
    root.classList.add('smooth-scroll');
    clearTimeout(smoothTimer);
    smoothTimer = setTimeout(endSmoothScroll, 1200);
  });

  window.addEventListener('scrollend', endSmoothScroll);

  // If the reader takes over mid-jump, hand the scroll back to them rather than
  // letting the two compose into a lurch.
  ['wheel', 'touchstart', 'keydown'].forEach(type => {
    window.addEventListener(type, (e) => {
      if (!e.isTrusted || !root.classList.contains('smooth-scroll')) return;
      endSmoothScroll();
      window.scrollTo({ top: window.scrollY, behavior: 'auto' });
    }, { passive: true });
  });
})();
