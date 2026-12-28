/** The four road signs. Each has its own shape, so they don't depend on colour alone. */
import type { Label } from './labels';

const shapes: Record<Label, string> = {
  go: '<rect class="edge" x="3" y="3" width="58" height="58" rx="9" fill="#0A7A46"/><path d="M18 33l10 10 19-21" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>',
  quiet: '<rect x="5.5" y="5.5" width="53" height="53" rx="7" fill="#fff" stroke="#0A7A46" stroke-width="5"/><path d="M23.5 26a8.5 8.5 0 1 1 13 7.200c-3 1.900-4.5 3.300-4.5 6.300" fill="none" stroke="#0A7A46" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="48" r="3.400" fill="#0A7A46"/>',
  plus: '<rect x="12" y="12" width="40" height="40" rx="5" transform="rotate(45 32 32)" fill="#FFCD00" stroke="#10131A" stroke-width="3"/><path d="M32 21v22M21 32h22" stroke="#10131A" stroke-width="6" stroke-linecap="round"/>',
  must: '<circle class="edge" cx="32" cy="32" r="29" fill="#C81E26"/><rect x="14" y="26" width="36" height="12" rx="2" fill="#fff"/>',
};

export function sign(label: Label): Node {
  const template = document.createElement('template');
  template.innerHTML = `<svg class="sign" aria-hidden="true" width="40" height="40" viewBox="0 0 64 64">${shapes[label]}</svg>`;
  return template.content;
}
