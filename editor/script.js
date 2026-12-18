
// JavaScript to handle file input and preview
document.getElementById('fileInput').addEventListener('change', function(event) {
const file = event.target.files[0]; // Get the selected file
if (file) {
const reader = new FileReader(); // Create a FileReader instance
reader.onload = function(e) {
const img = document.getElementById('preview');
img.src = e.target.result; // Set the image source to the file's data URL
img.style.display = 'block'; // Display the image
};
reader.readAsDataURL(file); // Read the file as a Data URL
}
});

const fileInput = document.getElementById("fileInput");
const preview = document.getElementById("preview");
const downloadBtn = document.getElementById("download");
const deleteBtn = document.getElementById("delete");
const filtersContainer = document.querySelector(".filters");

const CONTROLS = [
  { key: "brightness", label: "Brightness", min: 0, max: 200, step: 1, value: 100, unit: "%" },
  { key: "contrast", label: "Contrast", min: 0, max: 200, step: 1, value: 100, unit: "%" },
  { key: "saturate", label: "Saturation", min: 0, max: 250, step: 1, value: 100, unit: "%" },
  { key: "blur", label: "Blur", min: 0, max: 20, step: 0.5, value: 0, unit: "px" },
  { key: "opacity", label: "Opacity", min: 0, max: 100, step: 1, value: 100, unit: "%" },
  { key: "hueRotate", label: "Hue", min: 0, max: 360, step: 1, value: 0, unit: "deg" },
  { key: "grayscale", label: "Grayscale", min: 0, max: 100, step: 1, value: 0, unit: "%" },
  { key: "sepia", label: "Sepia", min: 0, max: 100, step: 1, value: 0, unit: "%" },
];

const PRESETS = {
  None: {
    brightness: 100, contrast: 100, saturate: 100, blur: 0,
    opacity: 100, hueRotate: 0, grayscale: 0, sepia: 0,
  },
  Vintage: {
    brightness: 92, contrast: 112, saturate: 72, blur: 0.4,
    opacity: 98, hueRotate: 348, grayscale: 12, sepia: 48,
  },
  BW: {
    brightness: 105, contrast: 125, saturate: 0, blur: 0,
    opacity: 100, hueRotate: 0, grayscale: 100, sepia: 0,
  },
  Warm: {
    brightness: 106, contrast: 108, saturate: 130, blur: 0,
    opacity: 100, hueRotate: 355, grayscale: 0, sepia: 25,
  },
  Cool: {
    brightness: 102, contrast: 106, saturate: 110, blur: 0,
    opacity: 100, hueRotate: 190, grayscale: 0, sepia: 0,
  },
  Dramatic: {
    brightness: 88, contrast: 155, saturate: 120, blur: 0,
    opacity: 100, hueRotate: 0, grayscale: 15, sepia: 10,
  },
  Fade: {
    brightness: 112, contrast: 78, saturate: 75, blur: 0,
    opacity: 94, hueRotate: 0, grayscale: 10, sepia: 15,
  },
};

const state = Object.fromEntries(CONTROLS.map((c) => [c.key, c.value]));
let activePreset = "None";
let currentObjectUrl = null;
const sliderRefs = {};
const valueRefs = {};
const presetButtons = {};

function buildControlsUI() {
  filtersContainer.innerHTML = "";

  // Preset buttons bar
  const presetBar = document.createElement("div");
  presetBar.className = "preset-bar";
  presetBar.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;";

  Object.keys(PRESETS).forEach((name) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = name;
    btn.dataset.preset = name;
    btn.addEventListener("click", () => applyPreset(name));
    presetButtons[name] = btn;
    presetBar.appendChild(btn);
  });

  const resetBtn = document.createElement("button");
  resetBtn.type = "button";
  resetBtn.textContent = "Reset All";
  resetBtn.addEventListener("click", () => applyPreset("None"));
  presetBar.appendChild(resetBtn);

  filtersContainer.appendChild(presetBar);

  // Sliders bar
  const slidersGrid = document.createElement("div");
  slidersGrid.className = "sliders-grid";
  slidersGrid.style.cssText = "display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;";

  CONTROLS.forEach((ctrl) => {
    const wrapper = document.createElement("div");
    wrapper.className = "filter-control";

    const header = document.createElement("div");
    header.style.cssText = "display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px;";

    const label = document.createElement("label");
    label.htmlFor = `filter-${ctrl.key}`;
    label.textContent = ctrl.label;

    const valSpan = document.createElement("span");
    valSpan.textContent = `${ctrl.value}${ctrl.unit}`;

    const input = document.createElement("input");
    input.type = "range";
    input.id = `filter-${ctrl.key}`;
    input.min = ctrl.min;
    input.max = ctrl.max;
    input.step = ctrl.step;
    input.value = ctrl.value;
    input.style.width = "100%";

    input.addEventListener("input", () => {
      state[ctrl.key] = Number(input.value);
      activePreset = null;
      syncUI();
    });

    sliderRefs[ctrl.key] = input;
    valueRefs[ctrl.key] = valSpan;

    header.append(label, valSpan);
    wrapper.append(header, input);
    slidersGrid.appendChild(wrapper);
  });

  filtersContainer.appendChild(slidersGrid);
  syncUI();
}

function getFilterCss() {
  const byKey = Object.fromEntries(CONTROLS.map((c) => [c.key, c]));
  return CONTROLS.map((c) => {
    const v = state[c.key];
    const cssName = c.key === "hueRotate" ? "hue-rotate" : c.key;
    return `${cssName}(${v}${byKey[c.key].unit})`;
  }).join(" ");
}

function applyPreset(name) {
  const preset = PRESETS[name];
  if (!preset) return;
  Object.assign(state, preset);
  activePreset = name;
  syncUI();
}

function syncUI() {
  preview.style.filter = getFilterCss();

  for (const ctrl of CONTROLS) {
    const v = state[ctrl.key];
    sliderRefs[ctrl.key].value = v;
    valueRefs[ctrl.key].textContent = `${v}${ctrl.unit}`;
  }

  for (const [name, btn] of Object.entries(presetButtons)) {
    const isActive = name === activePreset;
    btn.classList.toggle("active", isActive);
    btn.style.outline = isActive ? "2px solid currentColor" : "none";
  }
}

function clearImage() {
  if (currentObjectUrl) {
    URL.revokeObjectURL(currentObjectUrl);
    currentObjectUrl = null;
  }
  fileInput.value = "";
  preview.removeAttribute("src");
  preview.style.display = "none";
  applyPreset("None");
}

fileInput.addEventListener("change", () => {
  const file = fileInput.files?.[0];
  if (!file) return;

  if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
  currentObjectUrl = URL.createObjectURL(file);

  preview.src = currentObjectUrl;
  preview.style.display = "block";
});

deleteBtn.addEventListener("click", clearImage);

downloadBtn.addEventListener("click", () => {
  if (!preview.src || preview.style.display === "none") return;

  const canvas = document.createElement("canvas");
  const width = preview.naturalWidth || 1000;
  const height = preview.naturalHeight || 600;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  ctx.filter = getFilterCss();
  ctx.drawImage(preview, 0, 0, width, height);

  const link = document.createElement("a");
  const suffix = activePreset ? activePreset.toLowerCase() : "edited";
  link.download = `edited-${suffix}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
});

buildControlsUI();

