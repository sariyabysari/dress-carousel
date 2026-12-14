const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const IMAGE_DIR = path.join(__dirname, 'images');
const OUT_FILE = path.join(__dirname, 'data', 'images.json');
const CATEGORIES_OUT_FILE = path.join(__dirname, 'data', 'categories.json');
const REQUIRED_FIELDS = ['id', 'material'];
const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const CONVERTIBLE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg']);

function getFiles(directory, predicate) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const entryPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      return getFiles(entryPath, predicate);
    }

    return entry.isFile() && predicate(entry.name) ? [entryPath] : [];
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

function findProductImage(metadataPath) {
  const directory = path.dirname(metadataPath);
  const baseName = path.basename(metadataPath, '.json');
  const matchingImages = fs.readdirSync(directory, { withFileTypes: true })
    .filter(entry => entry.isFile()
      && path.parse(entry.name).name === baseName
      && IMAGE_EXTENSIONS.has(path.extname(entry.name).toLowerCase()))
    .map(entry => path.join(directory, entry.name));
  const sourceImages = matchingImages.filter(filePath =>
    CONVERTIBLE_EXTENSIONS.has(path.extname(filePath).toLowerCase())
  );

  if (sourceImages.length > 1) {
    throw new Error(`Multiple source images match ${path.relative(IMAGE_DIR, metadataPath)}.`);
  }

  return sourceImages[0] || matchingImages.find(filePath =>
    path.extname(filePath).toLowerCase() === '.webp'
  );
}

function getOutputImage(sourcePath) {
  return CONVERTIBLE_EXTENSIONS.has(path.extname(sourcePath).toLowerCase())
    ? `${sourcePath.slice(0, -path.extname(sourcePath).length)}.webp`
    : sourcePath;
}

function convertImages(products) {
  const convertibleProducts = products.filter(product =>
    CONVERTIBLE_EXTENSIONS.has(path.extname(product.sourcePath).toLowerCase())
  );

  if (convertibleProducts.length > 0) {
    const ffmpeg = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' });
    if (ffmpeg.error || ffmpeg.status !== 0) {
      throw new Error('ffmpeg is required to convert images to WebP. Install ffmpeg and try again.');
    }
  }

  for (const product of convertibleProducts) {
    const outputPath = getOutputImage(product.sourcePath);
    const sourceStats = fs.statSync(product.sourcePath);
    const outputStats = fs.existsSync(outputPath) ? fs.statSync(outputPath) : null;

    if (!outputStats || sourceStats.mtimeMs > outputStats.mtimeMs) {
      const result = spawnSync('ffmpeg', [
        '-y',
        '-i',
        product.sourcePath,
        '-c:v',
        'libwebp',
        '-quality',
        '84',
        '-compression_level',
        '6',
        outputPath
      ], { encoding: 'utf8' });

      if (result.error || result.status !== 0) {
        const detail = result.stderr ? `: ${result.stderr.trim()}` : '';
        throw new Error(`Could not convert ${path.relative(IMAGE_DIR, product.sourcePath)} to WebP${detail}`);
      }

      console.log(`✅  Converted ${path.relative(IMAGE_DIR, product.sourcePath)} to WebP.`);
    }
  }
}

function main() {
  const categories = getCategories(IMAGE_DIR);
  const metadataFiles = getFiles(IMAGE_DIR, name => name.endsWith('.json'));
  const imageFiles = getFiles(IMAGE_DIR, name =>
    IMAGE_EXTENSIONS.has(path.extname(name).toLowerCase())
  );
  const metadataPaths = new Set(metadataFiles);
  const products = [];
  const ids = new Set();
  let hasErrors = false;

  for (const metadataPath of metadataFiles) {
    const relativeDirectory = path.relative(IMAGE_DIR, path.dirname(metadataPath));
    const folderParts = relativeDirectory.split(path.sep);
    const relativeMetadataPath = path.relative(IMAGE_DIR, metadataPath);

    if (folderParts.length !== 2) {
      console.error(`❌  Skipping ${relativeMetadataPath}: expected Product Type / Style folders`);
      hasErrors = true;
      continue;
    }

    let meta;
    try {
      meta = JSON.parse(fs.readFileSync(metadataPath, 'utf-8'));
    } catch (error) {
      console.error(`❌  Invalid JSON in ${relativeMetadataPath}: ${error.message}`);
      hasErrors = true;
      continue;
    }

    if (!meta || typeof meta !== 'object' || Array.isArray(meta)) {
      console.error(`❌  Skipping ${relativeMetadataPath}: metadata must be a JSON object`);
      hasErrors = true;
      continue;
    }

    const missingFields = REQUIRED_FIELDS.filter(field =>
      typeof meta[field] !== 'string' || !meta[field].trim()
    );

    if (missingFields.length > 0) {
      console.error(`❌  Skipping ${relativeMetadataPath}: missing or invalid field(s): ${missingFields.join(', ')}`);
      hasErrors = true;
      continue;
    }

    if (ids.has(meta.id)) {
      console.error(`❌  Skipping ${relativeMetadataPath}: duplicate product code: ${meta.id}`);
      hasErrors = true;
      continue;
    }

    let sourcePath;
    try {
      sourcePath = findProductImage(metadataPath);
    } catch (error) {
      console.error(`❌  Skipping ${relativeMetadataPath}: ${error.message}`);
      hasErrors = true;
      continue;
    }

    if (!sourcePath) {
      console.error(`❌  Skipping ${relativeMetadataPath}: no image with the same filename was found`);
      hasErrors = true;
      continue;
    }

    ids.add(meta.id);
    products.push({ meta, folderParts, sourcePath });
  }

  for (const imagePath of imageFiles) {
    const metadataPath = `${imagePath.slice(0, -path.extname(imagePath).length)}.json`;
    if (!metadataPaths.has(metadataPath)) {
      console.error(`❌  Image has no matching sidecar: ${path.relative(IMAGE_DIR, imagePath)}`);
      hasErrors = true;
    }
  }

  if (hasErrors) {
    process.exitCode = 1;
    return;
  }

  try {
    convertImages(products);
  } catch (error) {
    console.error(`❌  ${error.message}`);
    process.exitCode = 1;
    return;
  }

  const dresses = products.map(({ meta, folderParts, sourcePath }) => {
    const imagePath = getOutputImage(sourcePath);
    const relativeImagePath = path.relative(IMAGE_DIR, imagePath).split(path.sep).join('/');
    const imageVersion = crypto
      .createHash('sha256')
      .update(fs.readFileSync(imagePath))
      .digest('hex')
      .slice(0, 12);

    return {
      id: meta.id,
      file: relativeImagePath,
      imageVersion,
      productType: folderParts[0],
      style: folderParts[1],
      material: meta.material
    };
  }).sort((a, b) => a.id.localeCompare(b.id));

  fs.writeFileSync(OUT_FILE, JSON.stringify(dresses, null, 2));
  fs.writeFileSync(CATEGORIES_OUT_FILE, JSON.stringify(categories, null, 2));
  console.log(`✅  Generated ${OUT_FILE} with ${dresses.length} dresses.`);
  console.log(`✅  Generated ${CATEGORIES_OUT_FILE} with ${categories.length} product types.`);
}

main();
