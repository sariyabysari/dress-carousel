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

Store each product's JSON sidecar beside its image:

```text
images/<Product Type>/<Style>/<image-name>.jpg
images/<Product Type>/<Style>/<image-name>.json
```

For example:

```text
images/Sarees/Banarasi Saree/dress-01.png
images/Sarees/Banarasi Saree/dress-01.json
```

The product type and style come from the folders. The sidecar filename must match the image filename, and its JSON contains that product's code and material:

```json
{
  "id": "DR-001",
  "material": "Cotton Blend"
}
```

Convert PNG/JPEG images and generate the combined data files:

```bash
node build-json.js
```

The generator converts PNG/JPEG files to WebP, validates that each image has a matching sidecar and unique product code, and generates `data/images.json` and `data/categories.json` for the site. It skips conversion when the WebP file is already newer. Category and style folders under `images/` are included even when empty.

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
- `build-json.js` - validates image sidecars, optimizes images, and generates site data
- `images/<Product Type>/<Style>/<image-name>.json` - per-product sidecar metadata
- `data/images.json` - generated product metadata consumed by the browser
- `data/categories.json` - generated category and style menu structure
- `images/<Product Type>/<Style>/` - product images and their sidecars
- `assets/sariya-mark.png` - SariyaBySari emblem used in the page header

## Verification performed

- JavaScript syntax was checked with `node --check`.
- The stylesheet reference and generated JSON data were checked against the repository files.
- The app now validates the fetched JSON shape and handles missing data or carousel-library failures explicitly.

## Suggested improvements

- Add automated tests for sidecar validation and browser behavior.
- Add a `package.json` with repeatable scripts and pinned dependencies.
- Bundle Swiper locally instead of relying on a CDN so the app works without a third-party request.
- Add a reduced-motion preference and a user control for autoplay.
- Add image dimensions or responsive image variants to reduce layout shifts and transfer size.
