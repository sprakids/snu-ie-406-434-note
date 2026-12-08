/* Decorative surfaces never write to study inputs or change focus. */
(() => {
  'use strict';
  const controls = 'button:not([data-theme-toggle]),.book-button,.landing-menu .menu-links > a,.card-actions a,.site-header nav a,.chapter-tabs a,.info-nav a,.info-header nav a,.button-link,.campus-multi .statement';
  const groups = '.tabs,.chapter-tabs,.info-nav,.campus-note .nav,.preset-list,.choices';
  const menus = '[data-glass-group],[role=tablist],[role=menu],[role=radiogroup],[role=listbox],[role=group],nav,.landing-menu .menu-links,.header-actions,.card-actions,.statements,.question-nav,.controls';
  const ownerSelector = menus + ',form,.chapter-card,[data-glass]';
  const selected = '[aria-selected=true],[aria-current=page],[aria-pressed=true],details[open] > summary,.active,.chosen,.selected,.answer-selected';
  const blocked = ':disabled,[aria-disabled=true],.selection-locked';
  const reduced = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  const rippleWidth = 300, rippleHeight = 84;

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
  // Only the control's outline is projected into the glass. Its label stays in the DOM.
  const svgNS = 'http://www.w3.org/2000/svg';
  const rim = document.createElementNS(svgNS, 'svg');
  const contour = document.createElementNS(svgNS, 'path');
  rim.setAttribute('focusable', 'false');
  rim.append(contour);
  lens.append(rim);
  document.body.append(lens);
  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);
  let active, mode, position, frame = 0, lastTime = 0, leaveTimer;
  let pointerX, pointerY, keyboard = false;
  let menu = null, grouped = false;
  const resize = new ResizeObserver(refreshGroup);

  function refreshGroup() {
    if (!active) return;
    const owner = active.parentElement?.closest(ownerSelector);
    menu = owner?.matches(menus) ? owner : null;
    grouped = !!menu && Array.from(menu.querySelectorAll('[data-glass]')).some(other =>
      other !== active && other.parentElement.closest(ownerSelector) === menu && other.getClientRects().length
    );
    schedule();
  }

  function hide() {
    clearTimeout(leaveTimer);
    leaveTimer = 0;
    cancelAnimationFrame(frame);
    frame = lastTime = 0;
    if (active) {
      resize.unobserve(active);
      active.removeAttribute('data-droplet-target');
    }
    active = position = mode = menu = null;
    lens.classList.remove('visible');
  }
  function inActiveMenu(node) {
    return mode === 'glass' && menu && node?.closest?.(menus) === menu;
  }
  function leave(delay = 85) {
    if (!leaveTimer) leaveTimer = setTimeout(hide, delay);
  }
  function schedule() {
    if (active && !frame) frame = requestAnimationFrame(draw);
  }

  function refractOutline(rect, x, y, w, h, u, v) {
    // Bend the actual four edges inward. The apex follows the light as the lens slides.
    const left = rect.left - x, top = rect.top - y;
    const right = left + rect.width, bottom = top + rect.height;
    const radius = Math.min(rect.width, rect.height) * .22;
    const cx = clamp(w * (.24 + .52 * u), left + radius, right - radius);
    const cy = clamp(h * (.26 + .48 * v), top + radius, bottom - radius);
    const bendX = Math.min(15, w * .21), bendY = Math.min(13, h * .30);
    contour.setAttribute('d', [
      `M ${left + radius} ${top} Q ${cx} ${top + bendY} ${right - radius} ${top}`,
      `Q ${right} ${top} ${right} ${top + radius} Q ${right - bendX} ${cy} ${right} ${bottom - radius}`,
      `Q ${right} ${bottom} ${right - radius} ${bottom} Q ${cx} ${bottom - bendY} ${left + radius} ${bottom}`,
      `Q ${left} ${bottom} ${left} ${bottom - radius} Q ${left + bendX} ${cy} ${left} ${top + radius}`,
      `Q ${left} ${top} ${left + radius} ${top} Z`
    ].join(' '));
  }

  function draw(time) {
    frame = 0;
    if (!active) return;
    const rect = active.getBoundingClientRect();
    const {left, top, width, height} = rect;
    if (!width || !height || !active.isConnected || active.matches(blocked)) return hide();
    const u = keyboard ? .5 : clamp((pointerX - left) / width, 0, 1);
    const v = keyboard ? .5 : clamp((pointerY - top) / height, 0, 1);
    const listRow = menu?.matches('.landing-menu .menu-links');
    const compactChoice = grouped && !active.matches('.chapter-card') && height < rippleHeight && (width < rippleWidth || listRow);
    const nextMode = compactChoice ? 'glass' : 'ripple';
    if (mode !== nextMode) {
      mode = nextMode;
      if (mode === 'ripple') {
        active.style.setProperty('--water-x', (u * width) + 'px');
        active.style.setProperty('--water-y', (v * height) + 'px');
        position = null;
        lens.classList.remove('visible');
      } else {
        const style = getComputedStyle(active);
        lens.style.borderRadius = style.getPropertyValue('--curve-radius') || style.borderRadius;
        lens.style.cornerShape = style.cornerShape || 'squircle';
        lens.classList.add('visible');
      }
      active.setAttribute('data-droplet-target', mode);
    }
    if (mode === 'ripple') return;

    // Geometry follows the whole control. Pointer travel changes the light across it.
    const goal = {x:left + width / 2, y:top + height / 2, w:width, h:height, u, v};
    if (!position) {
      position = {...goal, u:.35, v:.25};
      const start = menu.querySelector('[data-glass]:is(' + selected + ')');
      if (start && start !== active && start.parentElement.closest(ownerSelector) === menu) {
        const from = start.getBoundingClientRect();
        if (from.width > 0 && from.width < rippleWidth && from.height > 0 && from.height < rippleHeight) {
          Object.assign(position, {x:from.left + from.width / 2, y:from.top + from.height / 2, w:from.width, h:from.height});
        }
      }
    }
    const dt = lastTime ? clamp(time - lastTime, 1, 48) : 16;
    lastTime = time;
    let moving = false;
    for (const key of Object.keys(goal)) {
      const light = key === 'u' || key === 'v';
      const delta = goal[key] - position[key];
      if (Math.abs(delta) > (light ? .002 : .08)) {
        position[key] += delta * (1 - Math.exp(-dt / (light ? 86 : 45)));
        moving = true;
      } else position[key] = goal[key];
    }
    // A little elongation while crossing the gap, with no scaling of glyphs.
    const stretchX = Math.min(9, Math.abs(goal.x - position.x) * .15);
    const stretchY = Math.min(6, Math.abs(goal.y - position.y) * .12);
    const w = position.w + stretchX, h = position.h + stretchY;
    const x = position.x - w / 2, y = position.y - h / 2;
    lens.style.width = w + 'px';
    lens.style.height = h + 'px';
    lens.style.setProperty('--rim-depth', clamp(h * .18, 4, 8) + 'px');
    lens.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
    if (listRow) {
      const panel = menu.getBoundingClientRect();
      lens.style.clipPath = `inset(${Math.max(0, panel.top - y)}px 0 ${Math.max(0, y + h - panel.bottom)}px 0)`;
    } else lens.style.clipPath = '';
    refractOutline(rect, x, y, w, h, position.u, position.v);
    lens.style.setProperty('--light-x', (12 + 47 * position.u) + '%');
    lens.style.setProperty('--light-y', (-60 + 28 * position.v) + '%');
    lens.style.setProperty('--return-x', (85 - 34 * position.u) + '%');
    if (moving) schedule();
    else lastTime = 0;
  }

  function aim(event, fromKeyboard = false) {
    const target = event.target.closest?.('[data-glass]');
    if (!target && !fromKeyboard && inActiveMenu(event.target)) {
      clearTimeout(leaveTimer);
      leaveTimer = 0;
      return;
    }
    if (reduced.matches || !target || target.matches(blocked) ||
        (target.matches('.statement') && event.target.closest('a'))) {
      if (active) leave();
      return;
    }
    clearTimeout(leaveTimer);
    leaveTimer = 0;
    if (active !== target) {
      if (active) {
        active.removeAttribute('data-droplet-target');
        resize.unobserve(active);
      }
      const previousMenu = menu;
      active = target;
      mode = null;
      refreshGroup();
      if (menu !== previousMenu) position = null;
      resize.observe(target);
    }
    keyboard = fromKeyboard;
    pointerX = event.clientX;
    pointerY = event.clientY;
    schedule();
  }
  document.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') aim(e); }, {passive:true});
  document.addEventListener('pointerover', e => { if (e.pointerType !== 'touch') aim(e); }, {passive:true});
  document.addEventListener('pointerout', e => { if (active && !active.contains(e.relatedTarget) && !inActiveMenu(e.relatedTarget)) leave(); }, {passive:true});
  document.addEventListener('pointerdown', e => { if (e.isPrimary) aim(e); }, {passive:true});
  document.addEventListener('pointerup', e => { if (e.pointerType === 'touch') leave(mode === 'ripple' ? 850 : 85); }, {passive:true});
  document.addEventListener('pointercancel', hide, {passive:true});
  document.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) aim(e, true); });
  document.addEventListener('focusout', e => { if (keyboard && active?.contains(e.target)) leave(); });
  function realign() {
    if (!active) return;
    if (!keyboard && !active.contains(document.elementFromPoint(pointerX, pointerY))) return hide();
    schedule();
  }
  document.addEventListener('scroll', realign, {capture:true, passive:true});
  window.addEventListener('resize', refreshGroup);
  window.addEventListener('blur', hide);
  window.addEventListener('pagehide', hide);
  reduced.addEventListener('change', hide);

  scan(document.body);
  new MutationObserver(records => {
    let menuChanged = false;
    for (const record of records) {
      for (const node of record.addedNodes) scan(node);
      if (menu && menu.contains(record.target) && (record.type === 'childList' || record.attributeName === 'hidden')) menuChanged = true;
    }
    if (active && (!active.isConnected || active.matches(blocked))) hide();
    else if (menuChanged) refreshGroup();
  }).observe(document.body, {childList:true, subtree:true, attributes:true, attributeFilter:['disabled','aria-disabled','class','hidden']});
})();
