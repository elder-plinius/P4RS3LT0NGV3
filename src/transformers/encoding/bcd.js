// binary coded decimal (BCD) transform
import BaseTransformer from '../BaseTransformer.js';

export default new BaseTransformer({
    name: 'Binary Coded Decimal',
    priority: 300,
    category: 'encoding',
    func: function(text) {
        // Every UTF-16 code unit is written as five decimal digits so the
        // reverse can split the digit stream without separators.
        return Array.from({ length: text.length }, (_, i) => {
            const code = text.charCodeAt(i);
            return code.toString().padStart(5, '0').split('').map(d => {
                return parseInt(d, 10).toString(2).padStart(4, '0');
            }).join(' ');
        }).join(' ');
    },
    reverse: function(text) {
        const bcdGroups = text.trim().split(/\s+/);
        let digits = '';
        let result = '';

        for (const group of bcdGroups) {
            if (!/^[01]{4}$/.test(group)) continue;
            const digit = parseInt(group, 2);
            if (digit > 9) continue;
            digits += digit.toString();
            if (digits.length === 5) {
                const code = parseInt(digits, 10);
                if (code <= 65535) result += String.fromCharCode(code);
                digits = '';
            }
        }

        return result;
    },
    preview: function(text) {
        if (!text) return '[bcd]';
        return this.func(text.slice(0, 2));
    },
    detector: function(text) {
        const cleaned = text.trim().replace(/\s/g, '');
        return cleaned.length >= 4 && /^[01]+$/.test(cleaned) && cleaned.length % 4 === 0;
    }
});
