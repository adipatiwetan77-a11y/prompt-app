const STORAGE_KEY = "prompt_app_items_v1";
const ADMIN_KEY_STORAGE = "prompt_app_gemini_key_v1";
const ADMIN_SESSION_KEY = "prompt_app_is_admin_v1";
const ADMIN_PIN = "1234"; // Ganti sesuai PIN pilihanmu

const CATEGORIES = [
  "Karakter",
  "Fashion & Produk",
  "Pose & Angle",
  "Video",
  "Latar & Cahaya"
];

const DEFAULT_PROMPTS = [
  {
    id: "sample-1",
    title: "Konsistensi Karakter & Kulit",
    category: "Karakter",
    body: "Consistent character portrait, natural human skin with visible fine pores, subtle imperfections, realistic lighting, non-plastic finish, 9:16 vertical."
  },
  {
    id: "sample-2",
    title: "Lookbook Fashion & Produk",
    category: "Fashion & Produk",
    body: "Clean editorial fashion showcase highlighting garment drape and fabric weave, balanced studio lighting, crisp detail, 9:16 vertical."
  },
  {
    id: "sample-3",
    title: "Gerak Video Vertikal 9:16",
    category: "Video",
    body: "Smooth vertical short-form camera motion, natural posture and subtle movement, consistent character appearance, 9:16 vertical."
  }
];

let state = {
  prompts: [],
  isAdmin: false,
  activeCategory: "Semua",
  modeFilter: "Semua",
  search: "",
  showSummary: true
};

const els = {
  roleStatus: document.getElementById("role-status"),
  promptCount: document.getElementById("prompt-count"),
  btnAdminToggle: document.getElementById("btn-admin-toggle"),
  adminPanel: document.getElementById("admin-panel"),
  adminApiKey: document.getElementById("admin-api-key"),
  btnSaveKey: document.getElementById("btn-save-key"),
  btnLogoutAdmin: document.getElementById("btn-logout-admin"),
  btnOpenAdd: document.getElementById("btn-open-add"),
  btnBackup: document.getElementById("btn-backup"),
  btnRestore: document.getElementById("btn-restore"),
  restoreFile: document.getElementById("restore-file"),
  quickInput: document.getElementById("quick-composer-input"),
  quickAngle: document.getElementById("quick-angle"),
  quickLighting: document.getElementById("quick-lighting"),
  btnQuickCopy: document.getElementById("btn-quick-copy"),
  searchInput: document.getElementById("search-input"),
  categoryTabs: document.getElementById("category-tabs"),
  modePills: document.querySelector(".mode-pills"),
  categorySummary: document.getElementById("category-summary"),
  promptGrid: document.getElementById("prompt-grid"),
  navHome: document.getElementById("nav-home"),
  navSearch: document.getElementById("nav-search"),
  navCopyTop: document.getElementById("nav-copy-top"),
  navAdmin: document.getElementById("nav-admin"),
  pinModal: document.getElementById("pin-modal"),
  pinForm: document.getElementById("pin-form"),
  pinInput: document.getElementById("pin-input"),
  btnClosePin: document.getElementById("btn-close-pin"),
  btnCancelPin: document.getElementById("btn-cancel-pin"),
  modal: document.getElementById("prompt-modal"),
  modalTitle: document.getElementById("modal-title"),
  btnCloseModal: document.getElementById("btn-close-modal"),
  btnCancelModal: document.getElementById("btn-cancel-modal"),
  btnPolishAi: document.getElementById("btn-polish-ai"),
  form: document.getElementById("prompt-form"),
  editId: document.getElementById("edit-id"),
  titleInput: document.getElementById("prompt-title"),
  categorySelect: document.getElementById("prompt-category"),
  modalAngle: document.getElementById("modal-angle"),
  modalLighting: document.getElementById("modal-lighting"),
  bodyTextarea: document.getElementById("prompt-body"),
  toast: document.getElementById("toast")
};

let toastTimer = null;
function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove("show"), 1900);
}

function loadPrompts() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_PROMPTS));
      return [...DEFAULT_PROMPTS];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...DEFAULT_PROMPTS];
  } catch {
    return [...DEFAULT_PROMPTS];
  }
}

function savePrompts() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.prompts));
}

