/* One-shot generator: reads mock-db-tables JSONs and writes matching .xlsx files. */
const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');

const SOURCE_DIR = path.resolve(__dirname, '..', 'projects', 'my-app', 'public', 'assets', 'mock-db-tables');
const CATALOG_PATH = path.join(SOURCE_DIR, 'catalog.json');

const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf-8'));

catalog.forEach((entry) => {
  const sourcePath = path.join(SOURCE_DIR, entry.file);
  const payload = JSON.parse(fs.readFileSync(sourcePath, 'utf-8'));
  const columnNames = (payload.columns || []).map((column) => column.name);
  const headers = columnNames.length ? columnNames : Object.keys(payload.rows[0] || {});

  const aoa = [headers].concat(
    payload.rows.map((row) => headers.map((name) => {
      const value = row[name];
      const declaredType = (payload.columns || []).find((column) => column.name === name)?.type;
      if (declaredType === 'number' && value !== '' && value !== null && value !== undefined) {
        const parsed = Number(String(value).replace(/,/g, ''));
        return Number.isFinite(parsed) ? parsed : value;
      }
      return value;
    })),
  );

  const workbook = XLSX.utils.book_new();
  const worksheet = XLSX.utils.aoa_to_sheet(aoa);
  XLSX.utils.book_append_sheet(workbook, worksheet, entry.name.slice(0, 31));

  const outputPath = path.join(SOURCE_DIR, entry.file.replace(/\.json$/i, '.xlsx'));
  XLSX.writeFile(workbook, outputPath);
  console.log(`Wrote ${path.basename(outputPath)} (${payload.rows.length} rows, ${headers.length} cols)`);
});
