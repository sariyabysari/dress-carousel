# SariyaBySari

*Threads of Gold, Elegance untold ©*

A lightweight, responsive dress gallery that loads product metadata from JSON and displays it in a [Swiper](https://swiperjs.com/) carousel.

## Run locally

Because the app fetches JSON with the browser Fetch API, serve it over HTTP rather than opening `index.html` directly.

The build script requires `ffmpeg` to convert PNG and JPEG images to WebP.

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Add or update a product

Use this two-level structure:

```text
data/meta/<Product Type>/<Style>/<code>.json
images/<Product Type>/<Style>/<image-file>
```

For example:

```text
data/meta/Sarees/Banarasi Saree/DR-001.json
images/Sarees/Banarasi Saree/dress-01.png
```

The product type and style are inferred from the folder names. Add only the manually maintained fields:

   ```json
   {
     "id": "DR-002",
     "file": "dress-02.jpg",
     "material": "Cotton"
   }
   ```

3. Convert images and generate the combined data files:

   ```bash
   node build-json.js
   ```

The generator converts PNG/JPEG files to WebP, updates metadata to reference the WebP file, validates required fields, image paths, and duplicate product codes, and exits with a failure status if any metadata file is invalid. It skips conversion when the WebP file is already newer. The generated `data/images.json` and `data/categories.json` files are what the browser loads.

## Browse the collection

The page builds a two-level browser from `data/images.json`:

1. Choose a product type, such as **Sarees**.
2. Choose a style, such as **Banarasi Saree**.
3. The carousel shows only products in that leaf category.

Use **All** or **All Styles** to return to the complete collection.
Pinch or double-tap an image to zoom in, then drag to inspect details. Autoplay pauses while zoomed.

## Project structure

- `index.html` - page structure and external carousel dependency
- `style.css` - layout and responsive styling
- `script.js` - data loading, slide rendering, and carousel behavior
- `build-json.js` - validates and combines metadata files
- `data/meta/<Product Type>/<Style>/` - source metadata; folders populate product type and style
- `data/images.json` - generated product metadata consumed by the browser
- `data/categories.json` - generated category and style menu structure
- `images/<Product Type>/<Style>/` - product images
- `assets/sariya-mark.png` - SariyaBySari emblem used in the page header

## Verification performed

- JavaScript syntax was checked with `node --check`.
- The stylesheet reference and generated JSON data were checked against the repository files.
- The app now validates the fetched JSON shape and handles missing data or carousel-library failures explicitly.

## Suggested improvements

- Add automated tests for metadata generation and browser behavior.
- Add a `package.json` with repeatable scripts and pinned dependencies.
- Bundle Swiper locally instead of relying on a CDN so the app works without a third-party request.
- Validate that each metadata file references an existing image and reject duplicate IDs.
- Add a reduced-motion preference and a user control for autoplay.
- Add image dimensions or responsive image variants to reduce layout shifts and transfer size.
