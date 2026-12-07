export function el(tag, text = '', parent, attributes = {}) {
  const node = document.createElement(tag);
  node.textContent = text;
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  parent?.append(node);
  return node;
}
export function button(text, fn, parent, attributes) {
  const node = el('button', text, parent, {type: 'button', ...attributes});
  node.addEventListener('click', fn);
  return node;
}
export function field(parent, label, type = 'text', value = '') {
  const wrapper = el('label', label, parent);
  const input = el('input', '', wrapper, {type});
  input.value = value;
  return input;
}
export function select(parent, label, values, selected) {
  const input = el('select', '', el('label', label, parent));
  for (const [value, name] of values) el('option', name, input, {value});
  if (selected !== undefined) input.value = selected;
  return input;
}
export function link(text, href, parent) { return el('a', text, parent, {href}); }
