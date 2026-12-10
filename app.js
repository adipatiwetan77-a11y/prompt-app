const ADMIN_PIN = "12345678";
const STORAGE_KEYS = {
  prompts: "prompt_studio_prompts_v1",
  adminAuth: "prompt_studio_admin_auth_v1",
  apiKey: "prompt_studio_gemini_key_v1"
};

const DEFAULT_PROMPTS = [
  {
    id: "p-karakter-1",
    title: "Konsistensi Karakter & Kulit",
    category: "Karakter",
    mode: "Image",
    body: "Consistent character portrait, natural human skin with visible fine pores, subtle imperfections, realistic lighting, non-plastic finish, 9:16 vertical."
  },
  {
    id: "p-fashion-1",
    title: "Lookbook Fashion & Produk",
    category: "Fashion & Produk",
    mode: "Image",
    body: "Clean editorial fashion showcase highlighting fabric texture, drape, and clean tailoring details, sharp focus, 9:16 vertical."
  },
  {
    id: "p-video-1",
    title: "Gerakan Kamera Halus 9:16",
    category: "Video",
    mode: "Video",
    body: "Smooth camera motion, natural subject movement, consistent facial identity and outfit details, clean cinematic pacing, 9:16 vertical."
  }
];

let state = {
  prompts: [],
  isAdmin: false,
  mode: "Semua",
  category: "Semua",
  search: ""
};

let toastTimer = null;

function $(id) {
  return document.getElementById(id);
}

function showToast(message) {
  const toast = $("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2200);
}

function loadState() {
  try {
    const savedPrompts = JSON.parse(localStorage.getItem(STORAGE_KEYS.prompts) || "null");
    state.prompts = Array.isArray(savedPrompts) && savedPrompts.length ? savedPrompts : [...DEFAULT_PROMPTS];
  } catch {
    state.prompts = [...DEFAULT_PROMPTS];
  }

  state.isAdmin = sessionStorage.getItem(STORAGE_KEYS.adminAuth) === "true";

  const savedKey = localStorage.getItem(STORAGE_KEYS.apiKey) || "";
  if ($("admin-api-key")) {
    $("admin-api-key").value = savedKey;
  }
}

function savePrompts() {
  localStorage.setItem(STORAGE_KEYS.prompts, JSON.stringify(state.prompts));
}

function setAdminMode(active) {
  state.isAdmin = Boolean(active);
  sessionStorage.setItem(STORAGE_KEYS.adminAuth, state.isAdmin ? "true" : "false");
  updateAdminUI();
  renderPrompts();
  showToast(state.isAdmin ? "Mode Admin aktif" : "Keluar dari Mode Admin");
}

function updateAdminUI() {
  const statusEl = $("role-status");
  const panelEl = $("admin-panel");
  const toggleBtn = $("btn-admin-toggle");

  if (statusEl) {
    statusEl.textContent = state.isAdmin
      ? "Mode Admin · Kelola & Racik Prompt"
      : "Mode User · Kopas & Racik";
  }

  if (panelEl) {
    panelEl.hidden = !state.isAdmin;
  }

  if (toggleBtn) {
    toggleBtn.textContent = state.isAdmin ? "Admin Aktif" : "Admin";
  }
}

function openPinModal() {
  if (state.isAdmin) {
    const panel = $("admin-panel");
    if (panel) {
      panel.hidden = false;
      panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    return;
  }

  const modal = $("pin-modal");
  const input = $("pin-input");
  if (!modal) return;
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  if (input) {
    input.value = "";
    setTimeout(() => input.focus(), 60);
  }
}

function closePinModal() {
  const modal = $("pin-modal");
  if (!modal) return;
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
}

function openPromptModal(promptItem = null) {
  if (!state.isAdmin) {
    openPinModal();
    return;
  }

  const modal = $("prompt-modal");
  if (!modal) return;

  $("modal-title").textContent = promptItem ? "Edit Prompt" : "Tambah Prompt";
  $("edit-id").value = promptItem ? promptItem.id : "";
  $("prompt-title").value = promptItem ? promptItem.title : "";
  $("prompt-category").value = promptItem ? promptItem.category : "Karakter";
  $("modal-angle").value = "";
  $("modal-lighting").value = "";
  $("modal-bg").value = "";
  $("prompt-body").value = promptItem ? promptItem.body : "";

  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  setTimeout(() => $("prompt-title")?.focus(), 60);
}

function closePromptModal() {
  const modal = $("prompt-modal");
  if (!modal) return;
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
}

function buildComposedPrompt(baseText, angleVal, lightVal, bgVal) {
  const parts = [baseText, angleVal, lightVal, bgVal]
    .map((item) => (item || "").trim())
    .filter(Boolean);
  return parts.join(", ");
}

async function polishPromptWithGemini(rawText, category, angleVal, lightVal, bgVal) {
  const apiKey = (
    $("admin-api-key")?.value ||
    localStorage.getItem(STORAGE_KEYS.apiKey) ||
    ""
  ).trim();

  const merged = buildComposedPrompt(rawText, angleVal, lightVal, bgVal);
  if (!merged) {
    showToast("Isi prompt dulu sebelum dipoles");
    return;
  }

  if (!apiKey) {
    $("prompt-body").value = merged;
    showToast("API Key kosong — preset digabungkan");
    return;
  }

  const polishBtn = $("btn-polish-ai");
  const oldLabel = polishBtn ? polishBtn.textContent : "Poles dengan AI";
  if (polishBtn) {
    polishBtn.disabled = true;
    polishBtn.textContent = "Memoles...";
  }

  try {
    const instruction = [
      "Refine and enhance this AI generation prompt into a clear, descriptive, ready-to-use English prompt.",
      `Category: ${category || "General"}.`,
      angleVal ? `Camera angle: ${angleVal}.` : "",
      lightVal ? `Lighting: ${lightVal}.` : "",
      bgVal ? `Background: ${bgVal}.` : "",
      "Keep natural skin texture and visual consistency without buzzwords. Output ONLY the final prompt text with no markdown or quotes."
    ]
      .filter(Boolean)
      .join(" ");

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [{ text: `${instruction}\n\nBase prompt:\n${merged}` }]
            }
          ]
        })
      }
    );

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const data = await res.json();
    const resultText =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p?.text || "")
        .join("")
        .trim() || "";

    if (!resultText) {
      throw new Error("Kosong");
    }

    $("prompt-body").value = resultText;
    showToast("Prompt berhasil dipoles AI");
  } catch {
    $("prompt-body").value = merged;
    showToast("Gagal panggil AI — preset digabungkan");
  } finally {
    if (polishBtn) {
      polishBtn.disabled = false;
      polishBtn.textContent = oldLabel;
    }
  }
}

