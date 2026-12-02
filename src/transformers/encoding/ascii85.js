// ascii85 transform
import BaseTransformer from '../BaseTransformer.js';

export default new BaseTransformer({
    name: 'ASCII85',
    priority: 290,
    // Detector: ASCII85 has distinctive <~ ~> wrapper
    detector: function(text) {
        return text.startsWith('<~') && text.endsWith('~>');
    },
    
    func: function(text) {
            // Simple ASCII85 encoding implementation
            // Use TextEncoder to properly handle multi-byte UTF-8 characters
            const bytes = new TextEncoder().encode(text);
            let result = '<~';

            // Work in 4-byte groups with plain (non-bitwise) arithmetic. The
            // previous bit buffer used signed 32-bit shifts, so a final group
            // whose top bit was set (any non-ASCII tail) turned negative and
            // produced garbage characters.
            for (let i = 0; i < bytes.length; i += 4) {
                const count = Math.min(4, bytes.length - i);
                let value = 0;
                for (let j = 0; j < 4; j++) {
                    value = value * 256 + (j < count ? bytes[i + j] : 0);
                }

                if (count === 4 && value === 0) {
                    result += 'z';
                    continue;
                }

                const digits = [];
                for (let j = 0; j < 5; j++) {
                    digits.unshift(String.fromCharCode((value % 85) + 33));
                    value = Math.floor(value / 85);
                }
                // A partial group of n bytes is written as n + 1 characters
                result += digits.slice(0, count + 1).join('');
            }

            return result + '~>';
        },
        preview: function(text) {
            if (!text) return '[ascii85]';
            const full = this.func(text);
            return full.substring(0, 16) + (full.length > 16 ? '...' : '');
        },
        reverse: function(text) {
            // Check if it's a valid ASCII85 string
            if (!text.startsWith('<~') || !text.endsWith('~>')) {
                return text;
            }
            
            // Remove delimiters and whitespace
            text = text.substring(2, text.length - 2).replace(/\s+/g, '');
            
            const bytes = [];
            let i = 0;
            
            while (i < text.length) {
                // Handle 'z' special case (represents 4 zero bytes)
                if (text[i] === 'z') {
                    bytes.push(0, 0, 0, 0);
                    i++;
                    continue;
                }
                
                // Process a group of 5 characters
                if (i < text.length) {
                    let value = 0;
                    const groupSize = Math.min(5, text.length - i);
                    
                    // Convert the group to a 32-bit value
                    for (let j = 0; j < groupSize; j++) {
                        value = value * 85 + (text.charCodeAt(i + j) - 33);
                    }
                    
                    // Pad with 'u' (84) if needed for partial groups
                    for (let j = groupSize; j < 5; j++) {
                        value = value * 85 + 84;
                    }
                    
                    // Extract bytes from the value
                    // groupSize chars encodes (groupSize - 1) bytes
                    const bytesToWrite = groupSize - 1;
                    for (let j = 0; j < bytesToWrite; j++) {
                        bytes.push((value >>> ((3 - j) * 8)) & 0xFF);
                    }
                    
                    i += groupSize;
                } else {
                    break;
                }
            }
            
            // Use TextDecoder to properly handle UTF-8 multi-byte characters
            return new TextDecoder().decode(new Uint8Array(bytes));
        }

});
