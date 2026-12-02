// scytale cipher transform
import BaseTransformer from '../BaseTransformer.js';

export default new BaseTransformer({
    name: 'Scytale Cipher',
    priority: 60,
    category: 'cipher',
    key: 5,
    configurableOptions: [
        {
            id: 'columns',
            label: 'Columns (rod width)',
            type: 'number',
            default: 5,
            min: 2,
            max: 40,
            step: 1
        }
    ],
    _cols: function(options) {
        options = options || {};
        const c = options.columns !== undefined && options.columns !== ''
            ? Number(options.columns)
            : this.key;
        return parseInt(c, 10) || 5;
    },
    func: function(text, options) {
        const key = this._cols(options);
        if (key < 2) return text;
        
        // Remove spaces for encoding
        const cleaned = text.replace(/\s/g, '').toUpperCase();
        if (cleaned.length === 0) return text;
        
        // Calculate number of rows needed
        const numRows = Math.ceil(cleaned.length / key);
        
        // Fill grid row by row
        const grid = [];
        for (let i = 0; i < numRows; i++) {
            grid[i] = [];
            for (let j = 0; j < key; j++) {
                const idx = i * key + j;
                grid[i][j] = idx < cleaned.length ? cleaned[idx] : '';
            }
        }
        
        // Read column by column
        let result = '';
        for (let j = 0; j < key; j++) {
            for (let i = 0; i < numRows; i++) {
                if (grid[i][j]) {
                    result += grid[i][j];
                }
            }
        }
        
        return result;
    },
    reverse: function(text, options) {
        const key = this._cols(options);
        if (key < 2) return text;
        
        const cleaned = text.replace(/\s/g, '').toUpperCase();
        if (cleaned.length === 0) return text;
        
        // Calculate number of rows
        const numRows = Math.ceil(cleaned.length / key);
        
        // Fill grid column by column (reverse of encoding)
        const grid = [];
        for (let i = 0; i < numRows; i++) {
            grid[i] = new Array(key);
        }
        
        // The last row can be short, so only the first `remainder` columns
        // hold a letter in that row.
        const remainder = cleaned.length % key;
        let textIdx = 0;
        for (let j = 0; j < key; j++) {
            const colRows = remainder === 0 || j < remainder ? numRows : numRows - 1;
            for (let i = 0; i < colRows && textIdx < cleaned.length; i++) {
                grid[i][j] = cleaned[textIdx++];
            }
        }
        
        // Read row by row
        let result = '';
        for (let i = 0; i < numRows; i++) {
            for (let j = 0; j < key; j++) {
                if (grid[i][j]) {
                    result += grid[i][j];
                }
            }
        }
        
        return result;
    },
    preview: function(text, options) {
        if (!text) return '[scytale]';
        const result = this.func(text.slice(0, 10), options);
        return result.substring(0, 12) + (result.length > 12 ? '...' : '');
    },
    detector: function(text) {
        // Scytale produces scrambled text - similar to columnar transposition
        const cleaned = text.replace(/[\s]/g, '').toUpperCase();
        if (cleaned.length < 10) return false;
        if (!/^[A-Z]+$/.test(cleaned)) return false;
        
        // Check if it looks scrambled (not readable English)
        const commonWords = ['THE', 'AND', 'FOR', 'ARE', 'BUT', 'NOT', 'YOU'];
        const hasCommonWords = commonWords.some(word => cleaned.includes(word));
        if (hasCommonWords && cleaned.length < 30) return false;
        
        return true;
    }
});
