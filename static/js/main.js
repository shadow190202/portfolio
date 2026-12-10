// ==========================================================================
// Portfolio JavaScript Interactions & Scroll Animations
// ==========================================================================

document.addEventListener('DOMContentLoaded', () => {
  initCurtainTransitions();
  initPreloader();
  initMobileMenu();
  initRadialMenu();
  initCustomCursor();
  initContactForm();
  initScrollSpy();
  initCardAmbientGlow();
  initScrollReveal();
});

/**
 * Multilingual Preloader Curtain & Language Transition Animation
 */
function initPreloader() {
  const curtain = document.getElementById('preloader-curtain');
  if (!curtain) {
    document.body.classList.remove('overflow-hidden');
    return;
  }

  // If arriving from an internal route via Motion Curtains, skip welcome preloader cleanly
  if (document.documentElement.classList.contains('motion-curtain-arriving') || window.__motionCurtainHandled) {
    curtain.style.display = 'none';
    document.body.classList.remove('overflow-hidden');
    return;
  }

  const content = document.getElementById('preloader-content');
  const wordEl = document.getElementById('preloader-word');
  const langEl = document.getElementById('preloader-lang-indicator');
  const progressBar = document.getElementById('preloader-progress-bar');
  const skipBtn = document.getElementById('preloader-skip');

  // Multilingual greeting iterations
  const greetings = [
    { text: 'Welcome', lang: 'English' },
    { text: 'नमस्ते', lang: 'Hindi' },
    { text: 'Bienvenue', lang: 'French' },
    { text: 'ようこそ', lang: 'Japanese' },
    { text: 'Bienvenido', lang: 'Spanish' },
    { text: 'Willkommen', lang: 'German' },
    { text: 'Benvenuto', lang: 'Italian' },
    { text: 'Welcome', lang: 'English' }
  ];

  let currentIndex = 0;
  let isDismissed = false;
  let timer = null;

  function dismissCurtain() {
    if (isDismissed) return;
    isDismissed = true;
    if (timer) clearTimeout(timer);

    if (progressBar) progressBar.style.width = '100%';
    if (content) content.classList.add('fade-out');

    setTimeout(() => {
      curtain.classList.add('curtain-lift');
      document.body.classList.remove('overflow-hidden');

      setTimeout(() => {
        curtain.style.display = 'none';
      }, 850);
    }, 180);
  }

  // Interactive skip listeners
  curtain.addEventListener('click', dismissCurtain);
  if (skipBtn) skipBtn.addEventListener('click', dismissCurtain);
  window.addEventListener('keydown', () => {
    if (!isDismissed) dismissCurtain();
  }, { once: true });

  // Reduced motion preference support
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    dismissCurtain();
    return;
  }

  // Safety fallback
  const safetyTimeout = setTimeout(() => {
    dismissCurtain();
  }, 3800);

  function cycleNextGreeting() {
    if (isDismissed) return;

    currentIndex++;
    if (currentIndex >= greetings.length) {
      clearTimeout(safetyTimeout);
      dismissCurtain();
      return;
    }

    const next = greetings[currentIndex];
    const progress = Math.min(100, Math.round(((currentIndex + 1) / greetings.length) * 100));
    if (progressBar) progressBar.style.width = `${progress}%`;

    if (wordEl) {
      wordEl.classList.add('word-exit');

      setTimeout(() => {
        if (isDismissed) return;
        wordEl.textContent = next.text;
        if (langEl) langEl.textContent = next.lang;

        wordEl.classList.remove('word-exit');
        wordEl.classList.add('word-enter');
        void wordEl.offsetWidth; // Force CSS reflow
        wordEl.classList.remove('word-enter');
      }, 90);
    }

    timer = setTimeout(cycleNextGreeting, 270);
  }

  // Initialize progress and start sequence
  if (progressBar) progressBar.style.width = `${Math.round((1 / greetings.length) * 100)}%`;
  timer = setTimeout(cycleNextGreeting, 320);
}

/**
 * Scroll-Driven Reveal Animations
 */
