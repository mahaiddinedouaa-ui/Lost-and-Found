$(function () {
  const BLIDA1_CENTER = [36.5048, 2.8768];
  const BLIDA1_BOUNDS = L.latLngBounds([36.4950, 2.8640], [36.5150, 2.8890]);

  const MAX_PHOTOS = 5;
  const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // RG5 : 5 Mo max
  const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

  const TYPE_META = {
    PROBLEM: { label: 'مشكل جامعي', badgeClass: 'badge-problem', color: '#f59e0b' },
    LOST_ITEM: { label: 'غرض ضائع', badgeClass: 'badge-lost', color: '#d32f2f' },
    FOUND_ITEM: { label: 'غرض موجود', badgeClass: 'badge-found', color: '#2e7d32' }
  };

  const STATUS_LABELS = {
    SUBMITTED: 'قيد المراجعة',
    VALIDATED: 'مُعتمد',
    REJECTED: 'مرفوض',
    ASSIGNED: 'مُسنَد لتقني',
    IN_PROGRESS: 'قيد المعالجة',
    RESOLVED: 'تم الحل',
    MATCHED: 'تطابق مؤكد',
    CLAIMED: 'تم التسليم',
    CLOSED: 'مغلق'
  };

  let allZones = [];
  let currentReports = [];
  let selectedFiles = []; // File[] (max 5)
  let draftMarker = null;
  let detailMiniMap = null;
  let searchDebounceTimer = null;

  const filtersState = {
    type: 'ALL',
    categoryId: '',
    zoneId: '',
    status: '',
    sort: 'createdAt_desc',
    q: ''
  };

  // --- 1. Carte principale Leaflet ---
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

  const markersLayer = L.layerGroup().addTo(map);

  function createPinIcon(color) {
    return L.divIcon({
      className: 'custom-pin',
      html: `<div style="background:${color};width:18px;height:18px;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.4);"></div>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9]
    });
  }

  const draftIcon = createPinIcon('#0d47a1');

  function setSelectedLocation(lat, lng, zoomLevel) {
    $('#lat-input').val(lat.toFixed(6));
    $('#lng-input').val(lng.toFixed(6));
    $('#coords-display').text(`تم تحديد النقطة (${lat.toFixed(5)}, ${lng.toFixed(5)}) داخل الحرم الجامعي`);
    $('#clear-location-btn').removeClass('hidden');

    if (draftMarker) {
      draftMarker.setLatLng([lat, lng]);
    } else {
      draftMarker = L.marker([lat, lng], { icon: draftIcon, draggable: true }).addTo(map);
      draftMarker.on('dragend', function (ev) {
        const pos = ev.target.getLatLng();
        setSelectedLocation(pos.lat, pos.lng);
      });
    }
    if (zoomLevel) map.setView([lat, lng], zoomLevel);
  }

  function clearSelectedLocation() {
    $('#lat-input').val('');
    $('#lng-input').val('');
    $('#coords-display').text('لم يتم التحديد بعد (اضغط على الخريطة أو اختر منطقة)');
    $('#clear-location-btn').addClass('hidden');
    if (draftMarker) {
      map.removeLayer(draftMarker);
      draftMarker = null;
    }
  }

  map.on('click', (e) => setSelectedLocation(e.latlng.lat, e.latlng.lng));
  $('#clear-location-btn').on('click', clearSelectedLocation);

  // Géolocalisation GPS
  $('#geo-locate-btn').on('click', function () {
    if (!navigator.geolocation) {
      showFeedback('المتصفح لا يدعم تحديد الموقع الجغرافي GPS.', 'error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        if (!BLIDA1_BOUNDS.contains([latitude, longitude])) {
          showFeedback('موقعك الحالي خارج حدود جامعة البليدة 1، يرجى التحديد يدوياً على الخريطة.', 'error');
          return;
        }
        hideFeedback();
        setSelectedLocation(latitude, longitude, 18);
      },
      () => showFeedback('تعذر الحصول على موقعك الحالي.', 'error')
    );
  });

  // --- 2. Chargement dynamique Catégories & Zones ---
  async function loadFormCategories(reportType) {
    const categories = await window.ReportsService.getCategories(reportType);
    const $select = $('#item-category');
    $select.empty().append('<option value="" selected disabled>-- اختر التصنيف المناسب --</option>');
    categories.forEach((cat) => {
      $select.append($('<option>').val(cat.id).text(cat.nameAr || cat.nameFr));
    });
  }

  async function loadAllFilterCategoriesAndZones() {
    const [categories, zones] = await Promise.all([
      window.ReportsService.getCategories(),
      window.ReportsService.getZones()
    ]);
    allZones = zones;

    const $filterCat = $('#filter-category');
    categories.forEach((c) => $filterCat.append($('<option>').val(c.id).text(c.nameAr || c.nameFr)));

    const $formZone = $('#campus-zone');
    const $filterZone = $('#filter-zone');
    zones.forEach((z) => {
      $formZone.append($('<option>').val(z.id).text(z.name));
      $filterZone.append($('<option>').val(z.id).text(z.name));
    });
  }

  $('input[name="reportType"]').on('change', function () {
    const val = $(this).val();
    loadFormCategories(val);
    $('#private-details-group').toggleClass('hidden', val === 'PROBLEM');
  });

  // Pré-remplissage lat/lng depuis la Zone choisie (RG6)
  $('#campus-zone').on('change', function () {
    const zoneId = $(this).val();
    if (!zoneId) return;
    const zone = allZones.find((z) => String(z.id) === String(zoneId));
    if (zone && typeof zone.latitude === 'number' && typeof zone.longitude === 'number') {
      setSelectedLocation(zone.latitude, zone.longitude, 17);
    }
  });

  // --- 3. Gestion Multi-Photos (max 5, 5MB, JPEG/PNG/WebP) ---
  function renderPhotosPreview() {
    const $grid = $('#photos-preview-grid');
    $grid.empty();

    if (selectedFiles.length === 0) {
      $grid.addClass('hidden');
      return;
    }

    $grid.removeClass('hidden');
    selectedFiles.forEach((file, index) => {
      const objectUrl = URL.createObjectURL(file);
      const sizeKb = Math.max(1, Math.round(file.size / 1024));

      const $item = $('<div class="photo-thumb-card"></div>');
      const $img = $('<img>').attr({ src: objectUrl, alt: file.name });
      const $info = $('<div class="photo-thumb-meta"></div>').text(`${sizeKb} KB`);
      const $del = $('<button type="button" class="btn-del-thumb">&times;</button>').on('click', () => {
        selectedFiles.splice(index, 1);
        renderPhotosPreview();
      });

      $item.append($img, $info, $del);
      $grid.append($item);
    });
  }

  function handleFilesAdded(fileList) {
    const $err = $('#image-error');
    $err.addClass('hidden').text('');

    const files = Array.from(fileList || []);
    for (const file of files) {
      if (selectedFiles.length >= MAX_PHOTOS) {
        $err.text('الحد الأقصى هو 5 صور لكل بلاغ (RG5).').removeClass('hidden');
        break;
      }
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        $err.text(`صيغة غير مدعومة (${file.name}). الصيغ المقبولة: JPG, PNG, WEBP.`).removeClass('hidden');
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        $err.text(`حجم الصورة (${file.name}) يتجاوز 5 ميغابايت.`).removeClass('hidden');
        continue;
      }
      selectedFiles.push(file);
    }

    $('#camera-input').val('');
    $('#gallery-input').val('');
    renderPhotosPreview();
  }

  $('#camera-input, #gallery-input').on('change', function (e) {
    handleFilesAdded(e.target.files);
  });

  // --- 4. Rendu Liste + Carte ---
  function formatDate(isoStr) {
    if (!isoStr) return '';
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return isoStr;
    return d.toLocaleDateString('fr-DZ', { year: 'numeric', month: '2-digit', day: '2-digit' });
  }

  function renderReports(reports) {
    currentReports = reports;
    markersLayer.clearLayers();
    const $list = $('#reports-list').empty();
    $('#reports-count').text(reports.length);

    const isApi = window.ReportsService.isConnectedToApi;
    $('#api-mode-badge')
      .text(isApi ? 'متصل بالخادم API v1' : 'وضع تجريبي محلي')
      .toggleClass('connected', isApi);

    if (reports.length === 0) {
      $list.append(`
        <div class="empty-state card">
          <h3>لا توجد بلاغات مطابقة</h3>
          <p>جرّب تعديل خيارات البحث أو التصفية.</p>
          <button type="button" id="reset-filters-btn" class="btn btn-outline">إعادة ضبط الفلاتر</button>
        </div>
      `);
      $('#reset-filters-btn').on('click', resetAllFilters);
      return;
    }

    reports.forEach((item) => {
      const meta = TYPE_META[item.type] || TYPE_META.PROBLEM;
      const statusLabel = STATUS_LABELS[item.status] || item.status;
      const zoneName = item.zone?.name || item.locationDetails || 'الحرم الجامعي';
      const catName = item.category?.nameAr || item.category?.nameFr || '';
      const firstPhotoUrl = item.photos && item.photos.length > 0 ? window.ReportsService.getPhotoUrl(item.photos[0]) : null;

      // Marqueur Carte
      if (typeof item.latitude === 'number' && typeof item.longitude === 'number') {
        const marker = L.marker([item.latitude, item.longitude], { icon: createPinIcon(meta.color) });
        const $popup = $('<div style="font-family:Cairo,sans-serif;direction:rtl;text-align:right;min-width:190px;"></div>');
        $popup.append($('<strong>').text(`${meta.label}: ${item.title}`));
        $popup.append($('<div style="font-size:0.82rem;color:#475569;margin:4px 0;">').text(`${zoneName} • ${statusLabel}`));
        const $detailPopupBtn = $('<button type="button" class="btn-mini">عرض التفاصيل</button>').on('click', () => openReportDetails(item.id));
        $popup.append($detailPopupBtn);
        marker.bindPopup($popup[0]);
        marker.addTo(markersLayer);
      }

      // Carte dans la liste
      const $card = $(`<article class="report-card type-${item.type.toLowerCase()}"></article>`);
      if (firstPhotoUrl) {
        $card.append($('<img>').addClass('report-img').attr({ src: firstPhotoUrl, alt: item.title, loading: 'lazy' }));
      }

      const $body = $('<div class="report-body"></div>');
      const $badgeRow = $('<div class="badge-row"></div>');
      $badgeRow.append($('<span>').addClass(`badge ${meta.badgeClass}`).text(`${meta.label} • ${catName}`));
      $badgeRow.append($('<span>').addClass(`status-pill status-${item.status}`).text(statusLabel));

      const $title = $('<h3 class="report-title"></h3>').text(item.title);
      const $metaLine = $('<div class="report-meta"></div>').text(`${zoneName} • ${formatDate(item.createdAt)}`);
      const $desc = $('<p class="report-desc"></p>').text(item.description || '');

      const $actions = $('<div class="report-actions"></div>');
      const $detailsBtn = $('<button type="button" class="btn-contact">التفاصيل والسجل</button>').on('click', () => openReportDetails(item.id));
      $actions.append($detailsBtn);

      if (typeof item.latitude === 'number' && typeof item.longitude === 'number') {
        const $locBtn = $('<button type="button" class="btn-locate">الموقع</button>').on('click', () => {
          document.getElementById('campus-map').scrollIntoView({ behavior: 'smooth' });
          map.setView([item.latitude, item.longitude], 18);
        });
        $actions.append($locBtn);
      }

      $body.append($badgeRow, $title, $metaLine, $desc, $actions);
      $card.append($body);
      $list.append($card);
    });
  }

  async function refreshReports() {
    const reports = await window.ReportsService.listReports(filtersState);
    renderReports(reports);
  }

  // --- 5. Page / Modale de Détails d'un Signalement ---
  async function openReportDetails(reportId) {
    const report = await window.ReportsService.getReportDetails(reportId);
    if (!report) return;

    const meta = TYPE_META[report.type] || TYPE_META.PROBLEM;
    const statusLabel = STATUS_LABELS[report.status] || report.status;

    $('#modal-badges')
      .empty()
      .append($('<span>').addClass(`badge ${meta.badgeClass}`).text(meta.label))
      .append($('<span>').addClass(`status-pill status-${report.status}`).text(statusLabel))
      .append($('<span>').addClass('badge-neutral').text(report.category?.nameAr || report.category?.nameFr || ''));

    $('#modal-report-title').text(report.title);
    const zoneText = report.zone?.name ? `${report.zone.name}` : 'الحرم الجامعي';
    const extraLoc = report.locationDetails ? ` (${report.locationDetails})` : '';
    $('#modal-report-meta').text(`المكان: ${zoneText}${extraLoc} • تاريخ النشر: ${formatDate(report.createdAt)}`);
    $('#modal-report-desc').text(report.description || 'لا يوجد وصف.');

    if (report.privateDetails) {
      $('#modal-private-details').text(report.privateDetails);
      $('#modal-private-block').removeClass('hidden');
    } else {
      $('#modal-private-block').addClass('hidden');
    }

    // Galerie photos
    const $gallery = $('#modal-gallery').empty();
    if (report.photos && report.photos.length > 0) {
      $gallery.removeClass('hidden');
      report.photos.forEach((p) => {
        const url = window.ReportsService.getPhotoUrl(p);
        if (url) $gallery.append($('<img>').attr({ src: url, alt: p.fileName || report.title }));
      });
    } else {
      $gallery.addClass('hidden');
    }

    // Historique des statuts
    const $histList = $('#modal-history-list').empty();
    const history = report.history || [];
    if (history.length === 0) {
      $histList.append('<li>لا يوجد سجل تغييرات بعد.</li>');
    } else {
      history.forEach((h) => {
        const toLbl = STATUS_LABELS[h.toStatus] || h.toStatus;
        const note = h.comment ? ` — ${h.comment}` : '';
        $histList.append($('<li>').text(`${formatDate(h.changedAt)} : ${toLbl}${note}`));
      });
    }

    $('#details-modal').removeClass('hidden');

    // Mini-carte dans la modale
    setTimeout(() => {
      if (detailMiniMap) {
        detailMiniMap.remove();
        detailMiniMap = null;
      }
      const coords =
        typeof report.latitude === 'number' && typeof report.longitude === 'number'
          ? [report.latitude, report.longitude]
          : BLIDA1_CENTER;
      detailMiniMap = L.map('detail-mini-map', { center: coords, zoom: 17 });
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(detailMiniMap);
      L.marker(coords, { icon: createPinIcon(meta.color) }).addTo(detailMiniMap);
    }, 60);
  }

  $('#close-modal-btn').on('click', () => $('#details-modal').addClass('hidden'));
  $('#details-modal').on('click', function (e) {
    if (e.target === this) $(this).addClass('hidden');
  });

  // --- 6. Soumission du Formulaire (Validation stricte RG5 & RG6) ---
  function showFeedback(msg, type) {
    $('#form-feedback').removeClass('hidden alert-error alert-success').addClass(`alert-${type}`).text(msg);
  }
  function hideFeedback() {
    $('#form-feedback').addClass('hidden').text('');
  }

  $('#report-form').on('submit', async function (e) {
    e.preventDefault();
    hideFeedback();

    const type = $('input[name="reportType"]:checked').val();
    const title = $('#item-title').val().trim();
    const categoryId = $('#item-category').val();
    const zoneId = $('#campus-zone').val();
    const locationDetails = $('#location-details').val().trim();
    const description = $('#item-desc').val().trim();
    const occurredAtRaw = $('#occurred-at').val();
    const privateDetails = $('#private-details').val().trim();
    const lat = parseFloat($('#lat-input').val());
    const lng = parseFloat($('#lng-input').val());

    if (title.length < 3) {
      showFeedback('يرجى إدخال عنوان واضح للبلاغ (3 أحرف على الأقل).', 'error');
      $('#item-title').trigger('focus');
      return;
    }
    if (!categoryId) {
      showFeedback('يرجى اختيار التصنيف (Category).', 'error');
      $('#item-category').trigger('focus');
      return;
    }
    if (description.length < 5) {
      showFeedback('يرجى كتابة وصف واضح للبلاغ.', 'error');
      $('#item-desc').trigger('focus');
      return;
    }
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      showFeedback('تحديد الموقع الجغرافي على الخريطة إجباري (RG6). اضغط على الخريطة أو اختر منطقة.', 'error');
      document.getElementById('campus-map').scrollIntoView({ behavior: 'smooth' });
      return;
    }

    const payload = {
      type,
      title,
      description,
      categoryId: Number(categoryId),
      latitude: lat,
      longitude: lng
    };
    if (zoneId) payload.zoneId = Number(zoneId);
    if (locationDetails) payload.locationDetails = locationDetails;
    if (occurredAtRaw) payload.occurredAt = new Date(occurredAtRaw).toISOString();
    if (privateDetails && type !== 'PROBLEM') payload.privateDetails = privateDetails;

    const $btn = $('#submit-btn').prop('disabled', true).text('جاري الإرسال...');
    try {
      await window.ReportsService.createReportWithPhotos(payload, selectedFiles);
      this.reset();
      selectedFiles = [];
      renderPhotosPreview();
      clearSelectedLocation();
      await loadFormCategories('PROBLEM');
      $('#private-details-group').addClass('hidden');
      showFeedback('تم إنشاء البلاغ بنجاح بحالة SUBMITTED!', 'success');
      await refreshReports();
      map.setView([lat, lng], 17);
    } catch (err) {
      showFeedback(err.message || 'حدث خطأ أثناء إرسال البلاغ.', 'error');
    } finally {
      $btn.prop('disabled', false).text('إرسال البلاغ (SUBMITTED)');
    }
  });

  // --- 7. Filtres et Recherche ---
  $('.tab-btn').on('click', function () {
    $('.tab-btn').removeClass('active');
    $(this).addClass('active');
    filtersState.type = $(this).data('type');
    refreshReports();
  });

  $('#filter-category').on('change', function () {
    filtersState.categoryId = $(this).val();
    refreshReports();
  });

  $('#filter-zone').on('change', function () {
    filtersState.zoneId = $(this).val();
    refreshReports();
  });

  $('#filter-status').on('change', function () {
    filtersState.status = $(this).val();
    refreshReports();
  });

  $('#filter-sort').on('change', function () {
    filtersState.sort = $(this).val();
    refreshReports();
  });

  $('#search-input').on('input', function () {
    filtersState.q = $(this).val().trim();
    $('#clear-search-btn').toggleClass('hidden', filtersState.q === '');
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(refreshReports, 250);
  });

  $('#clear-search-btn').on('click', function () {
    $('#search-input').val('');
    filtersState.q = '';
    $(this).addClass('hidden');
    refreshReports();
  });

  function resetAllFilters() {
    filtersState.type = 'ALL';
    filtersState.categoryId = '';
    filtersState.zoneId = '';
    filtersState.status = '';
    filtersState.sort = 'createdAt_desc';
    filtersState.q = '';
    $('.tab-btn').removeClass('active').filter('[data-type="ALL"]').addClass('active');
    $('#filter-category, #filter-zone, #filter-status').val('');
    $('#filter-sort').val('createdAt_desc');
    $('#search-input').val('');
    $('#clear-search-btn').addClass('hidden');
    refreshReports();
  }

  // --- Initialisation ---
  (async function init() {
    await Promise.all([loadFormCategories('PROBLEM'), loadAllFilterCategoriesAndZones()]);
    $('#private-details-group').addClass('hidden');
    await refreshReports();
  })();
});
