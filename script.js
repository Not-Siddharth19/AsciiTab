/* AsciiTab — theme hub
   Static, dependency-free. Everything degrades gracefully without JS. */

const THEMES = ['mocha', 'macchiato', 'frappe', 'latte'];

const LABELS = {
  mocha: 'Mocha',
  macchiato: 'Macchiato',
  frappe: 'Frapp\u00e9',
  latte: 'Latte'
};

const SWATCHES = {
  mocha: '#cba6f7',
  macchiato: '#c6a0f6',
  frappe: '#ca9ee6',
  latte: '#8839ef'
};

const REDUCED = window.matchMedia
  ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
  : false;

const GITHUB = 'https://github.com/Not-Siddharth19';

let committedTheme = 'mocha';

/* --------------------------------------------------------------------------
   Reveal on scroll + progress bar.
   Driven by scroll/resize, a rAF tick and a slow poll as a safety net, so
   content can never stay hidden if IntersectionObserver or rAF is throttled.
   -------------------------------------------------------------------------- */
function setupRevealAndProgress() {
  const targets = Array.prototype.slice.call(
    document.querySelectorAll(
      '.section-header, .theme-row, .collapsible, .collapsible-section, ' +
      '.about-hero, .privacy .container, .final-cta .container, .footer-content'
    )
  );

  const bar = document.getElementById('progress');

  targets.forEach((el) => el.setAttribute('data-reveal', ''));

  if (REDUCED) {
    targets.forEach((el) => el.classList.add('in-view'));
  } else {
    const seen = new Map();
    targets.forEach((el) => {
      const parent = el.parentElement || document.body;
      const index = seen.get(parent) || 0;
      el.style.setProperty('--d', Math.min(index * 45, 270) + 'ms');
      seen.set(parent, index + 1);
    });
  }

  let pending = REDUCED ? [] : targets.slice();

  const tick = () => {
    if (bar) {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const pct = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
      bar.style.setProperty('--p', Math.min(100, Math.max(0, pct)).toFixed(2) + '%');
    }

    if (!pending.length) return;

    const viewport = window.innerHeight || 0;
    pending = pending.filter((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < viewport - 40 && rect.bottom > 0) {
        el.classList.add('in-view');
        return false;
      }
      return true;
    });
  };

  let scheduled = false;
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      tick();
    });
  };

  tick(); // before first paint: reveal anything already on screen

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);

  /* Safety net: also runs when rAF/scroll delivery is throttled. */
  setInterval(tick, 1000);
}

/* --------------------------------------------------------------------------
   Toast
   -------------------------------------------------------------------------- */
let toastTimer = null;

function toast(message, color) {
  const el = document.getElementById('toast');
  if (!el) return;

  el.textContent = '';

  const dot = document.createElement('span');
  dot.className = 'toast-dot';
  if (color) {
    dot.style.background = color;
    dot.style.boxShadow = '0 0 8px ' + color;
  }

  const label = document.createElement('span');
  label.textContent = message;

  el.appendChild(dot);
  el.appendChild(label);
  el.classList.add('show');

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 1900);
}

/* --------------------------------------------------------------------------
   Theme
   -------------------------------------------------------------------------- */
function applyTheme(theme, persist) {
  if (THEMES.indexOf(theme) === -1) theme = 'mocha';
  if (persist === undefined) persist = true;

  document.documentElement.setAttribute('data-theme', theme);

  if (persist) {
    try {
      localStorage.setItem('asciitab-theme', theme);
    } catch (e) {}
  }

  const label = document.getElementById('themeLabel');
  if (label) label.textContent = LABELS[theme] || theme;

  const swatch = document.getElementById('themeSwatch');
  if (swatch) swatch.style.background = SWATCHES[theme] || '';

  document.querySelectorAll('.theme-option').forEach((option) => {
    const active = option.dataset.theme === theme;
    option.classList.toggle('active', active);
    option.setAttribute('aria-selected', active ? 'true' : 'false');
  });

  document.querySelectorAll('.strip-chip').forEach((chip) => {
    chip.classList.toggle('active', chip.dataset.theme === theme);
  });

  return theme;
}

function cycleTheme() {
  const next = THEMES[(THEMES.indexOf(committedTheme) + 1) % THEMES.length];
  committedTheme = applyTheme(next);
  toast('theme \u203a ' + LABELS[next].toLowerCase(), SWATCHES[next]);
  return committedTheme;
}

function initTheme() {
  let saved = 'mocha';
  try {
    saved = localStorage.getItem('asciitab-theme') || 'mocha';
  } catch (e) {}

  committedTheme = applyTheme(saved);

  /* Header dropdown */
  const picker = document.getElementById('themePicker');
  const toggle = document.getElementById('themeToggle');
  const menu = document.getElementById('themeMenu');

  if (picker && toggle && menu) {
    const setOpen = (open) => {
      menu.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    };

    toggle.addEventListener('click', (event) => {
      event.stopPropagation();
      setOpen(!menu.classList.contains('open'));
    });

    menu.querySelectorAll('.theme-option').forEach((option) => {
      option.addEventListener('click', () => {
        committedTheme = applyTheme(option.dataset.theme);
        setOpen(false);
        toast('theme \u203a ' + LABELS[committedTheme].toLowerCase(), SWATCHES[committedTheme]);
      });
    });

    document.addEventListener('click', (event) => {
      if (!picker.contains(event.target)) setOpen(false);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') setOpen(false);
    });
  }

  /* Hero strip: click to commit, hover to preview */
  document.querySelectorAll('.strip-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      committedTheme = applyTheme(chip.dataset.theme);
      toast('theme \u203a ' + LABELS[committedTheme].toLowerCase(), SWATCHES[committedTheme]);
    });

    chip.addEventListener('mouseenter', () => applyTheme(chip.dataset.theme, false));
    chip.addEventListener('mouseleave', () => applyTheme(committedTheme, false));
    chip.addEventListener('blur', () => applyTheme(committedTheme, false));
    chip.addEventListener('focus', () => applyTheme(chip.dataset.theme, false));
  });
}

