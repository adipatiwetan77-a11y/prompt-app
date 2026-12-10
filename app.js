const STORAGE_KEYS = {
  PROMPTS: "prompt_studio_prompts_v2",
  ADMIN_UNLOCKED: "prompt_studio_admin_unlocked_v2",
  GEMINI_KEY: "prompt_studio_gemini_api_key_v2",
  COMPOSER_DRAFT: "prompt_studio_composer_draft_v2"
};

const ADMIN_PIN = "12345678";
const CATEGORIES = ["Karakter", "Fashion & Produk", "Pose & Angle", "Latar & Cahaya"];
const FIXED_NOTE =
  "Hasil tiap AI bisa bervariasi, gunakan referensi karakter master / wajah konsisten agar hasilnya makin mirip.";
const REF_PHOTO_TEMPLATE =
  "Gunakan Foto 1 sebagai subjek/wajah master yang konsisten, dan salin hanya bajunya saja dari Foto 2 (potongan, warna, dan detail kain) tanpa mengubah identitas wajah/tubuh Foto 1.";

const DEFAULT_PROMPTS = [
  {
    id: "p-1",
    title: "Karakter Portrait Natural",
    category: "Karakter",
    type: "image",
    content: "Realistic portrait photography of a young Indonesian woman, natural skin texture with visible fine pores, soft natural window lighting, sharp focus on eyes, authentic candid expression, 85mm lens.",
    referencePrompt: "",
    foto1Data: "",
    foto1Url: "",
    foto2Data: "",
    foto2Url: "",
    ai1Data: "",
    ai1Url: "",
    ai1Note: "",
    ai2Data: "",
    ai2Url: "",
    ai2Note: "",
    note: "Hasil generate Gemini",
    resultUrl: ""
  },
  {
    id: "p-2",
    title: "Showcase Produk Fashion",
    category: "Fashion & Produk",
    type: "image",
    content: "Editorial fashion lookbook photo showcasing apparel drape and fabric weave clearly, clean neutral studio backdrop, balanced softbox lighting, true-to-life colors, crisp commercial detail.",
    referencePrompt: REF_PHOTO_TEMPLATE,
    foto1Data: "",
    foto1Url: "",
    foto2Data: "",
    foto2Url: "",
    ai1Data: "",
    ai1Url: "",
    ai1Note: "",
    ai2Data: "",
    ai2Url: "",
    ai2Note: "",
    note: "Hasil generate ChatGPT",
    resultUrl: ""
  },
  {
    id: "p-3",
    title: "Gerakan Kamera Video Produk",
    category: "Pose & Angle",
    type: "video",
    content: "Smooth slow push-in camera movement toward subject, natural subtle motion, consistent facial identity and outfit details, clean studio lighting, fluid 9:16 vertical framing.",
    referencePrompt: "",
    foto1Data: "",
    foto1Url: "",
    foto2Data: "",
    foto2Url: "",
    ai1Data: "",
    ai1Url: "",
    ai1Note: "",
    ai2Data: "",
    ai2Url: "",
    ai2Note: "",
    note: "Hasil generate Meta AI",
    resultUrl: ""
  }
];

let state = {
  prompts: [],
  isAdmin: false,
  selectedType: "all",
  selectedCategory: "Semua",
  searchQuery: ""
};

let draftMedia = {
  foto1Data: "",
  foto2Data: "",
  ai1Data: "",
  ai2Data: ""
};

// Elemen Utama
const modeStatusText = document.getElementById("modeStatusText");
const promptCountBadge = document.getElementById("promptCountBadge");
const adminToggleBtn = document.getElementById("adminToggleBtn");
const topExitAdminBtn = document.getElementById("topExitAdminBtn");
const adminPanel = document.getElementById("adminPanel");
const lockAdminBtn = document.getElementById("lockAdminBtn");
const geminiApiKeyInput = document.getElementById("geminiApiKeyInput");
const storageUsageText = document.getElementById("storageUsageText");
const saveApiKeyBtn = document.getElementById("saveApiKeyBtn");
const openAddPromptBtn = document.getElementById("openAddPromptBtn");
const exportDataBtn = document.getElementById("exportDataBtn");
const importDataBtn = document.getElementById("importDataBtn");
const importFileInput = document.getElementById("importFileInput");

// Composer & Kotak Pratinjau
const composerIdeaInput = document.getElementById("composerIdeaInput");
const angleSelect = document.getElementById("angleSelect");
const lightingSelect = document.getElementById("lightingSelect");
const backgroundSelect = document.getElementById("backgroundSelect");
const photoRefPresetSelect = document.getElementById("photoRefPresetSelect");
const composerRefDetailInput = document.getElementById("composerRefDetailInput");
const polishPromptBtn = document.getElementById("polishPromptBtn");
const promptPreviewText = document.getElementById("promptPreviewText");
const copyPreviewBtn = document.getElementById("copyPreviewBtn");
const clearPreviewBtn = document.getElementById("clearPreviewBtn");

// Filter, Ringkasan & List
const typeFilterPills = document.querySelectorAll("#typeFilterPills .mode-pill");
const searchInput = document.getElementById("searchInput");
const categoryChips = document.querySelectorAll("#categoryChips .cat-chip");
const categorySummary = document.getElementById("categorySummary");
const promptList = document.getElementById("promptList");

// Bottom Nav
const navHomeBtn = document.getElementById("navHomeBtn");
const navSearchBtn = document.getElementById("navSearchBtn");
const navCopyTopBtn = document.getElementById("navCopyTopBtn");
const navAdminBtn = document.getElementById("navAdminBtn");

