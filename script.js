const wrapper = document.getElementById('swiperWrapper');
const infoCode = document.getElementById('info-code');
const infoName = document.getElementById('info-name');
const infoMat = document.getElementById('info-material');
const infoSty = document.getElementById('info-style');

let swiper = null;
let dresses = [];

async function init() {
  try {
    const res = await fetch('data/images.json');
    if (!res.ok) throw new Error('Could not load images.json');
    dresses = await res.json();
  } catch (err) {
    console.error(err);
    wrapper.innerHTML = '<div class="swiper-slide">Error loading dress data.</div>';
    return;
  }

  // Build slides from JSON
  wrapper.innerHTML = dresses.map((d, i) => `
    <div class="swiper-slide" 
         data-id="${d.id}" 
         data-name="${d.name}" 
         data-material="${d.material}" 
         data-style="${d.style}">
      <img src="images/${d.file}" alt="${d.name} ${d.material} ${d.style}" loading="lazy">
    </div>
  `).join('');

  // Initialize Swiper
  swiper = new Swiper('.swiper', {
    loop: true,
    autoplay: { delay: 3000 },
    pagination: { el: '.swiper-pagination' },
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
  if (!slide) return;
  infoCode.textContent = slide.id;
  infoName.textContent = slide.name;
  infoMat.textContent = slide.material;
  infoSty.textContent = slide.style;
}

init();