function applyPresetClause(text, groupValues, newClause) {
  let cleaned = text.trim();
  for (const val of groupValues) {
    if (!val) continue;
    const escaped = val.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    cleaned = cleaned
      .replace(new RegExp(",?\\s*" + escaped, "gi"), "")
      .replace(/\s{2,}/g, " ")
      .replace(/,\s*,/g, ",")
      .replace(/^,\s*|,\s*$/g, "")
      .trim();
  }
  if (!newClause) return cleaned;

  const suffixRegex = /(,\s*9:16 vertical\.?|\s+9:16 vertical\.?)$/i;
  const match = cleaned.match(suffixRegex);
  const suffix = match ? match[0] : "";
  const core = suffix ? cleaned.slice(0, -suffix.length).trim() : cleaned;
  const joinedCore = core ? `${core}, ${newClause}` : newClause;
  return suffix ? `${joinedCore}${suffix}` : joinedCore;
}

function syncAdminUI() {
  els.roleStatus.textContent = state.isAdmin
    ? "Mode Admin Aktif · Edit & API Key"
    : "Mode User · Kopas & Racik";
  els.btnAdminToggle.textContent = state.isAdmin ? "Admin Aktif" : "Admin";
  els.adminPanel.hidden = !state.isAdmin;
  if (state.isAdmin) {
    els.adminApiKey.value = localStorage.getItem(ADMIN_KEY_STORAGE) || "";
  } else {
    els.adminApiKey.value = "";
  }
  renderGrid();
}

function renderSummary() {
  if (!state.showSummary) {
    els.categorySummary.style.display = "none";
    return;
  }
  els.categorySummary.style.display = "grid";
  els.categorySummary.innerHTML = CATEGORIES.map((cat) => {
    const count = state.prompts.filter((p) => p.category === cat).length;
    return `
      <div class="summary-row">
        <span>${escapeHtml(cat)}</span>
        <strong>${count} prompt</strong>
      </div>
    `;
  }).join("");
}

function getFilteredPrompts() {
  const q = state.search.trim().toLowerCase();
  return state.prompts.filter((item) => {
    const matchCat =
      state.activeCategory === "Semua" || item.category === state.activeCategory;
    const matchMode =
      state.modeFilter === "Semua" ||
      (state.modeFilter === "Video" && item.category === "Video") ||
      (state.modeFilter === "Image" && item.category !== "Video");
    const matchText =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.body.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);
    return matchCat && matchMode && matchText;
  });
}

function renderGrid() {
  const filtered = getFilteredPrompts();
  els.promptCount.textContent = `${state.prompts.length} Prompt`;

  if (filtered.length === 0) {
    els.promptGrid.innerHTML = `<div class="empty-box">Belum ada prompt yang sesuai dengan filter.</div>`;
    return;
  }

  els.promptGrid.innerHTML = filtered
    .map(
      (item) => `
      <article class="prompt-card" data-id="${escapeHtml(item.id)}">
        <div>
          <span class="card-cat">${escapeHtml(item.category)}</span>
          <h3 class="card-title">${escapeHtml(item.title)}</h3>
          <p class="card-preview">${escapeHtml(item.body)}</p>
        </div>
        <div class="card-btns">
          <button type="button" class="mini-btn copy" data-action="copy">Kopas</button>
          <button type="button" class="mini-btn" data-action="load">Racik</button>
          ${
            state.isAdmin
              ? `
            <button type="button" class="mini-btn" data-action="edit">Edit</button>
            <button type="button" class="mini-btn" data-action="delete">Hapus</button>
          `
              : ""
          }
        </div>
      </article>
    `
    )
    .join("");
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function resetHome() {
  state.activeCategory = "Semua";
  state.modeFilter = "Semua";
  state.search = "";
  state.showSummary = true;
  els.searchInput.value = "";
  document.querySelectorAll(".cat-chip").forEach((c) => {
    c.classList.toggle("active", c.dataset.category === "Semua");
  });
  document.querySelectorAll(".mode-pill").forEach((m) => {
    m.classList.toggle("active", m.dataset.mode === "Semua");
  });
  renderSummary();
  renderGrid();
}

function openPinModal() {
  els.pinInput.value = "";
  els.pinModal.classList.add("open");
  els.pinModal.setAttribute("aria-hidden", "false");
  setTimeout(() => els.pinInput.focus(), 50);
}

function closePinModal() {
  els.pinModal.classList.remove("open");
  els.pinModal.setAttribute("aria-hidden", "true");
}

function openPromptModal(item = null) {
  if (!state.isAdmin) {
    showToast("Khusus Admin");
    return;
  }
  els.modalAngle.value = "";
  els.modalLighting.value = "";
  if (item) {
    els.modalTitle.textContent = "Edit Prompt";
    els.editId.value = item.id;
    els.titleInput.value = item.title;
    els.categorySelect.value = item.category;
    els.bodyTextarea.value = item.body;
  } else {
    els.modalTitle.textContent = "Tambah Prompt";
    els.editId.value = "";
    els.titleInput.value = "";
    els.categorySelect.value =
      state.activeCategory !== "Semua" ? state.activeCategory : "Karakter";
    els.bodyTextarea.value = els.quickInput.value.trim();
  }
  els.modal.classList.add("open");
  els.modal.setAttribute("aria-hidden", "false");
}

function closePromptModal() {
  els.modal.classList.remove("open");
  els.modal.setAttribute("aria-hidden", "true");
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast("Prompt disalin ✓");
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
    showToast("Prompt disalin ✓");
  }
}