// Modal PIN
const pinModalBackdrop = document.getElementById("pinModalBackdrop");
const closePinModalBtn = document.getElementById("closePinModalBtn");
const cancelPinBtn = document.getElementById("cancelPinBtn");
const pinForm = document.getElementById("pinForm");
const adminPinInput = document.getElementById("adminPinInput");

// Modal Tambah/Edit Prompt
const promptModalBackdrop = document.getElementById("promptModalBackdrop");
const promptModalTitle = document.getElementById("promptModalTitle");
const closePromptModalBtn = document.getElementById("closePromptModalBtn");
const cancelPromptModalBtn = document.getElementById("cancelPromptModalBtn");
const promptForm = document.getElementById("promptForm");
const editPromptId = document.getElementById("editPromptId");
const promptTitleInput = document.getElementById("promptTitleInput");
const promptCategoryInput = document.getElementById("promptCategoryInput");
const promptTypeInput = document.getElementById("promptTypeInput");
const promptContentInput = document.getElementById("promptContentInput");
const fillFromComposerBtn = document.getElementById("fillFromComposerBtn");
const promptRefInput = document.getElementById("promptRefInput");
const fillRefTemplateBtn = document.getElementById("fillRefTemplateBtn");

// Input Foto 1, Foto 2, AI 1 (Gemini), AI 2 (ChatGPT) & Link Klik
const foto1FileInput = document.getElementById("foto1FileInput");
const foto1StatusText = document.getElementById("foto1StatusText");
const foto1PreviewWrap = document.getElementById("foto1PreviewWrap");
const foto1PreviewImg = document.getElementById("foto1PreviewImg");
const removeFoto1Btn = document.getElementById("removeFoto1Btn");
const foto1LinkInput = document.getElementById("foto1LinkInput");

const foto2FileInput = document.getElementById("foto2FileInput");
const foto2StatusText = document.getElementById("foto2StatusText");
const foto2PreviewWrap = document.getElementById("foto2PreviewWrap");
const foto2PreviewImg = document.getElementById("foto2PreviewImg");
const removeFoto2Btn = document.getElementById("removeFoto2Btn");
const foto2LinkInput = document.getElementById("foto2LinkInput");

const ai1FileInput = document.getElementById("ai1FileInput");
const ai1StatusText = document.getElementById("ai1StatusText");
const ai1PreviewWrap = document.getElementById("ai1PreviewWrap");
const ai1PreviewImg = document.getElementById("ai1PreviewImg");
const removeAi1Btn = document.getElementById("removeAi1Btn");
const ai1LinkInput = document.getElementById("ai1LinkInput");
const ai1NoteInput = document.getElementById("ai1NoteInput");

const ai2FileInput = document.getElementById("ai2FileInput");
const ai2StatusText = document.getElementById("ai2StatusText");
const ai2PreviewWrap = document.getElementById("ai2PreviewWrap");
const ai2PreviewImg = document.getElementById("ai2PreviewImg");
const removeAi2Btn = document.getElementById("removeAi2Btn");
const ai2LinkInput = document.getElementById("ai2LinkInput");
const ai2NoteInput = document.getElementById("ai2NoteInput");

const promptNoteInput = document.getElementById("promptNoteInput");
const promptResultUrlInput = document.getElementById("promptResultUrlInput");

// Modal Lihat Foto Utuh
const mediaViewerBackdrop = document.getElementById("mediaViewerBackdrop");
const mediaViewerTitle = document.getElementById("mediaViewerTitle");
const closeMediaViewerBtn = document.getElementById("closeMediaViewerBtn");
const closeMediaViewerSecondBtn = document.getElementById("closeMediaViewerSecondBtn");
const mediaViewerImg = document.getElementById("mediaViewerImg");

// Toast
const toastEl = document.getElementById("toastEl");
let toastTimer = null;

function showToast(message = "Disalin") {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove("show");
  }, 1800);
}

async function copyToClipboard(text, toastMsg = "Disalin") {
  const clean = (text || "").trim();
  if (!clean) {
    showToast("Teks masih kosong");
    return false;
  }
  try {
    await navigator.clipboard.writeText(clean);
    showToast(toastMsg);
    return true;
  } catch {
    const temp = document.createElement("textarea");
    temp.value = clean;
    temp.style.position = "fixed";
    temp.style.opacity = "0";
    document.body.appendChild(temp);
    temp.select();
    const ok = document.execCommand("copy");
    temp.remove();
    showToast(ok ? toastMsg : "Gagal menyalin");
    return ok;
  }
}

function updateStorageUsageUI() {
  if (!storageUsageText) return;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROMPTS) || "[]";
    const kb = Math.max(1, Math.round(new Blob([raw]).size / 1024));
    const mb = (kb / 1024).toFixed(2);
    storageUsageText.textContent = `Penyimpanan lokal prompt: ${kb} KB (${mb} MB / ~5 MB)`;
  } catch {
    storageUsageText.textContent = "Penyimpanan lokal: tidak terbaca";
  }
}

function loadPrompts() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROMPTS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.PROMPTS, JSON.stringify(DEFAULT_PROMPTS));
      return [...DEFAULT_PROMPTS];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...DEFAULT_PROMPTS];
  } catch {
    return [...DEFAULT_PROMPTS];
  }
}

