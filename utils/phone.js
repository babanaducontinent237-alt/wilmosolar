function normalizePhone(input) {
    const raw = String(input || '').trim();
    const digitsOnly = raw.replace(/[^\d+]/g, '');
    const plain = digitsOnly.replace(/\+/g, '');

    if (!plain) return '';
    if (plain.startsWith('237') && plain.length >= 12) return `+${plain}`;
    if (plain.startsWith('6') && plain.length === 9) return `+237${plain}`;
    if (digitsOnly.startsWith('+')) return digitsOnly;
    return plain;
}

function phoneCandidates(input) {
    const normalized = normalizePhone(input);
    const base = normalized.replace('+', '');
    const set = new Set();
    if (input) set.add(String(input).trim());
    if (normalized) set.add(normalized);
    if (base) set.add(base);
    if (base.startsWith('237')) set.add(base.slice(3));
    if (base.startsWith('6') && base.length === 9) {
        set.add(`237${base}`);
        set.add(`+237${base}`);
    }
    return Array.from(set).filter(Boolean);
}

function isValidPhone(input) {
    const normalized = normalizePhone(input);
    if (!normalized) return false;
    const digits = normalized.replace(/\D/g, '');
    if (/^2376\d{8}$/.test(digits)) return true;
    if (/^6\d{8}$/.test(digits)) return true;
    return digits.length >= 10 && digits.length <= 15;
}

module.exports = { normalizePhone, phoneCandidates, isValidPhone };
