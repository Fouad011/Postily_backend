export function escapeRegex(input: string): string {
  const special = ['.', '*', '+', '?', '^', '$', '{', '}', '(', ')', '|', '[', ']', '\\'];
  let out = '';
  for (const ch of input) {
    out += special.includes(ch) ? '\\' + ch : ch;
  }
  return out;
}