function savePrompts() {
  try {
    localStorage.setItem(STORAGE_KEYS.PROMPTS, JSON.stringify(state.prompts));
    updateStorageUsageUI();
    return true;
  } catch {
    showToast("Penyimpanan penuh · hapus atau backup foto");
    return false;
  }
}

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function isSafeUrl(url = "") {
  try {
    const parsed = new URL(String(url).trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function pickSafeUrl(...candidates) {
  for (const raw of candidates) {
    const clean = (raw || "").trim();
    if (clean && isSafeUrl(clean)) return clean;
  }
  return "";
}

function estimateDataUrlKb(dataUrl = "") {
  const base64 = dataUrl.split(",")[1] || "";
  const bytes = Math.round((base64.length * 3) / 4);
  return Math.max(1, Math.round(bytes / 1024));
}

function compressImageFile(file, maxWidth = 760, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas tidak tersedia"));
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const compressedDataUrl = canvas.toDataURL("image/jpeg", quality);
        resolve(compressedDataUrl);
      };
      img.onerror = () => reject(new Error("Gagal memuat gambar"));
      img.src = String(reader.result || "");
    };
    reader.onerror = () => reject(new Error("Gagal membaca file"));
    reader.readAsDataURL(file);
  });
}

function syncSingleSlotUI(dataUrl, statusEl, wrapEl, imgEl) {
  if (!statusEl || !wrapEl || !imgEl) return;
  if (dataUrl) {
    const kb = estimateDataUrlKb(dataUrl);
    statusEl.textContent = `Dikompres (~${kb} KB)`;
    imgEl.src = dataUrl;
    wrapEl.style.display = "flex";
  } else {
    statusEl.textContent = "Kosong";
    imgEl.removeAttribute("src");
    wrapEl.style.display = "none";
  }
}

function syncAllUploadPreviewsUI() {
  syncSingleSlotUI(draftMedia.foto1Data, foto1StatusText, foto1PreviewWrap, foto1PreviewImg);
  syncSingleSlotUI(draftMedia.foto2Data, foto2StatusText, foto2PreviewWrap, foto2PreviewImg);
  syncSingleSlotUI(draftMedia.ai1Data, ai1StatusText, ai1PreviewWrap, ai1PreviewImg);
  syncSingleSlotUI(draftMedia.ai2Data, ai2StatusText, ai2PreviewWrap, ai2PreviewImg);
}

function bindImageSlotInput(inputEl, statusEl, slotKey) {
  inputEl?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (statusEl) statusEl.textContent = "Mengompres...";
    try {
      draftMedia[slotKey] = await compressImageFile(file, 760, 0.72);
      syncAllUploadPreviewsUI();
      showToast("Foto dikompres");
    } catch {
      draftMedia[slotKey] = "";
      syncAllUploadPreviewsUI();
      showToast("Gagal memproses foto");
    }
  });
}

function bindRemoveSlotBtn(btnEl, inputEl, slotKey) {
  btnEl?.addEventListener("click", () => {
    draftMedia[slotKey] = "";
    if (inputEl) inputEl.value = "";
    syncAllUploadPreviewsUI();
  });
}

bindImageSlotInput(foto1FileInput, foto1StatusText, "foto1Data");
bindImageSlotInput(foto2FileInput, foto2StatusText, "foto2Data");
bindImageSlotInput(ai1FileInput, ai1StatusText, "ai1Data");
bindImageSlotInput(ai2FileInput, ai2StatusText, "ai2Data");

bindRemoveSlotBtn(removeFoto1Btn, foto1FileInput, "foto1Data");
bindRemoveSlotBtn(removeFoto2Btn, foto2FileInput, "foto2Data");
bindRemoveSlotBtn(removeAi1Btn, ai1FileInput, "ai1Data");
bindRemoveSlotBtn(removeAi2Btn, ai2FileInput, "ai2Data");

function composePromptText() {
  const idea = (composerIdeaInput?.value || "").trim();
  const angle = (angleSelect?.value || "").trim();
  const lighting = (lightingSelect?.value || "").trim();
  const background = (backgroundSelect?.value || "").trim();
  const refPreset = (photoRefPresetSelect?.value || "").trim();
  const refDetail = (composerRefDetailInput?.value || "").trim();
  const typeTag =
    state.selectedType === "video"
      ? "smooth vertical 9:16 video motion, consistent subject and lighting"
      : state.selectedType === "image"
      ? "high-detail photograph, natural texture, sharp focus"
      : "";

  const segments = [idea, angle, lighting, background, refPreset, refDetail, typeTag].filter(Boolean);
  return segments.join(", ");
}

function saveComposerDraft() {
  localStorage.setItem(
    STORAGE_KEYS.COMPOSER_DRAFT,
    JSON.stringify({
      idea: composerIdeaInput?.value || "",
      angle: angleSelect?.value || "",
      lighting: lightingSelect?.value || "",
      background: backgroundSelect?.value || "",
      refPreset: photoRefPresetSelect?.value || "",
      refDetail: composerRefDetailInput?.value || "",
      preview: promptPreviewText?.innerText || ""
    })
  );
}

function loadComposerDraft() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.COMPOSER_DRAFT);
    if (!raw) return;
    const d = JSON.parse(raw);
    if (composerIdeaInput && typeof d.idea === "string") composerIdeaInput.value = d.idea;
    if (angleSelect && typeof d.angle === "string") angleSelect.value = d.angle;
    if (lightingSelect && typeof d.lighting === "string") lightingSelect.value = d.lighting;
    if (backgroundSelect && typeof d.background === "string") backgroundSelect.value = d.background;
    if (photoRefPresetSelect && typeof d.refPreset === "string") photoRefPresetSelect.value = d.refPreset;
    if (composerRefDetailInput && typeof d.refDetail === "string") composerRefDetailInput.value = d.refDetail;
    if (promptPreviewText && typeof d.preview === "string" && d.preview.trim()) {
      promptPreviewText.textContent = d.preview;
    } else if (promptPreviewText) {
      promptPreviewText.textContent = composePromptText();
    }
  } catch {
    if (promptPreviewText) {
      promptPreviewText.textContent = composePromptText();
    }
  }
}

