export function escapeRegex(input) {
    const special = ['.', '*', '+', '?', '^', '$', '{', '}', '(', ')', '|', '[', ']', '\\'];
    let out = '';
    for (const ch of input) {
        out += special.includes(ch) ? '\\' + ch : ch;
    }
    return out;
}
