// ==========================================================================
// Motion Curtains Engine (inspired by motion.dev/docs/curtains)
// Implements imperative cover -> update -> reveal transitions with Web Animations API
// ==========================================================================

(function (global) {
  'use strict';

  const DEFAULT_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const STORAGE_KEY = 'motion_curtain_pending';

  function waitAnimations(anims) {
    return Promise.all(
      anims.map((anim) => (anim && anim.finished ? anim.finished.catch(() => {}) : Promise.resolve()))
    );
  }

  function createCurtainEl(className = '') {
    const el = document.createElement('div');
    el.className = `motion-curtain ${className}`.trim();
    return el;
  }

  function normalizeTransition(tr, fallbackDuration) {
    const cfg = tr || {};
    return {
      duration: typeof cfg.duration === 'number' ? cfg.duration * 1000 : fallbackDuration,
      easing: cfg.ease || DEFAULT_EASE,
      delayFn: typeof cfg.delay === 'function' ? cfg.delay : () => (typeof cfg.delay === 'number' ? cfg.delay * 1000 : 0),
    };
  }

  // Effect 1: fade
  function fade() {
    let panel = null;
    return {
      setup(container) {
        panel = createCurtainEl();
        panel.style.inset = '0';
        panel.style.opacity = '0';
        container.appendChild(panel);
      },
      setCoveredInstant() {
        if (panel) panel.style.opacity = '1';
      },
      cover(tr) {
        const t = normalizeTransition(tr, 280);
        const anim = panel.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: t.duration,
          easing: t.easing,
          fill: 'forwards',
        });
        return { finished: anim.finished, stop: () => anim.cancel() };
      },
      reveal(tr) {
        const t = normalizeTransition(tr, 320);
        const anim = panel.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: t.duration,
          easing: t.easing,
          fill: 'forwards',
        });
        return { finished: anim.finished, stop: () => anim.cancel() };
      },
    };
  }

  // Effect 2: wipe / clipWipe
  function wipe(opts = {}) {
    const dir = Array.isArray(opts.direction) ? opts.direction : [opts.direction || 'left', opts.direction || 'left'];
    const reverse = opts.directionMode === 'reverse';
    let panel = null;

    function transformFor(direction, phase) {
      const map = {
        left: phase === 'in' ? 'translate3d(100%, 0, 0)' : 'translate3d(-100%, 0, 0)',
        right: phase === 'in' ? 'translate3d(-100%, 0, 0)' : 'translate3d(100%, 0, 0)',
        up: phase === 'in' ? 'translate3d(0, 100%, 0)' : 'translate3d(0, -100%, 0)',
        down: phase === 'in' ? 'translate3d(0, -100%, 0)' : 'translate3d(0, 100%, 0)',
      };
      return map[direction] || map.left;
    }

    return {
      setup(container) {
        panel = createCurtainEl();
        panel.style.inset = '0';
        panel.style.transform = transformFor(dir[0], 'in');
        container.appendChild(panel);
      },
      setCoveredInstant() {
        if (panel) panel.style.transform = 'translate3d(0, 0, 0)';
      },
      cover(tr) {
        const t = normalizeTransition(tr, 320);
        const anim = panel.animate(
          [{ transform: transformFor(dir[0], 'in') }, { transform: 'translate3d(0, 0, 0)' }],
          { duration: t.duration, easing: t.easing, fill: 'forwards' }
        );
        return { finished: anim.finished, stop: () => anim.cancel() };
      },
      reveal(tr) {
        const t = normalizeTransition(tr, 360);
        const endTransform = reverse ? transformFor(dir[0], 'in') : transformFor(dir[1], 'out');
        const anim = panel.animate(
          [{ transform: 'translate3d(0, 0, 0)' }, { transform: endTransform }],
          { duration: t.duration, easing: t.easing, fill: 'forwards' }
        );
        return { finished: anim.finished, stop: () => anim.cancel() };
      },
    };
  }

  function clipWipe(opts = {}) {
    const dir = Array.isArray(opts.direction) ? opts.direction : [opts.direction || 'left', opts.direction || 'left'];
    const reverse = opts.directionMode === 'reverse';
    let panel = null;

    function clipFor(direction, hidden) {
      if (!hidden) return 'inset(0% 0% 0% 0%)';
      const map = {
        left: 'inset(0% 0% 0% 100%)',
        right: 'inset(0% 100% 0% 0%)',
        up: 'inset(100% 0% 0% 0%)',
        down: 'inset(0% 0% 100% 0%)',
      };
      return map[direction] || map.left;
    }

    function oppositeDir(d) {
      return { left: 'right', right: 'left', up: 'down', down: 'up' }[d] || 'right';
    }

    return {
      setup(container) {
        panel = createCurtainEl();
        panel.style.inset = '0';
        panel.style.clipPath = clipFor(dir[0], true);
        container.appendChild(panel);
      },
      setCoveredInstant() {
        if (panel) panel.style.clipPath = 'inset(0% 0% 0% 0%)';
      },
      cover(tr) {
        const t = normalizeTransition(tr, 240);
        const anim = panel.animate(
          [{ clipPath: clipFor(dir[0], true) }, { clipPath: 'inset(0% 0% 0% 0%)' }],
          { duration: t.duration, easing: t.easing, fill: 'forwards' }
        );
        return { finished: anim.finished, stop: () => anim.cancel() };
      },
      reveal(tr) {
        const t = normalizeTransition(tr, 280);
        const outDir = reverse ? dir[0] : oppositeDir(dir[1]);
        const anim = panel.animate(
          [{ clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: clipFor(outDir, true) }],
          { duration: t.duration, easing: t.easing, fill: 'forwards' }
        );
        return { finished: anim.finished, stop: () => anim.cancel() };
      },
    };
  }

  // Effect 3: doors (split 2-panel)
  function doors(opts = {}) {
    const vertical = opts.direction === 'vertical';
    let p1 = null;
    let p2 = null;

    return {
      setup(container) {
        p1 = createCurtainEl('motion-curtain-door');
        p2 = createCurtainEl('motion-curtain-door');
        if (vertical) {
          p1.style.cssText = 'left:0;right:0;top:0;height:50.5%;transform:translate3d(0,-100%,0)';
          p2.style.cssText = 'left:0;right:0;bottom:0;height:50.5%;transform:translate3d(0,100%,0)';
        } else {
          p1.style.cssText = 'top:0;bottom:0;left:0;width:50.5%;transform:translate3d(-100%,0,0)';
          p2.style.cssText = 'top:0;bottom:0;right:0;width:50.5%;transform:translate3d(100%,0,0)';
        }
        container.appendChild(p1);
        container.appendChild(p2);
      },
      setCoveredInstant() {
        if (p1 && p2) {
          p1.style.transform = 'translate3d(0,0,0)';
          p2.style.transform = 'translate3d(0,0,0)';
        }
      },
      cover(tr) {
        const t = normalizeTransition(tr, 340);
        const start1 = vertical ? 'translate3d(0,-100%,0)' : 'translate3d(-100%,0,0)';
        const start2 = vertical ? 'translate3d(0,100%,0)' : 'translate3d(100%,0,0)';
        const a1 = p1.animate([{ transform: start1 }, { transform: 'translate3d(0,0,0)' }], {
          duration: t.duration,
          easing: t.easing,
          fill: 'forwards',
        });
        const a2 = p2.animate([{ transform: start2 }, { transform: 'translate3d(0,0,0)' }], {
          duration: t.duration,
          easing: t.easing,
          fill: 'forwards',
        });
        return {
          finished: waitAnimations([a1, a2]),
          stop: () => {
            a1.cancel();
            a2.cancel();
          },
        };
      },
      reveal(tr) {
        const t = normalizeTransition(tr, 380);
        const end1 = vertical ? 'translate3d(0,-100%,0)' : 'translate3d(-100%,0,0)';
        const end2 = vertical ? 'translate3d(0,100%,0)' : 'translate3d(100%,0,0)';
        const a1 = p1.animate([{ transform: 'translate3d(0,0,0)' }, { transform: end1 }], {
          duration: t.duration,
          easing: t.easing,
          fill: 'forwards',
        });
        const a2 = p2.animate([{ transform: 'translate3d(0,0,0)' }, { transform: end2 }], {
          duration: t.duration,
          easing: t.easing,
          fill: 'forwards',
        });
        return {
          finished: waitAnimations([a1, a2]),
          stop: () => {
            a1.cancel();
            a2.cancel();
          },
        };
      },
    };
  }

  // Effect 4: iris (radial circle expand/contract from origin)
  function iris(opts = {}) {
    const origin = opts.origin || { x: 0.5, y: 0.5 };
    let panel = null;
    let ox = '50%';
    let oy = '50%';

    function fmtOrigin(val) {
      if (typeof val === 'number') return `${(val * 100).toFixed(1)}%`;
      return val || '50%';
    }

    return {
      setup(container) {
        ox = fmtOrigin(origin.x);
        oy = fmtOrigin(origin.y);
        panel = createCurtainEl('motion-curtain-iris');
        panel.style.inset = '0';
        panel.style.clipPath = `circle(0% at ${ox} ${oy})`;
        container.appendChild(panel);
      },
      setCoveredInstant() {
        if (panel) panel.style.clipPath = `circle(150% at ${ox} ${oy})`;
      },
      cover(tr) {
        const t = normalizeTransition(tr, 360);
        const anim = panel.animate(
          [{ clipPath: `circle(0% at ${ox} ${oy})` }, { clipPath: `circle(150% at ${ox} ${oy})` }],
          { duration: t.duration, easing: t.easing, fill: 'forwards' }
        );
        return { finished: anim.finished, stop: () => anim.cancel() };
      },
      reveal(tr) {
        const t = normalizeTransition(tr, 420);
        const anim = panel.animate(
          [{ clipPath: `circle(150% at ${ox} ${oy})` }, { clipPath: `circle(0% at ${ox} ${oy})` }],
          { duration: t.duration, easing: t.easing, fill: 'forwards' }
        );
        return { finished: anim.finished, stop: () => anim.cancel() };
      },
    };
  }

  // Effect 5: staggerWipe (cascading strips)
  function staggerWipe(opts = {}) {
    const size = opts.size || 160;
    const dir = opts.direction || 'down';
    const isHorizontal = dir === 'left' || dir === 'right';
    let panels = [];

    return {
      setup(container, box) {
        panels = [];
        const totalDim = isHorizontal ? box.height : box.width;
        const count = Math.max(3, Math.min(10, Math.ceil(totalDim / size)));
        const stepPct = 100 / count;

        for (let i = 0; i < count; i++) {
          const p = createCurtainEl('motion-curtain-strip');
          if (isHorizontal) {
            p.style.cssText = `left:0;right:0;top:${(i * stepPct).toFixed(3)}%;height:${(stepPct + 0.35).toFixed(3)}%;transform:translate3d(${dir === 'left' ? '100%' : '-100%'},0,0)`;
          } else {
            p.style.cssText = `top:0;bottom:0;left:${(i * stepPct).toFixed(3)}%;width:${(stepPct + 0.35).toFixed(3)}%;transform:translate3d(0,${dir === 'up' ? '100%' : '-100%'},0)`;
          }
          container.appendChild(p);
          panels.push(p);
        }
      },
      setCoveredInstant() {
        panels.forEach((p) => {
          p.style.transform = 'translate3d(0,0,0)';
        });
      },
      cover(tr) {
        const t = normalizeTransition(tr, 300);
        const startT = isHorizontal
          ? `translate3d(${dir === 'left' ? '100%' : '-100%'},0,0)`
          : `translate3d(0,${dir === 'up' ? '100%' : '-100%'},0)`;
        const anims = panels.map((p, i) =>
          p.animate([{ transform: startT }, { transform: 'translate3d(0,0,0)' }], {
            duration: t.duration,
            delay: i * 32,
            easing: t.easing,
            fill: 'forwards',
          })
        );
        return {
          finished: waitAnimations(anims),
          stop: () => anims.forEach((a) => a.cancel()),
        };
      },
      reveal(tr) {
        const t = normalizeTransition(tr, 340);
        const endT = isHorizontal
          ? `translate3d(${dir === 'left' ? '-100%' : '100%'},0,0)`
          : `translate3d(0,${dir === 'up' ? '-100%' : '100%'},0)`;
        const anims = panels.map((p, i) =>
          p.animate([{ transform: 'translate3d(0,0,0)' }, { transform: endT }], {
            duration: t.duration,
            delay: i * 32,
            easing: t.easing,
            fill: 'forwards',
          })
        );
        return {
          finished: waitAnimations(anims),
          stop: () => anims.forEach((a) => a.cancel()),
        };
      },
    };
  }

  // Effect 6: shutter (interleaved columns alternating top & bottom)
  function shutter(opts = {}) {
    const size = opts.size || 160;
    let panels = [];

    return {
      setup(container, box) {
        panels = [];
        const count = Math.max(4, Math.min(10, Math.ceil(box.width / size)));
        const stepPct = 100 / count;

        for (let i = 0; i < count; i++) {
          const p = createCurtainEl('motion-curtain-strip');
          const fromTop = i % 2 === 0;
          p.style.cssText = `top:0;bottom:0;left:${(i * stepPct).toFixed(3)}%;width:${(stepPct + 0.35).toFixed(3)}%;transform:translate3d(0,${fromTop ? '-100%' : '100%'},0)`;
          container.appendChild(p);
          panels.push(p);
        }
      },
      setCoveredInstant() {
        panels.forEach((p) => {
          p.style.transform = 'translate3d(0,0,0)';
        });
      },
      cover(tr) {
        const t = normalizeTransition(tr, 300);
        const anims = panels.map((p, i) => {
          const fromTop = i % 2 === 0;
          return p.animate(
            [{ transform: `translate3d(0,${fromTop ? '-100%' : '100%'},0)` }, { transform: 'translate3d(0,0,0)' }],
            { duration: t.duration, delay: i * 24, easing: t.easing, fill: 'forwards' }
          );
        });
        return {
          finished: waitAnimations(anims),
          stop: () => anims.forEach((a) => a.cancel()),
        };
      },
      reveal(tr) {
        const t = normalizeTransition(tr, 340);
        const anims = panels.map((p, i) => {
          const toBottom = i % 2 === 0;
          return p.animate(
            [{ transform: 'translate3d(0,0,0)' }, { transform: `translate3d(0,${toBottom ? '100%' : '-100%'},0)` }],
            { duration: t.duration, delay: i * 24, easing: t.easing, fill: 'forwards' }
          );
        });
        return {
          finished: waitAnimations(anims),
          stop: () => anims.forEach((a) => a.cancel()),
        };
      },
    };
  }

  // Effect 7: blinds (Venetian slats)
  function blinds(opts = {}) {
    const size = opts.size || 72;
    const isCol = opts.direction === 'column';
    let panels = [];

    return {
      setup(container, box) {
        panels = [];
        const totalDim = isCol ? box.width : box.height;
        const count = Math.max(4, Math.min(14, Math.ceil(totalDim / size)));
        const stepPct = 100 / count;

        for (let i = 0; i < count; i++) {
          const p = createCurtainEl('motion-curtain-blind');
          if (isCol) {
            p.style.cssText = `top:0;bottom:0;left:${(i * stepPct).toFixed(3)}%;width:${(stepPct + 0.4).toFixed(3)}%;transform-origin:left center;transform:scaleX(0)`;
          } else {
            p.style.cssText = `left:0;right:0;top:${(i * stepPct).toFixed(3)}%;height:${(stepPct + 0.4).toFixed(3)}%;transform-origin:top center;transform:scaleY(0)`;
          }
          container.appendChild(p);
          panels.push(p);
        }
      },
      setCoveredInstant() {
        panels.forEach((p) => {
          p.style.transform = isCol ? 'scaleX(1)' : 'scaleY(1)';
        });
      },
      cover(tr) {
        const t = normalizeTransition(tr, 260);
        const closedT = isCol ? 'scaleX(0)' : 'scaleY(0)';
        const openT = isCol ? 'scaleX(1)' : 'scaleY(1)';
        const anims = panels.map((p, i) =>
          p.animate([{ transform: closedT }, { transform: openT }], {
            duration: t.duration,
            delay: i * 18,
            easing: t.easing,
            fill: 'forwards',
          })
        );
        return {
          finished: waitAnimations(anims),
          stop: () => anims.forEach((a) => a.cancel()),
        };
      },
      reveal(tr) {
        const t = normalizeTransition(tr, 300);
        const closedT = isCol ? 'scaleX(0)' : 'scaleY(0)';
        const openT = isCol ? 'scaleX(1)' : 'scaleY(1)';
        const anims = panels.map((p, i) => {
          p.style.transformOrigin = isCol ? 'right center' : 'bottom center';
          return p.animate([{ transform: openT }, { transform: closedT }], {
            duration: t.duration,
            delay: i * 18,
            easing: t.easing,
            fill: 'forwards',
          });
        });
        return {
          finished: waitAnimations(anims),
          stop: () => anims.forEach((a) => a.cancel()),
        };
      },
    };
  }

  function resolveEffect(eff) {
    if (!eff) return fade();
    return typeof eff === 'function' ? eff() : eff;
  }

  function createContainer(scope) {
    const container = document.createElement('div');
    container.className = 'motion-curtains';
    container.setAttribute('aria-hidden', 'true');

    if (scope && scope instanceof HTMLElement) {
      container.classList.add('is-scoped');
      scope.appendChild(container);
      const rect = scope.getBoundingClientRect();
      return {
        container,
        box: { width: rect.width || scope.clientWidth || 800, height: rect.height || scope.clientHeight || 500 },
        cleanup: () => container.remove(),
      };
    }

    // Viewport top-layer overlay via Popover API when supported
    if (typeof container.showPopover === 'function') {
      container.setAttribute('popover', 'manual');
    }
    document.body.appendChild(container);
    if (typeof container.showPopover === 'function') {
      try {
        container.showPopover();
      } catch (e) {}
    }

    return {
      container,
      box: { width: window.innerWidth, height: window.innerHeight },
      cleanup: () => {
        if (typeof container.hidePopover === 'function') {
          try {
            container.hidePopover();
          } catch (e) {}
        }
        container.remove();
      },
    };
  }

  /**
   * Core imperative Motion Curtains API:
   * await curtains(updateFn, { effect, transition, scope })
   */
  async function curtains(update, options = {}) {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      if (typeof update === 'function') await update();
      return;
    }

    const rawEffect = options.effect;
    const isTupleEffect = Array.isArray(rawEffect);
    const coverEffect = resolveEffect(isTupleEffect ? rawEffect[0] : rawEffect);
    const revealEffect = isTupleEffect ? resolveEffect(rawEffect[1]) : coverEffect;

    const rawTransition = options.transition;
    const isTupleTr = Array.isArray(rawTransition);
    const coverTransition = isTupleTr ? rawTransition[0] : rawTransition;
    const revealTransition = isTupleTr ? rawTransition[1] : rawTransition;

    const { container, box, cleanup } = createContainer(options.scope);

    try {
      coverEffect.setup(container, box);
      const coverAnim = coverEffect.cover(coverTransition);
      await coverAnim.finished;

      if (typeof update === 'function') {
        await update();
      }

      if (isTupleEffect) {
        container.innerHTML = '';
        revealEffect.setup(container, box);
        if (typeof revealEffect.setCoveredInstant === 'function') {
          revealEffect.setCoveredInstant();
        }
      }

      const revealAnim = revealEffect.reveal(revealTransition);
      await revealAnim.finished;
    } finally {
      cleanup();
    }
  }

  /**
   * MPA Reveal Helper: covers immediately and animates reveal phase on page arrival
   */
  async function revealArrivalCurtain(pending) {
    document.documentElement.classList.remove('motion-curtain-arriving');
    if (!pending) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let eff;
    if (pending.type === 'iris') {
      eff = iris({ origin: pending.origin || { x: 0.5, y: 0.5 } });
    } else if (pending.type === 'doors') {
      eff = doors({ direction: 'horizontal' });
    } else if (pending.type === 'shutter') {
      eff = shutter({ size: 160 });
    } else {
      eff = staggerWipe({ direction: 'down', size: 170 });
    }

    const { container, box, cleanup } = createContainer(null);
    try {
      eff.setup(container, box);
      if (typeof eff.setCoveredInstant === 'function') {
        eff.setCoveredInstant();
      }
      const revealAnim = eff.reveal({ duration: 0.36 });
      await revealAnim.finished;
    } finally {
      cleanup();
    }
  }

  /**
   * MPA Cover + Navigate Helper
   */
  async function navigateWithCurtain(url, opts = {}) {
    const type = opts.type || 'staggerWipe';
    const origin = opts.origin || { x: 0.5, y: 0.5 };
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      window.location.href = url;
      return;
    }

    let eff;
    if (type === 'iris') eff = iris({ origin });
    else if (type === 'doors') eff = doors({ direction: 'horizontal' });
    else if (type === 'shutter') eff = shutter({ size: 160 });
    else eff = staggerWipe({ direction: 'down', size: 170 });

    const { container, box } = createContainer(null);
    eff.setup(container, box);
    const anim = eff.cover({ duration: 0.3 });
    await anim.finished;

    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ type, origin, ts: Date.now() })
      );
    } catch (e) {}

    window.location.href = url;
  }

  global.MotionCurtains = {
    curtains,
    fade,
    wipe,
    clipWipe,
    doors,
    iris,
    staggerWipe,
    shutter,
    blinds,
    revealArrivalCurtain,
    navigateWithCurtain,
    STORAGE_KEY,
  };
})(window);
