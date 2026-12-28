// Small enhancements for the portfolio page.
// The layout and styling live in index.html and src/styles.css.

// Pause the floating animations while the tab is hidden (saves battery).
document.addEventListener('visibilitychange', () => {
  document.documentElement.style.setProperty(
    '--anim-state',
    document.hidden ? 'paused' : 'running',
  );
});

// Keep the footer year current.
const yearEl = document.querySelector('[data-year]');
if (yearEl) yearEl.textContent = String(new Date().getFullYear());

// ---------- Entrance & scroll animations ----------
// Classes are added here (not in the HTML) so the page still shows fully
// without JS, and nothing moves for visitors who prefer reduced motion.
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!reduceMotion && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('js-anim');

  const mark = (el, cls, delay = 0) => {
    if (!el || el.classList.contains('rv') || el.classList.contains('pop')) return;
    el.classList.add(cls);
    el.style.setProperty('--d', `${delay}s`);
  };

  // Hero: text lines rise one after another, sticky notes pop in around them.
  const h1 = document.querySelector('h1');
  const heroText = h1?.parentElement;
  if (heroText) {
    let i = 0;
    for (const child of heroText.children) {
      if (child === h1) {
        for (const line of h1.children) mark(line, 'rv', 0.15 + i++ * 0.12);
      } else {
        mark(child, 'rv', 0.15 + i++ * 0.12);
      }
    }
  }
  document.querySelectorAll('.oc').forEach((note, n) => mark(note, 'pop', 0.5 + n * 0.1));

  // Sections below the hero.
  document.querySelectorAll('main h2, section h2').forEach((el) => mark(el, 'rv'));
  document.querySelectorAll('.card').forEach((el, n) => mark(el, 'rv', (n % 2) * 0.12));
  document.querySelectorAll('.proc > *').forEach((el, n) => mark(el, 'rv', n * 0.1));
  document.querySelectorAll('.img-slot').forEach((el, n) => mark(el, 'rv', (n % 3) * 0.1));
  document.querySelectorAll('.quote').forEach((el, n) => mark(el, 'rv', n * 0.12));
  document.querySelectorAll('section[aria-label="Domains"] > div, .ab > div:last-child, .ct')
    .forEach((el) => mark(el, 'rv'));

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      }
    },
    { threshold: 0.15, rootMargin: '0px 0px -40px 0px' },
  );
  document.querySelectorAll('.rv, .pop').forEach((el) => io.observe(el));
}

// ---------- Interactive motion (round 2) ----------
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

if (!reduceMotion) {
  // Scroll progress bar along the top.
  const bar = document.createElement('div');
  bar.className = 'progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.append(bar);
  let ticking = false;
  const updateBar = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    ticking = false;
  };
  addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateBar);
      }
    },
    { passive: true },
  );
  updateBar();

  // "Prashamsha" rises letter by letter.
  const h1 = document.querySelector('h1');
  const nameLine = h1?.querySelector('.name');
  if (nameLine) {
    const word = nameLine.textContent.trim();
    const greeting = h1.firstElementChild.textContent.replace(/\s+/g, ' ').trim();
    h1.setAttribute('aria-label', `${greeting} ${word}`);
    // The letters animate on their own, so the wrapper doesn't need the fade-up.
    h1.querySelector('.name-frame')?.classList.remove('rv');
    nameLine.classList.remove('rv');
    nameLine.classList.add('split');
    nameLine.setAttribute('aria-hidden', 'true');
    nameLine.textContent = '';
    [...word].forEach((ch, i) => {
      const s = document.createElement('span');
      s.textContent = ch;
      s.style.setProperty('--d', `${0.35 + i * 0.055}s`);
      nameLine.append(s);
    });
  }
}

