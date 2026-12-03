/**
 * Tiny mustache-style renderer: "Hi {{contact.firstName}}" with dotted paths.
 * Missing values render as an empty string.
 */
export function renderTemplate(text = '', data = {}) {
  return String(text).replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, path) => {
    const value = path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), data);
    if (value == null) return '';
    if (value instanceof Date) return value.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    return String(value);
  });
}