// Poles prompt khusus Admin menggunakan Gemini API
async function polishWithAdminAI() {
  if (!state.isAdmin) {
    showToast("Khusus Admin");
    return;
  }
  const apiKey = (localStorage.getItem(ADMIN_KEY_STORAGE) || "").trim();
  const rawPrompt = els.bodyTextarea.value.trim();
  if (!apiKey) {
    showToast("Simpan API Key Admin dulu");
    return;
  }
  if (!rawPrompt) {
    showToast("Isi draf prompt dulu");
    return;
  }

  const prevLabel = els.btnPolishAi.textContent;
  els.btnPolishAi.disabled = true;
  els.btnPolishAi.textContent = "Memoles...";

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `Refine and structure this image/video prompt concisely in clear descriptive English while keeping the core subject, natural skin texture, lighting, and vertical framing intact. Return only the polished prompt text without extra commentary:\n\n${rawPrompt}`
                }
              ]
            }
          ]
        })
      }
    );
    const data = await res.json();
    const polished =
      data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
    if (!res.ok || !polished) {
      throw new Error(data?.error?.message || "Gagal memoles");
    }
    els.bodyTextarea.value = polished;
    showToast("Prompt dipoles AI ✓");
  } catch {
    showToast("Gagal memanggil AI · cek API Key");
  } finally {
    els.btnPolishAi.disabled = false;
    els.btnPolishAi.textContent = prevLabel;
  }
}

// Admin Events
els.btnAdminToggle.addEventListener("click", () => {
  if (state.isAdmin) {
    els.adminPanel.hidden = !els.adminPanel.hidden;
  } else {
    openPinModal();
  }
});

els.pinForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (els.pinInput.value.trim() === ADMIN_PIN) {
    state.isAdmin = true;
    sessionStorage.setItem(ADMIN_SESSION_KEY, "1");
    closePinModal();
    syncAdminUI();
    showToast("Mode Admin aktif ✓");
  } else {
    showToast("PIN salah");
  }
});

els.btnLogoutAdmin.addEventListener("click", () => {
  state.isAdmin = false;
  sessionStorage.removeItem(ADMIN_SESSION_KEY);
  syncAdminUI();
  showToast("Keluar dari Mode Admin");
});

els.btnSaveKey.addEventListener("click", () => {
  if (!state.isAdmin) return;
  localStorage.setItem(ADMIN_KEY_STORAGE, els.adminApiKey.value.trim());
  showToast("API Key Admin disimpan ✓");
});

els.btnClosePin.addEventListener("click", closePinModal);
els.btnCancelPin.addEventListener("click", closePinModal);
els.pinModal.addEventListener("click", (e) => {
  if (e.target === els.pinModal) closePinModal();
});

// Composer Quick Racik & Kopas (Bisa dipakai User maupun Admin)
els.quickAngle.addEventListener("change", (e) => {
  const vals = Array.from(els.quickAngle.options).map((o) => o.value);
  els.quickInput.value = applyPresetClause(els.quickInput.value, vals, e.target.value);
});

els.quickLighting.addEventListener("change", (e) => {
  const vals = Array.from(els.quickLighting.options).map((o) => o.value);
  els.quickInput.value = applyPresetClause(els.quickInput.value, vals, e.target.value);
});

els.btnQuickCopy.addEventListener("click", () => {
  const text = els.quickInput.value.trim();
  if (!text) {
    showToast("Isi atau pilih racikan dulu");
    return;
  }
  copyText(text);
});

// Filters & Search
els.modePills.addEventListener("click", (e) => {
  const pill = e.target.closest(".mode-pill");
  if (!pill) return;
  state.modeFilter = pill.dataset.mode;
  document.querySelectorAll(".mode-pill").forEach((p) => p.classList.remove("active"));
  pill.classList.add("active");
  renderGrid();
});

els.categoryTabs.addEventListener("click", (e) => {
  const chip = e.target.closest(".cat-chip");
  if (!chip) return;
  state.activeCategory = chip.dataset.category;
  state.showSummary = state.activeCategory === "Semua" && !state.search.trim();
  document.querySelectorAll(".cat-chip").forEach((c) => c.classList.remove("active"));
  chip.classList.add("active");
  renderSummary();
  renderGrid();
});