function updatePreviewFromComposer() {
  if (!promptPreviewText) return;
  promptPreviewText.textContent = composePromptText();
  saveComposerDraft();
}

function setActiveNav(activeBtn) {
  [navHomeBtn, navSearchBtn, navCopyTopBtn, navAdminBtn].forEach((btn) => {
    btn?.classList.remove("active");
  });
  activeBtn?.classList.add("active");
}

function exitAdminMode() {
  state.isAdmin = false;
  try {
    localStorage.setItem(STORAGE_KEYS.ADMIN_UNLOCKED, "0");
    localStorage.removeItem("prompt_studio_admin_unlocked_v1");
  } catch {
    // Abaikan jika penyimpanan diblokir
  }
  if (adminPanel) adminPanel.style.display = "none";
  closePromptModal();
  closePinModal();
  syncAdminUI();
  showToast("Keluar dari Mode Admin");
}

function syncAdminUI() {
  if (modeStatusText) {
    modeStatusText.textContent = state.isAdmin
      ? "Mode Admin · Kelola Prompt & Key"
      : "Mode User · Kopas & Racik";
  }
  if (adminToggleBtn) {
    adminToggleBtn.textContent = state.isAdmin ? "Panel Admin" : "Admin";
  }
  if (topExitAdminBtn) {
    topExitAdminBtn.style.display = state.isAdmin ? "inline-flex" : "none";
  }
  if (adminPanel) {
    adminPanel.style.display = state.isAdmin ? adminPanel.style.display : "none";
  }
  if (polishPromptBtn) {
    polishPromptBtn.style.display = state.isAdmin ? "inline-flex" : "none";
  }
  if (geminiApiKeyInput) {
    geminiApiKeyInput.value = localStorage.getItem(STORAGE_KEYS.GEMINI_KEY) || "";
  }
  updateStorageUsageUI();
  renderSummary();
  renderPromptList();
}

function openPinModal() {
  if (!pinModalBackdrop || !adminPinInput) return;
  adminPinInput.value = "";
  pinModalBackdrop.classList.add("open");
  setTimeout(() => adminPinInput.focus(), 50);
}

function closePinModal() {
  pinModalBackdrop?.classList.remove("open");
}

function openPromptModal(existing = null) {
  if (!promptModalBackdrop || !state.isAdmin) return;
  if (foto1FileInput) foto1FileInput.value = "";
  if (foto2FileInput) foto2FileInput.value = "";
  if (ai1FileInput) ai1FileInput.value = "";
  if (ai2FileInput) ai2FileInput.value = "";

  if (existing) {
    promptModalTitle.textContent = "Edit Prompt";
    editPromptId.value = existing.id;
    promptTitleInput.value = existing.title || "";
    promptCategoryInput.value = existing.category || CATEGORIES[0];
    promptTypeInput.value = existing.type || "image";
    promptContentInput.value = existing.content || "";
    if (promptRefInput) promptRefInput.value = existing.referencePrompt || "";
    draftMedia = {
      foto1Data: existing.foto1Data || "",
      foto2Data: existing.foto2Data || existing.imageData || "",
      ai1Data: existing.ai1Data || "",
      ai2Data: existing.ai2Data || ""
    };
    if (foto1LinkInput) foto1LinkInput.value = existing.foto1Url || "";
    if (foto2LinkInput) foto2LinkInput.value = existing.foto2Url || "";
    if (ai1LinkInput) ai1LinkInput.value = existing.ai1Url || "";
    if (ai1NoteInput) ai1NoteInput.value = existing.ai1Note || "";
    if (ai2LinkInput) ai2LinkInput.value = existing.ai2Url || "";
    if (ai2NoteInput) ai2NoteInput.value = existing.ai2Note || "";
    if (promptNoteInput) promptNoteInput.value = existing.note || "";
    promptResultUrlInput.value = existing.resultUrl || "";
  } else {
    promptModalTitle.textContent = "Tambah Prompt";
    editPromptId.value = "";
    promptTitleInput.value = "";
    promptCategoryInput.value = CATEGORIES[0];
    promptTypeInput.value = state.selectedType === "video" ? "video" : "image";
    promptContentInput.value = (promptPreviewText?.innerText || "").trim();
    if (promptRefInput) promptRefInput.value = "";
    draftMedia = {
      foto1Data: "",
      foto2Data: "",
      ai1Data: "",
      ai2Data: ""
    };
    if (foto1LinkInput) foto1LinkInput.value = "";
    if (foto2LinkInput) foto2LinkInput.value = "";
    if (ai1LinkInput) ai1LinkInput.value = "";
    if (ai1NoteInput) ai1NoteInput.value = "";
    if (ai2LinkInput) ai2LinkInput.value = "";
    if (ai2NoteInput) ai2NoteInput.value = "";
    if (promptNoteInput) promptNoteInput.value = "";
    promptResultUrlInput.value = "";
  }

  syncAllUploadPreviewsUI();
  promptModalBackdrop.classList.add("open");
  setTimeout(() => promptTitleInput?.focus(), 50);
}

function closePromptModal() {
  promptModalBackdrop?.classList.remove("open");
}

