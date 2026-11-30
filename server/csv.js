// CSV writing with a guard against spreadsheet formula injection.

export function csvCell(value) {
  let s = value == null ? '' : String(value);
  // A cell starting with one of these is run as a formula by Excel / Sheets.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export function toCsv(header, rows) {
  const lines = [header, ...rows].map((r) => r.map(csvCell).join(','));
  return '﻿' + lines.join('\r\n') + '\r\n';
}