els.searchInput.addEventListener("input", (e) => {
  state.search = e.target.value;
  state.showSummary = !state.search.trim() && state.activeCategory === "Semua";
  renderSummary();
  renderGrid();
});

// Card Actions
els.promptGrid.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const card = btn.closest(".prompt-card");
  const item = state.prompts.find((p) => p.id === card?.dataset.id);
  if (!item) return;

  const action = btn.dataset.action;
  if (action === "copy") {
    copyText(item.body);
  } else if (action === "load") {
    els.quickInput.value = item.body;
    els.quickAngle.value = "";
    els.quickLighting.value = "";
    window.scrollTo({ top: 0, behavior: "smooth" });
    showToast("Dimasukkan ke Racik Cepat");
  } else if (action === "edit") {
    openPromptModal(item);
  } else if (action === "delete") {
    if (!state.isAdmin) {
      showToast("Khusus Admin");
      return;
    }
    state.prompts = state.prompts.filter((p) => p.id !== item.id);
    savePrompts();
    renderSummary();
    renderGrid();
    showToast("Prompt dihapus");
  }
});

// Modal Form (Khusus Admin)
els.modalAngle.addEventListener("change", (e) => {
  const vals = Array.from(els.modalAngle.options).map((o) => o.value);
  els.bodyTextarea.value = applyPresetClause(els.bodyTextarea.value, vals, e.target.value);
});

els.modalLighting.addEventListener("change", (e) => {
  const vals = Array.from(els.modalLighting.options).map((o) => o.value);
  els.bodyTextarea.value = applyPresetClause(els.bodyTextarea.value, vals, e.target.value);
});

els.btnPolishAi.addEventListener("click", polishWithAdminAI);

els.form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!state.isAdmin) {
    showToast("Khusus Admin");
    return;
  }
  const title = els.titleInput.value.trim();
  const category = els.categorySelect.value;
  const body = els.bodyTextarea.value.trim();
  if (!title || !body) return;

  const existingId = els.editId.value;
  if (existingId) {
    state.prompts = state.prompts.map((p) =>
      p.id === existingId ? { ...p, title, category, body } : p
    );
    showToast("Prompt diperbarui ✓");
  } else {
    state.prompts.unshift({
      id: `p-${Date.now()}`,
      title,
      category,
      body
    });
    showToast("Prompt ditambahkan ✓");
  }

  savePrompts();
  renderSummary();
  renderGrid();
  closePromptModal();
});

els.btnOpenAdd.addEventListener("click", () => openPromptModal());
els.btnCloseModal.addEventListener("click", closePromptModal);
els.btnCancelModal.addEventListener("click", closePromptModal);
els.modal.addEventListener("click", (e) => {
  if (e.target === els.modal) closePromptModal();
});

// Backup & Restore (Khusus Admin)
els.btnBackup.addEventListener("click", () => {
  if (!state.isAdmin) {
    showToast("Khusus Admin");
    return;
  }
  const blob = new Blob([JSON.stringify(state.prompts, null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `prompt-app-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("Backup JSON diunduh");
});

els.btnRestore.addEventListener("click", () => {
  if (!state.isAdmin) {
    showToast("Khusus Admin");
    return;
  }
  els.restoreFile.click();
});

els.restoreFile.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file || !state.isAdmin) return;
  try {
    const data = JSON.parse(await file.text());
    if (!Array.isArray(data)) throw new Error("Invalid");
    state.prompts = data;
    savePrompts();
    renderSummary();
    renderGrid();
    showToast("Data dipulihkan ✓");
  } catch {
    showToast("File backup tidak valid");
  } finally {
    e.target.value = "";
  }
});

// Bottom Nav
els.navHome.addEventListener("click", () => {
  resetHome();
  window.scrollTo({ top: 0, behavior: "smooth" });
  showToast("Beranda");
});

els.navSearch.addEventListener("click", () => {
  els.searchInput.scrollIntoView({ behavior: "smooth", block: "center" });
  setTimeout(() => els.searchInput.focus(), 250);
});

els.navCopyTop.addEventListener("click", () => {
  const first = getFilteredPrompts()[0];
  if (!first) {
    showToast("Belum ada prompt");
    return;
  }
  copyText(first.body);
});

els.navAdmin.addEventListener("click", () => {
  if (state.isAdmin) {
    els.adminPanel.hidden = false;
    els.adminPanel.scrollIntoView({ behavior: "smooth" });
  } else {
    openPinModal();
  }
});

// Init
state.prompts = loadPrompts();
state.isAdmin = sessionStorage.getItem(ADMIN_SESSION_KEY) === "1";
renderSummary();
syncAdminUI();
