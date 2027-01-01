document.documentElement.classList.add('js');

const root = document.documentElement;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

// ───────── Theme toggle (remembers your choice & syncs theme-color) ─────────
function syncThemeColor() {
  const isDark = root.dataset.theme
    ? root.dataset.theme === 'dark'
    : matchMedia('(prefers-color-scheme: dark)').matches;
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.appendChild(meta);
  }
  meta.content = isDark ? '#000000' : '#f5f5f7';
}
syncThemeColor();

document.getElementById('themeToggle')?.addEventListener('click', () => {
  const isDark = root.dataset.theme
    ? root.dataset.theme === 'dark'
    : matchMedia('(prefers-color-scheme: dark)').matches;
  const next = isDark ? 'light' : 'dark';
  root.dataset.theme = next;
  try { localStorage.setItem('theme', next); } catch (e) {}
  syncThemeColor();
  window.dispatchEvent(new Event('themechange'));
});

// ───────── Fade sections in as they scroll into view ─────────
const revealEls = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  revealEls.forEach((el) => io.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add('in'));
}

// ───────── Highlight the nav link for the section on screen ─────────
const navLinks = [...document.querySelectorAll('.nav__links a')];
const sections = navLinks.map((a) => { const h = a.getAttribute('href'); return h.startsWith('#') ? document.querySelector(h) : null; });
const spy = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
  });
}, { rootMargin: '-45% 0px -50% 0px' });
sections.forEach((s) => s && spy.observe(s));

// ───────── Mobile menu ─────────
const nav = document.querySelector('.nav');
const menuBtn = document.getElementById('menuToggle');
function setMenu(open) {
  if (!nav || !menuBtn) return;
  nav.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
menuBtn?.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
navLinks.forEach((a) => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
document.addEventListener('click', (e) => { if (nav && !nav.contains(e.target)) setMenu(false); });
matchMedia('(min-width: 860px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

// ───────── Scroll progress bar ─────────
const progress = document.querySelector('.progress');
let ticking = false;
function updateProgress() {
  const max = document.documentElement.scrollHeight - innerHeight;
  if (progress) progress.style.setProperty('--p', max > 0 ? scrollY / max : 0);
  ticking = false;
}
addEventListener('scroll', () => {
  if (!ticking) { requestAnimationFrame(updateProgress); ticking = true; }
}, { passive: true });
updateProgress();

// ───────── Copy email button ─────────
const copyBtn = document.getElementById('copyEmail');
copyBtn?.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(copyBtn.dataset.email);
    copyBtn.textContent = 'Copied ✓';
  } catch (e) {
    copyBtn.textContent = copyBtn.dataset.email;
  }
  setTimeout(() => (copyBtn.textContent = 'Copy email'), 2000);
});

const yearEl = document.getElementById('year'); if (yearEl) yearEl.textContent = new Date().getFullYear();

// ───────── Typed "focused on …" line ─────────
(function typed() {
  const el = document.querySelector('.typed');
  if (!el) return;
  const words = el.dataset.words.split('|');
  let w = 0;
  if (reduceMotion) {
    setInterval(() => { w = (w + 1) % words.length; el.textContent = words[w]; }, 2600);
    return;
  }
  let i = words[0].length, deleting = true;
  function step() {
    const word = words[w];
    el.textContent = word.slice(0, i);
    if (!deleting && i === word.length) { deleting = true; return setTimeout(step, 1800); }
    if (deleting && i === 0) { deleting = false; w = (w + 1) % words.length; return setTimeout(step, 300); }
    i += deleting ? -1 : 1;
    setTimeout(step, deleting ? 35 : 70);
  }
  setTimeout(step, 2200);
})();

// ───────── Count-up numbers in the stats strip ─────────
(function countUp() {
  const nums = document.querySelectorAll('[data-count]');
  if (reduceMotion || !nums.length) return;
  const run = (el) => {
    const target = +el.dataset.count, start = performance.now(), dur = 1100;
    const frame = (t) => {
      const p = Math.min((t - start) / dur, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(frame);
    };
    el.textContent = '0';
    requestAnimationFrame(frame);
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } });
  }, { threshold: 0.6 });
  nums.forEach((n) => io.observe(n));
})();

