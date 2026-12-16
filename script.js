const wrapper = document.getElementById('swiperWrapper');
const productCode = document.getElementById('productCode');
const productMaterial = document.getElementById('productMaterial');
const productTypeList = document.getElementById('productTypeList');
const styleList = document.getElementById('styleList');
const filterLists = [productTypeList, styleList];
const productCount = document.getElementById('productCount');

let dresses = [];
let categories = [];
let swiper = null;
let selectedProductType = 'All';
let selectedStyle = 'All';

function showError(message) {
  console.error(message);
  wrapper.replaceChildren();

  const slide = document.createElement('div');
  slide.className = 'swiper-slide';
  slide.textContent = message;
  wrapper.appendChild(slide);
}

function createButton(label, value, selected, onClick, className = 'category-button') {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = label;
  button.dataset.value = value;
  button.setAttribute('aria-pressed', String(selected));
  button.addEventListener('click', onClick);
  return button;
}

function buildCategoryBrowser() {
  const productTypes = categories.map(category => category.productType);
  productTypeList.replaceChildren(
    createButton('All', 'All', selectedProductType === 'All', () => selectProductType('All'))
  );

  productTypes.forEach(productType => {
    productTypeList.appendChild(
      createButton(productType, productType, selectedProductType === productType, () => selectProductType(productType))
    );
  });

  renderStyleButtons();
}

function renderStyleButtons() {
  const selectedCategory = categories.find(category => category.productType === selectedProductType);
  const styles = selectedProductType === 'All'
    ? [...new Set(categories.flatMap(category => category.styles))].sort()
    : selectedCategory?.styles ?? [];

  styleList.replaceChildren(
    createButton('All Styles', 'All', selectedStyle === 'All', () => selectStyle('All'), 'category-button style-button')
  );

  styles.forEach(style => {
    styleList.appendChild(
      createButton(style, style, selectedStyle === style, () => selectStyle(style), 'category-button style-button')
    );
  });

  updateScrollHints();
}

function updateScrollHints() {
  filterLists.forEach(list => {
    const scrollContainer = list.parentElement;
    const maxScrollLeft = list.scrollWidth - list.clientWidth;
    const canScrollLeft = list.scrollLeft > 1;
    const canScrollRight = list.scrollLeft < maxScrollLeft - 1;
    const scrollButton = scrollContainer.querySelector('.scroll-arrow');

    scrollContainer.classList.toggle('can-scroll-left', canScrollLeft);
    scrollContainer.classList.toggle('can-scroll-right', canScrollRight);
    scrollButton.textContent = canScrollRight ? '›' : '‹';
    scrollButton.setAttribute(
      'aria-label',
      `Scroll ${list.dataset.scrollLabel} ${canScrollRight ? 'right' : 'left'}`
    );
    scrollButton.disabled = !canScrollLeft && !canScrollRight;
  });
}

function selectProductType(productType) {
  selectedProductType = productType;
  selectedStyle = 'All';
  buildCategoryBrowser();
  renderSelectedProducts();
}

function selectStyle(style) {
  selectedStyle = style;
  renderStyleButtons();
  renderSelectedProducts();
}

function isValidDress(dress) {
  return dress
    && typeof dress.id === 'string'
    && typeof dress.file === 'string'
    && typeof dress.imageVersion === 'string'
    && typeof dress.productType === 'string'
    && typeof dress.material === 'string'
    && typeof dress.style === 'string';
}

function isValidCategory(category) {
  return category
    && typeof category.productType === 'string'
    && category.productType.trim().length > 0
    && Array.isArray(category.styles)
    && category.styles.every(style => typeof style === 'string' && style.trim().length > 0);
}

