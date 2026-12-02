// quoted-printable encoding transform (RFC 2045)
import BaseTransformer from '../BaseTransformer.js';

export default new BaseTransformer({
    name: 'Quoted-Printable',
    priority: 70,
    category: 'encoding',
    func: function(text) {
        const bytes = new TextEncoder().encode(text);
        const tokens = [];

        for (let i = 0; i < bytes.length; i++) {
            const byte = bytes[i];
            // Printable ASCII (33-126) except = (61) can be used as-is
            // Space (32) can be used, but often encoded as =20
            // = (61) must be encoded as =3D
            if (byte >= 33 && byte <= 60 || byte >= 63 && byte <= 126) {
                tokens.push(String.fromCharCode(byte));
            } else if (byte === 32) {
                // Space can be space or =20
                tokens.push(' ');
            } else {
                // Encode as =XX
                tokens.push('=' + byte.toString(16).toUpperCase().padStart(2, '0'));
            }
        }

        // Soft line breaks: a line, including its trailing =, is at most 76
        // characters. A token (a character or an =XX escape) is never split
        // across two lines, which RFC 2045 does not allow.
        const lines = [];
        let currentLine = '';
        for (const token of tokens) {
            if (currentLine.length + token.length > 75) {
                lines.push(currentLine + '=');
                currentLine = token;
            } else {
                currentLine += token;
            }
        }
        if (currentLine) lines.push(currentLine);

        return lines.join('\r\n');
    },
    reverse: function(text) {
        try {
            // Remove soft line breaks (= at end of line)
            const cleaned = text.replace(/=\r?\n/g, '').replace(/=\r/g, '');
            const encoder = new TextEncoder();
            const bytes = [];

            for (let i = 0; i < cleaned.length; i++) {
                if (cleaned[i] === '=' && i + 2 < cleaned.length) {
                    const hex = cleaned.substring(i + 1, i + 3);
                    if (/^[0-9A-Fa-f]{2}$/.test(hex)) {
                        bytes.push(parseInt(hex, 16));
                        i += 2;
                        continue;
                    }
                }
                // A literal character keeps its own UTF-8 bytes
                const codePoint = cleaned.codePointAt(i);
                const char = String.fromCodePoint(codePoint);
                if (char.length > 1) i++;
                bytes.push(...encoder.encode(char));
            }

            return new TextDecoder().decode(new Uint8Array(bytes));
        } catch (e) {
            return text;
        }
    },
    preview: function(text) {
        if (!text) return '[qp]';
        const result = this.func(text.slice(0, 10));
        return result.substring(0, 20).replace(/\r?\n/g, ' ') + '...';
    },
    detector: function(text) {
        // Check for quoted-printable patterns (=XX hex codes)
        return /=([0-9A-F]{2})/i.test(text);
    }
});
