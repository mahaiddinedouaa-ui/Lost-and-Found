/* =====================================
   1. INITIALISATION & DONNÉES CAMPUS
===================================== */
const CAMPUS_COORDS = [36.5107, 2.8776]; // Université Blida 1 - Saad Dahlab
const STORAGE_KEY = "usdb1_lost_found_reports";

const defaultReports = [
    {
        id: 1700000001,
        title: "Carte étudiant + Carte Chifa",
        description: "Trouvées près de l'entrée de la Bibliothèque Centrale vers 11h30.",
        type: "FOUND_ITEM",
        category: "Documents",
        location: "Bibliothèque Centrale",
        contact: "Remis à l'agent de sécurité",
        latitude: 36.5112,
        longitude: 2.8781,
        image: null,
        date: "20/12/2026"
    },
    {
        id: 1700000002,
        title: "Clé USB Kingston 64 Go noire",
        description: "Perdue en salle de TP Informatique (Pavillon 12) contenant un projet de fin d'études.",
        type: "LOST_ITEM",
        category: "Ordinateur",
        location: "Département Informatique - Pavillon 12",
        contact: "0554 12 34 56",
        latitude: 36.5101,
        longitude: 2.8769,
        image: null,
        date: "21/12/2026"
    }
];

let reports = loadReports();
let selectedMarker = null;
let photoDataURL = null;

function loadReports() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        return saved ? JSON.parse(saved) : [...defaultReports];
    } catch {
        return [...defaultReports];
    }
}

function saveReports() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
    } catch (err) {
        console.warn("Stockage local saturé :", err);
    }
}

/* =====================================
   2. NAVIGATION MOBILE
===================================== */
const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

menuToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("active");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
});

navLinks.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
        navLinks.classList.remove("active");
        menuToggle.setAttribute("aria-expanded", "false");
    });
});

/* =====================================
   3. INITIALISATION DES CARTES LEAFLET
===================================== */
const map = L.map("map").setView(CAMPUS_COORDS, 16);
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap | Université Blida 1"
}).addTo(map);

const reportsMap = L.map("reportsMap").setView(CAMPUS_COORDS, 16);
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap | Université Blida 1"
}).addTo(reportsMap);

const markersLayer = L.layerGroup().addTo(reportsMap);

