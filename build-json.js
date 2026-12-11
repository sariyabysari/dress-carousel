// build-json.js
const fs = require('fs');
const path = require('path');

const META_DIR = path.join(__dirname, 'data', 'meta');
const OUT_FILE = path.join(__dirname, 'data', 'images.json');

function main() {
  const files = fs.readdirSync(META_DIR).filter(f => f.endsWith('.json'));
  const dresses = [];

  for (const file of files) {
    const content = fs.readFileSync(path.join(META_DIR, file), 'utf-8');
    try {
      const meta = JSON.parse(content);
      // Optional: validate required fields
      if (!meta.id || !meta.file || !meta.name) {
        console.warn(`⚠️  Skipping ${file}: missing required field(s)`);
        continue;
      }
      dresses.push(meta);
    } catch (e) {
      console.error(`❌  Invalid JSON in ${file}:`, e.message);
    }
  }

  // Sort by id (or any field you like)
  dresses.sort((a, b) => a.id.localeCompare(b.id));

  fs.writeFileSync(OUT_FILE, JSON.stringify(dresses, null, 2));
  console.log(`✅  Generated ${OUT_FILE} with ${dresses.length} dresses.`);
}

main();