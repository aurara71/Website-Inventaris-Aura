
"use strict";

// ==========================================
// TKJ LAB INVENTORY
// Pengelolaan data inventaris Laboratorium TKJ
// ==========================================

const STORAGE_KEY = "tkjLabInventoryData";

let perangkat = [];
let notificationTimer = null;

// ==========================================
// 1. MENGAMBIL ELEMEN HTML
// ==========================================

const elements = {
    currentDate: document.getElementById("current-date"),

    totalDevices: document.getElementById("total-devices"),
    goodDevices: document.getElementById("good-devices"),
    brokenDevices: document.getElementById("broken-devices"),
    ratioDevices: document.getElementById("ratio-devices"),

    dashboardTable: document.getElementById("dashboard-table"),
    inventoryTable: document.getElementById("inventory-table"),
    inventoryCount: document.getElementById("inventory-count"),

    searchInput: document.getElementById("search-input"),
    categoryFilter: document.getElementById("category-filter"),
    conditionFilter: document.getElementById("condition-filter"),

    deviceForm: document.getElementById("device-form"),
    deviceId: document.getElementById("device-id"),
    deviceName: document.getElementById("device-name"),
    deviceCategory: document.getElementById("device-category"),
    deviceQuantity: document.getElementById("device-quantity"),
    deviceCondition: document.getElementById("device-condition"),
    deviceLocation: document.getElementById("device-location"),
    deviceDescription: document.getElementById("device-description"),

    formTitle: document.getElementById("form-title"),
    submitFormButton: document.getElementById("submit-form-btn"),
    notification: document.getElementById("notification")
};

// ==========================================
// 2. MENAMPILKAN TANGGAL
// ==========================================

function displayDate() {
    const today = new Date();

    const options = {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    };

    elements.currentDate.textContent =
        today.toLocaleDateString("id-ID", options);
}

// ==========================================
// 3. NOTIFIKASI
// ==========================================

function showNotification(message, type = "success") {
    clearTimeout(notificationTimer);

    elements.notification.textContent = message;
    elements.notification.className = `notification show ${type}`;

    notificationTimer = setTimeout(() => {
        elements.notification.className = "notification";
        elements.notification.textContent = "";
    }, 3500);
}

// ==========================================
// 4. MENGAMANKAN TEKS HTML
// ==========================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const replacements = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return replacements[character];
    });
}

// ==========================================
// 5. VALIDASI DATA
// ==========================================

function validateDevice(device) {
    if (!device.nama || !device.kategori || !device.lokasi) {
        return "Nama perangkat, kategori, dan lokasi wajib diisi.";
    }

    if (!Number.isInteger(device.jumlah) || device.jumlah < 1) {
        return "Jumlah perangkat harus berupa angka minimal 1.";
    }

    if (!["Baik", "Rusak"].includes(device.kondisi)) {
        return "Silakan pilih kondisi perangkat yang valid.";
    }

    const allowedCategories = [
        "Komputer",
        "Router",
        "Switch",
        "Access Point"
    ];

    if (!allowedCategories.includes(device.kategori)) {
        return "Kategori perangkat tidak valid.";
    }

    return "";
}

// ==========================================
// 6. MENYIMPAN DATA KE LOCAL STORAGE
// ==========================================

function saveToLocalStorage() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(perangkat));
        return true;
    } catch (error) {
        console.error("Gagal menyimpan data:", error);
        showNotification("Data gagal disimpan pada browser.", "error");
        return false;
    }
}

// ==========================================
// 7. MEMUAT DATA JSON ATAU LOCAL STORAGE
// ==========================================

async function loadInitialData() {
    try {
        const savedData = localStorage.getItem(STORAGE_KEY);

        if (savedData !== null) {
            const parsedData = JSON.parse(savedData);

            if (!Array.isArray(parsedData)) {
                throw new Error("Format data penyimpanan tidak valid.");
            }

            perangkat = parsedData;
            renderAll();
            return;
        }

        const response = await fetch("perangkat.json");

        if (!response.ok) {
            throw new Error(
                `Gagal mengambil data JSON (${response.status}).`
            );
        }

        const jsonData = await response.json();

        if (!Array.isArray(jsonData)) {
            throw new Error("Format perangkat.json harus berupa array.");
        }

        perangkat = jsonData;
        saveToLocalStorage();
        renderAll();

    } catch (error) {
        console.error("Terjadi kesalahan saat memuat data:", error);

        perangkat = [];
        renderAll();

        showNotification(
            "Data gagal dimuat. Pastikan Live Server aktif dan perangkat.json tersedia.",
            "error"
        );
    }
}