async function copyToClipboard(text, successMsg = "Prompt berhasil disalin") {
  const clean = (text || "").trim();
  if (!clean) {
    showToast("Teks prompt masih kosong");
    return;
  }

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(clean);
    } else {
      const helper = document.createElement("textarea");
      helper.value = clean;
      helper.setAttribute("readonly", "");
      helper.style.position = "fixed";
      helper.style.opacity = "0";
      document.body.appendChild(helper);
      helper.select();
      document.execCommand("copy");
      document.body.removeChild(helper);
    }
    showToast(successMsg);
  } catch {
    showToast("Gagal menyalin teks");
  }
}

function getFilteredPrompts() {
  const q = state.search.trim().toLowerCase();

  return state.prompts.filter((item) => {
    const matchCategory = state.category === "Semua" || item.category === state.category;
    const matchMode =
      state.mode === "Semua" ||
      (item.mode && item.mode.toLowerCase() === state.mode.toLowerCase()) ||
      (state.mode === "Video" && item.category === "Video") ||
      (state.mode === "Image" && item.category !== "Video");

    const matchSearch =
      !q ||
      (item.title || "").toLowerCase().includes(q) ||
      (item.body || "").toLowerCase().includes(q) ||
      (item.category || "").toLowerCase().includes(q);

    return matchCategory && matchMode && matchSearch;
  });
}

