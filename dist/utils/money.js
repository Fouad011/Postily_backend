export const MAD_CENTIMES = 100;
export function toCentimes(amount) {
    const n = typeof amount === 'string' ? Number(amount) : amount;
    if (!Number.isFinite(n))
        throw new Error('Invalid money amount');
    const cents = Math.round((n + Number.EPSILON) * MAD_CENTIMES);
    if (!Number.isFinite(cents))
        throw new Error('Invalid money amount');
    return cents;
}
export function fromCentimes(centimes) {
    return Number((centimes / MAD_CENTIMES).toFixed(2));
}
export function formatMad(centimes) {
    return fromCentimes(centimes).toFixed(2);
}
export function assertNonNegativeCentimes(centimes, label = 'Amount') {
    if (!Number.isInteger(centimes) || centimes < 0) {
        throw new Error(`${label} must be a non-negative integer (centimes)`);
    }
}
