// backend/utils/parseTabularFile.js
const fs = require("fs");
const path = require("path");
const xlsx = require("xlsx");
const { parseCsv } = require("./simpleCsvParser");

/**
 * Parse a tabular file (CSV or Excel) into:
 *   { headers: string[], rows: Array<object> }
 *
 * - CSV: uses simpleCsvParser
 * - Excel: reads first sheet and converts to JSON
 *
 * @param {string} filePath - path to uploaded file on disk
 * @param {string} originalName - original filename (to detect extension)
 * @returns {{ headers: string[], rows: object[] }}
 */
function parseTabularFile(filePath, originalName) {
  const ext = path.extname(originalName || "").toLowerCase();

  // Excel: .xlsx / .xls
  if (ext === ".xlsx" || ext === ".xls") {
    const workbook = xlsx.readFile(filePath);
    const firstSheetName = workbook.SheetNames[0];

    if (!firstSheetName) {
      return { headers: [], rows: [] };
    }

    const sheet = workbook.Sheets[firstSheetName];

    // Convert sheet to JSON
    const json = xlsx.utils.sheet_to_json(sheet, {
      defval: "", // empty cells => ""
      raw: false, // format values as strings where sensible
    });

    if (!json.length) {
      return { headers: [], rows: [] };
    }

    const headers = Object.keys(json[0]);
    return { headers, rows: json };
  }

  // Default: treat as CSV
  const text = fs.readFileSync(filePath, "utf-8");
  return parseCsv(text);
}

module.exports = { parseTabularFile };