function renderSummary() {
  const summaryEl = $("category-summary");
  if (!summaryEl) return;

  const categories = [
    "Karakter",
    "Fashion & Produk",
    "Pose & Angle",
    "Video",
    "Latar & Cahaya"
  ];

  summaryEl.innerHTML = categories
    .map((cat) => {
      const count = state.prompts.filter((p) => p.category === cat).length;
      return `
        <div>
          <span>${cat}</span>
          <strong>${count} prompt</strong>
        </div>
      `;
    })
    .join("");
}

function renderPrompts() {
  const gridEl = $("prompt-grid");
  const countEl = $("prompt-count");
  if (!gridEl) return;

  const filtered = getFilteredPrompts();

  if (countEl) {
    countEl.textContent = `${filtered.length} Prompt`;
  }

  renderSummary();

  if (!filtered.length) {
    gridEl.innerHTML = `
      <article>
        <h4>Tidak ada prompt cocok</h4>
        <p>Coba ubah kata kunci pencarian atau pilih kategori lain.</p>
      </article>
    `;
    return;
  }

  gridEl.innerHTML = "";

  filtered.forEach((item) => {
    const card = document.createElement("article");

    const catLabel = document.createElement("small");
    catLabel.textContent = item.category || "Umum";
    catLabel.style.color = "#9ca3af";
    catLabel.style.fontWeight = "700";

    const titleEl = document.createElement("h3");
    titleEl.textContent = item.title || "Tanpa Judul";

    const bodyEl = document.createElement("p");
    bodyEl.textContent = item.body || "";

    const btnCopy = document.createElement("button");
    btnCopy.type = "button";
    btnCopy.textContent = "Kopas";
    btnCopy.addEventListener("click", () => {
      copyToClipboard(item.body, `Disalin: ${item.title}`);
    });

    const btnUse = document.createElement("button");
    btnUse.type = "button";
    btnUse.textContent = "Racik";
    btnUse.addEventListener("click", () => {
      const input = $("quick-composer-input");
      if (input) {
        input.value = item.body || "";
        input.scrollIntoView({ behavior: "smooth", block: "center" });
        input.focus();
      }
      showToast("Dimasukkan ke kotak racik");
    });

    card.append(catLabel, titleEl, bodyEl, btnCopy, btnUse);

    if (state.isAdmin) {
      const btnEdit = document.createElement("button");
      btnEdit.type = "button";
      btnEdit.textContent = "Edit";
      btnEdit.addEventListener("click", () => openPromptModal(item));

      const btnDelete = document.createElement("button");
      btnDelete.type = "button";
      btnDelete.textContent = "Hapus";
      btnDelete.addEventListener("click", () => {
        state.prompts = state.prompts.filter((p) => p.id !== item.id);
        savePrompts();
        renderPrompts();
        showToast("Prompt dihapus");
      });

      card.append(btnEdit, btnDelete);
    }

    gridEl.appendChild(card);
  });
}