function initScrollReveal() {
  const elements = document.querySelectorAll('.reveal-on-scroll');
  if (!elements.length) return;

  // Respect user preference for reduced motion
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    elements.forEach(el => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    },
    {
      root: null,
      rootMargin: '0px 0px -40px 0px',
      threshold: 0.1,
    }
  );

  elements.forEach(el => {
    // If element is already in initial viewport, reveal immediately
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight) {
      el.classList.add('is-visible');
    } else {
      observer.observe(el);
    }
  });
}

/**
 * Mobile Drawer Menu Toggle
 */
function initMobileMenu() {
  const menuBtn = document.getElementById('mobile-menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  const menuLinks = document.querySelectorAll('.mobile-nav-link');

  if (!menuBtn || !mobileMenu) return;

  menuBtn.addEventListener('click', () => {
    const isExpanded = menuBtn.getAttribute('aria-expanded') === 'true';
    menuBtn.setAttribute('aria-expanded', !isExpanded);
    mobileMenu.classList.toggle('hidden');
  });

  menuLinks.forEach((link) => {
    link.addEventListener('click', () => {
      mobileMenu.classList.add('hidden');
      menuBtn.setAttribute('aria-expanded', 'false');
    });
  });
}

/**
 * Contact Form Submission with AJAX & Feedback
 */
function initContactForm() {
  const form = document.getElementById('contact-form');
  const alertContainer = document.getElementById('contact-alert');
  const submitBtn = document.getElementById('contact-submit-btn');

  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const originalBtnText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = `
      <svg class="animate-spin -ml-1 mr-2 h-4 w-4 text-black inline-block" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
      Sending Message...
    `;

    // Clear previous alerts
    if (alertContainer) {
      alertContainer.innerHTML = '';
      alertContainer.classList.add('hidden');
    }

    try {
      const formData = new FormData(form);
      const response = await fetch('/api/contact', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (response.ok && data.success) {
        form.reset();
        showAlert(
          alertContainer,
          'success',
          data.message || 'Thank you! Your message has been sent successfully.'
        );
      } else {
        showAlert(
          alertContainer,
          'error',
          data.error || 'Failed to send message. Please verify your fields and try again.'
        );
      }
    } catch (err) {
      console.error('Contact submit error:', err);
      showAlert(
        alertContainer,
        'error',
        'A network error occurred. Please try again or reach out directly via email.'
      );
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnText;
    }
  });
}

function showAlert(container, type, message) {
  if (!container) return;

  const isSuccess = type === 'success';
  const bgColor = isSuccess ? 'bg-slate-900' : 'bg-red-950/80';
  const borderColor = isSuccess ? 'border-white/20' : 'border-red-500/40';
  const textColor = isSuccess ? 'text-slate-100' : 'text-red-300';
  const icon = isSuccess
    ? `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />`
    : `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />`;

  container.className = `p-4 mb-6 rounded-xl border ${bgColor} ${borderColor} ${textColor} text-sm flex items-start gap-3 transition-all duration-300`;
  container.innerHTML = `
    <svg class="w-5 h-5 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      ${icon}
    </svg>
    <div>${message}</div>
  `;
  container.classList.remove('hidden');

  container.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/**
 * ScrollSpy for Active Navigation Link Highlighting
 */
function initScrollSpy() {
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.desktop-nav-link');

  if (!sections.length || !navLinks.length) return;

  window.addEventListener('scroll', () => {
    let current = '';
    const scrollPosition = window.pageYOffset + 140;

    sections.forEach((section) => {
      const sectionTop = section.offsetTop;
      const sectionHeight = section.clientHeight;
      if (scrollPosition >= sectionTop && scrollPosition < sectionTop + sectionHeight) {
        current = section.getAttribute('id');
      }
    });

    navLinks.forEach((link) => {
      const href = link.getAttribute('href');
      if (href && href.includes(`#${current}`) && current !== '') {
        link.classList.add('text-white', 'font-semibold');
        link.classList.remove('text-slate-400');
      } else if (href && href.startsWith('/#')) {
        link.classList.remove('text-white', 'font-semibold');
        link.classList.add('text-slate-400');
      }
    });
  });
}

/**
 * Subtle Ambient Mouse Spotlight on Interactive Panels
 */
function initCardAmbientGlow() {
  const cards = document.querySelectorAll('.card-interactive');

  cards.forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      card.style.setProperty('--mouse-x', `${x}px`);
      card.style.setProperty('--mouse-y', `${y}px`);
    });
  });
}

