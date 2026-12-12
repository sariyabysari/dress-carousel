# Dress Carousel

A lightweight, responsive dress gallery that loads product metadata from JSON and displays it in a [Swiper](https://swiperjs.com/) carousel.

## Run locally

Because the app fetches JSON with the browser Fetch API, serve it over HTTP rather than opening `index.html` directly.

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Add or update a dress

1. Add the dress image to `images/`.
2. Add a JSON file in `data/meta/` with this shape:

   ```json
   {
     "id": "DR-002",
     "file": "dress-02.jpg",
     "name": "Example Dress",
     "material": "Cotton",
     "style": "Casual"
   }
   ```

3. Generate the combined data file:

   ```bash
   node build-json.js
   ```

The generator validates required fields and exits with a failure status if any metadata file is invalid. The generated `data/images.json` file is what the browser loads.

## Project structure

- `index.html` - page structure and external carousel dependency
- `style.css` - layout and responsive styling
- `script.js` - data loading, slide rendering, and carousel behavior
- `build-json.js` - validates and combines metadata files
- `data/meta/` - source metadata for individual dresses
- `data/images.json` - generated metadata consumed by the browser
- `images/` - dress images

## Verification performed

- JavaScript syntax was checked with `node --check`.
- The stylesheet reference and generated JSON data were checked against the repository files.
- The app now validates the fetched JSON shape and handles missing data or carousel-library failures explicitly.

## Suggested improvements

- Add automated tests for metadata generation and browser behavior.
- Add a `package.json` with repeatable scripts and pinned dependencies.
- Bundle Swiper locally instead of relying on a CDN so the app works without a third-party request.
- Validate that each metadata file references an existing image and reject duplicate IDs.
- Add explicit previous/next controls and a reduced-motion preference for autoplay.
- Add image dimensions or responsive image variants to reduce layout shifts and transfer size.
