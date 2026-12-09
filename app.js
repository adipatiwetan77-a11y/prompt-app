const DB_KEY = "prompt_app_data_v1";
const PRESETS_URL = "./presets.json";

const initialData = [
  {
    id: "p-1",
    title: "Realistis Kulit Natural (9:16)",
    category: "Karakter",
    content:
      "Medium shot portrait, natural friendly expression, soft diffused lighting, visible fine skin pores, natural human skin texture, no plastic skin, realistic proportions, sharp focus, 9:16 vertical."
  },
  {
    id: "p-2",
    title: "Pose Katalog Pakaian",
    category: "Fashion & Produk",
    content:
      "Full body shot facing camera, relaxed natural posture, one hand lightly touching the outfit fabric, clean studio background, realistic fabric texture and folds, 9:16 vertical."
  },
  {
    id: "p-3",
    title: "Gerakan Video Halus",
    category: "Video",
    content:
      "Slow gentle camera push-in, subtle warm smile, slight head turn, soft fabric movement in a light breeze, consistent face and proportions, natural 24fps motion, no distortion."
  }
];

const FALLBACK_PRESETS = {
  bankPresets: [
    {
      id: "kar-1",
      group: "Karakter",
      title: "Konsistensi Identitas & Kulit Natural (9:16)",
      category: "Karakter",
      content:
        "Keep the exact same face identity, facial structure, hairstyle, and natural body proportions from the reference, natural friendly expression, visible fine skin pores, authentic human skin texture, no plastic or smoothed skin, natural lighting, sharp focus, 9:16 vertical."
    },
    {
      id: "bg-1",
      group: "Latar & Cahaya",
      title: "Background Studio Polos Minimalis",
      category: "Latar & Cahaya",
      content:
        "Clean plain minimalist studio background, soft diffused lighting, subtle natural floor shadow, distraction-free backdrop highlighting the subject and outfit, natural skin texture with fine pores, 9:16 vertical."
    }
  ],
  mixerBlocks: {
    subject: [
      {
        id: "sb-1",
        label: "Identitas & Kulit Natural",
        category: "Karakter",
        text: "keep exact face identity, facial structure, and natural proportions from reference, visible fine skin pores, natural human skin texture, no plastic skin"
      }
    ],
    poseAngle: [
      {
        id: "pa-1",
        label: "Full Body Front / Santai",
        text: "full body shot, relaxed natural standing posture, balanced framing"
      }
    ],
    background: [
      {
        id: "bk-1",
        label: "Studio Polos Terang",
        text: "clean neutral studio background, soft diffused studio lighting, gentle natural shadow"
      }
    ]
  }
};

let promptBankPresets = [...FALLBACK_PRESETS.bankPresets];
let mixerBlocks = {
  subject: [...FALLBACK_PRESETS.mixerBlocks.subject],
  poseAngle: [...FALLBACK_PRESETS.mixerBlocks.poseAngle],
  background: [...FALLBACK_PRESETS.mixerBlocks.background]
};

let items = [];

const formBox = document.getElementById("formBox");
const formTitle = document.getElementById("formTitle");
const promptId = document.getElementById("promptId") || document.getElementById("promptld");
const titleInput = document.getElementById("titleInput");
const categoryInput = document.getElementById("categoryInput");
const contentInput = document.getElementById("contentInput");
const searchInput = document.getElementById("searchInput");
const filterCategory = document.getElementById("filterCategory");
const promptList = document.getElementById("promptList");
const totalBadge = document.getElementById("totalBadge");
const toast = document.getElementById("toast");
const subCategoryView = document.getElementById("subCategoryView");
const btnHome = document.getElementById("btnHome");

let activeSubCategory = null;
let bankPresetSelectEl = null;
let mixerRefs = null;
let userPickedCategoryManually = false;

function normalizePromptText(rawText = "") {
  const parts = String(rawText)
    .replace(/\b9:16 vertical\.?/gi, "")
    .split(",")
    .map((s) => s.replace(/\.+$/, "").trim())
    .filter(Boolean);

  const seen = new Set();
  const uniqueParts = [];
  for (const part of parts) {
    const key = part.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      uniqueParts.push(part);
    }
  }

  if (!uniqueParts.length) return "";
  return `${uniqueParts.join(", ")}, 9:16 vertical.`;
}