/**
 * Motion-Style Radial Quick Navigation Menu
 */
function initRadialMenu() {
  const fab = document.getElementById('radial-nav-fab');
  const overlay = document.getElementById('radial-nav-overlay');
  const backdrop = document.getElementById('radial-nav-backdrop');
  const centerClose = document.getElementById('radial-nav-center-close');
  const items = document.querySelectorAll('[data-radial-item]');
  const readoutTitle = document.getElementById('radial-readout-title');
  const readoutSub = document.getElementById('radial-readout-sub');

  if (!fab || !overlay || !items.length) return;

  let isOpen = false;
  let closeTimer = null;

  function layoutSatellites() {
    const radius = window.innerWidth <= 480 ? 87 : 102;
    items.forEach((item) => {
      const angleDeg = parseFloat(item.dataset.angle || '0');
      const idx = parseInt(item.dataset.index || '0', 10);
      const rad = (angleDeg * Math.PI) / 180;
      const rx = Math.cos(rad) * radius;
      const ry = Math.sin(rad) * radius;

      item.style.setProperty('--rx', `${rx.toFixed(1)}px`);
      item.style.setProperty('--ry', `${ry.toFixed(1)}px`);
      item.style.setProperty('--delay', `${idx * 40}ms`);
    });
  }

  function highlightCurrentRoute() {
    const path = window.location.pathname;
    const hash = window.location.hash;
    items.forEach((item) => {
      const href = item.getAttribute('href') || '';
      const isMatch =
        (path === '/projects' && href === '/projects') ||
        (path === '/' && hash && href === `/${hash}`) ||
        (path === '/' && !hash && href === '/#hero');
      item.classList.toggle('is-active', Boolean(isMatch));
    });
  }

  function openMenu() {
    if (isOpen) return;
    if (closeTimer) clearTimeout(closeTimer);
    isOpen = true;
    layoutSatellites();
    highlightCurrentRoute();

    overlay.classList.remove('hidden', 'is-closing');
    fab.classList.add('is-open');
    fab.setAttribute('aria-expanded', 'true');

    requestAnimationFrame(() => {
      overlay.classList.add('is-visible');
    });
  }

  function closeMenu() {
    if (!isOpen) return;
    isOpen = false;
    fab.classList.remove('is-open');
    fab.setAttribute('aria-expanded', 'false');
    overlay.classList.remove('is-visible');
    overlay.classList.add('is-closing');

    closeTimer = setTimeout(() => {
      overlay.classList.add('hidden');
      overlay.classList.remove('is-closing');
    }, 200);
  }

  function toggleMenu() {
    if (isOpen) closeMenu();
    else openMenu();
  }

  fab.addEventListener('click', toggleMenu);
  if (centerClose) centerClose.addEventListener('click', closeMenu);
  if (backdrop) backdrop.addEventListener('click', closeMenu);

  items.forEach((item) => {
    item.addEventListener('mouseenter', () => {
      if (readoutTitle) readoutTitle.textContent = item.dataset.label || '';
      if (readoutSub) readoutSub.textContent = item.dataset.desc || '';
    });
    item.addEventListener('focus', () => {
      if (readoutTitle) readoutTitle.textContent = item.dataset.label || '';
      if (readoutSub) readoutSub.textContent = item.dataset.desc || '';
    });
    item.addEventListener('mouseleave', () => {
      if (readoutTitle) readoutTitle.textContent = 'Radial Navigation';
      if (readoutSub) readoutSub.textContent = 'Press M to toggle · Esc to close';
    });
    item.addEventListener('click', (e) => {
      closeMenu();
      const href = item.getAttribute('href') || '';
      if (
        window.MotionCurtains &&
        href.startsWith('/#') &&
        window.location.pathname === '/'
      ) {
        const targetId = href.slice(2);
        const targetEl = document.getElementById(targetId);
        if (targetEl) {
          e.preventDefault();
          window.MotionCurtains.curtains(
            () => {
              targetEl.scrollIntoView({ behavior: 'auto' });
              try {
                history.replaceState(null, '', `/#${targetId}`);
              } catch (err) {}
            },
            {
              effect: window.MotionCurtains.blinds({ direction: 'row', size: 84 }),
              transition: [{ duration: 0.22 }, { duration: 0.30 }],
            }
          );
        }
      }
    });
  });

  window.addEventListener('resize', () => {
    if (isOpen) layoutSatellites();
  });

  window.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) || '';
    const isTyping = ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || (e.target && e.target.isContentEditable);

    if (e.key === 'Escape' && isOpen) {
      closeMenu();
      return;
    }

    if (!isTyping && (e.key === 'm' || e.key === 'M') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      toggleMenu();
    }
  });
}

