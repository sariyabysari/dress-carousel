const wrapper = document.getElementById('swiperWrapper');
const infoCode = document.getElementById('info-code');
const infoName = document.getElementById('info-name');
const infoMat = document.getElementById('info-material');
const infoSty = document.getElementById('info-style');

let dresses = [];

function showError(message) {
  console.error(message);
  wrapper.replaceChildren();

  const slide = document.createElement('div');
  slide.className = 'swiper-slide';
  slide.textContent = message;
  wrapper.appendChild(slide);
}

function isValidDress(dress) {
  return dress
    && typeof dress.id === 'string'
    && typeof dress.file === 'string'
    && typeof dress.name === 'string'
    && typeof dress.material === 'string'
    && typeof dress.style === 'string';
}

async function init() {
  try {
    const res = await fetch('data/images.json');
    if (!res.ok) {
      throw new Error(`Could not load images.json (${res.status} ${res.statusText})`);
    }

    dresses = await res.json();
    if (!Array.isArray(dresses) || dresses.length === 0 || !dresses.every(isValidDress)) {
      throw new Error('images.json contains invalid dress data');
    }
  } catch (err) {
    showError('Error loading dress data.');
    return;
  }

  const fragments = document.createDocumentFragment();

  dresses.forEach((dress) => {
    const slide = document.createElement('div');
    slide.className = 'swiper-slide';

    const image = document.createElement('img');
    image.src = `images/${dress.file}?v=2`;
    image.alt = `${dress.name}, ${dress.material}, ${dress.style}`;
    image.loading = 'lazy';

    slide.appendChild(image);
    fragments.appendChild(slide);
  });

  wrapper.replaceChildren(fragments);

  if (typeof Swiper !== 'function') {
    showError('Error loading the carousel library.');
    return;
  }

  const swiper = new Swiper('.swiper', {
    loop: true,
    autoplay: {
      delay: 3000,
      disableOnInteraction: false,
      pauseOnMouseEnter: true
    },
    pagination: {
      el: '.swiper-pagination',
      clickable: true
    },
    navigation: {
      prevEl: '.swiper-button-prev',
      nextEl: '.swiper-button-next'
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
      init: () => updateInfo(swiper.realIndex),
      slideChange: () => updateInfo(swiper.realIndex)
    }
  });
}

function updateInfo(index) {
  const slide = dresses[index];
  if (!slide) {
    return;
  }

  infoCode.textContent = slide.id;
  infoName.textContent = slide.name;
  infoMat.textContent = slide.material;
  infoSty.textContent = slide.style;
}

init();