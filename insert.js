// Roda dentro da página, via chrome.scripting: precisa ser autocontida (sem imports nem variáveis de fora).
// Devolve 'ok', 'readonly' ou null quando o frame não tem campo em foco.
export function insertInPage(value, plain) {
  // Só o frame que está de fato em foco responde; os outros guardam focos antigos.
  try {
    for (let w = window; w !== w.top; w = w.parent) if (w.parent.document.activeElement !== w.frameElement) return null;
  } catch { return null; }

  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  if (!el) return null;

  if (el.isContentEditable) {
    el.focus();
    return document.execCommand('insertText', false, value) ? 'ok' : null;
  }
  const textTypes = ['text', 'search', 'tel', 'url', 'email', 'password', 'number', 'date'];
  if (el.tagName !== 'TEXTAREA' && !(el.tagName === 'INPUT' && textTypes.includes(el.type))) return null;
  if (el.disabled || el.readOnly) return 'readonly';

  let text = value;
  const br = /^(\d\d)\/(\d\d)\/(\d{4})$/.exec(value);
  if (el.type === 'date') {
    if (!br) return 'mismatch';
    text = `${br[3]}-${br[2]}-${br[1]}`;
  } else if (el.type === 'number' || (el.maxLength >= 0 && value.length > el.maxLength)) {
    text = plain; // o campo não comporta a máscara
  }
  if (el.maxLength >= 0 && text.length > el.maxLength) return 'mismatch';

  // Setter nativo + eventos: necessário para React, Vue e Angular perceberem a mudança.
  const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, text);
  if (!el.value) return 'mismatch';
  el.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType: 'insertText', data: text }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  return 'ok';
}