// ==========================================
// 8. MENGHITUNG STATISTIK
// ==========================================

function calculateStatistics() {
    // Menghitung total seluruh unit perangkat
    const total = perangkat.reduce((sum, item) => {
        return sum + Number(item.jumlah || 0);
    }, 0);

    // Menghitung jumlah unit dengan kondisi baik
    const good = perangkat
        .filter(item => item.kondisi === "Baik")
        .reduce((sum, item) => {
            return sum + Number(item.jumlah || 0);
        }, 0);

    // Menghitung jumlah unit dengan kondisi rusak
    const broken = perangkat
        .filter(item => item.kondisi === "Rusak")
        .reduce((sum, item) => {
            return sum + Number(item.jumlah || 0);
        }, 0);

    // Menghitung rasio layak pakai
    // Rumus: (Jumlah unit baik / Total seluruh unit) x 100
    const ratio = total > 0
        ? (good / total) * 100
        : 0;

    return {
        total,
        good,
        broken,
        ratio,
        records: perangkat.length
    };
}

// ==========================================
// 9. MENAMPILKAN STATISTIK DASHBOARD
// ==========================================

function renderStatistics() {
    const statistics = calculateStatistics();

    elements.totalDevices.textContent = statistics.total;
    elements.goodDevices.textContent = statistics.good;
    elements.brokenDevices.textContent = statistics.broken;

    // Menampilkan persentase dengan 2 angka desimal
    elements.ratioDevices.textContent =
        `${statistics.ratio.toLocaleString("id-ID", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}%`;
}

// ==========================================
// 10. MEMBUAT TAMPILAN STATUS
// ==========================================

function createStatusBadge(condition) {
    const safeCondition = escapeHTML(condition);

    const statusClass = condition === "Baik"
        ? "status-good"
        : "status-broken";

    return `<span class="status-badge ${statusClass}">${safeCondition}</span>`;
}

// ==========================================
// 11. MENAMPILKAN TABEL DASHBOARD
// ==========================================

function renderDashboardTable() {
    if (perangkat.length === 0) {
        elements.dashboardTable.innerHTML = `
            <tr>
                <td colspan="6" class="empty-state">
                    Belum ada data perangkat.
                </td>
            </tr>
        `;
        return;
    }

    const latestDevices = perangkat.slice(0, 5);

    elements.dashboardTable.innerHTML = latestDevices.map((item, index) => `
        <tr>
            <td>${index + 1}</td>
            <td class="device-name">${escapeHTML(item.nama)}</td>
            <td>${escapeHTML(item.kategori)}</td>
            <td>${Number(item.jumlah)}</td>
            <td>${createStatusBadge(item.kondisi)}</td>
            <td>${escapeHTML(item.lokasi)}</td>
        </tr>
    `).join("");
}

// ==========================================
// 12. MENCARI DAN MEMFILTER DATA
// ==========================================

function getFilteredDevices() {
    const keyword = elements.searchInput.value.trim().toLowerCase();
    const selectedCategory = elements.categoryFilter.value;
    const selectedCondition = elements.conditionFilter.value;

    return perangkat.filter(item => {
        const matchesName =
            String(item.nama || "").toLowerCase().includes(keyword);

        const matchesCategory =
            selectedCategory === "" || item.kategori === selectedCategory;

        const matchesCondition =
            selectedCondition === "" || item.kondisi === selectedCondition;

        return matchesName && matchesCategory && matchesCondition;
    });
}

// ==========================================
// 13. MENAMPILKAN TABEL INVENTARIS
// ==========================================