/* --------------------------------------------------------------------------
   Typewriter
   -------------------------------------------------------------------------- */
function initTypewriter() {
  const target = document.getElementById('typeTarget');
  const caret = document.querySelector('.caret');
  if (!target) return;

  const full = target.textContent;

  if (REDUCED) {
    if (caret) caret.classList.add('done');
    return;
  }

  target.textContent = '';
  let i = 0;

  const tick = () => {
    i += 1;
    target.textContent = full.slice(0, i);
    if (i < full.length) {
      setTimeout(tick, 16 + Math.random() * 38);
    } else if (caret) {
      caret.classList.add('done');
    }
  };

  setTimeout(tick, 420);
}

/* --------------------------------------------------------------------------
   Cursor spotlight + ASCII parallax
   -------------------------------------------------------------------------- */
function initHeroPointer() {
  const hero = document.querySelector('.hero');
  const glow = document.querySelector('.hero-glow');
  const ascii = document.getElementById('heroAscii');
  if (!hero || !glow || REDUCED) return;

  let frame = null;
  let px = 50;
  let py = 34;
  let dx = 0;
  let dy = 0;

  const paint = () => {
    glow.style.setProperty('--mx', px.toFixed(2) + '%');
    glow.style.setProperty('--my', py.toFixed(2) + '%');
    if (ascii) {
      ascii.style.setProperty('--px', dx.toFixed(1) + 'px');
      ascii.style.setProperty('--py', dy.toFixed(1) + 'px');
    }
    frame = null;
  };

  hero.addEventListener('pointermove', (event) => {
    const rect = hero.getBoundingClientRect();
    px = ((event.clientX - rect.left) / rect.width) * 100;
    py = ((event.clientY - rect.top) / rect.height) * 100;
    dx = (px / 100 - 0.5) * 16;
    dy = (py / 100 - 0.5) * 9;
    if (!frame) frame = requestAnimationFrame(paint);
  });

  hero.addEventListener('pointerleave', () => {
    px = 50;
    py = 34;
    dx = 0;
    dy = 0;
    if (!frame) frame = requestAnimationFrame(paint);
  });
}

/* --------------------------------------------------------------------------
   Keyboard
   -------------------------------------------------------------------------- */
function isTypingTarget(node) {
  if (!node) return false;
  const tag = (node.tagName || '').toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select' ||
         node.isContentEditable === true;
}

function jumpSection(direction) {
  const sections = Array.prototype.slice.call(document.querySelectorAll('section'));
  if (!sections.length) return;

  const y = window.scrollY;
  const behavior = REDUCED ? 'auto' : 'smooth';

  if (direction > 0) {
    const next = sections.find((s) => s.offsetTop > y + 8);
    window.scrollTo({ top: next ? next.offsetTop : document.body.scrollHeight, behavior: behavior });
  } else {
    const previous = sections.slice().reverse().find((s) => s.offsetTop < y - 8);
    window.scrollTo({ top: previous ? previous.offsetTop : 0, behavior: behavior });
  }
}

function initKeyboard() {
  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (isTypingTarget(event.target)) return;

    const key = event.key;

    if (key === 't' || key === 'T') {
      event.preventDefault();
      cycleTheme();
      return;
    }

    if (key === 'g' || key === 'G') {
      event.preventDefault();
      window.open(GITHUB, '_blank', 'noopener');
      toast('github \u203a opened in a new tab');
      return;
    }

    if (key === 'ArrowDown') {
      event.preventDefault();
      jumpSection(1);
      return;
    }

    if (key === 'ArrowUp') {
      event.preventDefault();
      jumpSection(-1);
      return;
    }

    if (key === 'Home') {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' });
    }
  });
}

/* --------------------------------------------------------------------------
   Collapsibles
   -------------------------------------------------------------------------- */
function initCollapsibles() {
  const collapsibles = document.querySelectorAll('.collapsible, .collapsible-section');

  collapsibles.forEach((collapsible) => {
    const header = collapsible.querySelector('.collapsible-header');
    if (!header) return;

    header.setAttribute('aria-expanded', collapsible.classList.contains('open') ? 'true' : 'false');

    header.addEventListener('click', () => {
      const willOpen = !collapsible.classList.contains('open');

      collapsibles.forEach((other) => {
        other.classList.remove('open');
        const otherHeader = other.querySelector('.collapsible-header');
        if (otherHeader) otherHeader.setAttribute('aria-expanded', 'false');
      });

      collapsible.classList.toggle('open', willOpen);
      header.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });
  });
}

/* -------------------------------------------------------------------------- */

setupRevealAndProgress();
initTheme();
initTypewriter();
initHeroPointer();
initKeyboard();
initCollapsibles();