function openMediaViewer(title, imageSrc) {
  if (!mediaViewerBackdrop || !mediaViewerImg || !mediaViewerTitle) return;
  if (!imageSrc) return;

  mediaViewerTitle.textContent = title || "Hasil Utuh";
  mediaViewerImg.src = imageSrc;
  mediaViewerBackdrop.classList.add("open");
}

function closeMediaViewer() {
  mediaViewerBackdrop?.classList.remove("open");
}

function getFilteredPrompts() {
  const q = (state.searchQuery || "").trim().toLowerCase();
  return state.prompts.filter((item) => {
    const matchType = state.selectedType === "all" || item.type === state.selectedType;
    const matchCategory = state.selectedCategory === "Semua" || item.category === state.selectedCategory;
    const matchQuery =
      !q ||
      (item.title || "").toLowerCase().includes(q) ||
      (item.content || "").toLowerCase().includes(q) ||
      (item.referencePrompt || "").toLowerCase().includes(q) ||
      (item.ai1Note || "").toLowerCase().includes(q) ||
      (item.ai2Note || "").toLowerCase().includes(q) ||
      (item.note || "").toLowerCase().includes(q) ||
      FIXED_NOTE.toLowerCase().includes(q) ||
      (item.category || "").toLowerCase().includes(q);
    return matchType && matchCategory && matchQuery;
  });
}

function renderSummary() {
  if (promptCountBadge) {
    promptCountBadge.textContent = `${state.prompts.length} Prompt`;
  }
  if (!categorySummary) return;

  categorySummary.innerHTML = CATEGORIES.map((cat) => {
    const count = state.prompts.filter((p) => p.category === cat).length;
    return `
      <div>
        <span>${escapeHtml(cat)}</span>
        <strong>${count} prompt</strong>
      </div>
    `;
  }).join("");
}

function renderCompressedPhotoThumb(src, label, title, targetUrl, slotAction) {
  if (!src) return "";
  if (targetUrl) {
    return `
      <a class="result-thumb-box" href="${escapeHtml(targetUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Buka link ${escapeHtml(label)} - ${escapeHtml(title)}">
        <img src="${escapeHtml(src)}" alt="${escapeHtml(label)} - ${escapeHtml(title)}" loading="lazy" />
      </a>
    `;
  }
  return `
    <div class="result-thumb-box" data-action="${escapeHtml(slotAction)}">
      <img src="${escapeHtml(src)}" alt="${escapeHtml(label)} - ${escapeHtml(title)}" loading="lazy" />
    </div>
  `;
}

function renderPromptList() {
  if (!promptList) return;
  const list = getFilteredPrompts();

  if (!list.length) {
    promptList.innerHTML = `
      <article>
        <h3>Belum ada prompt yang cocok</h3>
        <p>Coba ubah filter kategori, tipe, atau kata kunci pencarian.</p>
      </article>
    `;
    return;
  }

  promptList.innerHTML = list
    .map((item) => {
      const typeLabel = item.type === "video" ? "Video" : "Image";
      const defaultUrl = pickSafeUrl(item.resultUrl);
      const foto1Url = pickSafeUrl(item.foto1Url, defaultUrl);
      const foto2Url = pickSafeUrl(item.foto2Url, defaultUrl);
      const ai1Url = pickSafeUrl(item.ai1Url, defaultUrl);
      const ai2Url = pickSafeUrl(item.ai2Url, defaultUrl);

      const refText = (item.referencePrompt || "").trim();
      const foto1 = item.foto1Data || "";
      const foto2 = item.foto2Data || item.imageData || "";
      const ai1 = item.ai1Data || "";
      const ai2 = item.ai2Data || "";

      let inputRefsBlock = "";
      if (foto1 || foto2) {
        inputRefsBlock = `
          <div class="compare-strip">
            ${
              foto1
                ? `<div class="compare-tile">
                    <span class="compare-label">Foto 1 · Master</span>
                    ${renderCompressedPhotoThumb(foto1, "Foto 1 Master", item.title, foto1Url, "view-foto1")}
                  </div>`
                : ""
            }
            ${
              foto2
                ? `<div class="compare-tile">
                    <span class="compare-label">Foto 2 · Referensi</span>
                    ${renderCompressedPhotoThumb(foto2, "Foto 2 Referensi", item.title, foto2Url, "view-foto2")}
                  </div>`
                : ""
            }
          </div>
        `;
      }

      let aiResultsBlock = "";
      if (ai1 || ai2) {
        const ai1Caption = (item.ai1Note || "").trim()
          ? `<p class="compare-caption">${escapeHtml(item.ai1Note.trim())}</p>`
          : "";
        const ai2Caption = (item.ai2Note || "").trim()
          ? `<p class="compare-caption">${escapeHtml(item.ai2Note.trim())}</p>`
          : "";

        aiResultsBlock = `
          <div class="ai-compare-box">
            <div class="ai-compare-title">Hasil dari Prompt &amp; Referensi yang Sama (Bisa Berbeda per AI)</div>
            <div class="compare-strip">
              ${
                ai1
                  ? `<div class="compare-tile">
                      <span class="compare-label">Hasil Gemini</span>
                      ${renderCompressedPhotoThumb(ai1, "Hasil Gemini", item.title, ai1Url, "view-ai1")}
                      ${ai1Caption}
                    </div>`
                  : ""
              }
              ${
                ai2
                  ? `<div class="compare-tile">
                      <span class="compare-label">Hasil ChatGPT</span>
                      ${renderCompressedPhotoThumb(ai2, "Hasil ChatGPT", item.title, ai2Url, "view-ai2")}
                      ${ai2Caption}
                    </div>`
                  : ""
              }
            </div>
          </div>
        `;
      }

      const refBlock = refText
        ? `<div class="card-ref"><strong>Prompt Referensi:</strong> ${escapeHtml(refText)}</div>`
        : "";

      const refCopyButton = refText
        ? `<button type="button" data-action="copy-ref" data-id="${escapeHtml(item.id)}">Kopas Referensi</button>`
        : "";

      const customNoteHtml = (item.note || "").trim()
        ? `<div class="card-note-custom"><strong>Keterangan:</strong> ${escapeHtml(item.note.trim())}</div>`
        : "";

      const noteBlock = `
        <div class="card-note">
          ${customNoteHtml}
          <div class="card-note-fixed"><strong>Catatan:</strong> ${escapeHtml(FIXED_NOTE)}</div>
        </div>
      `;

      const adminButtons = state.isAdmin
        ? `
          <button type="button" data-action="edit" data-id="${escapeHtml(item.id)}">Edit</button>
          <button type="button" data-action="delete" data-id="${escapeHtml(item.id)}">Hapus</button>
        `
        : "";

      return `
        <article data-id="${escapeHtml(item.id)}">
          <div class="card-meta">
            ${escapeHtml(item.category)} · ${escapeHtml(typeLabel)}
          </div>
          <h3>${escapeHtml(item.title)}</h3>
          ${inputRefsBlock}
          <p>${escapeHtml(item.content)}</p>
          ${refBlock}
          ${aiResultsBlock}
          ${noteBlock}
          <div class="card-actions">
            <button type="button" data-action="copy" data-id="${escapeHtml(item.id)}">Kopas ${escapeHtml(typeLabel)}</button>
            ${refCopyButton}
            <button type="button" data-action="use" data-id="${escapeHtml(item.id)}">Pakai ke Racikan</button>
            ${adminButtons}
          </div>
        </article>
      `;
    })
    .join("");
}

