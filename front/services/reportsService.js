(function () {
  const API_BASE_URL = window.LOST_FOUND_API_URL || 'http://localhost:8080/api/v1';
  const STORAGE_KEY = 'blida1_lost_found_reports_v2';

  const DEFAULT_CATEGORIES = [
    { id: 1, nameAr: 'إضاءة وكهرباء', nameFr: 'Éclairage et électricité', nameEn: 'Lighting & Electricity', applicableTo: ['PROBLEM'], active: true },
    { id: 2, nameAr: 'تجهيزات ومعدات إعلام آلي', nameFr: 'Matériel informatique', nameEn: 'IT Equipment', applicableTo: ['PROBLEM'], active: true },
    { id: 3, nameAr: 'نظافة وصيانة', nameFr: 'Propreté et maintenance', nameEn: 'Cleanliness & Maintenance', applicableTo: ['PROBLEM'], active: true },
    { id: 4, nameAr: 'وثائق وبطاقات جامعية', nameFr: 'Documents et cartes', nameEn: 'Documents & ID Cards', applicableTo: ['LOST_ITEM', 'FOUND_ITEM'], active: true },
    { id: 5, nameAr: 'هواتف وإلكترونيات', nameFr: 'Téléphones et électronique', nameEn: 'Phones & Electronics', applicableTo: ['LOST_ITEM', 'FOUND_ITEM'], active: true },
    { id: 6, nameAr: 'مفاتيح', nameFr: 'Clés', nameEn: 'Keys', applicableTo: ['LOST_ITEM', 'FOUND_ITEM'], active: true },
    { id: 7, nameAr: 'حقائب ومحافظ', nameFr: 'Sacs et portefeuilles', nameEn: 'Bags & Wallets', applicableTo: ['LOST_ITEM', 'FOUND_ITEM'], active: true },
    { id: 8, nameAr: 'كتب وأدوات دراسة', nameFr: 'Livres et fournitures', nameEn: 'Books & Stationery', applicableTo: ['LOST_ITEM', 'FOUND_ITEM'], active: true }
  ];

  const DEFAULT_ZONES = [
    { id: 1, name: 'كلية العلوم (الإعلام الآلي / الرياضيات)', latitude: 36.5056, longitude: 2.8762, radiusMeters: 150 },
    { id: 2, name: 'كلية التكنولوجيا', latitude: 36.5038, longitude: 2.8781, radiusMeters: 180 },
    { id: 3, name: 'المكتبة المركزية', latitude: 36.5049, longitude: 2.8753, radiusMeters: 100 },
    { id: 4, name: 'المطعم الجامعي', latitude: 36.5031, longitude: 2.8749, radiusMeters: 120 },
    { id: 5, name: 'المدرجات / الساحة الرئيسية', latitude: 36.5045, longitude: 2.8769, radiusMeters: 140 },
    { id: 6, name: 'معهد الطيران والدراسات الفضائية', latitude: 36.5067, longitude: 2.8794, radiusMeters: 200 },
    { id: 7, name: 'معهد الهندسة المعمارية والتعمير', latitude: 36.5025, longitude: 2.8772, radiusMeters: 150 },
    { id: 8, name: 'الجناح 5 (Pavillon 5)', latitude: 36.5052, longitude: 2.8775, radiusMeters: 80 }
  ];

  const SEED_REPORTS = [
    {
      id: 101,
      type: 'LOST_ITEM',
      title: 'بطاقة طالب + بطاقة مكتبة',
      description: 'ضاعت مني حافظة شفافة تحتوي على بطاقة طالب سنة ثالثة إعلام آلي قرب المكتبة المركزية.',
      status: 'VALIDATED',
      priority: 'MEDIUM',
      category: DEFAULT_CATEGORIES[3],
      zone: DEFAULT_ZONES[2],
      latitude: 36.5049,
      longitude: 2.8753,
      locationDetails: 'أمام مدخل قاعة المطالعة',
      privateDetails: 'الاسم على البطاقة: أمين ب.',
      occurredAt: '2026-12-22T10:30:00Z',
      createdAt: '2026-12-22T11:00:00Z',
      confirmationsCount: 0,
      commentsCount: 1,
      photos: [],
      history: [
        { id: 1, fromStatus: null, toStatus: 'SUBMITTED', changedAt: '2026-12-22T11:00:00Z', comment: 'إنشاء البلاغ' },
        { id: 2, fromStatus: 'SUBMITTED', toStatus: 'VALIDATED', changedAt: '2026-12-22T11:20:00Z', comment: 'تم التحقق من البلاغ' }
      ]
    },
    {
      id: 102,
      type: 'PROBLEM',
      title: 'عطل في جهاز العرض (Data Show) القاعة 12',
      description: 'كابل HDMI لا يعمل والإنارة ضعيفة في القاعة 12 بكلية العلوم.',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      category: DEFAULT_CATEGORIES[1],
      zone: DEFAULT_ZONES[0],
      latitude: 36.5056,
      longitude: 2.8762,
      locationDetails: 'كلية العلوم - الطابق الأول',
      privateDetails: null,
      occurredAt: '2026-12-21T08:30:00Z',
      createdAt: '2026-12-21T09:00:00Z',
      confirmationsCount: 6,
      commentsCount: 2,
      photos: [],
      history: [
        { id: 1, fromStatus: null, toStatus: 'SUBMITTED', changedAt: '2026-12-21T09:00:00Z', comment: 'إنشاء البلاغ' },
        { id: 2, fromStatus: 'SUBMITTED', toStatus: 'VALIDATED', changedAt: '2026-12-21T09:15:00Z', comment: 'مقبول' },
        { id: 3, fromStatus: 'VALIDATED', toStatus: 'ASSIGNED', changedAt: '2026-12-21T10:00:00Z', comment: 'إسناد للتقني' },
        { id: 4, fromStatus: 'ASSIGNED', toStatus: 'IN_PROGRESS', changedAt: '2026-12-22T08:45:00Z', comment: 'جاري الفحص' }
      ]
    },
    {
      id: 103,
      type: 'FOUND_ITEM',
      title: 'مفاتيح منزل مع ميدالية زرقاء',
      description: 'تم العثور على سلسلة مفاتيح بها 3 مفاتيح وميدالية زرقاء في الساحة الرئيسية.',
      status: 'VALIDATED',
      priority: 'LOW',
      category: DEFAULT_CATEGORIES[5],
      zone: DEFAULT_ZONES[4],
      latitude: 36.5045,
      longitude: 2.8769,
      locationDetails: 'قرب الكراسي المقابلة للمدرجات',
      privateDetails: 'مكتوب على الميدالية رقم 24',
      occurredAt: '2026-12-23T09:15:00Z',
      createdAt: '2026-12-23T09:25:00Z',
      confirmationsCount: 0,
      commentsCount: 0,
      photos: [],
      history: [
        { id: 1, fromStatus: null, toStatus: 'SUBMITTED', changedAt: '2026-12-23T09:25:00Z', comment: 'إنشاء البلاغ' },
        { id: 2, fromStatus: 'SUBMITTED', toStatus: 'VALIDATED', changedAt: '2026-12-23T09:40:00Z', comment: 'تم النشر' }
      ]
    }
  ];

  function getAuthHeaders(extra = {}) {
    const token = localStorage.getItem('kc_token') || window.KEYCLOAK_TOKEN;
    const headers = { 'Accept-Language': 'ar', ...extra };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return headers;
  }

  function loadLocalReports() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_REPORTS));
        return [...SEED_REPORTS];
      }
      return JSON.parse(raw);
    } catch {
      return [...SEED_REPORTS];
    }
  }

  function saveLocalReports(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  window.ReportsService = {
    isConnectedToApi: false,

    async getCategories(type) {
      try {
        const url = type ? `${API_BASE_URL}/categories?type=${encodeURIComponent(type)}` : `${API_BASE_URL}/categories`;
        const res = await fetch(url, { headers: getAuthHeaders() });
        if (!res.ok) throw new Error('API unavailable');
        this.isConnectedToApi = true;
        return await res.json();
      } catch {
        this.isConnectedToApi = false;
        return type
          ? DEFAULT_CATEGORIES.filter((c) => c.active && c.applicableTo.includes(type))
          : DEFAULT_CATEGORIES.filter((c) => c.active);
      }
    },

    async getZones() {
      try {
        const res = await fetch(`${API_BASE_URL}/zones`, { headers: getAuthHeaders() });
        if (!res.ok) throw new Error('API unavailable');
        this.isConnectedToApi = true;
        return await res.json();
      } catch {
        this.isConnectedToApi = false;
        return DEFAULT_ZONES;
      }
    },

    async listReports(filters = {}) {
      try {
        const params = new URLSearchParams();
        if (filters.type && filters.type !== 'ALL') params.set('type', filters.type);
        if (filters.status) params.set('status', filters.status);
        if (filters.categoryId) params.set('categoryId', filters.categoryId);
        if (filters.zoneId) params.set('zoneId', filters.zoneId);
        if (filters.q) params.set('q', filters.q);
        if (filters.sort) params.set('sort', filters.sort);
        params.set('page', '0');
        params.set('size', '100');

        const res = await fetch(`${API_BASE_URL}/reports?${params.toString()}`, { headers: getAuthHeaders() });
        if (!res.ok) throw new Error('API unavailable');
        this.isConnectedToApi = true;
        const pageData = await res.json();
        return pageData.content || pageData;
      } catch {
        this.isConnectedToApi = false;
        let list = loadLocalReports();

        if (filters.type && filters.type !== 'ALL') {
          list = list.filter((r) => r.type === filters.type);
        }
        if (filters.status) {
          list = list.filter((r) => r.status === filters.status);
        }
        if (filters.categoryId) {
          list = list.filter((r) => String(r.category?.id) === String(filters.categoryId));
        }
        if (filters.zoneId) {
          list = list.filter((r) => String(r.zone?.id) === String(filters.zoneId));
        }
        if (filters.q) {
          const q = filters.q.toLowerCase();
          list = list.filter(
            (r) =>
              r.title.toLowerCase().includes(q) ||
              (r.description && r.description.toLowerCase().includes(q)) ||
              (r.locationDetails && r.locationDetails.toLowerCase().includes(q))
          );
        }
        if (filters.sort === 'createdAt_asc') {
          list.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        } else if (filters.sort === 'confirmations_desc') {
          list.sort((a, b) => (b.confirmationsCount || 0) - (a.confirmationsCount || 0));
        } else {
          list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        }
        return list;
      }
    },

    async getReportDetails(reportId) {
      try {
        const [repRes, histRes] = await Promise.all([
          fetch(`${API_BASE_URL}/reports/${reportId}`, { headers: getAuthHeaders() }),
          fetch(`${API_BASE_URL}/reports/${reportId}/history`, { headers: getAuthHeaders() })
        ]);
        if (!repRes.ok) throw new Error('API unavailable');
        const report = await repRes.json();
        const history = histRes.ok ? await histRes.json() : [];
        return { ...report, history };
      } catch {
        const list = loadLocalReports();
        return list.find((r) => String(r.id) === String(reportId)) || null;
      }
    },

    async createReportWithPhotos(payload, photoFiles = []) {
      try {
        const res = await fetch(`${API_BASE_URL}/reports`, {
          method: 'POST',
          headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify(payload)
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.message || `Erreur HTTP ${res.status}`);
        }
        const created = await res.json();

        for (const file of photoFiles) {
          const fd = new FormData();
          fd.append('file', file);
          await fetch(`${API_BASE_URL}/reports/${created.id}/photos`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: fd
          });
        }
        this.isConnectedToApi = true;
        return await this.getReportDetails(created.id);
      } catch (err) {
        if (this.isConnectedToApi) throw err;

        const list = loadLocalReports();
        const category = DEFAULT_CATEGORIES.find((c) => String(c.id) === String(payload.categoryId)) || DEFAULT_CATEGORIES[0];
        const zone = payload.zoneId ? DEFAULT_ZONES.find((z) => String(z.id) === String(payload.zoneId)) || null : null;
        const now = new Date().toISOString();

        const photos = [];
        for (let i = 0; i < photoFiles.length; i++) {
          const dataUrl = await fileToDataUrl(photoFiles[i]);
          photos.push({
            id: Date.now() + i,
            fileName: photoFiles[i].name,
            contentType: photoFiles[i].type,
            sizeBytes: photoFiles[i].size,
            url: dataUrl
          });
        }

        const created = {
          id: Date.now(),
          type: payload.type,
          title: payload.title,
          description: payload.description,
          status: 'SUBMITTED',
          priority: 'MEDIUM',
          category,
          zone,
          latitude: payload.latitude,
          longitude: payload.longitude,
          locationDetails: payload.locationDetails || null,
          privateDetails: payload.privateDetails || null,
          occurredAt: payload.occurredAt || null,
          createdAt: now,
          confirmationsCount: 0,
          commentsCount: 0,
          photos,
          history: [
            { id: 1, fromStatus: null, toStatus: 'SUBMITTED', changedAt: now, comment: 'تم إرسال البلاغ وفي انتظار المراجعة' }
          ]
        };

        list.unshift(created);
        saveLocalReports(list);
        return created;
      }
    },

    getPhotoUrl(photo) {
      if (!photo) return null;
      if (photo.url && photo.url.startsWith('data:image/')) return photo.url;
      if (photo.id) return `${API_BASE_URL}/photos/${photo.id}`;
      return null;
    }
  };
})();