/**
 * Motion-Style Custom Content Cursor
 * Morphs smoothly from a compact dot into a labeled pill on [data-cursor] targets.
 */
function initCustomCursor() {
  const cursor = document.getElementById('custom-cursor');
  const content = document.getElementById('custom-cursor-content');
  if (!cursor || !content) return;

  const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!isFinePointer || prefersReducedMotion) return;

  let targetX = -100;
  let targetY = -100;
  let currentX = -100;
  let currentY = -100;
  let currentScale = 1;
  let targetScale = 1;
  let hasMoved = false;
  let rafId = null;
  let lastTs = performance.now();
  let activeLabel = '';

  function tick(now) {
    const dt = Math.min(32, now - lastTs) / 16.667;
    lastTs = now;

    const ease = 1 - Math.pow(1 - 0.28, dt);
    currentX += (targetX - currentX) * ease;
    currentY += (targetY - currentY) * ease;
    currentScale += (targetScale - currentScale) * ease;

    cursor.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0) translate(-50%, -50%) scale(${currentScale.toFixed(3)})`;

    if (
      Math.abs(targetX - currentX) > 0.1 ||
      Math.abs(targetY - currentY) > 0.1 ||
      Math.abs(targetScale - currentScale) > 0.005
    ) {
      rafId = requestAnimationFrame(tick);
    } else {
      currentX = targetX;
      currentY = targetY;
      currentScale = targetScale;
      cursor.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0) translate(-50%, -50%) scale(${currentScale.toFixed(3)})`;
      rafId = null;
    }
  }

  function scheduleTick() {
    if (!rafId) {
      lastTs = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  }

  function setDotState() {
    activeLabel = '';
    cursor.classList.remove('is-pill', 'is-hover', 'is-accent', 'is-dark');
    cursor.style.width = '14px';
    cursor.style.height = '14px';
    content.textContent = '';
  }

  function setHoverState() {
    activeLabel = '';
    cursor.classList.remove('is-pill', 'is-accent', 'is-dark');
    cursor.classList.add('is-hover');
    cursor.style.width = '28px';
    cursor.style.height = '28px';
    content.textContent = '';
  }

  function setPillState(label, theme) {
    if (activeLabel !== label) {
      activeLabel = label;
      content.textContent = label;
    }
    cursor.classList.remove('is-hover', 'is-accent', 'is-dark');
    cursor.classList.add('is-pill');
    if (theme === 'accent') cursor.classList.add('is-accent');
    else if (theme === 'dark') cursor.classList.add('is-dark');

    const measuredWidth = Math.max(64, Math.ceil(content.scrollWidth + 28));
    cursor.style.width = `${measuredWidth}px`;
    cursor.style.height = '34px';
  }

  function updateTargetFromPoint(el) {
    if (!el || !el.closest) {
      cursor.classList.remove('is-hidden-input');
      setDotState();
      return;
    }

    const inputTarget = el.closest('input, textarea, select, [contenteditable="true"]');
    if (inputTarget) {
      cursor.classList.add('is-hidden-input');
      setDotState();
      return;
    }
    cursor.classList.remove('is-hidden-input');

    const customTarget = el.closest('[data-cursor]');
    if (customTarget) {
      const label = customTarget.getAttribute('data-cursor') || '';
      const theme = customTarget.getAttribute('data-cursor-theme') || '';
      if (label.trim()) {
        setPillState(label.trim(), theme);
        return;
      }
    }

    const interactiveTarget = el.closest('a, button, summary, [role="button"]');
    if (interactiveTarget) {
      setHoverState();
      return;
    }

    setDotState();
  }

  document.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') {
      document.documentElement.classList.remove('has-custom-cursor');
      cursor.classList.remove('is-visible');
      return;
    }

    targetX = e.clientX;
    targetY = e.clientY;
    if (!hasMoved) {
      hasMoved = true;
      currentX = targetX;
      currentY = targetY;
      document.documentElement.classList.add('has-custom-cursor');
    }

    cursor.classList.add('is-visible');
    updateTargetFromPoint(e.target);
    scheduleTick();
  });

  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') return;
    targetScale = 0.84;
    scheduleTick();
  });

  document.addEventListener('pointerup', () => {
    targetScale = 1;
    scheduleTick();
  });

  document.addEventListener('mouseleave', () => {
    cursor.classList.remove('is-visible');
  });

  document.addEventListener('mouseenter', () => {
    if (hasMoved) cursor.classList.add('is-visible');
  });

  window.addEventListener(
    'touchstart',
    () => {
      document.documentElement.classList.remove('has-custom-cursor');
      cursor.classList.remove('is-visible');
    },
    { passive: true }
  );
}

