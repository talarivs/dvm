// One-off generator for projects/my-app/public/assets/mock-db-tables/sales-by-region.xlsx.
// Produces a richer dataset with multiple categorical dimensions so the Global Filters
// feature in the self-service visualization wizard has something realistic to filter on.
//
// Run from repo root:   node scripts/generate-sales-by-region.cjs
const path = require('path');
const xlsx = require('xlsx');

const regions = [
  { region: 'North America', countries: ['USA', 'Canada'] },
  { region: 'Europe',        countries: ['Germany', 'UK'] },
  { region: 'APAC',          countries: ['Japan', 'Australia'] },
  { region: 'Latin America', countries: ['Brazil', 'Mexico'] },
];
const years      = [2023, 2024];
const quarters   = ['Q1', 'Q2', 'Q3', 'Q4'];
const categories = ['Hardware', 'Software', 'Services'];
const channels   = ['Direct', 'Partner', 'Online'];

// Seeded RNG so the file is deterministic and re-runs reproduce identical data.
let seed = 42;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const intBetween = (lo, hi) => Math.floor(lo + rand() * (hi - lo + 1));

const rows = [];
for (const r of regions) {
  for (const country of r.countries) {
    for (const year of years) {
      for (const quarter of quarters) {
        for (const category of categories) {
          for (const channel of channels) {
            // Skip ~30% of combinations so the dataset is not perfectly dense (more realistic).
            if (rand() < 0.3) continue;
            const baseRevenue = intBetween(8000, 45000);
            const units       = intBetween(40, 600);
            const profit      = Math.round(baseRevenue * (0.08 + rand() * 0.22));
            rows.push({
              Region: r.region,
              Country: country,
              Year: year,
              Quarter: quarter,
              Category: category,
              Channel: channel,
              Revenue: baseRevenue,
              Units: units,
              Profit: profit,
            });
          }
        }
      }
    }
  }
}

const ws = xlsx.utils.json_to_sheet(rows);
const wb = xlsx.utils.book_new();
xlsx.utils.book_append_sheet(wb, ws, 'Sales');

const outPath = path.join(__dirname, '..', 'projects', 'my-app', 'public', 'assets', 'mock-db-tables', 'sales-by-region.xlsx');
xlsx.writeFile(wb, outPath);

console.log(`Wrote ${rows.length} rows to ${outPath}`);
console.log('Columns:', Object.keys(rows[0]).join(', '));
console.log('Sample rows:');
console.log(rows.slice(0, 3));
