// =========================================================
// إعدادات خريطة جامعة سعد دحلب البليدة 1 (مقيدة بالحرم والإقامات)
// =========================================================
const BLIDA1_CENTER = [36.5048, 2.8768];

// حدود موسّعة لتشمل الكليات والمعاهد والمداخل 1-3 والإقامات 2-3-4
const BLIDA1_BOUNDS = L.latLngBounds(
  [36.4950, 2.8640], // الجنوب الغربي
  [36.5150, 2.8890]  // الشمال الشرقي
);

const map = L.map('campus-map', {
  center: BLIDA1_CENTER,
  zoom: 16,
  minZoom: 15,
  maxZoom: 19,
  maxBounds: BLIDA1_BOUNDS,
  maxBoundsViscosity: 1.0
});

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '&copy; OpenStreetMap - Blida 1'
}).addTo(map);

function createPinIcon(color) {
  return L.divIcon({
    className: 'custom-pin',
    html: `<div style="
      background:${color};
      width:18px;
      height:18px;
      border-radius:50%;
      border:3px solid #fff;
      box-shadow:0 2px 6px rgba(0,0,0,0.4);
    "></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9]
  });
}

const lostIcon = createPinIcon('#d32f2f');
const foundIcon = createPinIcon('#2e7d32');
const draftIcon = createPinIcon('#0d47a1');

// =========================================================
// طبقة البيانات (جاهزة للربط مع Backend الفريق لاحقاً)
// =========================================================
const STORAGE_KEY = 'blida1_lost_found_reports_v2';

const INITIAL_REPORTS = [
  {
    id: 1,
    type: 'LOST',
    title: 'بطاقة طالب + بطاقة النقل الجامعي',
    category: 'وثائق وبطاقات',
    zone: 'كلية العلوم (الإعلام الآلي / الرياضيات)',
    description: 'ضاعت صباح اليوم قرب مدرجات الإعلام الآلي.',
    contact: '0554123456',
    lat: 36.5056,
    lng: 2.8774,
    date: '2026-12-22',
    image: ''
  },
  {
    id: 2,
    type: 'FOUND',
    title: 'سلسلة مفاتيح مع ميدالية زرقاء',
    category: 'مفاتيح',
    zone: 'المكتبة المركزية',
    description: 'وجدتها فوق طاولة المراجعة بالطابق الأول.',
    contact: '0661987654',
    lat: 36.5042,
    lng: 2.8761,
    date: '2026-12-22',
    image: ''
  },
  {
    id: 3,
    type: 'LOST',
    title: 'شاحن حاسوب محمول Lenovo',
    category: 'هواتف وإلكترونيات',
    zone: 'معهد الهندسة المعمارية والتعمير (Architecture et Urbanisme)',
    description: 'نسيته في قاعة الرسم بعد حصة الأعمال الموجهة.',
    contact: 'https://instagram.com/blida1.student',
    lat: 36.5035,
    lng: 2.8782,
    date: '2026-12-21',
    image: ''
  }
];

function loadReports() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    return JSON.parse(saved);
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_REPORTS));
  return [...INITIAL_REPORTS];
}

function saveReports(reports) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
}

let reports = loadReports();
let currentFilter = 'ALL';
let currentSearch = '';
let uploadedImageDataUrl = '';
let draftMarker = null;
const markersLayer = L.layerGroup().addTo(map);

// =========================================================
// اختيار الموقع بالنقر على الخريطة
// =========================================================
const latInput = document.getElementById('lat-input');
const lngInput = document.getElementById('lng-input');
const coordsDisplay = document.getElementById('coords-display');

map.on('click', (e) => {
  const { lat, lng } = e.latlng;
  latInput.value = lat.toFixed(6);
  lngInput.value = lng.toFixed(6);
  coordsDisplay.textContent = `تم تحديد النقطة (${lat.toFixed(5)}, ${lng.toFixed(5)}) داخل الجامعة`;

  if (draftMarker) {
    draftMarker.setLatLng([lat, lng]);
  } else {
    draftMarker = L.marker([lat, lng], { icon: draftIcon })
      .addTo(map)
      .bindPopup('موقع البلاغ الجديد')
      .openPopup();
  }
});

// =========================================================
// التعامل مع الكاميرا والمعرض (Gallery)
// =========================================================
const cameraInput = document.getElementById('camera-input');
const galleryInput = document.getElementById('gallery-input');
const previewWrapper = document.getElementById('image-preview-wrapper');
const imagePreview = document.getElementById('image-preview');
const removeImageBtn = document.getElementById('remove-image-btn');

function handleImageSelect(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (event) => {
    uploadedImageDataUrl = event.target.result;
    imagePreview.src = uploadedImageDataUrl;
    previewWrapper.classList.remove('hidden');
  };
  reader.readAsDataURL(file);
}

cameraInput.addEventListener('change', (e) => handleImageSelect(e.target.files[0]));
galleryInput.addEventListener('change', (e) => handleImageSelect(e.target.files[0]));

removeImageBtn.addEventListener('click', () => {
  uploadedImageDataUrl = '';
  cameraInput.value = '';
  galleryInput.value = '';
  imagePreview.src = '';
  previewWrapper.classList.add('hidden');
});

// =========================================================
// تنسيق رابط التواصل
// =========================================================
function buildContactHref(contactValue) {
  const clean = contactValue.trim();
  if (/^0[567]\d{8}$/.test(clean.replace(/\s+/g, ''))) {
    return `tel:${clean.replace(/\s+/g, '')}`;
  }
  if (clean.startsWith('http://') || clean.startsWith('https://')) {
    return clean;
  }
  return `https://www.google.com/search?q=${encodeURIComponent(clean)}`;
}

// =========================================================
// عرض العلامات على الخريطة وبطاقات البلاغات
// =========================================================
function renderAll() {
  markersLayer.clearLayers();
  const listEl = document.getElementById('reports-list');
  const countEl = document.getElementById('reports-count');
  listEl.innerHTML = '';

  const filtered = reports.filter((item) => {
    const matchesType = currentFilter === 'ALL' || item.type === currentFilter;
    const query = currentSearch.trim().toLowerCase();
    const matchesSearch =
      !query ||
      item.title.toLowerCase().includes(query) ||
      item.zone.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query) ||
      (item.description && item.description.toLowerCase().includes(query));
    return matchesType && matchesSearch;
  });

  countEl.textContent = filtered.length;

  filtered.forEach((item) => {
    if (item.lat && item.lng) {
      const marker = L.marker([item.lat, item.lng], {
        icon: item.type === 'LOST' ? lostIcon : foundIcon
      });

      const statusLabel = item.type === 'LOST' ? 'غرض ضائع' : 'غرض موجود';
      marker.bindPopup(`
        <div style="font-family:Cairo,sans-serif;direction:rtl;text-align:right;min-width:180px;">
          <strong>${statusLabel}: ${item.title}</strong><br/>
          <small>${item.zone}</small><br/>
          <span style="display:inline-block;margin-top:4px;color:#0d47a1;font-weight:700;">
            للتواصل: ${item.contact}
          </span>
        </div>
      `);
      marker.addTo(markersLayer);
    }

    const card = document.createElement('article');
    card.className = 'report-card';

    const imgHtml = item.image
      ? `<img src="${item.image}" alt="${item.title}" class="report-img" />`
      : '';

    const badgeClass = item.type === 'LOST' ? 'badge-lost' : 'badge-found';
    const badgeText = item.type === 'LOST' ? 'ضائع' : 'موجود';
    const contactHref = buildContactHref(item.contact);

    card.innerHTML = `
      ${imgHtml}
      <div class="report-body">
        <div class="badge-row">
          <span class="badge ${badgeClass}">${badgeText} • ${item.category}</span>
          <span class="report-date">${item.date}</span>
        </div>
        <h3 class="report-title">${item.title}</h3>
        <div class="report-meta">المكان: ${item.zone}</div>
        <p class="report-desc">${item.description || 'لا توجد تفاصيل إضافية.'}</p>
        <div class="report-actions">
          <a href="${contactHref}" target="_blank" rel="noopener" class="btn-contact">
            تواصل (${item.contact})
          </a>
          <button type="button" class="btn-locate" data-lat="${item.lat}" data-lng="${item.lng}">
            الموقع
          </button>
        </div>
      </div>
    `;

    listEl.appendChild(card);
  });

  document.querySelectorAll('.btn-locate').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lat = parseFloat(btn.dataset.lat);
      const lng = parseFloat(btn.dataset.lng);
      if (!isNaN(lat) && !isNaN(lng)) {
        document.getElementById('campus-map').scrollIntoView({ behavior: 'smooth' });
        map.setView([lat, lng], 18);
      }
    });
  });
}

