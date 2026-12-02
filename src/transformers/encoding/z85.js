// z85 encoding (ZeroMQ Base85)
import BaseTransformer from '../BaseTransformer.js';

export default new BaseTransformer({
    name: 'Z85',
    priority: 250,
    category: 'encoding',
    // Z85 uses a different character set than standard Base85
    charset: '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ.-:+=^!/*?&<>()[]{}@%$#',
    func: function(text) {
        const bytes = new TextEncoder().encode(text);
        let result = '';

        // Z85 encodes 4 bytes into 5 characters. The last group is padded with
        // zero bytes, which reverse() strips again.
        for (let i = 0; i < bytes.length; i += 4) {
            const chunk = Array.from(bytes.slice(i, i + 4));
            while (chunk.length < 4) chunk.push(0);

            // Plain arithmetic: a bitwise shift would turn a byte >= 0x80 in
            // the first position into a negative 32-bit value.
            let value = 0;
            for (let j = 0; j < 4; j++) {
                value = value * 256 + chunk[j];
            }

            // Convert to base 85 (5 digits)
            const z85Chars = [];
            for (let j = 0; j < 5; j++) {
                z85Chars.unshift(this.charset[value % 85]);
                value = Math.floor(value / 85);
            }

            result += z85Chars.join('');
        }

        return result;
    },
    reverse: function(text) {
        const bytes = [];

        // Z85 decodes 5 characters into 4 bytes
        for (let i = 0; i < text.length; i += 5) {
            const chunk = text.substring(i, i + 5);
            if (chunk.length < 5) break;

            // Convert 5 base-85 digits to a 32-bit integer
            let value = 0;
            for (const char of chunk) {
                const idx = this.charset.indexOf(char);
                if (idx === -1) return ''; // Invalid character
                value = value * 85 + idx;
            }

            // Extract 4 bytes
            bytes.push(Math.floor(value / 16777216) & 0xFF);
            bytes.push((value >>> 16) & 0xFF);
            bytes.push((value >>> 8) & 0xFF);
            bytes.push(value & 0xFF);
        }

        // Remove the zero padding of the last group. Nothing is remembered
        // between calls, so any Z85 string decodes the same way.
        while (bytes.length > 0 && bytes[bytes.length - 1] === 0) {
            bytes.pop();
        }

        try {
            return new TextDecoder().decode(new Uint8Array(bytes));
        } catch (e) {
            return '';
        }
    },
    preview: function(text) {
        if (!text) return '[z85]';
        const result = this.func(text.slice(0, 4));
        return result.substring(0, 10) + '...';
    },
    detector: function(text) {
        // Z85 uses specific character set
        const z85Pattern = /^[0-9a-zA-Z.\-:+=^!\/\*\?&<>()\[\]{}@%$#]+$/;
        return text.length >= 5 && z85Pattern.test(text) && text.length % 5 === 0;
    }
});