function bindEvents() {
  $("btn-admin-toggle")?.addEventListener("click", openPinModal);
  $("nav-admin")?.addEventListener("click", openPinModal);

  $("btn-logout-admin")?.addEventListener("click", () => {
    setAdminMode(false);
  });

  $("btn-close-pin")?.addEventListener("click", closePinModal);
  $("btn-cancel-pin")?.addEventListener("click", closePinModal);

  $("pin-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const pinVal = ($("pin-input")?.value || "").trim();
    if (pinVal === ADMIN_PIN) {
      closePinModal();
      setAdminMode(true);
    } else {
      showToast("PIN Admin salah");
      if ($("pin-input")) {
        $("pin-input").value = "";
        $("pin-input").focus();
      }
    }
  });

  $("btn-save-key")?.addEventListener("click", () => {
    const keyVal = ($("admin-api-key")?.value || "").trim();
    localStorage.setItem(STORAGE_KEYS.apiKey, keyVal);
    showToast(keyVal ? "API Key tersimpan lokal" : "API Key dikosongkan");
  });

  $("btn-open-add")?.addEventListener("click", () => openPromptModal(null));

  $("btn-backup")?.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state.prompts, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "prompt-studio-backup.json";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Backup JSON diunduh");
  });

  $("btn-restore")?.addEventListener("click", () => {
    $("restore-file")?.click();
  });

  $("restore-file")?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "[]"));
        if (!Array.isArray(parsed)) throw new Error("Format tidak valid");
        state.prompts = parsed;
        savePrompts();
        renderPrompts();
        showToast("Data prompt berhasil dipulihkan");
      } catch {
        showToast("File backup tidak valid");
      }
      e.target.value = "";
    };
    reader.readAsText(file);
  });

  $("btn-close-modal")?.addEventListener("click", closePromptModal);
  $("btn-cancel-modal")?.addEventListener("click", closePromptModal);

  $("prompt-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!state.isAdmin) return;

    const editId = $("edit-id")?.value || "";
    const title = ($("prompt-title")?.value || "").trim();
    const category = $("prompt-category")?.value || "Karakter";
    const angleVal = $("modal-angle")?.value || "";
    const lightVal = $("modal-lighting")?.value || "";
    const bgVal = $("modal-bg")?.value || "";
    const rawBody = ($("prompt-body")?.value || "").trim();

    if (!title || !rawBody) return;

    const finalBody = buildComposedPrompt(rawBody, angleVal, lightVal, bgVal);

    if (editId) {
      state.prompts = state.prompts.map((item) =>
        item.id === editId
          ? {
              ...item,
              title,
              category,
              mode: category === "Video" ? "Video" : "Image",
              body: finalBody
            }
          : item
      );
      showToast("Prompt diperbarui");
    } else {
      state.prompts.unshift({
        id: `p-${Date.now()}`,
        title,
        category,
        mode: category === "Video" ? "Video" : "Image",
        body: finalBody
      });
      showToast("Prompt ditambahkan");
    }

    savePrompts();
    renderPrompts();
    closePromptModal();
  });

  $("btn-polish-ai")?.addEventListener("click", () => {
    const current = ($("prompt-body")?.value || "").trim();
    const category = $("prompt-category")?.value || "Karakter";
    const angleVal = $("modal-angle")?.value || "";
    const lightVal = $("modal-lighting")?.value || "";
    const bgVal = $("modal-bg")?.value || "";
    polishPromptWithGemini(current, category, angleVal, lightVal, bgVal);
  });

  $("btn-quick-copy")?.addEventListener("click", () => {
    const baseText = $("quick-composer-input")?.value || "";
    const angleVal = $("quick-angle")?.value || "";
    const lightVal = $("quick-lighting")?.value || "";
    const bgVal = $("quick-bg")?.value || "";
    const combined = buildComposedPrompt(baseText, angleVal, lightVal, bgVal);
    copyToClipboard(combined, "Racikan prompt disalin");
  });

  document.querySelectorAll(".mode-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".mode-pill").forEach((el) => el.classList.remove("active"));
      btn.classList.add("active");
      state.mode = btn.dataset.mode || "Semua";
      renderPrompts();
    });
  });

  document.querySelectorAll("#category-tabs .cat-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll("#category-tabs .cat-chip").forEach((el) => el.classList.remove("active"));
      chip.classList.add("active");
      state.category = chip.dataset.category || "Semua";
      renderPrompts();
    });
  });

  $("search-input")?.addEventListener("input", (e) => {
    state.search = e.target.value || "";
    renderPrompts();
  });

  $("nav-home")?.addEventListener("click", () => {
    document.querySelectorAll(".bottom-nav .nav-item").forEach((el) => el.classList.remove("active"));
    $("nav-home")?.classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  $("nav-search")?.addEventListener("click", () => {
    document.querySelectorAll(".bottom-nav .nav-item").forEach((el) => el.classList.remove("active"));
    $("nav-search")?.classList.add("active");
    const searchBox = $("search-input");
    if (searchBox) {
      searchBox.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => searchBox.focus(), 120);
    }
  });

  $("nav-copy-top")?.addEventListener("click", () => {
    const firstCardText = document.querySelector("#prompt-grid article p")?.textContent || "";
    const composerText = $("quick-composer-input")?.value || "";
    copyToClipboard(composerText || firstCardText, "Prompt teratas disalin");
  });
}

document.addEventListener("DOMContentLoaded", () => {
  loadState();
  updateAdminUI();
  bindEvents();
  renderPrompts();
});