async function polishPromptWithGemini() {
  if (!state.isAdmin) {
    showToast("Khusus Mode Admin");
    return;
  }

  const apiKey = (localStorage.getItem(STORAGE_KEYS.GEMINI_KEY) || "").trim();
  const currentText = (promptPreviewText?.innerText || "").trim() || composePromptText();

  if (!currentText) {
    showToast("Isi ide atau pilih preset dulu");
    return;
  }

  if (!apiKey) {
    showToast("Simpan Gemini API Key di Admin dulu");
    return;
  }

  const prevBtnText = polishPromptBtn.textContent;
  polishPromptBtn.disabled = true;
  polishPromptBtn.textContent = "Memoles...";

  try {
    const instruction =
      "Refine and polish the following AI generation prompt into a clear, detailed, well-structured prompt in English while keeping the exact subject, pose/angle, lighting, and background intent. Return only the polished prompt text without extra explanation:\n\n" +
      currentText;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: instruction }] }]
        })
      }
    );

    if (!res.ok) throw new Error("Request gagal");
    const data = await res.json();
    const polished =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || "")
        .join("")
        .trim() || "";

    if (!polished) throw new Error("Respons kosong");
    promptPreviewText.textContent = polished;
    saveComposerDraft();
    showToast("Prompt dipolis");
  } catch {
    showToast("Gagal poles AI · cek API Key / koneksi");
  } finally {
    polishPromptBtn.disabled = false;
    polishPromptBtn.textContent = prevBtnText;
  }
}

// Event Tombol Bantu di Form Modal
fillFromComposerBtn?.addEventListener("click", () => {
  const composed = (promptPreviewText?.innerText || "").trim() || composePromptText();
  if (!composed) {
    showToast("Racikan masih kosong");
    return;
  }
  if (promptContentInput) {
    promptContentInput.value = composed;
    showToast("Diambil dari racikan");
  }
});

fillRefTemplateBtn?.addEventListener("click", () => {
  if (!promptRefInput) return;
  promptRefInput.value = REF_PHOTO_TEMPLATE;
  showToast("Template Foto 1 & 2 diisi");
});

// Event Listeners Composer & Pratinjau
composerIdeaInput?.addEventListener("input", updatePreviewFromComposer);
angleSelect?.addEventListener("change", updatePreviewFromComposer);
lightingSelect?.addEventListener("change", updatePreviewFromComposer);
backgroundSelect?.addEventListener("change", updatePreviewFromComposer);
photoRefPresetSelect?.addEventListener("change", updatePreviewFromComposer);
composerRefDetailInput?.addEventListener("input", updatePreviewFromComposer);
polishPromptBtn?.addEventListener("click", polishPromptWithGemini);

promptPreviewText?.addEventListener("input", saveComposerDraft);

clearPreviewBtn?.addEventListener("click", () => {
  if (composerIdeaInput) composerIdeaInput.value = "";
  if (angleSelect) angleSelect.value = "";
  if (lightingSelect) lightingSelect.value = "";
  if (backgroundSelect) backgroundSelect.value = "";
  if (photoRefPresetSelect) photoRefPresetSelect.value = "";
  if (composerRefDetailInput) composerRefDetailInput.value = "";
  if (promptPreviewText) promptPreviewText.textContent = "";
  saveComposerDraft();
  showToast("Pratinjau dibersihkan");
});

copyPreviewBtn?.addEventListener("click", async () => {
  const text = (promptPreviewText?.innerText || "").trim() || composePromptText();
  const modeLabel =
    state.selectedType === "video"
      ? "Disalin (Video)"
      : state.selectedType === "image"
      ? "Disalin (Image)"
      : "Disalin";
  await copyToClipboard(text, modeLabel);
});