function createColoredIcon(type) {
    const colors = {
        LOST_ITEM: "#c83333",
        FOUND_ITEM: "#1f7a5c",
        PROBLEM: "#b86814"
    };
    const color = colors[type] || "#315d68";

    return L.divIcon({
        className: "custom-pin",
        html: `<div style="
            background:${color};
            width:18px;
            height:18px;
            border-radius:50%;
            border:3px solid #ffffff;
            box-shadow:0 2px 6px rgba(24,38,43,0.35);
        "></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9]
    });
}

window.addEventListener("load", () => {
    setTimeout(() => {
        map.invalidateSize();
        reportsMap.invalidateSize();
    }, 150);
});

/* =====================================
   4. GESTION CAMÉRA & GALERIE
===================================== */
const cameraInput = document.getElementById("cameraInput");
const galleryInput = document.getElementById("galleryInput");
const previewContainer = document.getElementById("previewContainer");
const previewImg = document.getElementById("preview");

cameraInput.addEventListener("change", function () {
    handlePhoto(this.files[0]);
});

galleryInput.addEventListener("change", function () {
    handlePhoto(this.files[0]);
});

function handlePhoto(file) {
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
        showFeedback("Format non accepté. Utilisez JPEG, PNG ou WebP.", "error");
        return;
    }

    if (file.size > 5 * 1024 * 1024) {
        showFeedback("La taille de l'image ne doit pas dépasser 5 Mo.", "error");
        return;
    }

    const reader = new FileReader();
    reader.onload = function (e) {
        photoDataURL = e.target.result;
        previewImg.src = photoDataURL;
        previewContainer.hidden = false;
    };
    reader.readAsDataURL(file);
}

document.getElementById("removePhoto").addEventListener("click", function () {
    resetPhotoPreview();
});

function resetPhotoPreview() {
    photoDataURL = null;
    cameraInput.value = "";
    galleryInput.value = "";
    previewImg.src = "";
    previewContainer.hidden = true;
}

/* =====================================
   5. SÉLECTION POSITION SUR LA CARTE
===================================== */
map.on("click", function (event) {
    const lat = event.latlng.lat;
    const lng = event.latlng.lng;

    document.getElementById("latitude").value = lat;
    document.getElementById("longitude").value = lng;

    document.getElementById("coordinates").textContent =
        `Position sélectionnée : ${lat.toFixed(6)}, ${lng.toFixed(6)}`;

    if (selectedMarker) {
        map.removeLayer(selectedMarker);
    }

    selectedMarker = L.marker([lat, lng], {
        icon: createColoredIcon("DEFAULT")
    }).addTo(map);
    selectedMarker.bindPopup("Emplacement du signalement").openPopup();
});

/* =====================================
   6. CRÉATION D'UN SIGNALEMENT
===================================== */
document.getElementById("reportForm").addEventListener("submit", function (event) {
    event.preventDefault();

    const title = document.getElementById("title").value.trim();
    const description = document.getElementById("description").value.trim();
    const type = document.getElementById("type").value;
    const category = document.getElementById("category").value;
    const location = document.getElementById("location").value.trim();
    const contact = document.getElementById("contact").value.trim();
    const latitude = document.getElementById("latitude").value;
    const longitude = document.getElementById("longitude").value;

    if (title.length < 5) {
        showFeedback("Le titre doit contenir au moins 5 caractères.", "error");
        return;
    }

    if (!type || !category) {
        showFeedback("Veuillez sélectionner le type et la catégorie.", "error");
        return;
    }

    if (description.length < 10) {
        showFeedback("La description doit contenir au moins 10 caractères.", "error");
        return;
    }

    if (!latitude || !longitude) {
        showFeedback("Veuillez cliquer sur la carte pour indiquer l'emplacement.", "error");
        return;
    }

    const newReport = {
        id: Date.now(),
        title,
        description,
        type,
        category,
        location: location || "Campus Blida 1",
        contact: contact || "Non renseigné",
        latitude: Number(latitude),
        longitude: Number(longitude),
        image: photoDataURL,
        date: new Date().toLocaleDateString("fr-FR")
    };

    reports.unshift(newReport);
    saveReports();

    updateStats();
    displayReports();
    displayMarkers();

    showFeedback("Signalement publié avec succès sur la plateforme.", "success");

    this.reset();
    if (selectedMarker) {
        map.removeLayer(selectedMarker);
        selectedMarker = null;
    }
    document.getElementById("latitude").value = "";
    document.getElementById("longitude").value = "";
    document.getElementById("coordinates").textContent = "Aucune position sélectionnée sur la carte.";
    resetPhotoPreview();
});

function showFeedback(text, status) {
    const messageEl = document.getElementById("message");
    messageEl.textContent = text;
    messageEl.className = `form-feedback ${status}`;
}

/* =====================================
   7. STATISTIQUES & AFFICHAGE DES CARTES
===================================== */
function updateStats() {
    document.getElementById("statTotal").textContent = reports.length;
    document.getElementById("statLost").textContent =
        reports.filter(r => r.type === "LOST_ITEM").length;
    document.getElementById("statFound").textContent =
        reports.filter(r => r.type === "FOUND_ITEM").length;
}

const typeLabels = {
    LOST_ITEM: "Objet perdu",
    FOUND_ITEM: "Objet trouvé",
    PROBLEM: "Problème"
};

function displayReports() {
    const list = document.getElementById("reportList");
    list.innerHTML = "";

    const search = document.getElementById("search").value.toLowerCase().trim();
    const filterType = document.getElementById("filterType").value;
    const filterCategory = document.getElementById("filterCategory").value;

    const filtered = reports.filter(report => {
        const matchesSearch =
            report.title.toLowerCase().includes(search) ||
            report.description.toLowerCase().includes(search) ||
            report.location.toLowerCase().includes(search);

        const matchesType = !filterType || report.type === filterType;
        const matchesCategory = !filterCategory || report.category === filterCategory;

        return matchesSearch && matchesType && matchesCategory;
    });

    if (filtered.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                Aucun signalement ne correspond à votre recherche.
            </div>
        `;
        return;
    }

    filtered.forEach(report => {
        const card = document.createElement("article");
        card.className = "report-card";

        const imgHTML = report.image
            ? `<img src="${report.image}" alt="${escapeHTML(report.title)}">`
            : `<div class="card-placeholder-img">Aucune photo jointe</div>`;

        card.innerHTML = `
            <div class="card-image-wrap">${imgHTML}</div>
            <div class="card-body">
                <div class="card-badges">
                    <span class="badge badge-${report.type}">${typeLabels[report.type]}</span>
                    <span class="badge-cat">${escapeHTML(report.category)}</span>
                </div>
                <h3>${escapeHTML(report.title)}</h3>
                <p class="report-desc">${escapeHTML(report.description)}</p>
                <div class="report-meta">
                    <span><strong>Lieu :</strong> ${escapeHTML(report.location)}</span>
                    <span><strong>Date :</strong> ${escapeHTML(report.date)}</span>
                </div>
                <div class="card-actions">
                    <button type="button" class="btn-card">Voir les détails</button>
                </div>
            </div>
        `;

        card.querySelector(".btn-card").addEventListener("click", () => openModal(report));
        list.appendChild(card);
    });
}

/* =====================================
   8. MARQUEURS CARTE GLOBALE
===================================== */
function displayMarkers() {
    markersLayer.clearLayers();

    reports.forEach(report => {
        const marker = L.marker([report.latitude, report.longitude], {
            icon: createColoredIcon(report.type)
        });

        marker.bindPopup(`
            <strong>${escapeHTML(report.title)}</strong><br>
            <small>${typeLabels[report.type]} • ${escapeHTML(report.location)}</small>
        `);

        marker.addTo(markersLayer);
    });
}

/* =====================================
   9. FENÊTRE MODALE DÉTAILS
===================================== */
const modal = document.getElementById("detailsModal");
const modalBody = document.getElementById("modalBody");
const modalBadge = document.getElementById("modalBadge");

function openModal(report) {
    modalBadge.textContent = typeLabels[report.type];
    modalBadge.className = `badge badge-${report.type}`;

    const imgSection = report.image
        ? `<img src="${report.image}" alt="${escapeHTML(report.title)}">`
        : "";

    modalBody.innerHTML = `
        ${imgSection}
        <h3 id="modalTitle">${escapeHTML(report.title)}</h3>
        <p>${escapeHTML(report.description)}</p>
        <div class="modal-info-box">
            <span><strong>Catégorie :</strong> ${escapeHTML(report.category)}</span>
            <span><strong>Lieu précis :</strong> ${escapeHTML(report.location)}</span>
            <span><strong>Contact :</strong> ${escapeHTML(report.contact)}</span>
            <span><strong>Date de publication :</strong> ${escapeHTML(report.date)}</span>
            <span><strong>Coordonnées GPS :</strong> ${report.latitude.toFixed(5)}, ${report.longitude.toFixed(5)}</span>
        </div>
    `;

    modal.hidden = false;
}

function closeModal() {
    modal.hidden = true;
}

document.getElementById("closeModal").addEventListener("click", closeModal);

modal.addEventListener("click", event => {
    if (event.target === modal) {
        closeModal();
    }
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !modal.hidden) {
        closeModal();
    }
});

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    }[char]));
}

/* =====================================
   10. ÉCOUTEURS DE FILTRES & DÉMARRAGE
===================================== */
document.getElementById("search").addEventListener("input", displayReports);
document.getElementById("filterType").addEventListener("change", displayReports);
document.getElementById("filterCategory").addEventListener("change", displayReports);

updateStats();
displayReports();
displayMarkers();