if (!reduceMotion && finePointer) {
  const lerp = (a, b, t) => a + (b - a) * t;

  // Hero sticky notes drift with the cursor, each at its own depth.
  const stage = document.querySelector('.stage');
  const notes = [...document.querySelectorAll('.oc')].map((el, i) => ({
    el,
    base: el.style.transform || '',
    depth: [18, -26, 34, -14, 24, -30][i % 6],
    x: 0,
    y: 0,
  }));
  if (stage && notes.length) {
    let tx = 0;
    let ty = 0;
    let running = false;
    const tick = () => {
      let moving = false;
      for (const n of notes) {
        n.x = lerp(n.x, tx * n.depth, 0.08);
        n.y = lerp(n.y, ty * n.depth, 0.08);
        if (Math.abs(n.x - tx * n.depth) > 0.05 || Math.abs(n.y - ty * n.depth) > 0.05) moving = true;
        n.el.style.transform = `translate3d(${n.x.toFixed(2)}px, ${n.y.toFixed(2)}px, 0) ${n.base}`;
      }
      running = moving;
      if (moving) requestAnimationFrame(tick);
    };
    const kick = () => {
      if (!running) {
        running = true;
        requestAnimationFrame(tick);
      }
    };
    stage.addEventListener('pointermove', (e) => {
      const r = stage.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width - 0.5;
      ty = (e.clientY - r.top) / r.height - 0.5;
      kick();
    });
    stage.addEventListener('pointerleave', () => {
      tx = 0;
      ty = 0;
      kick();
    });
  }

  // Work cards tilt toward the cursor with a moving glare.
  document.querySelectorAll('.card').forEach((card) => {
    card.classList.add('tilt');
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      card.style.transition = 'transform 0.12s ease-out, box-shadow 0.3s ease';
      card.style.transform = `perspective(900px) rotateX(${(0.5 - py) * 8}deg) rotateY(${(px - 0.5) * 10}deg) translateY(-6px)`;
      card.style.setProperty('--mx', `${px * 100}%`);
      card.style.setProperty('--my', `${py * 100}%`);
    });
    card.addEventListener('pointerleave', () => {
      card.style.transition = 'transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 0.3s ease';
      card.style.transform = '';
    });
  });
}

// ---------- Stats count up when they scroll into view (round 3) ----------
if (!reduceMotion && 'IntersectionObserver' in window) {
  const counters = [...document.querySelectorAll('#about dt')].filter((dt) =>
    /^\d+(\.\d+)?\D*$/.test(dt.textContent.trim()),
  );
  const countIo = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        countIo.unobserve(e.target);
        const dt = e.target;
        const [, num, suffix] = dt.textContent.trim().match(/^(\d+(?:\.\d+)?)(\D*)$/);
        const target = parseFloat(num);
        const decimals = (num.split('.')[1] || '').length;
        let start; // set on the first frame
        const dur = 1400;
        const step = (now) => {
          start ??= now;
          const t = Math.min((now - start) / dur, 1);
          const eased = 1 - Math.pow(1 - t, 3);
          dt.textContent = (target * eased).toFixed(decimals) + suffix;
          if (t < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }
    },
    { threshold: 0.6 },
  );
  counters.forEach((dt) => countIo.observe(dt));
}

// ---------- Header state & active menu link (round 4) ----------
const header = document.querySelector('header');
if (header) {
  const setScrolled = () => header.classList.toggle('scrolled', scrollY > 24);
  addEventListener('scroll', setScrolled, { passive: true });
  setScrolled();
}

if ('IntersectionObserver' in window) {
  const links = new Map(
    [...document.querySelectorAll('nav[aria-label="Main"] a[href^="#"]')].map((a) => [
      a.getAttribute('href').slice(1),
      a,
    ]),
  );
  const navIo = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        links.forEach((a, id) => {
          const on = id === e.target.id;
          a.classList.toggle('active', on);
          if (on) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      }
    },
    // A section counts as "current" when it crosses the middle of the screen.
    { rootMargin: '-45% 0px -50% 0px' },
  );
  ['top', ...links.keys()].forEach((id) => {
    const el = document.getElementById(id);
    if (el) navIo.observe(el);
  });
}

// ---------- Hero extras (round 5) ----------
// Live "W × H" badge under the name's selection frame, like a design tool.
const nameEl = document.querySelector('.name-frame .name');
const sel = document.querySelector('.name-frame .sel');
if (nameEl && sel) {
  const size = document.createElement('span');
  size.className = 'sel-size';
  sel.append(size);
  const update = () => {
    size.textContent = `${sel.offsetWidth} × ${sel.offsetHeight}`;
  };
  update();
  addEventListener('resize', update);
  document.fonts?.ready.then(update);
}