// Event Listeners Tipe & Kategori & Pencarian
typeFilterPills.forEach((pill) => {
  pill.addEventListener("click", () => {
    typeFilterPills.forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    state.selectedType = pill.dataset.type || "all";
    updatePreviewFromComposer();
    renderPromptList();
  });
});

categoryChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    categoryChips.forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    state.selectedCategory = chip.dataset.category || "Semua";
    renderPromptList();
  });
});

searchInput?.addEventListener("input", (e) => {
  state.searchQuery = e.target.value || "";
  renderPromptList();
});

// Event Delegation Kartu Prompt
promptList?.addEventListener("click", async (e) => {
  const trigger = e.target.closest("[data-action]");
  if (!trigger) return;
  const action = trigger.dataset.action;
  const cardEl = trigger.closest("article");
  const id = trigger.dataset.id || cardEl?.dataset.id;
  const item = state.prompts.find((p) => p.id === id);
  if (!item) return;

  if (action === "copy") {
    const label = item.type === "video" ? "Disalin (Video)" : "Disalin (Image)";
    await copyToClipboard(item.content, label);
  } else if (action === "copy-ref") {
    await copyToClipboard(item.referencePrompt || "", "Disalin (Referensi)");
  } else if (action === "use") {
    if (composerIdeaInput) composerIdeaInput.value = item.content;
    if (promptPreviewText) promptPreviewText.textContent = composePromptText();
    saveComposerDraft();
    window.scrollTo({ top: 0, behavior: "smooth" });
    showToast("Dimasukkan ke racikan");
  } else if (action === "view-foto1") {
    openMediaViewer(`${item.title} · Foto 1 (Master)`, item.foto1Data || "");
  } else if (action === "view-foto2") {
    openMediaViewer(`${item.title} · Foto 2 (Referensi)`, item.foto2Data || item.imageData || "");
  } else if (action === "view-ai1") {
    openMediaViewer(`${item.title} · Hasil Gemini`, item.ai1Data || "");
  } else if (action === "view-ai2") {
    openMediaViewer(`${item.title} · Hasil ChatGPT`, item.ai2Data || "");
  } else if (action === "edit" && state.isAdmin) {
    openPromptModal(item);
  } else if (action === "delete" && state.isAdmin) {
    state.prompts = state.prompts.filter((p) => p.id !== id);
    savePrompts();
    renderSummary();
    renderPromptList();
    showToast("Prompt dihapus");
  }
});

// Event Viewer Modal
closeMediaViewerBtn?.addEventListener("click", closeMediaViewer);
closeMediaViewerSecondBtn?.addEventListener("click", closeMediaViewer);
mediaViewerBackdrop?.addEventListener("click", (e) => {
  if (e.target === mediaViewerBackdrop) closeMediaViewer();
});

// Event Admin & PIN
adminToggleBtn?.addEventListener("click", () => {
  if (state.isAdmin) {
    if (adminPanel) {
      adminPanel.style.display = adminPanel.style.display === "none" ? "block" : "none";
    }
  } else {
    openPinModal();
  }
});

topExitAdminBtn?.addEventListener("click", exitAdminMode);
lockAdminBtn?.addEventListener("click", exitAdminMode);

closePinModalBtn?.addEventListener("click", closePinModal);
cancelPinBtn?.addEventListener("click", closePinModal);
pinModalBackdrop?.addEventListener("click", (e) => {
  if (e.target === pinModalBackdrop) closePinModal();
});

pinForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  const pin = (adminPinInput?.value || "").trim();
  if (pin === ADMIN_PIN) {
    state.isAdmin = true;
    localStorage.setItem(STORAGE_KEYS.ADMIN_UNLOCKED, "1");
    if (adminPanel) adminPanel.style.display = "block";
    closePinModal();
    syncAdminUI();
    showToast("Mode Admin aktif");
  } else {
    showToast("PIN salah");
  }
});

saveApiKeyBtn?.addEventListener("click", () => {
  const key = (geminiApiKeyInput?.value || "").trim();
  localStorage.setItem(STORAGE_KEYS.GEMINI_KEY, key);
  showToast(key ? "API Key disimpan" : "API Key dikosongkan");
});

openAddPromptBtn?.addEventListener("click", () => {
  if (!state.isAdmin) return;
  openPromptModal(null);
});

closePromptModalBtn?.addEventListener("click", closePromptModal);
cancelPromptModalBtn?.addEventListener("click", closePromptModal);
promptModalBackdrop?.addEventListener("click", (e) => {
  if (e.target === promptModalBackdrop) closePromptModal();
});

promptForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!state.isAdmin) return;

  const id = (editPromptId?.value || "").trim();
  const title = (promptTitleInput?.value || "").trim();
  const category = promptCategoryInput?.value || CATEGORIES[0];
  const type = promptTypeInput?.value === "video" ? "video" : "image";
  const content = (promptContentInput?.value || "").trim();
  const referencePrompt = (promptRefInput?.value || "").trim();

  const rawFoto1Url = (foto1LinkInput?.value || "").trim();
  const rawFoto2Url = (foto2LinkInput?.value || "").trim();
  const rawAi1Url = (ai1LinkInput?.value || "").trim();
  const rawAi2Url = (ai2LinkInput?.value || "").trim();
  const rawDefaultUrl = (promptResultUrlInput?.value || "").trim();

  const allRawUrls = [rawFoto1Url, rawFoto2Url, rawAi1Url, rawAi2Url, rawDefaultUrl].filter(Boolean);
  if (allRawUrls.some((u) => !isSafeUrl(u))) {
    showToast("Link harus diawali http:// atau https://");
    return;
  }

  const foto1Url = isSafeUrl(rawFoto1Url) ? rawFoto1Url : "";
  const foto2Url = isSafeUrl(rawFoto2Url) ? rawFoto2Url : "";
  const ai1Url = isSafeUrl(rawAi1Url) ? rawAi1Url : "";
  const ai2Url = isSafeUrl(rawAi2Url) ? rawAi2Url : "";
  const resultUrl = isSafeUrl(rawDefaultUrl) ? rawDefaultUrl : "";

  const ai1Note = (ai1NoteInput?.value || "").trim();
  const ai2Note = (ai2NoteInput?.value || "").trim();
  const note = (promptNoteInput?.value || "").trim();

  if (!title || !content) return;

  const payload = {
    title,
    category,
    type,
    content,
    referencePrompt,
    foto1Data: draftMedia.foto1Data,
    foto1Url,
    foto2Data: draftMedia.foto2Data,
    foto2Url,
    imageData: draftMedia.foto2Data,
    ai1Data: draftMedia.ai1Data,
    ai1Url,
    ai1Note,
    ai2Data: draftMedia.ai2Data,
    ai2Url,
    ai2Note,
    note,
    resultUrl
  };

  if (id) {
    state.prompts = state.prompts.map((p) => (p.id === id ? { ...p, ...payload } : p));
    if (savePrompts()) {
      showToast("Prompt diperbarui");
    }
  } else {
    state.prompts.unshift({
      id: "p-" + Date.now(),
      ...payload
    });
    if (savePrompts()) {
      showToast("Prompt ditambahkan");
    }
  }

  closePromptModal();
  renderSummary();
  renderPromptList();
});

// Backup & Restore JSON
exportDataBtn?.addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state.prompts, null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "prompt-studio-backup.json";
  a.click();
  URL.revokeObjectURL(url);
  showToast("Backup diunduh");
});

importDataBtn?.addEventListener("click", () => {
  importFileInput?.click();
});

importFileInput?.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || "[]"));
      if (!Array.isArray(parsed)) throw new Error("Format tidak valid");
      state.prompts = parsed
        .filter((item) => item && item.title && item.content)
        .map((item, idx) => ({
          id: String(item.id || `imp-${Date.now()}-${idx}`),
          title: String(item.title),
          category: CATEGORIES.includes(item.category) ? item.category : CATEGORIES[0],
          type: item.type === "video" ? "video" : "image",
          content: String(item.content),
          referencePrompt: typeof item.referencePrompt === "string" ? item.referencePrompt : "",
          foto1Data: typeof item.foto1Data === "string" ? item.foto1Data : "",
          foto1Url: typeof item.foto1Url === "string" && isSafeUrl(item.foto1Url) ? item.foto1Url : "",
          foto2Data:
            typeof item.foto2Data === "string"
              ? item.foto2Data
              : typeof item.imageData === "string"
              ? item.imageData
              : "",
          foto2Url: typeof item.foto2Url === "string" && isSafeUrl(item.foto2Url) ? item.foto2Url : "",
          imageData: typeof item.imageData === "string" ? item.imageData : "",
          ai1Data: typeof item.ai1Data === "string" ? item.ai1Data : "",
          ai1Url: typeof item.ai1Url === "string" && isSafeUrl(item.ai1Url) ? item.ai1Url : "",
          ai1Note: typeof item.ai1Note === "string" ? item.ai1Note : "",
          ai2Data: typeof item.ai2Data === "string" ? item.ai2Data : "",
          ai2Url: typeof item.ai2Url === "string" && isSafeUrl(item.ai2Url) ? item.ai2Url : "",
          ai2Note: typeof item.ai2Note === "string" ? item.ai2Note : "",
          note: typeof item.note === "string" ? item.note : "",
          resultUrl: typeof item.resultUrl === "string" && isSafeUrl(item.resultUrl) ? item.resultUrl : ""
        }));
      savePrompts();
      renderSummary();
      renderPromptList();
      showToast("Data di-restore");
    } catch {
      showToast("File JSON tidak valid");
    } finally {
      importFileInput.value = "";
    }
  };
  reader.readAsText(file);
});

// Bottom Navigation
navHomeBtn?.addEventListener("click", () => {
  setActiveNav(navHomeBtn);
  window.scrollTo({ top: 0, behavior: "smooth" });
});

navSearchBtn?.addEventListener("click", () => {
  setActiveNav(navSearchBtn);
  document.getElementById("searchSection")?.scrollIntoView({ behavior: "smooth", block: "start" });
  setTimeout(() => searchInput?.focus(), 250);
});

navCopyTopBtn?.addEventListener("click", async () => {
  setActiveNav(navCopyTopBtn);
  const filtered = getFilteredPrompts();
  const topText = filtered[0]?.content || (promptPreviewText?.innerText || "").trim();
  await copyToClipboard(topText);
});

navAdminBtn?.addEventListener("click", () => {
  setActiveNav(navAdminBtn);
  if (state.isAdmin) {
    if (adminPanel) {
      adminPanel.style.display = "block";
      adminPanel.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  } else {
    openPinModal();
  }
});

// Inisialisasi
state.prompts = loadPrompts();
state.isAdmin = localStorage.getItem(STORAGE_KEYS.ADMIN_UNLOCKED) === "1";
loadComposerDraft();
syncAdminUI();
