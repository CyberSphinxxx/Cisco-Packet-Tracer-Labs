export const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
export const field = (id: string) => el<HTMLInputElement>(id);
export const select = (id: string) => el<HTMLSelectElement>(id);

export function make<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string, cls?: string) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
export function button(text: string, action: () => void, cls?: string) {
  const b = make('button', text, cls);
  b.type = 'button';
  b.onclick = action;
  return b;
}
export function labeled<T extends HTMLInputElement | HTMLSelectElement>(
  parent: HTMLElement,
  title: string,
  control: T,
) {
  const label = make('label', title);
  label.append(control);
  parent.append(label);
  return control;
}
export function input(parent: HTMLElement, title: string, value: string, kind = 'text') {
  const control = make('input');
  control.type = kind;
  control.value = value;
  control.autocomplete = 'off';
  control.spellcheck = false;
  return labeled(parent, title, control);
}
export function options(
  parent: HTMLElement,
  title: string,
  items: [number | string, string][],
  selected?: number | string,
) {
  const s = labeled(parent, title, make('select'));
  for (const [value, name] of items) s.add(new Option(name, String(value)));
  if (selected !== undefined) s.value = String(selected);
  return s;
}
export function submit(form: HTMLFormElement, text: string, run: () => void) {
  form.append(make('button', text, 'primary'));
  const errorMessage = make('span', undefined, 'form-error');
  errorMessage.setAttribute('role', 'alert');
  form.append(errorMessage);
  form.onsubmit = (event) => {
    event.preventDefault();
    errorMessage.textContent = '';
    try {
      run();
    } catch (error) {
      errorMessage.textContent = error instanceof Error ? error.message : 'Check your input.';
    }
  };
}
export function notice(message = '', error = false) {
  el('notice').textContent = message;
  el('notice').hidden = !message;
  el('notice').classList.toggle('problem', error);
}
export function problem(error: unknown) {
  const message = error instanceof Error ? error.message : 'Unknown error';
  if (el<HTMLDialogElement>('modal').open) el('dialog-error').textContent = message;
  else notice(message, true);
}
export function close() {
  el<HTMLDialogElement>('modal').close();
}
export function dialog(title: string) {
  el('dialog-title').textContent = title;
  el('dialog-error').textContent = '';
  const body = el('body');
  body.replaceChildren();
  el('close').onclick = close;
  const modal = el<HTMLDialogElement>('modal');
  if (!modal.open) modal.showModal();
  return body;
}
