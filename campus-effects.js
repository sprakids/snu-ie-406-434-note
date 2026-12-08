/* Decorative surfaces never write to study inputs or change focus. */
(() => {
  'use strict';
  const controls = 'button:not([data-theme-toggle]),.book-button,.landing-menu .menu-links > a,#wiki-toc nav a,.card-actions a,.site-header nav a,.chapter-tabs a,.info-nav a,.info-header nav a,.button-link,.campus-multi .statement';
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
  const svgNS = 'http://www.w3.org/2000/svg';
  const rim = document.createElementNS(svgNS, 'svg');
  const contour = document.createElementNS(svgNS, 'path');
  const edge = document.createElementNS(svgNS, 'path');
  edge.setAttribute('class', 'glass-edge');
  const face = document.createElement('div');
  face.className = 'campus-droplet-face';
  rim.setAttribute('focusable', 'false');
  rim.append(contour, edge);
  face.append(rim);
  lens.append(face);
  document.body.append(lens);
  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);
  let active, mode, position, frame = 0, lastTime = 0, leaveTimer;
  let pointerX, pointerY, keyboard = false;
  let menu = null, grouped = false;
  let touchId = null, lensRadius = 0;
  let choices = [];
  const inkLayers = new Map();
  const resize = new ResizeObserver(refreshGroup);

  function curve(w, h, radius) {
    const r = Math.min(radius, w / 2, h / 2);
    return `M${r} 0H${w-r}C${w} 0 ${w} 0 ${w} ${r}V${h-r}C${w} ${h} ${w} ${h} ${w-r} ${h}H${r}C0 ${h} 0 ${h} 0 ${h-r}V${r}C0 0 0 0 ${r} 0Z`;
  }

  function refreshGroup() {
    if (!active) return;
    const owner = active.parentElement?.closest(ownerSelector);
    menu = owner?.matches(menus) ? owner : null;
    choices = menu ? Array.from(menu.querySelectorAll('[data-glass]')).filter(item =>
      item.parentElement.closest(ownerSelector) === menu && item.getClientRects().length
    ) : [];
    grouped = choices.length > 1;
    schedule();
  }

  function releaseTouch() {
    touchId = null;
    active?.removeAttribute('data-campus-lift');
  }

  function hide() {
    releaseTouch();
    clearTimeout(leaveTimer);
    leaveTimer = 0;
    cancelAnimationFrame(frame);
    frame = lastTime = 0;
    if (active) {
      resize.unobserve(active);
      active.removeAttribute('data-droplet-target');
    }
    active = position = mode = menu = null;
    choices = [];
    clearInk();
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

  const graphemes = typeof Intl.Segmenter === 'function' && new Intl.Segmenter('ko', {granularity:'grapheme'});

  function clearInk(item) {
    for (const [control, layer] of inkLayers) {
      if (item && control !== item) continue;
      control.removeAttribute('data-refracted-ink');
      layer.host.remove();
      inkLayers.delete(control);
    }
  }

  // Measure the original line breaks before painting vector glyphs over the same text.
  // A hidden-from-AT shadow tree keeps the link's accessible name and textContent intact.
  function makeInk(control, rect) {
    const walker = document.createTreeWalker(control, NodeFilter.SHOW_TEXT);
    const host = document.createElement('span');
    host.className = 'campus-glass-ink';
    host.setAttribute('aria-hidden', 'true');
    host.inert = true;
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');
    svg.style.overflow = 'visible';
    const shadow = host.attachShadow({mode:'closed'});
    control.append(host);
    const origin = host.getBoundingClientRect();
    const controlColor = getComputedStyle(control).color;
    const range = document.createRange(), runs = [], glyphs = [];
    while (walker.nextNode()) {
      const node = walker.currentNode, parent = node.parentElement;
      if (!node.data.trim() || parent.closest('svg, textarea, select, script, style')) continue;
      const style = getComputedStyle(parent);
      if (style.visibility !== 'visible') continue;
      const group = document.createElementNS(svgNS, 'g');
      for (const key of ['fontFamily','fontWeight','fontSize','fontStyle','fontVariationSettings']) group.style[key] = style[key];
      // Resolve currentColor from the source, including selected and dark-theme states.
      group.style.fill = parent === control || style.color === controlColor ? 'currentColor' : style.color;
      svg.append(group);
      const run = [];
      for (const {index, segment} of graphemes.segment(node.data)) {
        if (!segment.trim()) continue;
        range.setStart(node, index);
        range.setEnd(node, index + segment.length);
        const box = range.getBoundingClientRect();
        if (!box.width || !box.height) continue;
        const text = document.createElementNS(svgNS, 'text');
        text.textContent = segment;
        group.append(text);
        run.push({text, left:box.left-origin.left, baseline:box.top-origin.top,
          cx:box.left-origin.left+box.width/2, cy:box.top-origin.top+box.height/2});
      }
      if (run.length) runs.push(run);
    }
    shadow.append(svg);
    for (const run of runs) {
      const ascent = -run[0].text.getExtentOfChar(0).y;
      for (const glyph of run) { glyph.baseline += ascent; glyphs.push(glyph); }
    }
    const layer = {host, glyphs, width:rect.width, height:rect.height, ox:origin.left-rect.left, oy:origin.top-rect.top};
    inkLayers.set(control, layer);
    if (glyphs.length) control.setAttribute('data-refracted-ink', '');
    return layer;
  }

  function refractInk(x, y, w, h, u, v) {
    if (!graphemes) return;
    const covered = new Map();
    for (const control of choices) {
      const box = control.getBoundingClientRect();
      if (box.height < rippleHeight && box.left < x+w && box.right > x && box.top < y+h && box.bottom > y &&
          !control.matches(blocked + ',.chapter-card')) covered.set(control, box);
    }
    for (const control of inkLayers.keys()) if (!covered.has(control)) clearInk(control);
    // A smooth dome with zero displacement and slope at its boundary. Its local
    // derivative bends and stretches each glyph outline directly at display resolution.
    for (const [control, box] of covered) {
      let layer = inkLayers.get(control);
      if (layer && (layer.width !== box.width || layer.height !== box.height)) { clearInk(control); layer = null; }
      layer ||= makeInk(control, box);
      for (const g of layer.glyphs) {
        const nx = (box.left + layer.ox + g.cx - x) * 2/w - 1;
        const ny = (box.top + layer.oy + g.cy - y) * 2/h - 1;
        const ax = Math.max(0, 1-nx*nx), ay = Math.max(0, 1-ny*ny);
        const dome = ax*ax*ay*ay;
        const dx = 3.4*nx + 2.6*(u-.5), dy = 3.4*ny - 2.2 + 2*(v-.5);
        const slopeX = -8*nx*ax*ay*ay/w, slopeY = -8*ny*ay*ax*ax/h;
        const a = 1 + (6.8/w)*dome + dx*slopeX, b = dy*slopeX;
        const c = dx*slopeY, d = 1 + (6.8/h)*dome + dy*slopeY;
        const lx = g.left-g.cx, ly = g.baseline-g.cy;
        g.text.setAttribute('transform', `matrix(${a} ${b} ${c} ${d} ${g.cx+dx*dome+a*lx+c*ly} ${g.cy+dy*dome+b*lx+d*ly})`);
      }
    }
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
    const listRow = menu?.matches('.landing-menu .menu-links, #wiki-toc nav');
    const compactChoice = grouped && !active.matches('.chapter-card') && height < rippleHeight && (width < rippleWidth || listRow);
    const nextMode = compactChoice ? 'glass' : 'ripple';
    if (mode !== nextMode) {
      mode = nextMode;
      if (mode === 'ripple') {
        active.style.setProperty('--water-x', (u * width) + 'px');
        active.style.setProperty('--water-y', (v * height) + 'px');
        position = null;
        clearInk();
        lens.classList.remove('visible');
      } else {
        const style = getComputedStyle(active);
        lensRadius = parseFloat(style.getPropertyValue('--curve-radius')) || parseFloat(style.borderTopLeftRadius) || 0;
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
        if (from.width > 0 && (from.width < rippleWidth || listRow) && from.height > 0 && from.height < rippleHeight) {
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
    // The glass stretches briefly while crossing the gap.
    const stretchX = Math.min(9, Math.abs(goal.x - position.x) * .15);
    const stretchY = Math.min(6, Math.abs(goal.y - position.y) * .12);
    const w = position.w + stretchX, h = position.h + stretchY;
    const x = position.x - w / 2, y = position.y - h / 2;
    lens.style.width = w + 'px';
    lens.style.height = h + 'px';
    // The same vector silhouette clips the highlights in WebKit and Chromium.
    const outline = curve(w, h, lensRadius);
    face.style.clipPath = "path('" + outline + "')";
    edge.setAttribute('d', outline);
    lens.style.setProperty('--rim-depth', clamp(h * .18, 4, 8) + 'px');
    lens.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
    if (listRow) {
      const panel = menu.getBoundingClientRect();
      const rail = menu.closest('.wiki-rail')?.getBoundingClientRect() || panel;
      lens.style.clipPath = `inset(${Math.max(0, Math.max(panel.top, rail.top) - y)}px 0 ${Math.max(0, y + h - Math.min(panel.bottom, rail.bottom))}px 0)`;
    } else lens.style.clipPath = '';
    refractOutline(rect, x, y, w, h, position.u, position.v);
    refractInk(x, y, w, h, position.u, position.v);
    lens.style.setProperty('--light-x', (12 + 47 * position.u) + '%');
    lens.style.setProperty('--light-y', (-60 + 28 * position.v) + '%');
    lens.style.setProperty('--return-x', (85 - 34 * position.u) + '%');
    if (moving) schedule();
    else lastTime = 0;
  }

  function aim(event, fromKeyboard = false, hit = event.target) {
    const target = hit?.closest?.('[data-glass]');
    if (!target && !fromKeyboard && event.type !== 'pointerdown' && inActiveMenu(hit)) {
      clearTimeout(leaveTimer);
      leaveTimer = 0;
      return;
    }
    if (reduced.matches || !target || target.matches(blocked) ||
        (target.matches('.statement') && hit.closest('a'))) {
      if (event.pointerType === 'touch' && event.type === 'pointerdown') hide();
      else if (active) leave();
      return;
    }
    clearTimeout(leaveTimer);
    leaveTimer = 0;
    if (active !== target) {
      if (active) {
        active.removeAttribute('data-campus-lift');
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
    if (active.matches('a.study-path')) active.setAttribute('data-campus-lift', event.pointerType || 'keyboard');
    keyboard = fromKeyboard;
    pointerX = event.clientX;
    pointerY = event.clientY;
    schedule();
    return true;
  }
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'touch') return aim(e);
    if (touchId !== e.pointerId || !active) return;
    // Touch implicitly captures the initial button, even over another menu item.
    const hit = document.elementFromPoint(e.clientX, e.clientY);
    if (active.contains(hit) || inActiveMenu(hit)) aim(e, false, hit);
    else hide();
  }, {passive:true});
  document.addEventListener('pointerover', e => { if (e.pointerType !== 'touch') aim(e); }, {passive:true});
  document.addEventListener('pointerout', e => {
    if (e.pointerType !== 'touch' && active && !active.contains(e.relatedTarget) && !inActiveMenu(e.relatedTarget)) leave();
  }, {passive:true});
  document.addEventListener('pointerdown', e => {
    if (!e.isPrimary) { if (e.pointerType === 'touch') hide(); return; }
    if (!aim(e)) return;
    if (e.pointerType === 'touch') {
      touchId = e.pointerId;
      // Paint even if the finger lifts before the next animation frame.
      cancelAnimationFrame(frame);
      draw(performance.now());
    }
    if (reduced.matches || mode !== 'ripple' || !active?.matches('a.study-path') || !active.contains(e.target)) return;
    const box = active.getBoundingClientRect();
    active.style.setProperty('--water-x', (e.clientX - box.left) / box.width * 100 + '%');
    active.style.setProperty('--water-y', (e.clientY - box.top) / box.height * 100 + '%');
    const wave = active.getAnimations?.({subtree:true})?.find(a => a.animationName === 'campus-water-drop');
    if (wave) { wave.currentTime = 0; wave.play(); }
  }, {passive:true});
  document.addEventListener('pointerup', e => {
    if (e.pointerId !== touchId) return;
    releaseTouch();
    leave(mode === 'ripple' ? 850 : 420);
  }, {passive:true});
  document.addEventListener('pointercancel', e => {
    if (e.pointerType !== 'touch' || e.pointerId === touchId) hide();
  }, {passive:true});
  document.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) aim(e, true); });
  document.addEventListener('focusout', e => { if (keyboard && active?.contains(e.target)) leave(); });
  function realign() {
    if (!active) return;
    if (!keyboard && !active.contains(document.elementFromPoint(pointerX, pointerY))) return hide();
    schedule();
  }
  document.addEventListener('scroll', realign, {capture:true, passive:true});
  window.addEventListener('resize', refreshGroup);
  window.visualViewport?.addEventListener('resize', realign, {passive:true});
  window.visualViewport?.addEventListener('scroll', realign, {passive:true});
  window.addEventListener('blur', hide);
  window.addEventListener('pagehide', hide);
  reduced.addEventListener('change', hide);
  document.fonts?.addEventListener('loadingdone', () => { clearInk(); schedule(); });
  new MutationObserver(() => { clearInk(); schedule(); }).observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']});

  scan(document.body);
  new MutationObserver(records => {
    let menuChanged = false;
    for (const record of records) {
      if (record.type === 'childList' && [...record.addedNodes, ...record.removedNodes].every(n => n.classList?.contains('campus-glass-ink'))) continue;
      const changed = record.target.parentElement?.closest('[data-refracted-ink]') || record.target.closest?.('[data-refracted-ink]');
      if (changed && inkLayers.has(changed)) { clearInk(changed); schedule(); }
      for (const node of record.addedNodes) scan(node);
      if (menu && menu.contains(record.target) && (record.type === 'childList' || record.attributeName === 'hidden')) menuChanged = true;
    }
    if (active && (!active.isConnected || active.matches(blocked))) hide();
    else if (menuChanged) refreshGroup();
  }).observe(document.body, {childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:['disabled','aria-disabled','aria-current','aria-pressed','aria-selected','class','hidden','open']});
})();
