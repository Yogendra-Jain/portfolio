/* ============================================================
   ANTI-GRAVITY DEVELOPER PORTFOLIO — Main Script
   ============================================================
   Features:
     1.  Star-field particle system (canvas)
     2.  Parallax scrolling
     3.  Preloader with minimum display time
     4.  Typewriter cycling text
     5.  Scroll-triggered drift-up animations
     6.  Navbar scroll behaviour & active link highlighting
     7.  Mobile navigation toggle
     8.  Cursor comet trail
     9.  Project card 3-D tilt + glare
     10. Floating debris generation
     11. Scroll-to-top button
     12. Contact form handling
     13. Active nav highlighting (shared with #6)
     14. Smooth section scrolling
     15. Performance helpers (debounce / throttle / rAF / passive)
     16. Ordered initialisation
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  // ----------------------------------------------------------
  // 15. PERFORMANCE HELPERS
  // ----------------------------------------------------------

  /** Detect touch-only devices (no fine pointer). */
  const isTouchDevice = () =>
    'ontouchstart' in window || navigator.maxTouchPoints > 0;

  /** Detect prefers-reduced-motion media query. */
  const prefersReducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /**
   * Classic debounce — delays execution until `wait` ms after the
   * last invocation.
   */
  function debounce(fn, wait = 100) {
    let timer;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), wait);
    };
  }

  /**
   * Throttle — ensures `fn` runs at most once every `limit` ms.
   * Uses a trailing-edge approach so the last call is never lost.
   */
  function throttle(fn, limit = 16) {
    let lastCall = 0;
    let pendingTimer = null;
    return function (...args) {
      const now = performance.now();
      const remaining = limit - (now - lastCall);
      if (remaining <= 0) {
        clearTimeout(pendingTimer);
        pendingTimer = null;
        lastCall = now;
        fn.apply(this, args);
      } else if (!pendingTimer) {
        pendingTimer = setTimeout(() => {
          lastCall = performance.now();
          pendingTimer = null;
          fn.apply(this, args);
        }, remaining);
      }
    };
  }

  // ----------------------------------------------------------
  // 1. STAR-FIELD PARTICLE SYSTEM (Canvas)
  // ----------------------------------------------------------

  const starCanvas = document.getElementById('star-canvas');

  /**
   * Initialises the full-screen star-field rendered on a <canvas>.
   * Creates three depth layers (far / mid / near) for a convincing
   * parallax-ready backdrop. Each star twinkles independently via a
   * sine-wave opacity oscillation.
   */
  function initStarField() {
    if (!starCanvas) return;

    const ctx = starCanvas.getContext('2d');
    const STAR_COUNT = 350; // minimum 300+
    let stars = [];
    let animId = null;

    /* ---- Layer definitions (depth simulation) ---- */
    const layers = [
      { weight: 0.55, radiusMin: 0.3, radiusMax: 0.8, opacityMin: 0.3, opacityMax: 0.55 },  // far
      { weight: 0.30, radiusMin: 0.8, radiusMax: 1.3, opacityMin: 0.45, opacityMax: 0.75 },  // mid
      { weight: 0.15, radiusMin: 1.3, radiusMax: 2.0, opacityMin: 0.7,  opacityMax: 1.0  },  // near
    ];

    /** Random float in [min, max). */
    function rand(min, max) {
      return Math.random() * (max - min) + min;
    }

    /** Resize the canvas to fill the viewport. */
    function resizeCanvas() {
      starCanvas.width  = window.innerWidth;
      starCanvas.height = window.innerHeight;
    }

    /** Populate (or re-populate) the star array. */
    function createStars() {
      stars = [];
      for (let i = 0; i < STAR_COUNT; i++) {
        // Choose a depth layer via weighted random
        const r = Math.random();
        let cumulative = 0;
        let layer = layers[0];
        for (const l of layers) {
          cumulative += l.weight;
          if (r <= cumulative) { layer = l; break; }
        }

        stars.push({
          x: Math.random() * starCanvas.width,
          y: Math.random() * starCanvas.height,
          radius: rand(layer.radiusMin, layer.radiusMax),
          baseOpacity: rand(layer.opacityMin, layer.opacityMax),
          twinkleSpeed: rand(0.3, 1.8),   // radians per second
          twinklePhase: rand(0, Math.PI * 2),
        });
      }
    }

    /** Main render loop. */
    function draw(timestamp) {
      const t = timestamp / 1000; // seconds
      ctx.clearRect(0, 0, starCanvas.width, starCanvas.height);

      for (const s of stars) {
        // Oscillating opacity for twinkle
        const flicker = Math.sin(t * s.twinkleSpeed + s.twinklePhase);
        const opacity = s.baseOpacity + flicker * 0.2; // ±0.2 swing

        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.max(0.05, Math.min(1, opacity))})`;
        ctx.fill();
      }

      animId = requestAnimationFrame(draw);
    }

    // Initial setup
    resizeCanvas();
    createStars();

    // Skip heavy animation when user prefers reduced motion
    if (!prefersReducedMotion()) {
      animId = requestAnimationFrame(draw);
    } else {
      // Draw a single static frame
      draw(0);
    }

    // Debounced resize handler
    window.addEventListener(
      'resize',
      debounce(() => {
        resizeCanvas();
        createStars(); // redistribute stars for new dimensions
      }, 200),
      { passive: true }
    );
  }

  // ----------------------------------------------------------
  // 2. PARALLAX SCROLLING
  // ----------------------------------------------------------

  /**
   * Moves the star canvas and nebula blobs at different scroll
   * rates to simulate depth.
   */
  function initParallax() {
    if (prefersReducedMotion()) return;

    const nebulaBlobs = document.querySelectorAll('.nebula');

    function onScroll() {
      const scrollY = window.scrollY;

      // Star canvas moves at 0.3× scroll speed
      if (starCanvas) {
        starCanvas.style.transform = `translateY(${scrollY * 0.3}px)`;
        starCanvas.style.willChange = 'transform';
      }

      // Nebula blobs at varying rates
      nebulaBlobs.forEach((blob, i) => {
        const rate = 0.1 + i * 0.08; // each blob drifts at a unique rate
        blob.style.transform = `translateY(${scrollY * rate}px)`;
        blob.style.willChange = 'transform';
      });
    }

    window.addEventListener('scroll', throttle(onScroll, 16), { passive: true });
  }

  // ----------------------------------------------------------
  // 3. PRELOADER
  // ----------------------------------------------------------

  /**
   * Ensures the preloader is visible for at least 1.5 s, then
   * fades it out gracefully.
   */
  function initPreloader() {
    const preloader = document.getElementById('preloader');
    if (!preloader) return;

    const MIN_DISPLAY = 1500; // ms
    const FADE_DURATION = 800; // matches CSS transition

    const loadStart = performance.now();

    function hidePreloader() {
      const elapsed = performance.now() - loadStart;
      const remaining = Math.max(0, MIN_DISPLAY - elapsed);

      setTimeout(() => {
        preloader.classList.add('fade-out');

        setTimeout(() => {
          preloader.style.display = 'none';
        }, FADE_DURATION);
      }, remaining);
    }

    // Trigger on full page load (images, fonts, etc.)
    if (document.readyState === 'complete') {
      hidePreloader();
    } else {
      window.addEventListener('load', hidePreloader, { once: true });
    }
  }

  // ----------------------------------------------------------
  // 4. TYPEWRITER EFFECT
  // ----------------------------------------------------------

  /**
   * Cycles through an array of titles, typing and deleting each
   * one character-by-character inside `.hero-typewriter-text`.
   */
  function initTypewriter() {
    const el = document.querySelector('.hero-typewriter-text');
    if (!el) return;

    const phrases = [
      'Full-Stack Developer',
      'MERN Stack Dev',
      'DSA Enthusiast',
      'Problem Solver',
    ];

    const TYPE_SPEED   = 80;   // ms per character (typing)
    const DELETE_SPEED  = 50;  // ms per character (deleting)
    const PAUSE_AT_END  = 2000; // ms to hold completed word

    let phraseIdx = 0;
    let charIdx   = 0;
    let isDeleting = false;

    // Create (or reuse) a blinking cursor span
    let cursor = el.querySelector('.typewriter-cursor');
    if (!cursor) {
      cursor = document.createElement('span');
      cursor.classList.add('typewriter-cursor');
      cursor.textContent = '|';
      el.appendChild(cursor);
    }

    /** Ensure a dedicated text node exists before the cursor. */
    function getTextNode() {
      // The first child should be our text node
      if (!el.firstChild || el.firstChild.nodeType !== Node.TEXT_NODE) {
        el.insertBefore(document.createTextNode(''), cursor);
      }
      return el.firstChild;
    }

    function tick() {
      const current = phrases[phraseIdx];
      const textNode = getTextNode();

      if (!isDeleting) {
        // Typing forward
        charIdx++;
        textNode.textContent = current.substring(0, charIdx);

        if (charIdx === current.length) {
          // Word complete — pause then start deleting
          isDeleting = true;
          setTimeout(tick, PAUSE_AT_END);
          return;
        }
        setTimeout(tick, TYPE_SPEED);
      } else {
        // Deleting backward
        charIdx--;
        textNode.textContent = current.substring(0, charIdx);

        if (charIdx === 0) {
          isDeleting = false;
          phraseIdx = (phraseIdx + 1) % phrases.length;
          setTimeout(tick, 400); // brief pause before next word
          return;
        }
        setTimeout(tick, DELETE_SPEED);
      }
    }

    tick();
  }

  // ----------------------------------------------------------
  // 5. SCROLL-TRIGGERED DRIFT-UP ANIMATIONS
  // ----------------------------------------------------------

  /**
   * Uses IntersectionObserver to add `.visible` to `.drift-up`
   * elements as they scroll into view, triggering CSS animations.
   */
  function initDriftUpObserver() {
    const targets = document.querySelectorAll('.drift-up');
    if (!targets.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target); // one-shot
          }
        });
      },
      {
        threshold: 0.15,
        rootMargin: '0px 0px -50px 0px',
      }
    );

    targets.forEach((el) => observer.observe(el));
  }

  // ----------------------------------------------------------
  // 6 & 13. NAVBAR SCROLL BEHAVIOUR + ACTIVE LINK HIGHLIGHTING
  // ----------------------------------------------------------

  /**
   * - Adds `.scrolled` to `.navbar` when page is scrolled past 80 px.
   * - Highlights the nav link whose target section is currently in
   *   the viewport.
   */
  function initNavbar() {
    const navbar  = document.querySelector('.navbar');
    const links   = document.querySelectorAll('.nav-links a[href^="#"]');
    const sections = [];

    // Build a list of sections referenced by nav links
    links.forEach((link) => {
      const id = link.getAttribute('href').substring(1);
      const section = document.getElementById(id);
      if (section) sections.push({ el: section, link });
    });

    function onScroll() {
      const scrollY = window.scrollY;
      const navbarHeight = navbar ? navbar.offsetHeight : 80;

      // Shrink / add backdrop on scroll
      if (navbar) {
        if (scrollY > 80) {
          navbar.classList.add('scrolled');
        } else {
          navbar.classList.remove('scrolled');
        }
      }

      // Determine active section
      let currentSection = null;
      for (const { el } of sections) {
        const top = el.offsetTop - navbarHeight - 120;
        const bottom = top + el.offsetHeight;
        if (scrollY >= top && scrollY < bottom) {
          currentSection = el;
        }
      }

      // Toggle .active on the matching link
      sections.forEach(({ el, link }) => {
        if (el === currentSection) {
          link.classList.add('active');
        } else {
          link.classList.remove('active');
        }
      });
    }

    window.addEventListener('scroll', throttle(onScroll, 60), { passive: true });

    // Run once on load to set initial state
    onScroll();
  }

  // ----------------------------------------------------------
  // 14. SMOOTH SECTION SCROLLING
  // ----------------------------------------------------------

  /**
   * Intercepts clicks on all anchor links pointing at in-page
   * sections and scrolls smoothly, accounting for the fixed
   * navbar height.
   */
  function initSmoothScroll() {
    const NAVBAR_OFFSET = 80; // px – height of fixed navbar

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const targetId = anchor.getAttribute('href');
        if (!targetId || targetId === '#') return;

        const target = document.querySelector(targetId);
        if (!target) return;

        e.preventDefault();
        const top = target.getBoundingClientRect().top + window.scrollY - NAVBAR_OFFSET;

        window.scrollTo({
          top,
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        });
      });
    });
  }

  // ----------------------------------------------------------
  // 7. MOBILE NAVIGATION TOGGLE
  // ----------------------------------------------------------

  /**
   * Opens / closes the mobile menu when the hamburger is tapped,
   * and auto-closes the menu when a link is selected.
   */
  function initMobileNav() {
    const toggle   = document.querySelector('.mobile-toggle');
    const navLinks = document.querySelector('.nav-links');
    if (!toggle || !navLinks) return;

    toggle.addEventListener('click', () => {
      navLinks.classList.toggle('active');
      toggle.classList.toggle('active'); // animate hamburger → X
    });

    // Close menu when any link is clicked
    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('active');
        toggle.classList.remove('active');
      });
    });

    // Close if user clicks outside the nav
    document.addEventListener('click', (e) => {
      if (!navLinks.contains(e.target) && !toggle.contains(e.target)) {
        navLinks.classList.remove('active');
        toggle.classList.remove('active');
      }
    });
  }

  // ----------------------------------------------------------
  // 8. CURSOR COMET TRAIL
  // ----------------------------------------------------------

  /**
   * Spawns tiny gradient particles at the cursor position on
   * mousemove, giving a glowing comet-tail effect. Disabled on
   * touch devices and when reduced motion is preferred.
   */
  function initCometTrail() {
    if (isTouchDevice() || prefersReducedMotion()) return;

    const THROTTLE_MS = 30;
    const LIFETIME    = 600;  // ms per particle

    const spawnParticle = throttle((x, y) => {
      const p = document.createElement('div');
      p.classList.add('comet-particle');

      // Random drift offsets
      const driftX = (Math.random() - 0.5) * 30;
      const driftY = (Math.random() - 0.5) * 30;

      Object.assign(p.style, {
        position: 'fixed',
        left: `${x}px`,
        top:  `${y}px`,
        width:  '6px',
        height: '6px',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(120,100,255,0.9), rgba(180,80,255,0.5))',
        pointerEvents: 'none',
        zIndex: '9999',
        transform: 'translate(-50%, -50%) scale(1)',
        opacity: '1',
        transition: `all ${LIFETIME}ms ease-out`,
        willChange: 'transform, opacity',
      });

      document.body.appendChild(p);

      // Force reflow so the transition triggers
      // eslint-disable-next-line no-unused-expressions
      p.offsetWidth;

      // Animate to invisible
      Object.assign(p.style, {
        transform: `translate(calc(-50% + ${driftX}px), calc(-50% + ${driftY}px)) scale(0)`,
        opacity: '0',
      });

      // Clean up after animation
      setTimeout(() => p.remove(), LIFETIME + 50);
    }, THROTTLE_MS);

    document.addEventListener('mousemove', (e) => {
      spawnParticle(e.clientX, e.clientY);
    }, { passive: true });
  }

  // ----------------------------------------------------------
  // 9. PROJECT CARD 3-D TILT + GLARE
  // ----------------------------------------------------------

  /**
   * Adds a perspective tilt effect (±8°) and a moving shine layer
   * to every `.project-card` on hover.
   */
  function initProjectTilt() {
    if (prefersReducedMotion()) return;

    const cards = document.querySelectorAll('.project-card');
    const MAX_TILT = 8; // degrees

    cards.forEach((card) => {
      // Create glare overlay once
      let glare = card.querySelector('.tilt-glare');
      if (!glare) {
        glare = document.createElement('div');
        glare.classList.add('tilt-glare');
        Object.assign(glare.style, {
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          borderRadius: 'inherit',
          pointerEvents: 'none',
          opacity: 0,
          transition: 'opacity 0.3s ease',
          zIndex: 2,
        });
        card.style.position = card.style.position || 'relative';
        card.style.overflow = 'hidden';
        card.appendChild(glare);
      }

      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const cx = rect.width  / 2;
        const cy = rect.height / 2;

        // Normalised position: -1 … 1
        const nx = (x - cx) / cx;
        const ny = (y - cy) / cy;

        const rotateY =  nx * MAX_TILT;
        const rotateX = -ny * MAX_TILT;

        card.style.transform =
          `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
        card.style.transition = 'transform 0.05s ease-out';

        // Move the glare spot
        const glareX = (x / rect.width)  * 100;
        const glareY = (y / rect.height) * 100;
        glare.style.background =
          `radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.18) 0%, transparent 60%)`;
        glare.style.opacity = '1';
      });

      card.addEventListener('mouseleave', () => {
        card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg)';
        card.style.transition = 'transform 0.45s ease';
        glare.style.opacity = '0';
      });
    });
  }

  // ----------------------------------------------------------
  // 10. FLOATING DEBRIS GENERATION
  // ----------------------------------------------------------

  /**
   * Dynamically creates 25 debris shapes (triangles, hexagons,
   * dots, diamonds) scattered across the viewport. CSS animations
   * drive the actual movement — JS just creates and positions them.
   */
  function initDebris() {
    if (prefersReducedMotion()) return;

    const DEBRIS_COUNT = 25;
    const SHAPES = ['triangle', 'hexagon', 'dot', 'diamond'];

    // Create container if it doesn't exist
    let container = document.querySelector('.debris-container');
    if (!container) {
      container = document.createElement('div');
      container.classList.add('debris-container');
      Object.assign(container.style, {
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 0,
        overflow: 'hidden',
      });
      document.body.appendChild(container);
    }

    for (let i = 0; i < DEBRIS_COUNT; i++) {
      const el = document.createElement('div');
      const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
      el.classList.add('debris', shape);

      const size     = Math.random() * 10 + 6;  // 6–16 px
      const x        = Math.random() * 100;       // % viewport width
      const y        = Math.random() * 100;       // % viewport height
      const duration = Math.random() * 10 + 10;   // 10–20 s
      const delay    = Math.random() * -20;        // stagger start
      const driftX   = (Math.random() - 0.5) * 200; // px
      const driftY   = (Math.random() - 0.5) * 200; // px

      Object.assign(el.style, {
        position: 'absolute',
        left: `${x}%`,
        top:  `${y}%`,
        width:  `${size}px`,
        height: `${size}px`,
        animationDuration:  `${duration}s`,
        animationDelay:     `${delay}s`,
        opacity: Math.random() * 0.3 + 0.1,
      });

      // Expose custom properties for CSS keyframe animations
      el.style.setProperty('--drift-x', `${driftX}px`);
      el.style.setProperty('--drift-y', `${driftY}px`);

      container.appendChild(el);
    }
  }

  // ----------------------------------------------------------
  // 11. SCROLL-TO-TOP BUTTON
  // ----------------------------------------------------------

  /**
   * Reveals the `.scroll-top` button after the user scrolls 500 px
   * and performs a mini "rocket launch" animation on click.
   */
  function initScrollToTop() {
    const btn = document.querySelector('.scroll-top');
    if (!btn) return;

    // Show / hide based on scroll position
    function onScroll() {
      if (window.scrollY > 500) {
        btn.classList.add('visible');
      } else {
        btn.classList.remove('visible');
      }
    }

    window.addEventListener('scroll', throttle(onScroll, 100), { passive: true });
    onScroll(); // initial check

    btn.addEventListener('click', () => {
      btn.classList.add('launching');

      setTimeout(() => {
        window.scrollTo({
          top: 0,
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        });
      }, 300);

      setTimeout(() => {
        btn.classList.remove('launching');
      }, 600);
    });
  }

  // ----------------------------------------------------------
  // 12. CONTACT FORM HANDLING
  // ----------------------------------------------------------

  /**
   * Prevents default form submission, runs basic validation, and
   * displays an inline success message (no backend required).
   */
  function initContactForm() {
    const form = document.querySelector('.contact-form') || document.getElementById('contact-form');
    if (!form) return;

    form.addEventListener('submit', (e) => {
      e.preventDefault();

      // ---- Basic validation ----
      const name    = form.querySelector('[name="name"], #name');
      const email   = form.querySelector('[name="email"], #email');
      const message = form.querySelector('[name="message"], #message');

      let valid = true;

      // Clear previous error states
      form.querySelectorAll('.form-error').forEach((el) => el.remove());
      form.querySelectorAll('.input-error').forEach((el) => el.classList.remove('input-error'));

      /** Show an error below the given input. */
      function showError(input, msg) {
        if (!input) return;
        input.classList.add('input-error');
        const span = document.createElement('span');
        span.classList.add('form-error');
        span.textContent = msg;
        span.style.cssText = 'color:#ff6b6b;font-size:0.8rem;display:block;margin-top:4px;';
        input.parentNode.insertBefore(span, input.nextSibling);
        valid = false;
      }

      if (name && !name.value.trim()) {
        showError(name, 'Please enter your name.');
      }

      if (email) {
        const v = email.value.trim();
        if (!v) {
          showError(email, 'Please enter your email.');
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
          showError(email, 'Please enter a valid email address.');
        }
      }

      if (message && !message.value.trim()) {
        showError(message, 'Please enter a message.');
      }

      if (!valid) return;

      // ---- "Submit" success ----
      const btn = form.querySelector('button[type="submit"], .submit-btn');

      // Simulate a brief network delay
      if (btn) {
        btn.disabled = true;
        btn.dataset.originalText = btn.textContent;
        btn.textContent = 'Sending…';
      }

      setTimeout(() => {
        // Reset form
        form.reset();

        // Show success message
        let successMsg = form.querySelector('.form-success');
        if (!successMsg) {
          successMsg = document.createElement('div');
          successMsg.classList.add('form-success');
          successMsg.style.cssText =
            'color:#4ecca3;font-size:1rem;margin-top:1rem;text-align:center;' +
            'animation:fadeInUp 0.4s ease forwards;';
          form.appendChild(successMsg);
        }
        successMsg.textContent = '🚀 Message launched successfully! I\'ll get back to you soon.';
        successMsg.style.display = 'block';

        if (btn) {
          btn.disabled = false;
          btn.textContent = btn.dataset.originalText || 'Send';
        }

        // Hide success after 5 s
        setTimeout(() => {
          successMsg.style.display = 'none';
        }, 5000);
      }, 800);
    });
  }

  // ----------------------------------------------------------
  // 16. ORDERED INITIALISATION
  // ----------------------------------------------------------

  /*
   * Each feature is initialised in the prescribed order so that
   * DOM-dependent systems (e.g. nav highlighting) run after any
   * generated elements are in place.
   */

  // 1. Star canvas (renders immediately)
  initStarField();

  // 2. Preloader (starts countdown from now)
  initPreloader();

  // 3. Typewriter
  initTypewriter();

  // 4. Scroll-triggered drift-up observer
  initDriftUpObserver();

  // 5. Navbar scroll behaviour & active highlighting
  initNavbar();

  // 6. Smooth section scrolling
  initSmoothScroll();

  // 7. Parallax scrolling
  initParallax();

  // 8. Floating debris generation
  initDebris();

  // 9. Cursor comet trail (skipped on touch devices)
  initCometTrail();

  // 10. Project card 3-D tilt
  initProjectTilt();

  // 11. Scroll-to-top button
  initScrollToTop();

  // 12. Mobile nav toggle
  initMobileNav();

  // 13. Contact form
  initContactForm();

}); // end DOMContentLoaded
