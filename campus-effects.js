/* These effects decorate controls without changing selection, focus or input. */
(() => {
  'use strict';
  const controls = 'button:not([data-theme-toggle]),.book-button,.card-actions a,.site-header nav a,.chapter-tabs a,.info-nav a,.info-header nav a,.button-link,.campus-multi .statement';
  const groups = '.tabs,.chapter-tabs,.info-nav,.campus-note .nav,.preset-list,.choices';
  const reduced = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');

  function mark(root, selector, attribute) {
    if (root.matches(selector)) root.setAttribute(attribute, '');
    root.querySelectorAll(selector).forEach(el => el.setAttribute(attribute, ''));
  }
  function scan(root) {
    if (root.nodeType !== 1) return;
    mark(root, groups, 'data-glass-group');
    mark(root, controls, 'data-glass');
  }

  const lens = document.createElement('div');
  lens.className = 'campus-droplet';
  lens.setAttribute('aria-hidden', 'true');
  lens.inert = true;
  // Keep the field neutral outside the lens. Fractional bounds work for both small tabs and full-width answers.
  const optics = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  optics.classList.add('campus-optics');
  optics.setAttribute('aria-hidden', 'true');
  optics.setAttribute('focusable', 'false');
  optics.innerHTML = `<defs>
    <filter id="campus-droplet-optics" primitiveUnits="objectBoundingBox" x="-10%" y="-20%" width="120%" height="140%" color-interpolation-filters="sRGB">
      <feFlood flood-color="#808000" result="neutral"/>
      <feImage class="dome" href="/assets/droplet-field.svg" preserveAspectRatio="none" result="dome"/>
      <feMerge result="field"><feMergeNode in="neutral"/><feMergeNode in="dome"/></feMerge>
      <feDisplacementMap in="SourceGraphic" in2="field" scale="0" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
  </defs>`;
  document.body.append(optics, lens);
  const dome = optics.querySelector('.dome');
  const bend = optics.querySelector('feDisplacementMap');
  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);
  let active = null, position, frame = 0, previousTime = 0, leaveTimer;
  let pointerX, pointerY, keyboardLens = false;

  function hide() {
    clearTimeout(leaveTimer);
    leaveTimer = 0;
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = 0;
    active?.removeAttribute('data-droplet-target');
    active = null;
    lens.classList.remove('visible');
  }
  function leave() {
    if (!leaveTimer) leaveTimer = setTimeout(hide, 85);
  }

  function draw(time) {
    frame = 0;
    if (!active) return;
    const bounds = active.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return hide();
    const width = Math.min(100, Math.max(1, bounds.width - 4));
    const height = Math.min(44, Math.max(1, bounds.height - 4));
    const cx = bounds.left + bounds.width / 2, cy = bounds.top + bounds.height / 2;
    // Compact tabs cradle the whole label. On a large answer card the lens follows the pointer.
    const targetX = pointerX ?? cx, targetY = pointerY ?? cy;
    const goal = {
      x: clamp(targetX, bounds.left + width / 2 + 1, bounds.right - width / 2 - 1),
      y: clamp(targetY, bounds.top + height / 2 + 1, bounds.bottom - height / 2 - 1),
      width, height
    };
    if (!position || Math.hypot(goal.x - position.x, goal.y - position.y) > 260) position = {...goal};
    const dt = previousTime ? clamp(time - previousTime, 1, 40) : 16;
    previousTime = time;
    const follow = 1 - Math.exp(-dt / 49);
    const dx = goal.x - position.x, dy = goal.y - position.y;
    for (const k of ['x','y','width','height']) position[k] += (goal[k] - position[k]) * follow;
    const stretchX = Math.min(15, Math.abs(dx) * .22), stretchY = Math.min(10, Math.abs(dy) * .20);
    const w = position.width + stretchX - stretchY * .35;
    const h = position.height + stretchY - stretchX * .25;
    const x = position.x - w / 2, y = position.y - h / 2;
    lens.style.width = w + 'px';
    lens.style.height = h + 'px';
    lens.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
    dome.setAttribute('x', (x - bounds.left) / bounds.width);
    dome.setAttribute('y', (y - bounds.top) / bounds.height);
    dome.setAttribute('width', w / bounds.width);
    dome.setAttribute('height', h / bounds.height);
    bend.setAttribute('scale', 5 / Math.max(bounds.width, bounds.height));
    if (Math.max(Math.abs(dx), Math.abs(dy), Math.abs(w-width), Math.abs(h-height)) > .12) {
      frame = requestAnimationFrame(draw);
    } else {
      previousTime = 0;
    }
  }

  function aim(event, keyboard = false) {
    const target = event.target.closest?.('[data-glass]');
    if (reduced.matches || !target || target.matches(':disabled,[aria-disabled=true],.selection-locked') ||
        (target.matches('.statement') && event.target.closest('a'))) {
      if (active) leave();
      return;
    }
    clearTimeout(leaveTimer);
    leaveTimer = 0;
    if (active !== target) {
      if (!active) position = null;
      active?.removeAttribute('data-droplet-target');
      active = target;
      active.setAttribute('data-droplet-target', '');
      lens.classList.add('visible');
    }
    keyboardLens = keyboard;
    pointerX = keyboard ? null : event.clientX;
    pointerY = keyboard ? null : event.clientY;
    if (!frame) frame = requestAnimationFrame(draw);
  }
  document.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') aim(e); }, {passive:true});
  document.addEventListener('pointerover', e => { if (e.pointerType !== 'touch') aim(e); }, {passive:true});
  document.addEventListener('pointerout', e => { if (active && !active.contains(e.relatedTarget)) leave(); }, {passive:true});
  document.addEventListener('pointerdown', e => { if (e.isPrimary) aim(e); }, {passive:true});
  document.addEventListener('pointerup', e => { if (e.pointerType === 'touch') leave(); }, {passive:true});
  document.addEventListener('pointercancel', hide, {passive:true});
  document.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) aim(e, true); });
  document.addEventListener('focusout', e => { if (keyboardLens && active?.contains(e.target)) leave(); });
  document.addEventListener('scroll', hide, {capture:true, passive:true});
  window.addEventListener('resize', hide);
  window.addEventListener('blur', hide);
  window.addEventListener('pagehide', hide);
  reduced.addEventListener('change', hide);

  scan(document.body);
  new MutationObserver(records => {
    for (const record of records) for (const node of record.addedNodes) scan(node);
    if (active && (!active.isConnected || active.matches(':disabled,[aria-disabled=true],.selection-locked'))) hide();
  }).observe(document.body, {childList:true, subtree:true, attributes:true, attributeFilter:['disabled','aria-disabled']});
})();
