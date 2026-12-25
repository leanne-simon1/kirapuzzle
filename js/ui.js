/** Small element builder. Text goes in as text nodes, so names can't inject markup. */
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'art') el.innerHTML = value; // only ever our own SVG strings
    else if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'vars') for (const [k, v] of Object.entries(value)) el.style.setProperty(k, v);
    else el.setAttribute(key, value === true ? '' : value);
  }
  el.append(...kids.flat().filter((kid) => kid !== null && kid !== undefined && kid !== false));
  return el;
}

const icon = (body) =>
  `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const ICONS = {
  back: icon('<path d="M15 5l-7 7 7 7"/>'),
  help: icon('<path d="M8.5 9a3.5 3.5 0 1 1 5 3.2c-1 .5-1.5 1.1-1.5 2.3"/><path d="M12 18.4v.1"/>'),
  settings: icon('<path d="M4 7h9M18 7h2M4 17h2M11 17h9"/><circle cx="15.5" cy="7" r="2.4"/><circle cx="8.5" cy="17" r="2.4"/>'),
  close: icon('<path d="M6 6l12 12M18 6L6 18"/>'),
  hint: icon('<path d="M9.5 17.5h5M10.5 20.5h3M12 3.5a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.2 1.1 2h5c0-.8.4-1.4 1.1-2A6 6 0 0 0 12 3.5z"/>'),
  eye: icon('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'),
  erase: icon('<path d="M8.5 19.5h11M14.8 5.2l4 4a1.6 1.6 0 0 1 0 2.3l-8 8H8l-3.6-3.6a1.6 1.6 0 0 1 0-2.3l8.1-8.4a1.6 1.6 0 0 1 2.3 0z"/>'),
  pencil: icon('<path d="M4.5 19.5l1-4L16 5l3 3L8.5 18.5z"/>'),
  fill: icon('<rect x="5" y="5" width="14" height="14" rx="2.5" fill="currentColor"/>'),
  cross: icon('<path d="M7 7l10 10M17 7L7 17"/>'),
  undo: icon('<path d="M8.5 5L4.5 9l4 4"/><path d="M4.5 9H14a5 5 0 0 1 0 10h-3"/>'),
  tick: icon('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  dice: icon('<rect x="4.5" y="4.5" width="15" height="15" rx="4"/><path d="M9 9v.01M15 9v.01M12 12v.01M9 15v.01M15 15v.01"/>'),
  star: '<svg class="star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.3l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.2l-5.9 3.1 1.2-6.5L2.5 9.2l6.6-.9z"/></svg>',
};

export const button = (label, onclick, { icon: name, kind = '', ...props } = {}) =>
  h('button', { type: 'button', class: `btn ${kind}`, onclick, ...props }, name && h('span', { class: 'btn-icon', art: ICONS[name] }), h('span', {}, label));

export const iconButton = (label, name, onclick) =>
  h('button', { type: 'button', class: 'icon-btn', 'aria-label': label, onclick, art: ICONS[name] });

export const starRow = (won, of = 3) =>
  h('span', { class: 'stars', role: 'img', 'aria-label': `${won} of ${of} stars` },
    ...Array.from({ length: of }, (_, i) => h('span', { class: i < won ? 'on' : '', art: ICONS.star })));

/** A modal sheet: slides from the bottom on phones, sits in the middle on tablets. */
export function sheet({ title, body = [], actions = [], locked = false, onclose, className = '' }) {
  const dialog = h('dialog', { class: `sheet ${className}`, 'aria-label': title });
  const close = () => dialog.close();
  dialog.append(
    h('div', { class: 'sheet-inner' },
      h('div', { class: 'sheet-head' }, h('h2', { tabindex: -1, autofocus: true }, title), !locked && iconButton('Close', 'close', close)),
      h('div', { class: 'sheet-body' }, ...body),
      actions.length ? h('div', { class: 'sheet-actions' }, ...actions) : null),
  );
  dialog.addEventListener('cancel', (e) => locked && e.preventDefault());
  dialog.addEventListener('click', (e) => e.target === dialog && !locked && close());
  dialog.addEventListener('close', () => {
    dialog.remove();
    onclose?.();
  });
  document.body.append(dialog);
  dialog.showModal();
  dialog.scrollTop = 0;
  return { close, el: dialog };
}

/** Timer that stops while help is open or the tab is hidden. After stop() waits never resolve. */
export class Clock {
  #waits = new Set();
  #reasons = new Set();
  #dead = false;

  wait(ms) {
    return new Promise((done) => {
      if (this.#dead) return;
      const w = { left: ms, done };
      this.#waits.add(w);
      if (!this.#reasons.size) this.#run(w);
    });
  }

  #run(w) {
    w.from = performance.now();
    w.timer = setTimeout(() => {
      this.#waits.delete(w);
      w.done();
    }, w.left);
  }

  pause(reason) {
    if (!this.#reasons.size) {
      for (const w of this.#waits) {
        clearTimeout(w.timer);
        w.left = Math.max(0, w.left - (performance.now() - w.from));
      }
    }
    this.#reasons.add(reason);
  }

  resume(reason) {
    if (!this.#reasons.delete(reason) || this.#reasons.size || this.#dead) return;
    for (const w of this.#waits) this.#run(w);
  }

  stop() {
    this.#dead = true;
    for (const w of this.#waits) clearTimeout(w.timer);
    this.#waits.clear();
  }
}

/** Which square of an SVG board is under the pointer. Returns null outside the grid. */
export function cellAt(svg, event, { cell = 10, left = 0, top = 0, cols, rows = cols }) {
  const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
  const c = Math.floor((p.x - left) / cell);
  const r = Math.floor((p.y - top) / cell);
  return r >= 0 && c >= 0 && r < rows && c < cols ? { r, c } : null;
}

/** Drag handling for SVG boards: one finger, captured, with the first and last events. */
export function dragBoard(svg, { down, move, up }) {
  let active = null;
  svg.addEventListener('pointerdown', (e) => {
    if (active !== null || e.button > 0) return;
    active = e.pointerId;
    svg.setPointerCapture(e.pointerId);
    down(e);
  });
  svg.addEventListener('pointermove', (e) => {
    if (e.pointerId !== active) return;
    for (const step of e.getCoalescedEvents?.() ?? []) move(step);
    move(e);
  });
  const end = (e) => {
    if (e.pointerId !== active) return;
    active = null;
    up?.(e);
  };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);
}
