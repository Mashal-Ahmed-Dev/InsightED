// backend/utils/simpleCsvParser.js

/**
 * Very simple CSV parser:
 * - First non-empty line is treated as header row
 * - Returns { headers: string[], rows: Array<object> }
 * - No support for quoted commas etc. (good enough for clean admin exports)
 *
 * @param {string} text
 * @returns {{ headers: string[], rows: object[] }}
 */
function parseCsv(text) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) return { headers: [], rows: [] };

  // Split logic that respects quotes
  const parseLine = (line) => {
    const values = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === "," && !inQuotes) {
        values.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    values.push(current.trim());
    return values;
  };

  const headers = parseLine(lines[0]);

  const rows = lines.slice(1).map((line) => {
    const values = parseLine(line);
    const obj = {};
    headers.forEach((h, idx) => {
      // Remove surrounding quotes if present from keys/values if desired,
      // but usually the trim() above handles whitespace. 
      // Ideally we strip quotes from the actual value content if it was quoted.
      let val = values[idx] !== undefined ? values[idx] : "";
      if (val.startsWith('"') && val.endsWith('"')) {
        val = val.slice(1, -1);
      }
      obj[h] = val;
    });
    return obj;
  });

  return { headers, rows };
}

module.exports = { parseCsv };