function cleanAnglePhrases(text = "") {
  let out = String(text);

  const allAngleTexts = Object.values(ANGLE_PRESETS || {})
    .map((p) => p?.prompt?.trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);

  for (const phrase of allAngleTexts) {
    const cleanPhrase = phrase.replace(/\.+$/, "");
    const escaped = cleanPhrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(escaped, "gi"), "");
  }

  const anglePatterns = [
    /\b(?:eye-level|high-angle|low-angle|bird's-eye|overhead|worm's-eye|ground-level|front-facing|three-quarter|side profile|back view|over-the-shoulder|dutch angle|first-person pov|hip-level|knee-level)[^,.]*/gi,
    /\b(?:medium full body framing|medium full shot|full body view|full body shot|symmetrical framing|balanced framing|dynamic pose|clear lower-body and outfit framing)\b/gi,
    /\b9:16 vertical\b/gi
  ];

  for (const rx of anglePatterns) {
    out = out.replace(rx, "");
  }

  return out
    .replace(/\s*,\s*/g, ", ")
    .replace(/,\s*,+/g, ", ")
    .replace(/^\s*,\s*|\s*,\s*$/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function buildSelectOptions(selectEl, placeholder, optionsList) {
  if (!selectEl) return;
  selectEl.innerHTML = "";
  const firstOpt = document.createElement("option");
  firstOpt.value = "";
  firstOpt.textContent = placeholder;
  selectEl.appendChild(firstOpt);

  (optionsList || []).forEach((item) => {
    const opt = document.createElement("option");
    opt.value = item.id;
    opt.textContent = item.label;
    selectEl.appendChild(opt);
  });
}

function populateBankPresetSelect(selectEl) {
  if (!selectEl) return;
  selectEl.innerHTML = "";
  const defaultOpt = document.createElement("option");
  defaultOpt.value = "";
  defaultOpt.textContent = "-- Pilih preset prompt siap pakai --";
  selectEl.appendChild(defaultOpt);

  const groups = [...new Set(promptBankPresets.map((p) => p.group))];
  groups.forEach((groupName) => {
    const optGroup = document.createElement("optgroup");
    optGroup.label = groupName;
    promptBankPresets
      .filter((p) => p.group === groupName)
      .forEach((preset) => {
        const opt = document.createElement("option");
        opt.value = preset.id;
        opt.textContent = preset.title;
        optGroup.appendChild(opt);
      });
    selectEl.appendChild(optGroup);
  });
}

async function loadExternalPresets() {
  try {
    const res = await fetch(PRESETS_URL, { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();

    if (Array.isArray(data?.bankPresets) && data.bankPresets.length) {
      promptBankPresets = data.bankPresets;
    }
    if (data?.mixerBlocks && typeof data.mixerBlocks === "object") {
      mixerBlocks = {
        subject: Array.isArray(data.mixerBlocks.subject) ? data.mixerBlocks.subject : mixerBlocks.subject,
        poseAngle: Array.isArray(data.mixerBlocks.poseAngle) ? data.mixerBlocks.poseAngle : mixerBlocks.poseAngle,
        background: Array.isArray(data.mixerBlocks.background) ? data.mixerBlocks.background : mixerBlocks.background
      };
    }

    if (bankPresetSelectEl) {
      populateBankPresetSelect(bankPresetSelectEl);
    }
    if (mixerRefs) {
      buildSelectOptions(mixerRefs.subSelect, "-- Karakter / Fokus (opsional) --", mixerBlocks.subject);
      buildSelectOptions(mixerRefs.poseSelect, "-- Pose / Angle / Gerak (opsional) --", mixerBlocks.poseAngle);
      buildSelectOptions(mixerRefs.bgSelect, "-- Background (opsional) --", mixerBlocks.background);
    }
  } catch {
    // Tetap pakai fallback bawaan jika file belum tersedia
  }
}

function ensurePromptBankPicker() {
  if (!formBox) return null;

  if (!bankPresetSelectEl || !document.body.contains(bankPresetSelectEl)) {
    const existing = document.getElementById("promptBankSelect");
    if (existing) {
      bankPresetSelectEl = existing;
      populateBankPresetSelect(bankPresetSelectEl);
    } else {
      const wrapper = document.createElement("div");
      wrapper.id = "promptBankWrapper";
      wrapper.style.marginBottom = "12px";

      const label = document.createElement("label");
      label.setAttribute("for", "promptBankSelect");
      label.textContent = "Bank Preset Prompt (Isi Otomatis)";
      label.style.display = "block";
      label.style.fontSize = "13px";
      label.style.fontWeight = "600";
      label.style.marginBottom = "6px";
      label.style.color = "#cbd5e1";

      const select = document.createElement("select");
      select.id = "promptBankSelect";
      select.style.width = "100%";
      select.style.padding = "10px 12px";
      select.style.borderRadius = "8px";
      select.style.border = "1px solid #334155";
      select.style.background = "#0f172a";
      select.style.color = "#f8fafc";
      select.style.fontSize = "14px";

      populateBankPresetSelect(select);

      select.addEventListener("change", (e) => {
        const chosen = promptBankPresets.find((p) => p.id === e.target.value);
        if (!chosen) return;

        if (titleInput) titleInput.value = chosen.title;
        if (contentInput) contentInput.value = normalizePromptText(chosen.content);
        if (categoryInput && !userPickedCategoryManually) {
          const hasOption = Array.from(categoryInput.options).some(
            (opt) => opt.value === chosen.category || opt.textContent.trim() === chosen.category
          );
          if (hasOption) categoryInput.value = chosen.category;
        }

        showToast(`Preset "${chosen.title}" terisi`);
      });

      wrapper.appendChild(label);
      wrapper.appendChild(select);

      const anchor = formTitle ? formTitle.nextElementSibling : formBox.firstElementChild;
      if (anchor) {
        formBox.insertBefore(wrapper, anchor);
      } else {
        formBox.prepend(wrapper);
      }

      bankPresetSelectEl = select;
    }
  }

  if (!mixerRefs || !document.body.contains(mixerRefs.box)) {
    const existingMixer = document.getElementById("promptMixerBox");
    if (!existingMixer) {
      const box = document.createElement("div");
      box.id = "promptMixerBox";
      box.style.marginBottom = "14px";
      box.style.padding = "10px";
      box.style.borderRadius = "10px";
      box.style.border = "1px solid #1e293b";
      box.style.background = "#0b1220";

      const heading = document.createElement("div");
      heading.textContent = "Rakitan Cepat (Karakter + Pose/Angle + Background)";
      heading.style.fontSize = "12px";
      heading.style.fontWeight = "700";
      heading.style.color = "#93c5fd";
      heading.style.marginBottom = "8px";

      const selectStyle = {
        width: "100%",
        padding: "8px 10px",
        borderRadius: "8px",
        border: "1px solid #334155",
        background: "#0f172a",
        color: "#f8fafc",
        fontSize: "13px",
        marginBottom: "8px"
      };

      const subSelect = document.createElement("select");
      subSelect.id = "mixerSubjectSelect";
      Object.assign(subSelect.style, selectStyle);
      buildSelectOptions(subSelect, "-- Karakter / Fokus (opsional) --", mixerBlocks.subject);

      const poseSelect = document.createElement("select");
      poseSelect.id = "mixerPoseSelect";
      Object.assign(poseSelect.style, selectStyle);
      buildSelectOptions(poseSelect, "-- Pose / Angle / Gerak (opsional) --", mixerBlocks.poseAngle);

      const bgSelect = document.createElement("select");
      bgSelect.id = "mixerBgSelect";
      Object.assign(bgSelect.style, selectStyle);
      buildSelectOptions(bgSelect, "-- Background (opsional) --", mixerBlocks.background);

      const btnAssemble = document.createElement("button");
      btnAssemble.type = "button";
      btnAssemble.textContent = "Rakit ke Form";
      btnAssemble.style.width = "100%";
      btnAssemble.style.padding = "9px 12px";
      btnAssemble.style.borderRadius = "8px";
      btnAssemble.style.border = "none";
      btnAssemble.style.background = "#2563eb";
      btnAssemble.style.color = "#ffffff";
      btnAssemble.style.fontSize = "13px";
      btnAssemble.style.fontWeight = "600";
      btnAssemble.style.cursor = "pointer";

      btnAssemble.addEventListener("click", () => {
        const sb = mixerBlocks.subject.find((x) => x.id === subSelect.value);
        const pa = mixerBlocks.poseAngle.find((x) => x.id === poseSelect.value);
        const bk = mixerBlocks.background.find((x) => x.id === bgSelect.value);

        const parts = [sb?.text, pa?.text, bk?.text].filter(Boolean);
        if (!parts.length) {
          showToast("Pilih minimal 1 bagian untuk dirakit");
          return;
        }

        const labelParts = [sb?.label, pa?.label, bk?.label].filter(Boolean);
        if (titleInput) {
          titleInput.value = labelParts.join(" • ");
        }
        if (contentInput) {
          contentInput.value = normalizePromptText(parts.join(", "));
        }
        if (categoryInput && !userPickedCategoryManually) {
          const targetCat = bk ? "Latar & Cahaya" : sb?.category || "Karakter";
          const hasOption = Array.from(categoryInput.options).some(
            (opt) => opt.value === targetCat || opt.textContent.trim() === targetCat
          );
          if (hasOption) categoryInput.value = targetCat;
        }

        showToast("Prompt berhasil dirakit");
      });

      box.appendChild(heading);
      box.appendChild(subSelect);
      box.appendChild(poseSelect);
      box.appendChild(bgSelect);
      box.appendChild(btnAssemble);

      if (bankPresetSelectEl && bankPresetSelectEl.parentElement) {
        bankPresetSelectEl.parentElement.insertAdjacentElement("afterend", box);
      } else {
        formBox.prepend(box);
      }

      mixerRefs = { box, subSelect, poseSelect, bgSelect };
    }
  }

  return bankPresetSelectEl;
}

function resetPromptBankPicker() {
  userPickedCategoryManually = false;
  const picker = ensurePromptBankPicker();
  if (picker) picker.value = "";
  if (mixerRefs) {
    mixerRefs.subSelect.value = "";
    mixerRefs.poseSelect.value = "";
    mixerRefs.bgSelect.value = "";
  }
}

function loadData() {
  const raw = localStorage.getItem(DB_KEY);
  if (raw) {
    try {
      items = JSON.parse(raw);
      if (!Array.isArray(items)) {
        items = [...initialData];
      }
    } catch {
      items = [...initialData];
    }
  } else {
    items = [...initialData];
    saveData();
  }
  render();
}

function saveData() {
  localStorage.setItem(DB_KEY, JSON.stringify(items));
}

function showToast(msg) {
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2000);
}

function openForm(item = null) {
  ensurePromptBankPicker();
  resetPromptBankPicker();

  if (typeof resetLightingPreset === "function") {
    resetLightingPreset();
  }

  const angleEl =
    document.getElementById("anglePresetSelect") ||
    document.getElementById("angle PresetSelect");
  const angleInfoEl =
    document.getElementById("anglePresetInfo") ||
    document.getElementById("angle PresetInfo");

  if (angleEl) angleEl.value = "";
  if (angleInfoEl) angleInfoEl.textContent = "";

  if (formBox) formBox.classList.remove("hidden");

  if (item) {
    if (formTitle) formTitle.textContent = "Edit Prompt";
    if (promptId) promptId.value = item.id;
    if (titleInput) titleInput.value = item.title;
    if (categoryInput) categoryInput.value = item.category;
    if (contentInput) contentInput.value = item.content;
  } else {
    if (formTitle) formTitle.textContent = "Tambah Prompt Baru";
    if (promptId) promptId.value = "";
    if (titleInput) titleInput.value = "";
    if (categoryInput) categoryInput.value = "Karakter";
    if (contentInput) contentInput.value = "";
    if (titleInput) titleInput.focus();
  }
}

function closeForm() {
  if (formBox) formBox.classList.add("hidden");
  if (promptId) promptId.value = "";
  resetPromptBankPicker();
}

function handleSave() {
  const title = titleInput ? titleInput.value.trim() : "";
  const category = categoryInput ? categoryInput.value : "Karakter";
  const content = contentInput ? normalizePromptText(contentInput.value.trim()) : "";
  const id = promptId ? promptId.value : "";

  if (!title || !content) {
    showToast("Judul dan isi prompt harus diisi");
    return;
  }

  if (id) {
    const idx = items.findIndex((x) => x.id === id);
    if (idx !== -1) {
      items[idx] = { id, title, category, content };
    }
    showToast("Prompt diperbarui");
  } else {
    items.unshift({
      id: "p-" + Date.now(),
      title,
      category,
      content
    });
    showToast("Prompt disimpan");
  }

  saveData();
  closeForm();
  render();
}

function copyText(id) {
  const found = items.find((x) => x.id === id);
  if (!found) return;

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard
      .writeText(found.content)
      .then(() => showToast("Prompt disalin"))
      .catch(() => fallbackCopy(found.content));
  } else {
    fallbackCopy(found.content);
  }
}

function fallbackCopy(text) {
  const ta = document.createElement("textarea");
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  document.execCommand("copy");
  document.body.removeChild(ta);
  showToast("Prompt disalin");
}

function deleteItem(id) {
  items = items.filter((x) => x.id !== id);
  saveData();
  render();
  showToast("Prompt dihapus");
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderSubCategoryLinks() {
  if (!subCategoryView) return;

  const defaultCats = [
    "Karakter",
    "Fashion & Produk",
    "Pose & Angle",
    "Video",
    "Latar & Cahaya"
  ];
  const fromItems = [...new Set(items.map((x) => x.category).filter(Boolean))];
  const subCategories = [...new Set([...defaultCats, ...fromItems])];

  subCategoryView.classList.remove("hidden");
  subCategoryView.innerHTML = `
    <div style="display:flex;flex-direction:column;align-items:flex-start;gap:8px;padding:8px 2px;text-align:left;">
      ${subCategories
        .map((subCat) => {
          const count = items.filter((x) => x.category === subCat).length;
          const isActive = activeSubCategory === subCat;
          return `
            <a
              href="javascript:void(0)"
              onclick="openSubCategory('${escapeHtml(subCat)}')"
              style="
                color:${isActive ? "#60a5fa" : "#93c5fd"};
                text-decoration:${isActive ? "underline" : "none"};
                font-weight:${isActive ? "700" : "500"};
                font-size:14px;
                line-height:1.45;
              "
            >${escapeHtml(subCat)} <span style="color:#94a3b8;font-weight:400;">— ${count} prompt</span></a>
          `;
        })
        .join("")}
    </div>
  `;
}

function render() {
  const q = searchInput ? searchInput.value.trim().toLowerCase() : "";
  const cat = filterCategory ? filterCategory.value : "ALL";

  if (totalBadge) {
    totalBadge.textContent = `${items.length} Prompt`;
  }

  renderSubCategoryLinks();

  const hasActiveFilter = Boolean(q) || Boolean(activeSubCategory) || (cat && cat !== "ALL");

  if (!hasActiveFilter) {
    if (promptList) {
      promptList.innerHTML = "";
      promptList.classList.add("hidden");
    }
    return;
  }

  if (promptList) {
    promptList.classList.remove("hidden");
  }

  const filtered = items.filter((item) => {
    const matchSub = !activeSubCategory || item.category === activeSubCategory;
    const matchCat = !cat || cat === "ALL" || item.category === cat;
    const matchQuery =
      !q ||
      (item.title && item.title.toLowerCase().includes(q)) ||
      (item.content && item.content.toLowerCase().includes(q));
    return matchSub && matchCat && matchQuery;
  });

  if (!promptList) return;

  if (!filtered.length) {
    promptList.innerHTML = '<div class="empty">Belum ada prompt pada kategori ini.</div>';
    return;
  }

  promptList.innerHTML = filtered
    .map(
      (item) => `
        <article class="card">
          <div class="card-top">
            <div class="card-title">${escapeHtml(item.title)}</div>
            <span class="card-tag">${escapeHtml(item.category)}</span>
          </div>
          <div class="card-text">${escapeHtml(item.content)}</div>
          <div class="card-bottom">
            <button class="btn btn-copy" onclick="copyText('${escapeHtml(item.id)}')">Salin</button>
            <div class="card-right">
              <button class="btn btn-edit" onclick="editItem('${escapeHtml(item.id)}')">Edit</button>
              <button class="btn btn-delete" onclick="deleteItem('${escapeHtml(item.id)}')">Hapus</button>
            </div>
          </div>
        </article>
      `
    )
    .join("");
}

function openSubCategory(subCat) {
  activeSubCategory = subCat;
  if (filterCategory) {
    filterCategory.value = "ALL";
    filterCategory.classList.add("hidden");
  }
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function editItem(id) {
  const found = items.find((x) => x.id === id);
  if (found) openForm(found);
}

const ANGLE_PRESETS = {
  EL: {
    tag: "[EL]",
    label: "Eye Level (9:16)",
    note: "Sejajar mata: paling netral, natural, dan terasa akrab/relatable.",
    prompt:
      "Eye-level shot, medium full body framing, natural relaxed pose, realistic lighting, natural human skin texture with visible fine pores, no plastic skin, sharp focus, 9:16 vertical."
  },
  HA: {
    tag: "[HA]",
    label: "High Angle (9:16)",
    note: "Dari atas: memberi kesan lebih mungil, manis, santai, atau lembut.",
    prompt:
      "High-angle shot looking slightly downward, medium full shot, sweet natural expression, soft lighting, natural human skin texture with visible fine pores, no plastic skin, sharp focus, 9:16 vertical."
  },
  LA: {
    tag: "[LA]",
    label: "Low Angle (9:16)",
    note: "Dari bawah: memberi kesan lebih tinggi, tegas, dominan, atau jenjang.",
    prompt:
      "Low-angle shot looking slightly upward, full body view, confident relaxed posture, realistic lighting, natural human skin texture with visible fine pores, no plastic skin, realistic proportions, sharp focus, 9:16 vertical."
  },
  BE: {
    tag: "[BE]",
    label: "Bird's Eye (9:16)",
    note: "Tegak lurus dari atas (90°): rapi, grafis, cocok untuk detail atas/flatlay.",
    prompt:
      "Bird's-eye top-down view looking straight down, clear framing, realistic lighting, natural human skin texture with visible fine pores, no plastic skin, sharp focus, 9:16 vertical."
  },
  OH: {
    tag: "[OH]",
    label: "Overhead Shot (9:16)",
    note: "Dari atas agak longgar: sudut tinggi yang lebih luwes/sinematik.",
    prompt:
      "Overhead high shot looking down, balanced framing, realistic lighting, natural human skin texture with visible fine pores, no plastic skin, sharp focus, 9:16 vertical."
  },
  WE: {
    tag: "[WE]",
    label: "Worm's Eye (9:16)",
    note: "Dekat tanah menyorot ke atas: perspektif ekstrem, megah, dan dramatis.",
    prompt:
      "Worm's-eye view from very low near the ground looking upward, dramatic framing, realistic lighting, natural human skin texture with visible fine pores, no plastic skin, sharp focus, 9:16 vertical."
  },
  GL: {
    tag: "[GL]",
    label: "Ground Level (9:16)",
    note: "Sejajar lantai/tanah: membumi, pas untuk fokus kaki/alas kaki atau sudut rendah.",
    prompt:
      "Ground-level shot positioned right near the floor or ground, realistic lighting, natural human skin texture with visible fine pores, no plastic skin, sharp focus, 9:16 vertical."
  },
  FV: {
    tag: "[FV]",
    label: "Front View (9:16)",
    note: "Tepat dari depan: simetris, jelas, dan langsung mengarah ke subjek.",
    prompt:
      "Front-facing straight-on shot, symmetrical framing, natural posture, realistic lighting, natural human skin texture with visible fine pores, no plastic skin, sharp focus, 9:16 vertical."
  },
  TQ: {
    tag: "[TQ]",
    label: "Three-Quarter (9:16)",
    note: "Serong tiga perempat: paling luwes untuk kedalaman wajah sekaligus bentuk baju.",
    prompt:
      "Three-quarter angle view, full body shot, body turned slightly to the side, natural posture, realistic fabric texture, natural human skin texture with visible fine pores, no plastic skin, sharp focus, 9:16 vertical."
  },
  SP: {
    tag: "[SP]",
    label: "Side Profile (9:16)",
    note: "Samping penuh: menonjolkan siluet samping, profil wajah, dan garis tubuh.",
    prompt:
      "Side profile lateral shot from the side, clear silhouette, natural posture, realistic lighting, natural human skin texture with visible fine pores, no plastic skin, sharp focus, 9:16 vertical."
  },
  BV: {
    tag: "[BV]",
    label: "Back View (9:16)",
    note: "Dari belakang: bagus untuk detail bagian belakang pakaian, rambut, atau arah gerak.",
    prompt:
      "Back view shot from behind, full body framing, natural standing pose, realistic lighting, natural human skin texture with visible fine pores, no plastic skin, sharp focus, 9:16 vertical."
  },
  OTS: {
    tag: "[OTS]",
    label: "Over-the-Shoulder (9:16)",
    note: "Melewati bahu: terasa seperti ikut melihat langsung dari sudut dekat.",
    prompt:
      "Over-the-shoulder shot framing past a shoulder toward the subject or scene, realistic lighting, natural human skin texture with visible fine pores, no plastic skin, sharp focus, 9:16 vertical."
  },
  DA: {
    tag: "[DA]",
    label: "Dutch Angle (9:16)",
    note: "Miring: garis horizon miring, memberi kesan dinamis, edgy, atau eksperimental.",
    prompt:
      "Dutch angle tilted camera framing, dynamic pose, realistic lighting, natural human skin texture with visible fine pores, no plastic skin, sharp focus, 9:16 vertical."
  },
  POV: {
    tag: "[POV]",
    label: "POV (9:16)",
    note: "Sudut pandang orang pertama: seolah dilihat langsung oleh mata karakter/penonton.",
    prompt:
      "First-person POV camera perspective looking naturally into the scene, realistic lighting, natural human skin texture with visible fine pores, no plastic skin, sharp focus, 9:16 vertical."
  },
  HL: {
    tag: "[HL]",
    label: "Hip Level (9:16)",
    note: "Setinggi pinggul: posisi kamera natural yang pas untuk gerakan tubuh dan gaya hidup.",
    prompt:
      "Hip-level camera shot, natural movement framing, realistic lighting, natural human skin texture with visible fine pores, no plastic skin, sharp focus, 9:16 vertical."
  },
  KL: {
    tag: "[KL]",
    label: "Knee Level (9:16)",
    note: "Setinggi lutut: menonjolkan langkah kaki, rok/celana, atau perspektif rendah.",
    prompt:
      "Knee-level camera shot looking slightly upward or straight ahead, clear lower-body and outfit framing, realistic lighting, natural human skin texture with visible fine pores, no plastic skin, sharp focus, 9:16 vertical."
  }
};

const LIGHTING_PRESETS = {
  MR: {
    tag: "[MR]",
    label: "Morning Light",
    note: "Cahaya pagi segar & lembut: matahari pagi menyamping dengan kesan bersih dan natural.",
    prompt: "soft fresh morning sunlight, gentle side lighting, clean natural atmosphere"
  },
  GH: {
    tag: "[GH]",
    label: "Golden Hour",
    note: "Hangat keemasan sore hari: cahaya matahari rendah yang hangat dan lembut di kulit.",
    prompt: "warm golden hour sunlight, low-angle soft warm glow, natural skin tones"
  },
  NT: {
    tag: "[NT]",
    label: "Night Light",
    note: "Suasana malam terarah: pencahayaan malam yang terkontrol dengan bayangan halus.",
    prompt: "controlled night lighting, soft directional highlights, balanced shadows"
  },
  CB: {
    tag: "[CB]",
    label: "Cool Blue Cinematic",
    note: "Biru cinematic seimbang: nuansa dingin yang rapi dengan pemisahan subjek yang jelas.",
    prompt: "cool blue cinematic lighting, balanced contrast, clean subject separation"
  },
  CT: {
    tag: "[CT]",
    label: "City Lights",
    note: "Cahaya lampu perkotaan: pantulan lampu kota dan suasana malam yang hidup.",
    prompt: "city lights ambiance, soft ambient urban glow, natural depth"
  },
  ST: {
    tag: "[ST]",
    label: "Studio Light",
    note: "Cahaya studio merata: lembut dan konsisten untuk menonjolkan detail pakaian.",
    prompt: "even soft studio lighting, clean diffused key light, clear fabric details"
  },
  WL: {
    tag: "[WL]",
    label: "Window Light",
    note: "Cahaya alami dari jendela: arah cahaya dari samping dengan transisi lembut.",
    prompt: "soft natural window light from the side, gentle light falloff, realistic shadows"
  },
  OV: {
    tag: "[OV]",
    label: "Overcast Light",
    note: "Cahaya mendung merata: difusi alami tanpa bayangan keras atau silau berlebih.",
    prompt: "even overcast daylight, soft diffused illumination, no harsh shadows"
  },
  LK: {
    tag: "[LK]",
    label: "Low-Key Dramatic",
    note: "Kontras terang-gelap terarah: aksen cahaya tegas dengan bayangan lebih dalam.",
    prompt: "low-key dramatic lighting, focused directional key light, deeper shadows"
  }
};

const LIGHTING_TAGS = Object.keys(LIGHTING_PRESETS);

function stripLightingFromTitle(titleText = "") {
  if (!titleText) return "";
  const tagPattern = new RegExp(`\\[(?:${LIGHTING_TAGS.join("|")})\\]\\s*`, "gi");
  return titleText.replace(tagPattern, "").replace(/\s{2,}/g, " ").trim();
}

function stripLightingFromContent(contentText = "") {
  if (!contentText) return "";
  let cleaned = contentText;
  Object.values(LIGHTING_PRESETS).forEach((preset) => {
    if (!preset?.prompt) return;
    const escapedPrompt = preset.prompt.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const phraseRegex = new RegExp(`(?:^|,\\s*)${escapedPrompt}(?=,|$)`, "gi");
    cleaned = cleaned.replace(phraseRegex, ",");
  });
  return cleaned
    .replace(/,\s*,+/g, ", ")
    .replace(/^\s*,\s*|\s*,\s*$/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function applyLightingPreset(presetKey, { titleInput: tIn, contentInput: cIn, descEl }) {
  const preset = presetKey ? LIGHTING_PRESETS[presetKey] : null;
  if (descEl) {
    descEl.textContent = preset ? `${preset.tag} - ${preset.note}` : "";
  }
  if (tIn) {
    const cleanTitle = stripLightingFromTitle(tIn.value);
    tIn.value = preset ? `${preset.tag} ${cleanTitle}`.trim() : cleanTitle;
  }
  if (cIn) {
    const cleanContent = stripLightingFromContent(cIn.value);
    const merged = preset
      ? cleanContent
        ? `${cleanContent}, ${preset.prompt}`
        : preset.prompt
      : cleanContent;
    cIn.value = normalizePromptText(merged);
  }
}

function resetLightingPreset(
  descEl = document.getElementById("lightingDesc") || document.getElementById("lighting Desc")
) {
  const selectEl =
    document.getElementById("lightingPreset") || document.getElementById("lighting Preset");
  if (selectEl) {
    selectEl.value = "";
  }
  if (descEl) {
    descEl.textContent = "";
  }
}

document.addEventListener("DOMContentLoaded", () => {
  ensurePromptBankPicker();

  const btnToggle =
    document.getElementById("btnToggleForm") || document.getElementById("btnToggle Form");
  if (btnToggle) {
    btnToggle.addEventListener("click", () => {
      if (formBox && formBox.classList.contains("hidden")) openForm();
      else closeForm();
    });
  }

  const btnCancel = document.getElementById("btnCancel");
  if (btnCancel) btnCancel.addEventListener("click", closeForm);

  const btnSave = document.getElementById("btnSave");
  if (btnSave) btnSave.addEventListener("click", handleSave);

  if (searchInput) {
    searchInput.addEventListener("input", render);
  }

  if (filterCategory) {
    filterCategory.addEventListener("change", () => {
      activeSubCategory = null;
      filterCategory.classList.add("hidden");
      render();
    });
  }

  if (btnHome) {
    btnHome.addEventListener("click", () => {
      activeSubCategory = null;
      if (filterCategory) {
        filterCategory.value = "ALL";
        filterCategory.classList.add("hidden");
      }
      if (searchInput) searchInput.value = "";
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  const btnExport = document.getElementById("btnExport");
  if (btnExport) {
    btnExport.addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(items, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const now = new Date();
      const pad = (n) => String(n).padStart(2, "0");
      const tgl = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
      const jam = `${pad(now.getHours())}-${pad(now.getMinutes())}`;
      a.download = `prompt-app-backup-${tgl}_${jam}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Backup diunduh");
    });
  }

  const importFile = document.getElementById("importFile");
  const btnImportTrigger =
    document.getElementById("btnImportTrigger") ||
    document.getElementById("btnImport Trigger");
  if (btnImportTrigger && importFile) {
    btnImportTrigger.addEventListener("click", () => importFile.click());
  }
  if (importFile) {
    importFile.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const parsed = JSON.parse(ev.target.result);
          if (Array.isArray(parsed)) {
            items = parsed;
            saveData();
            render();
            showToast("Data berhasil dipulihkan");
          } else {
            showToast("Format JSON tidak sesuai");
          }
        } catch {
          showToast("Gagal membaca file");
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    });
  }

  const angleSelect =
    document.getElementById("anglePresetSelect") ||
    document.getElementById("angle PresetSelect");
  const angleInfo =
    document.getElementById("anglePresetInfo") ||
    document.getElementById("angle PresetInfo");
  const titleEl =
    document.getElementById("titleInput") || document.querySelector('input[type="text"]');
  const contentEl =
    document.getElementById("contentInput") ||
    document.querySelectorAll("textarea")[1] ||
    document.querySelector("textarea");
  const categoryEl =
    document.getElementById("categoryInput") ||
    document.querySelector("select:not(#anglePresetSelect)");

  if (categoryEl) {
    categoryEl.addEventListener("change", () => {
      userPickedCategoryManually = true;
    });
  }

  if (angleSelect) {
    angleSelect.addEventListener("change", (e) => {
      const preset = ANGLE_PRESETS[e.target.value];
      if (!preset) return;

      if (angleInfo) {
        angleInfo.textContent = `${preset.tag} - ${preset.note}`;
      }

      if (titleEl) {
        const cleanedTitle = titleEl.value
          .replace(/^(?:\[[A-Za-z0-9_-]+\]\s*)+/, "")
          .trim();
        titleEl.value = cleanedTitle
          ? `${preset.tag} ${cleanedTitle}`
          : `${preset.tag} ${preset.label}`;
      }

      if (contentEl) {
        const baseText = cleanAnglePhrases(contentEl.value);
        const anglePart = String(preset.prompt || "").replace(/\.+$/, "").trim();
        const merged = [baseText, anglePart].filter(Boolean).join(", ");
        contentEl.value = normalizePromptText(merged);
      }

      if (
        categoryEl &&
        !userPickedCategoryManually &&
        (!categoryEl.value || categoryEl.value === "Karakter")
      ) {
        const hasOption = Array.from(categoryEl.options).some(
          (opt) => opt.value === "Pose & Angle" || opt.textContent.trim() === "Pose & Angle"
        );
        if (hasOption) categoryEl.value = "Pose & Angle";
      }

      if (typeof showToast === "function") {
        showToast(`Preset ${preset.tag} diterapkan`);
      }
    });
  }

  const lightingSelect =
    document.getElementById("lightingPreset") || document.getElementById("lighting Preset");
  const lightingDesc =
    document.getElementById("lightingDesc") || document.getElementById("lighting Desc");

  if (lightingSelect) {
    lightingSelect.addEventListener("change", (e) => {
      applyLightingPreset(e.target.value, {
        titleInput: titleEl,
        contentInput: contentEl,
        descEl: lightingDesc
      });
    });
  }

  const btnCategoryPicker = document.getElementById("btnCategoryPicker");
  if (btnCategoryPicker && filterCategory) {
    btnCategoryPicker.addEventListener("click", () => {
      filterCategory.classList.toggle("hidden");
      if (!filterCategory.classList.contains("hidden")) {
        filterCategory.focus();
      }
    });
  }

  loadData();
  loadExternalPresets();
});

