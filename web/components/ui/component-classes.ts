/** Keep stable integration hooks while CSS Modules own the implementation. */
export function componentClasses(
  styles: Readonly<Record<string, string>>,
  classes: string | undefined,
) {
  const names = (classes ?? '').split(/\s+/).filter(Boolean);
  return [...new Set([...names, ...names.map((name) => styles[name]).filter(Boolean)])].join(' ');
}