// ───────── Demo videos: hover preview + popup player ─────────
(function demoVideos() {
  const modal = document.getElementById('videoModal');
  if (!modal || !modal.showModal) return;
  const player = modal.querySelector('video');
  const caption = modal.querySelector('.video-modal__caption');

  function open(src, text, captions) {
    player.querySelectorAll('track').forEach((t) => t.remove());
    if (captions) {
      const track = document.createElement('track');
      Object.assign(track, { kind: 'captions', srclang: 'en', label: 'English', src: captions, default: true });
      player.appendChild(track);
    }
    player.src = src;
    caption.textContent = text || '';
    modal.showModal();
    player.play().catch(() => {});
  }
  function close() { player.pause(); modal.close(); }

  document.querySelectorAll('[data-video]').forEach((el) => {
    el.addEventListener('click', () => open(el.dataset.video, el.dataset.caption, el.dataset.captions));
  });
  modal.querySelector('.video-modal__close').addEventListener('click', close);
  modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
  modal.addEventListener('close', () => player.pause());

  // Muted preview on hover (mouse devices only)
  if (finePointer && !reduceMotion) {
    document.querySelectorAll('.project__media--video').forEach((box) => {
      const v = box.querySelector('video');
      box.addEventListener('pointerenter', () => {
        box.classList.add('previewing');
        // Start the silent preview at the result (0:19.5), skipping the loading spinner
        const jump = () => { v.currentTime = parseFloat(box.dataset.previewStart || '19.5'); };
        if (v.readyState >= 1) jump(); else v.addEventListener('loadedmetadata', jump, { once: true });
        v.play().catch(() => {});
      });
      // Go back to the poster frame so the card never rests on the loading spinner
      box.addEventListener('pointerleave', () => { box.classList.remove('previewing'); v.pause(); v.load(); });
    });
  }
})();

// ───────── Certificate image popup ─────────
(function certImages() {
  const modal = document.getElementById('imageModal');
  if (!modal || !modal.showModal) return;
  const img = modal.querySelector('img');
  const caption = modal.querySelector('.video-modal__caption');
  document.querySelectorAll('[data-image]').forEach((btn) => {
    btn.addEventListener('click', () => {
      img.src = btn.dataset.image;
      img.alt = btn.dataset.caption || '';
      caption.textContent = btn.dataset.caption || '';
      modal.showModal();
    });
  });
  modal.querySelector('.video-modal__close').addEventListener('click', () => modal.close());
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.close(); });
})();

// ───────── Pipeline nodes: tap/click toggle (works on iOS Safari) ─────────
(function pipelineTips() {
  const nodes = [...document.querySelectorAll('.pipeline .node')];
  if (!nodes.length) return;
  const closeAll = (except) => {
    nodes.forEach((n) => {
      const open = n === except && !n.classList.contains('is-open');
      n.classList.toggle('is-open', open);
      n.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  };
  nodes.forEach((n) => {
    n.setAttribute('aria-expanded', 'false');
    n.addEventListener('click', (e) => {
      e.stopPropagation();
      closeAll(n);
    });
  });
  document.addEventListener('click', () => {
    nodes.forEach((n) => {
      n.classList.remove('is-open');
      n.setAttribute('aria-expanded', 'false');
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      nodes.forEach((n) => {
        n.classList.remove('is-open');
        n.setAttribute('aria-expanded', 'false');
      });
    }
  });
})();

// ───────── Live clips: play only while on screen (static poster if reduced motion) ─────────
(function liveClips() {
  const clips = document.querySelectorAll('video.clip');
  if (!clips.length) return;
  if (reduceMotion || !('IntersectionObserver' in window)) {
    clips.forEach((v) => { v.controls = true; });
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach(({ target: v, isIntersecting }) => {
      if (isIntersecting) { v.preload = 'auto'; v.play().catch(() => {}); } else { v.pause(); }
    });
  }, { threshold: 0.35 });
  clips.forEach((v) => io.observe(v));
})();
