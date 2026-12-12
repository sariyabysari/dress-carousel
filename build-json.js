// build-json.js
const fs = require('fs');
const path = require('path');

const META_DIR = path.join(__dirname, 'data', 'meta');
const OUT_FILE = path.join(__dirname, 'data', 'images.json');
const IMAGE_DIR = path.join(__dirname, 'images');
const REQUIRED_FIELDS = ['id', 'file', 'name', 'material', 'style'];

function main() {
  const files = fs.readdirSync(META_DIR).filter(f => f.endsWith('.json'));
  const dresses = [];
  let hasErrors = false;

  for (const file of files) {
    const content = fs.readFileSync(path.join(META_DIR, file), 'utf-8');
    try {
      const meta = JSON.parse(content);
      const missingFields = REQUIRED_FIELDS.filter(field => typeof meta[field] !== 'string' || !meta[field].trim());

      if (missingFields.length > 0) {
        console.error(`❌  Skipping ${file}: missing or invalid field(s): ${missingFields.join(', ')}`);
        hasErrors = true;
        continue;
      }

      if (!fs.existsSync(path.join(IMAGE_DIR, meta.file))) {
        console.error(`❌  Skipping ${file}: image not found: ${meta.file}`);
        hasErrors = true;
        continue;
      }

      dresses.push(meta);
    } catch (e) {
      console.error(`❌  Invalid JSON in ${file}:`, e.message);
      hasErrors = true;
    }
  }

  dresses.sort((a, b) => a.id.localeCompare(b.id));

  if (hasErrors) {
    process.exitCode = 1;
    return;
  }

  fs.writeFileSync(OUT_FILE, JSON.stringify(dresses, null, 2));
  console.log(`✅  Generated ${OUT_FILE} with ${dresses.length} dresses.`);
}

main();