// =========================================================
// إرسال بلاغ جديد
// =========================================================
document.getElementById('report-form').addEventListener('submit', (e) => {
  e.preventDefault();

  const type = document.querySelector('input[name="reportType"]:checked').value;
  const title = document.getElementById('item-title').value.trim();
  const category = document.getElementById('item-category').value;
  const zone = document.getElementById('campus-zone').value;
  const description = document.getElementById('item-desc').value.trim();
  const contact = document.getElementById('contact-info').value.trim();

  const lat = parseFloat(latInput.value) || BLIDA1_CENTER[0];
  const lng = parseFloat(lngInput.value) || BLIDA1_CENTER[1];

  const newReport = {
    id: Date.now(),
    type,
    title,
    category,
    zone,
    description,
    contact,
    lat,
    lng,
    date: new Date().toISOString().split('T')[0],
    image: uploadedImageDataUrl
  };

  reports.unshift(newReport);
  saveReports(reports);

  e.target.reset();
  removeImageBtn.click();
  latInput.value = '';
  lngInput.value = '';
  coordsDisplay.textContent = 'تم نشر بلاغك! يمكنك تحديد نقطة جديدة لبلاغ آخر.';
  if (draftMarker) {
    map.removeLayer(draftMarker);
    draftMarker = null;
  }

  renderAll();
  map.setView([lat, lng], 17);
});

// =========================================================
// الفلترة والبحث
// =========================================================
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    renderAll();
  });
});

document.getElementById('search-input').addEventListener('input', (e) => {
  currentSearch = e.target.value;
  renderAll();
});

renderAll();