// Rotating word in the tagline.
const rotator = document.querySelector('.rotator');
if (rotator && !reduceMotion) {
  const words = [...rotator.children];
  let idx = 0;
  setInterval(() => {
    if (document.hidden) return;
    const current = words[idx];
    idx = (idx + 1) % words.length;
    const next = words[idx];
    current.classList.remove('is-active');
    current.classList.add('is-out');
    next.classList.remove('is-out');
    next.classList.add('is-active');
    // Reset the outgoing word below the line once it has faded.
    setTimeout(() => current.classList.remove('is-out'), 600);
  }, 2400);
}

// Size the rotating word's box to the visible word so there's no gap after it.
{
  const rot = document.querySelector('.rotator');
  if (rot) {
    const fit = () => {
      const active = rot.querySelector('.is-active');
      if (!active) return;
      if (!rot.dataset.sized) {
        // First sizing is instant, so it doesn't animate down from the widest word.
        rot.style.transition = 'none';
        rot.style.width = `${active.offsetWidth}px`;
        void rot.offsetWidth;
        rot.style.transition = '';
        rot.dataset.sized = '1';
      } else {
        rot.style.width = `${active.offsetWidth}px`;
      }
    };
    fit();
    document.fonts?.ready.then(fit);
    new MutationObserver(fit).observe(rot, { subtree: true, attributeFilter: ['class'] });
    // Re-measure when the web font swaps in and changes the word's width.
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(fit);
      [...rot.children].forEach((w) => ro.observe(w));
    }
  }
}

// ---------- Contact: live local time (round 6) ----------
const timeEl = document.querySelector('[data-localtime]');
if (timeEl) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kathmandu',
    hour: 'numeric',
    minute: '2-digit',
  });
  const tick = () => {
    timeEl.textContent = fmt.format(new Date());
  };
  tick();
  setInterval(tick, 30000);
}

// ---------- Dark mode toggle (round 7) ----------
// The initial theme is set by a tiny script in <head> (saved choice, else system setting).
{
  const root = document.documentElement;
  const btn = document.querySelector('.theme-toggle');
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  const sync = () => {
    const dark = root.dataset.theme === 'dark';
    btn?.setAttribute('aria-pressed', String(dark));
    btn?.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    metaTheme?.setAttribute('content', dark ? '#121118' : '#f7f4ef');
  };
  const apply = (theme, animate) => {
    if (animate && !reduceMotion) {
      root.classList.add('theme-anim');
      setTimeout(() => root.classList.remove('theme-anim'), 450);
    }
    root.dataset.theme = theme;
    sync();
  };
  if (!root.dataset.theme) root.dataset.theme = 'light';
  sync();
  btn?.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem('theme', next);
    } catch {}
    apply(next, true);
  });
  // Follow the system setting live, unless the visitor has picked a theme.
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    let saved = null;
    try {
      saved = localStorage.getItem('theme');
    } catch {}
    if (!saved) apply(e.matches ? 'dark' : 'light', true);
  });
}

// ---------- Contact form ----------
// Sends in the background, so visitors stay on the page and see the result there.
const contactForm = document.querySelector('.ct-form');
contactForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const button = contactForm.querySelector('button');
  const result = contactForm.querySelector('.ct-result');
  if (button.disabled) return;
  const data = new FormData(contactForm);
  // The visitor's name in the subject keeps each email distinct in the inbox.
  data.set('subject', `Portfolio message from ${data.get('name').trim()}`);
  const show = (text, isError) => {
    result.textContent = text;
    result.classList.toggle('is-error', isError);
  };
  button.disabled = true;
  button.textContent = 'Sending…';
  show('', false);
  try {
    const res = await fetch(contactForm.action, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: data,
    });
    const reply = await res.json();
    if (!res.ok || !reply.success) throw new Error(reply.message);
    contactForm.reset();
    show("Thanks! Your message was sent. I'll get back to you soon.", false);
  } catch {
    // The visitor's text stays in the form so they can try again.
    show("Sorry, that didn't send. Please try again in a moment.", true);
  } finally {
    button.disabled = false;
    button.textContent = 'Send message';
  }
});
