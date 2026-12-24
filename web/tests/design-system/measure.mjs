// A DOM-only, read-only collector shared by browser QA and Playwright. No backend calls.
export function measureControls() {
  const properties = [
    'height',
    'min-height',
    'max-height',
    'padding-top',
    'padding-right',
    'padding-bottom',
    'padding-left',
    'font-size',
    'line-height',
    'font-weight',
    'border-top-width',
    'border-radius',
    'border-top-color',
    'background-color',
    'color',
    'box-shadow',
    'outline-width',
    'outline-style',
    'outline-offset',
    'opacity',
  ];
  const elements = [...document.querySelectorAll('[data-check]')].map((el) => [
    el.getAttribute('data-check'),
    el,
  ]);
  for (const name of ['search', 'floating', 'customer-dark']) {
    const frame = document.querySelector(`[data-check="${name}"]`)?.closest('.ui-input-shell');
    if (frame) elements.push([name + '-frame', frame]);
  }
  return Object.fromEntries(
    elements.map(([name, el]) => {
      const css = getComputedStyle(el);
      return [name, Object.fromEntries(properties.map((p) => [p, css.getPropertyValue(p)]))];
    }),
  );
}