async function init() {
  try {
    const [dressesResponse, categoriesResponse] = await Promise.all([
      fetch('data/images.json'),
      fetch('data/categories.json')
    ]);

    if (!dressesResponse.ok) {
      throw new Error(`Could not load images.json (${dressesResponse.status} ${dressesResponse.statusText})`);
    }

    if (!categoriesResponse.ok) {
      throw new Error(`Could not load categories.json (${categoriesResponse.status} ${categoriesResponse.statusText})`);
    }

    [dresses, categories] = await Promise.all([
      dressesResponse.json(),
      categoriesResponse.json()
    ]);

    if (!Array.isArray(dresses) || !dresses.every(isValidDress)) {
      throw new Error('images.json contains invalid dress data');
    }

    if (!Array.isArray(categories) || categories.length === 0 || !categories.every(isValidCategory)) {
      throw new Error('categories.json contains invalid category data');
    }

    const stylesByProductType = new Map(categories.map(category =>
      [category.productType, new Set(category.styles)]
    ));
    if (dresses.some(dress => !stylesByProductType.get(dress.productType)?.has(dress.style))) {
      throw new Error('images.json contains a product with an unknown category or style');
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('Error loading dress data:', err);
    showError(`Error loading dress data: ${message}`);
    return;
  }

  buildCategoryBrowser();
  filterLists.forEach(list => {
    list.addEventListener('scroll', updateScrollHints, { passive: true });
    list.parentElement.querySelector('.scroll-arrow').addEventListener('click', () => {
      const direction = list.parentElement.classList.contains('can-scroll-right') ? 1 : -1;
      list.scrollBy({
        left: direction * list.clientWidth * 0.75,
        behavior: 'smooth'
      });
    });
  });
  window.addEventListener('resize', updateScrollHints);
  updateScrollHints();

  if (typeof Swiper !== 'function') {
    showError('Error loading the carousel library.');
    return;
  }

  renderSelectedProducts();
}

function renderSelectedProducts() {
  const filteredDresses = dresses.filter(dress =>
    (selectedProductType === 'All' || dress.productType === selectedProductType)
    && (selectedStyle === 'All' || dress.style === selectedStyle)
  );

  const fragments = document.createDocumentFragment();

  filteredDresses.forEach((dress, index) => {
    const slide = document.createElement('div');
    slide.className = 'swiper-slide';

    const image = document.createElement('img');
    image.src = `images/${dress.file}?v=${encodeURIComponent(dress.imageVersion)}`;
    image.alt = `${dress.productType}, ${dress.style}, ${dress.material}`;
    image.loading = index === 0 ? 'eager' : 'lazy';
    image.decoding = 'async';
    if (index === 0) {
      image.fetchPriority = 'high';
    }

    const zoomContainer = document.createElement('div');
    zoomContainer.className = 'swiper-zoom-container';
    zoomContainer.appendChild(image);
    slide.appendChild(zoomContainer);
    fragments.appendChild(slide);
  });

  wrapper.replaceChildren(fragments);
  productCount.textContent = `${filteredDresses.length} ${filteredDresses.length === 1 ? 'product' : 'products'}`;

  if (swiper) {
    swiper.destroy(true, true);
    swiper = null;
  }

  if (filteredDresses.length === 0) {
    updateInfo(null);
    return;
  }

  const hasMultipleSlides = filteredDresses.length > 1;
  const shouldAutoplay = hasMultipleSlides
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  swiper = new Swiper('.swiper', {
    loop: hasMultipleSlides,
    watchOverflow: true,
    autoplay: shouldAutoplay
      ? {
          delay: 3000,
          disableOnInteraction: false,
          pauseOnMouseEnter: true
        }
      : false,
    pagination: {
      el: '.swiper-pagination',
      clickable: true
    },
    navigation: {
      prevEl: '.swiper-button-prev',
      nextEl: '.swiper-button-next'
    },
    zoom: {
      maxRatio: 3
    },
    keyboard: {
      enabled: true
    },
    a11y: {
      enabled: true
    },
    slidesPerView: 1,
    spaceBetween: 10,
    on: {
      init: instance => updateInfo(filteredDresses[instance.realIndex]),
      slideChange: instance => updateInfo(filteredDresses[instance.realIndex]),
      zoomChange: (instance, scale) => {
        if (!shouldAutoplay) {
          return;
        }

        if (scale > 1) {
          instance.autoplay.pause();
        } else {
          instance.autoplay.resume();
        }
      }
    }
  });
}

function updateInfo(slide) {
  if (!slide) {
    productCode.textContent = '';
    productMaterial.textContent = '';
    syncCurrentProductSelection(null);
    return;
  }

  productCode.textContent = slide.id;
  productMaterial.textContent = slide.material;
  syncCurrentProductSelection(slide);
}

function syncCurrentProductSelection(slide) {
  const productType = slide?.productType ?? selectedProductType;
  const style = slide?.style ?? selectedStyle;

  productTypeList.querySelectorAll('.category-button').forEach(button => {
    button.setAttribute('aria-current', String(productType !== 'All' && button.dataset.value === productType));
  });

  styleList.querySelectorAll('.category-button').forEach(button => {
    button.setAttribute('aria-current', String(style !== 'All' && button.dataset.value === style));
  });
}

init();