function renderInventory() {
    const filteredDevices = getFilteredDevices();

    elements.inventoryCount.textContent =
        `Menampilkan ${filteredDevices.length} dari ${perangkat.length} data`;

    if (filteredDevices.length === 0) {
        elements.inventoryTable.innerHTML = `
            <tr>
                <td colspan="7" class="empty-state">
                    Data perangkat tidak ditemukan.
                </td>
            </tr>
        `;
        return;
    }

    elements.inventoryTable.innerHTML = filteredDevices.map((item, index) => `
        <tr>
            <td>${index + 1}</td>
            <td class="device-name">${escapeHTML(item.nama)}</td>
            <td>${escapeHTML(item.kategori)}</td>
            <td>${Number(item.jumlah)}</td>
            <td>${createStatusBadge(item.kondisi)}</td>
            <td>${escapeHTML(item.lokasi)}</td>
            <td>
                <div class="action-buttons">
                    <button
                        type="button"
                        class="action-btn edit-btn"
                        data-action="edit"
                        data-id="${Number(item.id)}"
                        aria-label="Edit ${escapeHTML(item.nama)}"
                        title="Edit perangkat">
                        <i class="fas fa-pen"></i>
                    </button>

                    <button
                        type="button"
                        class="action-btn delete-btn"
                        data-action="delete"
                        data-id="${Number(item.id)}"
                        aria-label="Hapus ${escapeHTML(item.nama)}"
                        title="Hapus perangkat">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join("");
}

// ==========================================
// 14. MEMPERBARUI SEMUA TAMPILAN
// ==========================================

function renderAll() {
    renderStatistics();
    renderDashboardTable();
    renderInventory();
}

// ==========================================
// 15. NAVIGASI HALAMAN
// ==========================================

function showPage(pageName) {
    const pages = document.querySelectorAll(".page");
    const menuItems = document.querySelectorAll(".menu-item");

    pages.forEach(page => {
        page.classList.remove("active");
    });

    menuItems.forEach(item => {
        item.classList.remove("active");
    });

    const selectedPage =
        document.getElementById(`${pageName}-page`);

    const selectedMenu = document.querySelector(
        `.menu-item[data-page="${pageName}"]`
    );

    if (selectedPage) {
        selectedPage.classList.add("active");
    }

    if (selectedMenu) {
        selectedMenu.classList.add("active");
    }

    const pageTitles = {
        dashboard: "Dashboard",
        inventory: "Data Inventaris",
        add: "Tambah Perangkat"
    };

    document.querySelector(".topbar-heading h1").textContent =
        pageTitles[pageName] || "TKJ LAB INVENTORY";
}

// ==========================================
// 16. MENGOSONGKAN FORMULIR
// ==========================================

function resetDeviceForm() {
    elements.deviceForm.reset();
    elements.deviceId.value = "";

    elements.formTitle.textContent = "Tambah Perangkat";

    elements.submitFormButton.innerHTML =
        '<i class="fas fa-save"></i> Simpan Perangkat';
}

// ==========================================
// 17. MEMBUKA FORM TAMBAH
// ==========================================

function openAddForm() {
    resetDeviceForm();
    showPage("add");
}

// ==========================================
// 18. MEMBUKA FORM EDIT
// ==========================================

function editDevice(id) {
    const selectedDevice = perangkat.find(
        item => Number(item.id) === id
    );

    if (!selectedDevice) {
        showNotification("Data perangkat tidak ditemukan.", "error");
        return;
    }

    elements.deviceId.value = selectedDevice.id;
    elements.deviceName.value = selectedDevice.nama;
    elements.deviceCategory.value = selectedDevice.kategori;
    elements.deviceQuantity.value = selectedDevice.jumlah;
    elements.deviceCondition.value = selectedDevice.kondisi;
    elements.deviceLocation.value = selectedDevice.lokasi;
    elements.deviceDescription.value = selectedDevice.keterangan || "";

    elements.formTitle.textContent = "Edit Perangkat";

    elements.submitFormButton.innerHTML =
        '<i class="fas fa-save"></i> Perbarui Perangkat';

    showPage("add");
}

// ==========================================
// 19. MENAMBAH ATAU MEMPERBARUI DATA
// ==========================================

function handleFormSubmit(event) {
    event.preventDefault();

    const idValue = elements.deviceId.value;

    const deviceData = {
        id: idValue ? Number(idValue) : null,
        nama: elements.deviceName.value.trim(),
        kategori: elements.deviceCategory.value,
        jumlah: Number(elements.deviceQuantity.value),
        kondisi: elements.deviceCondition.value,
        lokasi: elements.deviceLocation.value.trim(),
        keterangan: elements.deviceDescription.value.trim()
    };

    const validationMessage = validateDevice(deviceData);

    if (validationMessage) {
        showNotification(validationMessage, "error");
        return;
    }

    // MEMPERBARUI DATA
    if (idValue) {
        const index = perangkat.findIndex(
            item => Number(item.id) === Number(idValue)
        );

        if (index === -1) {
            showNotification(
                "Data yang akan diperbarui tidak ditemukan.",
                "error"
            );
            return;
        }

        const previousDevice = { ...perangkat[index] };

        perangkat[index] = {
            ...perangkat[index],
            ...deviceData
        };

        if (!saveToLocalStorage()) {
            perangkat[index] = previousDevice;
            return;
        }

        renderAll();
        resetDeviceForm();
        showPage("inventory");

        showNotification(
            "Data perangkat berhasil diperbarui."
        );
        return;
    }

    // MENAMBAHKAN DATA BARU
    const newId = perangkat.length > 0
        ? Math.max(...perangkat.map(item => Number(item.id) || 0)) + 1
        : 1;

    deviceData.id = newId;
    perangkat.push(deviceData);

    if (!saveToLocalStorage()) {
        perangkat.pop();
        return;
    }

    renderAll();
    resetDeviceForm();
    showPage("inventory");

    showNotification(
        "Perangkat baru berhasil ditambahkan."
    );
}

// ==========================================
// 20. MENGHAPUS DATA
// ==========================================

function deleteDevice(id) {
    const selectedDevice = perangkat.find(
        item => Number(item.id) === id
    );

    if (!selectedDevice) {
        showNotification("Data perangkat tidak ditemukan.", "error");
        return;
    }

    const confirmation = confirm(
        `Apakah Anda yakin ingin menghapus "${selectedDevice.nama}"?`
    );

    if (!confirmation) return;

    const previousData = [...perangkat];

    perangkat = perangkat.filter(
        item => Number(item.id) !== id
    );

    if (!saveToLocalStorage()) {
        perangkat = previousData;
        return;
    }

    renderAll();

    showNotification("Data perangkat berhasil dihapus.");
}

// ==========================================
// 21. EVENT NAVIGASI
// ==========================================

document.querySelectorAll(".menu-item").forEach(menu => {
    menu.addEventListener("click", event => {
        event.preventDefault();

        const pageName = menu.dataset.page;

        if (pageName === "add") {
            openAddForm();
        } else {
            showPage(pageName);
        }
    });
});

// ==========================================
// 22. EVENT TOMBOL DASHBOARD
// ==========================================

document.getElementById("view-all-btn").addEventListener("click", () => {
    showPage("inventory");
});

document.getElementById("add-device-btn").addEventListener("click", () => {
    openAddForm();
});

document.getElementById("cancel-form-btn").addEventListener("click", () => {
    resetDeviceForm();
    showPage("inventory");
});

// ==========================================
// 23. EVENT FORMULIR
// ==========================================

elements.deviceForm.addEventListener(
    "submit",
    handleFormSubmit
);

// ==========================================
// 24. EVENT PENCARIAN DAN FILTER
// ==========================================

elements.searchInput.addEventListener("input", renderInventory);

elements.categoryFilter.addEventListener("change", renderInventory);

elements.conditionFilter.addEventListener("change", renderInventory);

// ==========================================
// 25. EVENT EDIT DAN HAPUS
// ==========================================

elements.inventoryTable.addEventListener("click", event => {
    const actionButton = event.target.closest(
        "button[data-action]"
    );

    if (!actionButton) return;

    const action = actionButton.dataset.action;
    const id = Number(actionButton.dataset.id);

    if (action === "edit") {
        editDevice(id);
    } else if (action === "delete") {
        deleteDevice(id);
    }
});

// ==========================================
// 26. INISIALISASI APLIKASI
// ==========================================

displayDate();
loadInitialData();