/**
 * Motion Curtains Route & Arrival Transitions
 */
function initCurtainTransitions() {
  const MC = window.MotionCurtains;
  if (!MC) {
    document.documentElement.classList.remove('motion-curtain-arriving');
    return;
  }

  // 1. Check for pending MPA arrival reveal
  try {
    const raw = sessionStorage.getItem(MC.STORAGE_KEY);
    if (raw) {
      sessionStorage.removeItem(MC.STORAGE_KEY);
      const pending = JSON.parse(raw);
      if (pending && Date.now() - pending.ts < 5000) {
        window.__motionCurtainHandled = true;
        MC.revealArrivalCurtain(pending);
      } else {
        document.documentElement.classList.remove('motion-curtain-arriving');
      }
    } else {
      document.documentElement.classList.remove('motion-curtain-arriving');
    }
  } catch (e) {
    document.documentElement.classList.remove('motion-curtain-arriving');
  }

  // 2. Intercept internal cross-page navigation links with Motion Curtains
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    const link = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!link) return;
    if (link.target === '_blank' || link.hasAttribute('download')) return;

    const rawHref = link.getAttribute('href') || '';
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) {
      return;
    }

    let url;
    try {
      url = new URL(rawHref, window.location.origin);
    } catch (err) {
      return;
    }

    if (url.origin !== window.location.origin) return;
    // Skip same-page hash navigation
    if (url.pathname === window.location.pathname && url.hash) return;
    if (url.pathname === window.location.pathname && url.search === window.location.search) return;

    e.preventDefault();

    let effectType = 'staggerWipe';
    if (url.pathname === '/ola-dashboard') {
      effectType = 'iris';
    } else if (url.pathname === '/') {
      effectType = 'doors';
    } else if (url.pathname.startsWith('/project')) {
      effectType = 'shutter';
    }

    const origin = {
      x: e.clientX ? e.clientX / Math.max(1, window.innerWidth) : 0.5,
      y: e.clientY ? e.clientY / Math.max(1, window.innerHeight) : 0.5,
    };

    MC.navigateWithCurtain(url.href, { type: effectType, origin });
  });
}
