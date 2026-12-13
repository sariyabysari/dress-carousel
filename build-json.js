// build-json.js
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const META_DIR = path.join(__dirname, 'data', 'meta');
const OUT_FILE = path.join(__dirname, 'data', 'images.json');
const CATEGORIES_OUT_FILE = path.join(__dirname, 'data', 'categories.json');
const IMAGE_DIR = path.join(__dirname, 'images');
const REQUIRED_FIELDS = ['id', 'file', 'material'];

function getMetaFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const entryPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      return getMetaFiles(entryPath);
    }

    return entry.isFile() && entry.name.endsWith('.json') ? [entryPath] : [];
  });
}

function getCategories(directory) {
  return fs.readdirSync(directory, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(productType => {
      const productTypeDirectory = path.join(directory, productType.name);
      const styles = fs.readdirSync(productTypeDirectory, { withFileTypes: true })
        .filter(entry => entry.isDirectory())
        .map(entry => entry.name)
        .sort((a, b) => a.localeCompare(b));

      return {
        productType: productType.name,
        styles
      };
    });
}

function main() {
  const files = getMetaFiles(META_DIR);
  const categories = getCategories(META_DIR);
  const dresses = [];
  const ids = new Set();
  let hasErrors = false;

  for (const filePath of files) {
    const relativeDirectory = path.relative(META_DIR, path.dirname(filePath));
    const folderParts = relativeDirectory.split(path.sep);
    const file = path.relative(META_DIR, filePath);
    const content = fs.readFileSync(filePath, 'utf-8');

    if (folderParts.length !== 2) {
      console.error(`❌  Skipping ${file}: metadata must be inside Product Type / Style folders`);
      hasErrors = true;
      continue;
    }

    try {
      const meta = JSON.parse(content);
      const missingFields = REQUIRED_FIELDS.filter(field => typeof meta[field] !== 'string' || !meta[field].trim());

      if (missingFields.length > 0) {
        console.error(`❌  Skipping ${file}: missing or invalid field(s): ${missingFields.join(', ')}`);
        hasErrors = true;
        continue;
      }

      if (path.basename(meta.file) !== meta.file) {
        console.error(`❌  Skipping ${file}: file must be an image filename, not a path`);
        hasErrors = true;
        continue;
      }

      if (ids.has(meta.id)) {
        console.error(`❌  Skipping ${file}: duplicate product code: ${meta.id}`);
        hasErrors = true;
        continue;
      }

      const imageFile = path.join(...folderParts, meta.file);
      const imagePath = path.join(IMAGE_DIR, imageFile);
      if (!fs.existsSync(imagePath)) {
        console.error(`❌  Skipping ${file}: image not found: ${imageFile}`);
        hasErrors = true;
        continue;
      }

      const imageVersion = crypto
        .createHash('sha256')
        .update(fs.readFileSync(imagePath))
        .digest('hex')
        .slice(0, 12);

      ids.add(meta.id);
      dresses.push({
        id: meta.id,
        file: imageFile.split(path.sep).join('/'),
        imageVersion,
        productType: folderParts[0],
        style: folderParts[1],
        material: meta.material
      });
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
  fs.writeFileSync(CATEGORIES_OUT_FILE, JSON.stringify(categories, null, 2));
  console.log(`✅  Generated ${OUT_FILE} with ${dresses.length} dresses.`);
  console.log(`✅  Generated ${CATEGORIES_OUT_FILE} with ${categories.length} product types.`);
}

main();