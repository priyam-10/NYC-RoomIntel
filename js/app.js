import {
  BOROUGH_META,
  LISTING_PRESETS,
  NEIGHBOURHOODS_BY_BOROUGH,
  ROOM_CLASS_DETAILS,
  simulatePrediction,
} from "./nyc-data.js";
import { RoomHologramStage, SkylineStage } from "./scene-3d.js";

const VIEW_TITLES = {
  overview: "NYC RoomIntel | Spatial 3D Room Intelligence",
  studio: "AI Classifier Studio | NYC RoomIntel",
  boroughs: "Borough Atlas | NYC RoomIntel",
  architecture: "ML Pipeline & FastAPI | NYC RoomIntel",
};

const state = {
  activeView: "overview",
  apiBaseUrl: "https://nyc-roomintel.onrender.com",
  apiLive: false,
  forceDemo: false,
  modelClasses: ["Entire home/apt", "Private room", "Shared room"],
  lastRequest: null,
  lastResponse: null,
  history: [],
};

let skylineStage = null;
let hologramStage = null;

document.addEventListener("DOMContentLoaded", () => {
  initNavigation();
  initScrollFallbacks();
  initTiltCards();
  initDialogs();
  initCopyButtons();

  // Initialize 3D WebGL stages
  const skylineCanvas = document.getElementById("nyc-skyline-canvas");
  if (skylineCanvas) {
    skylineStage = new SkylineStage(skylineCanvas);
    skylineStage.init();
    setupHeavyVisibilityPause(skylineCanvas.closest(".heavy-component"), skylineStage);
  }

  const hologramCanvas = document.getElementById("room-hologram-canvas");
  if (hologramCanvas) {
    hologramStage = new RoomHologramStage(hologramCanvas);
    hologramStage.init();
    setupHeavyVisibilityPause(hologramCanvas.closest(".heavy-component"), hologramStage);
  }

  initBoroughDock();
  initStudioForm();
  initCoordinateMap();
  applyPreset("soho-loft", false);
  checkFastApiHealth();
});

/* =========================================================
   Navigation & View Transitions
   ========================================================= */
function initNavigation() {
  const navTriggers = document.querySelectorAll("[data-nav]");
  const mobileMenuBtn = document.getElementById("mobile-menu-btn");
  const mobileDrawer = document.getElementById("mobile-drawer");

  navTriggers.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const view = btn.getAttribute("data-nav");
      if (!view) return;
      if (btn.tagName === "A") e.preventDefault();
      switchView(view);
      if (mobileDrawer && !mobileDrawer.hidden) {
        mobileDrawer.hidden = true;
        mobileMenuBtn?.setAttribute("aria-expanded", "false");
      }
    });
  });

  mobileMenuBtn?.addEventListener("click", () => {
    const isOpen = mobileMenuBtn.getAttribute("aria-expanded") === "true";
    mobileMenuBtn.setAttribute("aria-expanded", String(!isOpen));
    if (mobileDrawer) mobileDrawer.hidden = isOpen;
  });

  // Card preset quick loaders on overview
  document.querySelectorAll("[data-load-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const presetKey = btn.getAttribute("data-load-preset");
      applyPreset(presetKey, true);
      switchView("studio");
    });
  });

  // Borough atlas launch buttons
  document.querySelectorAll("[data-launch-borough]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const borough = btn.getAttribute("data-launch-borough");
      const presetMap = {
        Manhattan: "soho-loft",
        Brooklyn: "brooklyn-suite",
        Queens: "astoria-private",
        Bronx: "brooklyn-suite",
        "Staten Island": "astoria-private",
      };
      applyPreset(presetMap[borough] || "soho-loft", false);
      const boroughSelect = document.getElementById("neighbourhood_group");
      if (boroughSelect && borough) {
        boroughSelect.value = borough;
        populateNeighbourhoods(borough, true);
      }
      switchView("studio");
      runPrediction();
    });
  });
}

function switchView(viewName) {
  if (!VIEW_TITLES[viewName]) return;

  const updateDOM = () => {
    state.activeView = viewName;
    document.querySelectorAll(".app-view").forEach((section) => {
      const isTarget = section.id === `view-${viewName}`;
      section.hidden = !isTarget;
      section.classList.toggle("is-active", isTarget);
    });

    document.querySelectorAll(".nav-link[data-nav]").forEach((link) => {
      const active = link.getAttribute("data-nav") === viewName;
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });

    document.title = VIEW_TITLES[viewName];

    const heading = document.querySelector(`#view-${viewName} h1, #view-${viewName} h2`);
    if (heading) {
      heading.focus({ preventScroll: true });
    }
    const prefersNoMotion = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
    window.scrollTo({ top: 0, behavior: prefersNoMotion ? "smooth" : "auto" });

    // Resize 3D stages once container becomes visible
    requestAnimationFrame(() => {
      skylineStage?.handleResize();
      hologramStage?.handleResize();
      drawCoordMap();
    });
  };

  if (
    document.startViewTransition &&
    window.matchMedia("(prefers-reduced-motion: no-preference)").matches
  ) {
    document.startViewTransition(updateDOM);
  } else {
    updateDOM();
  }
}

/* =========================================================
   Efficient Background Processing & Scroll Fallbacks
   ========================================================= */
function setupHeavyVisibilityPause(container, stage) {
  if (!container || !stage) return;

  if ("contentVisibility" in document.documentElement.style) {
    container.addEventListener("contentvisibilityautostatechange", (event) => {
      stage.setVisibilitySkipped(Boolean(event.skipped));
    });
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          stage.setVisibilitySkipped(!entry.isIntersecting);
        }
      },
      { rootMargin: "200px" }
    );
    observer.observe(container);
  }
}

function initScrollFallbacks() {
  const supportsScrollTimeline = CSS.supports(
    "(animation-timeline: view()) and (animation-range: entry)"
  );
  if (supportsScrollTimeline) return;

  const progressBar = document.querySelector(".scroll-progress");
  window.addEventListener(
    "scroll",
    () => {
      if (!progressBar) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? window.scrollY / max : 0;
      progressBar.style.transform = `scaleX(${Math.min(1, Math.max(0, ratio))})`;
    },
    { passive: true }
  );

  if (window.matchMedia("(prefers-reduced-motion: no-preference)").matches) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.15 }
    );

    document.querySelectorAll(".scroll-reveal").forEach((el) => observer.observe(el));
  }
}

function initTiltCards() {
  if (!window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return;

  document.querySelectorAll(".tilt-card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const rect = card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(900px) rotateX(${(-py * 6).toFixed(2)}deg) rotateY(${(px * 6).toFixed(2)}deg) translateY(-4px)`;
    });

    card.addEventListener("pointerleave", () => {
      card.style.transform = "";
    });
  });
}

/* =========================================================
   Hero Borough 3D Camera Dock
   ========================================================= */
function initBoroughDock() {
  const pills = document.querySelectorAll("[data-fly-borough]");
  const activeTitle = document.getElementById("hero-active-borough");
  const coordReadout = document.getElementById("hero-coord-readout");
  const priceEl = document.getElementById("dock-price");
  const domEl = document.getElementById("dock-dominant");

  pills.forEach((pill) => {
    pill.addEventListener("click", () => {
      const key = pill.getAttribute("data-fly-borough");
      const meta = BOROUGH_META[key];
      if (!meta) return;

      pills.forEach((p) => p.classList.toggle("is-active", p === pill));
      if (activeTitle) activeTitle.textContent = meta.label;
      if (coordReadout) coordReadout.textContent = `${meta.lat.toFixed(4)}° N, ${meta.lon.toFixed(4)}° W`;
      if (priceEl) priceEl.textContent = meta.medianPrice;
      if (domEl) domEl.textContent = meta.dominant;

      skylineStage?.flyToBorough(key);
    });
  });
}

/* =========================================================
   AI Studio Form, Validation & Coordinate Radar Map
   ========================================================= */
function initStudioForm() {
  const form = document.getElementById("predict-form");
  const boroughSelect = document.getElementById("neighbourhood_group");
  const neighbourhoodInput = document.getElementById("neighbourhood");
  const priceRange = document.getElementById("price-range");
  const priceInput = document.getElementById("price");
  const priceOutput = document.getElementById("price-output");
  const minNightsInput = document.getElementById("minimum_nights");
  const minNightsOutput = document.getElementById("min-nights-output");
  const availInput = document.getElementById("availability_365");
  const availOutput = document.getElementById("avail-output");
  const latInput = document.getElementById("latitude");
  const lonInput = document.getElementById("longitude");

  populateNeighbourhoods(boroughSelect.value, false);

  boroughSelect.addEventListener("change", () => {
    populateNeighbourhoods(boroughSelect.value, true);
    drawCoordMap();
  });

  neighbourhoodInput.addEventListener("change", () => {
    const list = NEIGHBOURHOODS_BY_BOROUGH[boroughSelect.value] || [];
    const match = list.find(
      (n) => n.name.toLowerCase() === neighbourhoodInput.value.trim().toLowerCase()
    );
    if (match) {
      latInput.value = match.lat.toFixed(4);
      lonInput.value = match.lon.toFixed(4);
      drawCoordMap();
    }
  });

  priceRange.addEventListener("input", () => {
    priceInput.value = priceRange.value;
    priceOutput.textContent = `$${priceRange.value} / night`;
    clearFieldError(priceInput);
  });

  priceInput.addEventListener("input", () => {
    const val = Number(priceInput.value);
    if (!Number.isNaN(val)) {
      priceRange.value = String(Math.min(1000, Math.max(15, val)));
      priceOutput.textContent = `$${val} / night`;
    }
    clearFieldError(priceInput);
  });

  minNightsInput.addEventListener("input", () => {
    minNightsOutput.textContent = `${minNightsInput.value || 1} nights`;
  });

  availInput.addEventListener("input", () => {
    availOutput.textContent = `${availInput.value || 0} days`;
  });

  [latInput, lonInput].forEach((el) => {
    el.addEventListener("input", () => {
      drawCoordMap();
    });
  });

  // Preset buttons
  document.querySelectorAll("[data-preset-btn]").forEach((btn) => {
    btn.addEventListener("click", () => {
      applyPreset(btn.getAttribute("data-preset-btn"), true);
    });
  });

  // Validation on blur, clear on input
  form.querySelectorAll("input, select").forEach((field) => {
    field.addEventListener("blur", () => validateField(field));
    field.addEventListener("input", () => clearFieldError(field));
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fields = Array.from(form.querySelectorAll("input[name], select[name]"));
    let firstInvalid = null;
    for (const f of fields) {
      if (!validateField(f) && !firstInvalid) {
        firstInvalid = f;
      }
    }
    if (firstInvalid) {
      firstInvalid.focus();
      announce("Please fix the highlighted form errors before submitting.");
      return;
    }
    await runPrediction();
  });

  document.getElementById("clear-history-btn")?.addEventListener("click", () => {
    state.history = [];
    renderHistory();
  });

  document.getElementById("inspect-json-btn")?.addEventListener("click", () => {
    const reqPre = document.getElementById("json-req-pre");
    const resPre = document.getElementById("json-res-pre");
    const currentPayload = collectFeatures();
    if (reqPre) reqPre.textContent = JSON.stringify(state.lastRequest || currentPayload, null, 2);
    if (resPre) resPre.textContent = JSON.stringify(state.lastResponse || { info: "Submit form to inspect live response" }, null, 2);
    document.getElementById("json-dialog")?.showModal();
  });
}

function populateNeighbourhoods(borough, setDefault) {
  const datalist = document.getElementById("neighbourhood-options");
  const input = document.getElementById("neighbourhood");
  const latInput = document.getElementById("latitude");
  const lonInput = document.getElementById("longitude");
  const items = NEIGHBOURHOODS_BY_BOROUGH[borough] || [];

  if (datalist) {
    datalist.innerHTML = items.map((n) => `<option value="${n.name}"></option>`).join("");
  }

  if (setDefault && items.length > 0) {
    input.value = items[0].name;
    latInput.value = items[0].lat.toFixed(4);
    lonInput.value = items[0].lon.toFixed(4);
    clearFieldError(input);
  }
}

function applyPreset(presetKey, shouldPredict) {
  const preset = LISTING_PRESETS[presetKey];
  if (!preset) return;

  document.querySelectorAll("[data-preset-btn]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.getAttribute("data-preset-btn") === presetKey);
  });

  const boroughSelect = document.getElementById("neighbourhood_group");
  boroughSelect.value = preset.neighbourhood_group;
  populateNeighbourhoods(preset.neighbourhood_group, false);

  document.getElementById("neighbourhood").value = preset.neighbourhood;
  document.getElementById("latitude").value = preset.latitude.toFixed(4);
  document.getElementById("longitude").value = preset.longitude.toFixed(4);
  document.getElementById("price").value = preset.price;
  document.getElementById("price-range").value = Math.min(1000, preset.price);
  document.getElementById("price-output").textContent = `$${preset.price} / night`;
  document.getElementById("minimum_nights").value = preset.minimum_nights;
  document.getElementById("min-nights-output").textContent = `${preset.minimum_nights} nights`;
  document.getElementById("availability_365").value = preset.availability_365;
  document.getElementById("avail-output").textContent = `${preset.availability_365} days`;
  document.getElementById("number_of_reviews").value = preset.number_of_reviews;
  document.getElementById("reviews_per_month").value = preset.reviews_per_month;
  document.getElementById("calculated_host_listings_count").value = preset.calculated_host_listings_count;

  drawCoordMap();
  if (shouldPredict) {
    runPrediction();
  }
}

function validateField(field) {
  if (!field.name) return true;
  const errEl = document.getElementById(`${field.id}-err`);
  let msg = "";

  if (!field.checkValidity()) {
    if (field.validity.valueMissing) msg = "This field is required.";
    else if (field.validity.rangeUnderflow) msg = `Must be at least ${field.min}.`;
    else if (field.validity.rangeOverflow) msg = `Must be at most ${field.max}.`;
    else msg = field.validationMessage || "Invalid value.";
  } else if (field.id === "price" && Number(field.value) <= 0) {
    msg = "Price must be greater than 0.";
  }

  if (msg) {
    field.setAttribute("aria-invalid", "true");
    if (errEl) errEl.textContent = msg;
    return false;
  }

  clearFieldError(field);
  return true;
}

function clearFieldError(field) {
  field.removeAttribute("aria-invalid");
  const errEl = document.getElementById(`${field.id}-err`);
  if (errEl) errEl.textContent = "";
}

function collectFeatures() {
  return {
    latitude: Number(document.getElementById("latitude").value),
    longitude: Number(document.getElementById("longitude").value),
    price: Number(document.getElementById("price").value),
    minimum_nights: parseInt(document.getElementById("minimum_nights").value, 10),
    number_of_reviews: parseInt(document.getElementById("number_of_reviews").value, 10),
    reviews_per_month: Number(document.getElementById("reviews_per_month").value),
    calculated_host_listings_count: parseInt(
      document.getElementById("calculated_host_listings_count").value,
      10
    ),
    availability_365: parseInt(document.getElementById("availability_365").value, 10),
    neighbourhood_group: document.getElementById("neighbourhood_group").value,
    neighbourhood: document.getElementById("neighbourhood").value.trim(),
  };
}

/* =========================================================
   Interactive NYC Coordinate Map Canvas
   ========================================================= */
const NYC_BOUNDS = { minLat: 40.49, maxLat: 40.92, minLon: -74.26, maxLon: -73.70 };

function initCoordinateMap() {
  const canvas = document.getElementById("coord-map-canvas");
  if (!canvas) return;

  let dragging = false;
  const updateFromPointer = (e) => {
    const rect = canvas.getBoundingClientRect();
    const xRatio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const yRatio = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));

    const lon = NYC_BOUNDS.minLon + xRatio * (NYC_BOUNDS.maxLon - NYC_BOUNDS.minLon);
    const lat = NYC_BOUNDS.maxLat - yRatio * (NYC_BOUNDS.maxLat - NYC_BOUNDS.minLat);

    document.getElementById("latitude").value = lat.toFixed(4);
    document.getElementById("longitude").value = lon.toFixed(4);
    drawCoordMap();
  };

  canvas.addEventListener("pointerdown", (e) => {
    dragging = true;
    canvas.setPointerCapture(e.pointerId);
    updateFromPointer(e);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (dragging) updateFromPointer(e);
  });
  canvas.addEventListener("pointerup", () => {
    dragging = false;
  });

  drawCoordMap();
}

function drawCoordMap() {
  const canvas = document.getElementById("coord-map-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Dark harbor background + coordinate grid
  ctx.fillStyle = "#08101e";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "rgba(45, 212, 191, 0.12)";
  ctx.lineWidth = 1;
  for (let gx = 0; gx < w; gx += 32) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let gy = 0; gy < h; gy += 32) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }

  const project = (lat, lon) => ({
    x: ((lon - NYC_BOUNDS.minLon) / (NYC_BOUNDS.maxLon - NYC_BOUNDS.minLon)) * w,
    y: ((NYC_BOUNDS.maxLat - lat) / (NYC_BOUNDS.maxLat - NYC_BOUNDS.minLat)) * h,
  });

  // Stylized NYC Borough zones
  const zones = [
    { name: "Staten Island", lat: 40.5795, lon: -74.1502, rx: 46, ry: 34, color: "rgba(167,139,250,0.22)" },
    { name: "Manhattan", lat: 40.768, lon: -73.978, rx: 22, ry: 54, color: "rgba(240,173,66,0.28)" },
    { name: "Brooklyn", lat: 40.66, lon: -73.945, rx: 52, ry: 38, color: "rgba(45,212,191,0.24)" },
    { name: "Queens", lat: 40.728, lon: -73.815, rx: 68, ry: 42, color: "rgba(56,189,248,0.22)" },
    { name: "Bronx", lat: 40.85, lon: -73.87, rx: 54, ry: 28, color: "rgba(251,113,133,0.22)" },
  ];

  for (const z of zones) {
    const p = project(z.lat, z.lon);
    ctx.fillStyle = z.color;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, z.rx, z.ry, -0.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(226, 232, 240, 0.72)";
    ctx.font = "600 10px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(z.name, p.x, p.y + 3);
  }

  // Active coordinate pin
  const lat = Number(document.getElementById("latitude")?.value || 40.7233);
  const lon = Number(document.getElementById("longitude")?.value || -74.003);
  const badge = document.getElementById("map-coord-badge");
  if (badge) badge.textContent = `${lat.toFixed(4)}, ${lon.toFixed(4)}`;

  const pin = project(lat, lon);
  ctx.fillStyle = "rgba(240, 173, 66, 0.25)";
  ctx.beginPath();
  ctx.arc(pin.x, pin.y, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f5bd58";
  ctx.beginPath();
  ctx.arc(pin.x, pin.y, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.stroke();
}

/* =========================================================
   FastAPI Inference & Results Rendering
   ========================================================= */
async function checkFastApiHealth() {
  const pill = document.getElementById("api-status-btn");
  const pillLabel = document.getElementById("api-status-label");
  const dialogBox = document.getElementById("dialog-health-box");

  if (state.forceDemo) {
    state.apiLive = false;
    pill?.classList.remove("is-live");
    pill?.classList.add("is-demo");
    if (pillLabel) pillLabel.textContent = "Demo Mode";
    if (dialogBox) dialogBox.textContent = "Using calibrated Local Simulation Mode.";
    return;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(`${state.apiBaseUrl}/`, { signal: controller.signal });
    clearTimeout(timer);

    if (res.ok) {
      const greeting = await res.json();
      state.apiLive = true;
      pill?.classList.add("is-live");
      pill?.classList.remove("is-demo");
      if (pillLabel) pillLabel.textContent = "FastAPI Live";
      if (dialogBox) {
        dialogBox.textContent = `Connected to ${state.apiBaseUrl}/ (Response: "${greeting}") · POST /predict ready.`;
      }
      return;
    }
  } catch {
    // Fallback to demo mode
  }

  state.apiLive = false;
  pill?.classList.remove("is-live");
  pill?.classList.add("is-demo");
  if (pillLabel) pillLabel.textContent = "Demo Mode";
  if (dialogBox) {
    dialogBox.textContent = `FastAPI server not detected at ${state.apiBaseUrl}. Run uvicorn main:app --reload or continue in Simulation Mode.`;
  }
}

async function runPrediction() {
  const submitBtn = document.getElementById("predict-submit-btn");
  const spinner = submitBtn?.querySelector(".btn-spinner");
  const sourceTag = document.getElementById("inference-source-tag");

  const features = collectFeatures();
  state.lastRequest = features;

  if (submitBtn) submitBtn.disabled = true;
  if (spinner) spinner.hidden = false;

  let result = null;
  let usedLiveApi = false;

  if (!state.forceDemo) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      const response = await fetch(`${state.apiBaseUrl}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(features),
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (response.ok) {
        result = await response.json();
        usedLiveApi = true;
        state.apiLive = true;
      }
    } catch {
      state.apiLive = false;
    }
  }

  if (!result) {
    result = simulatePrediction(features);
  }

  state.lastResponse = result;
  if (sourceTag) {
    sourceTag.textContent = usedLiveApi ? "Live FastAPI" : "Simulation (API Offline)";
  }

  renderPredictionResult(features, result);
  checkFastApiHealth();

  if (submitBtn) submitBtn.disabled = false;
  if (spinner) spinner.hidden = true;
}

function renderPredictionResult(features, result) {
  const predicted = result.Predicted_room_type;
  const probs = result.Probability || [0.7, 0.2, 0.1];
  const classes = result.Classes || state.modelClasses;

  const probMap = {};
  classes.forEach((cls, idx) => {
    probMap[cls] = Number(probs[idx] || 0);
  });

  const pEntire = (probMap["Entire home/apt"] ?? probs[0] ?? 0) * 100;
  const pPrivate = (probMap["Private room"] ?? probs[1] ?? 0) * 100;
  const pShared = (probMap["Shared room"] ?? probs[2] ?? 0) * 100;
  const topPct = Math.round(Math.max(pEntire, pPrivate, pShared));

  const details = ROOM_CLASS_DETAILS[predicted] || ROOM_CLASS_DETAILS["Entire home/apt"];

  document.getElementById("predicted-room-label").textContent = predicted;
  document.getElementById("predicted-room-desc").textContent = details.description;
  document.getElementById("hologram-title").textContent = details.title;
  document.getElementById("result-photo").src = details.image;

  // Confidence ring SVG circumference = 2 * pi * 42 ≈ 263.89
  const ring = document.getElementById("confidence-ring-circle");
  if (ring) {
    const offset = 263.89 * (1 - topPct / 100);
    ring.style.strokeDashoffset = offset.toFixed(2);
    ring.style.stroke = details.accent;
  }
  document.getElementById("confidence-pct").textContent = `${topPct}%`;

  // Probability bars
  document.getElementById("prob-val-entire").textContent = `${pEntire.toFixed(1)}%`;
  document.getElementById("prob-bar-entire").style.width = `${pEntire.toFixed(1)}%`;

  document.getElementById("prob-val-private").textContent = `${pPrivate.toFixed(1)}%`;
  document.getElementById("prob-bar-private").style.width = `${pPrivate.toFixed(1)}%`;

  document.getElementById("prob-val-shared").textContent = `${pShared.toFixed(1)}%`;
  document.getElementById("prob-bar-shared").style.width = `${pShared.toFixed(1)}%`;

  // Signal chips
  const chips = document.getElementById("signal-chips");
  if (chips) {
    chips.innerHTML = `
      <span class="signal-chip">Price: $${features.price}/night</span>
      <span class="signal-chip">Location: ${features.neighbourhood}, ${features.neighbourhood_group}</span>
      <span class="signal-chip">Min Stay: ${features.minimum_nights} nights</span>
      <span class="signal-chip">Host Portfolio: ${features.calculated_host_listings_count}</span>
    `;
  }

  // Morph 3D Room Hologram!
  hologramStage?.buildLayout(predicted);

  // Add to history
  state.history.unshift({
    neighbourhood: features.neighbourhood,
    borough: features.neighbourhood_group,
    price: features.price,
    predicted,
    confidence: topPct,
  });
  state.history = state.history.slice(0, 6);
  renderHistory();

  announce(`Predicted room type: ${predicted} with ${topPct}% confidence.`);
}

function renderHistory() {
  const list = document.getElementById("history-list");
  if (!list) return;

  if (!state.history.length) {
    list.innerHTML = `<li class="history-empty">Run a prediction to compare listings side by side.</li>`;
    return;
  }

  list.innerHTML = state.history
    .map(
      (item) => `
      <li class="history-item">
        <span><strong>${item.neighbourhood}</strong> (${item.borough}) · $${item.price}</span>
        <span><strong>${item.predicted}</strong> · ${item.confidence}%</span>
      </li>
    `
    )
    .join("");
}

/* =========================================================
   Native Dialogs & Utilities
   ========================================================= */
function initDialogs() {
  const apiBtn = document.getElementById("api-status-btn");
  const apiDialog = document.getElementById("api-settings-dialog");
  const urlInput = document.getElementById("api-base-url");

  apiBtn?.addEventListener("click", () => {
    if (urlInput) urlInput.value = state.apiBaseUrl;
    apiDialog?.showModal();
  });

  document.getElementById("test-api-btn")?.addEventListener("click", async () => {
    state.forceDemo = false;
    if (urlInput?.value) {
      state.apiBaseUrl = urlInput.value.replace(/\/+$/, "");
    }
    await checkFastApiHealth();
  });

  document.getElementById("use-demo-btn")?.addEventListener("click", () => {
    state.forceDemo = true;
    checkFastApiHealth();
    apiDialog?.close();
  });

  document.querySelectorAll("[data-close-dialog]").forEach((btn) => {
    btn.addEventListener("click", () => {
      btn.closest("dialog")?.close();
    });
  });

  // Light dismiss on backdrop click
  document.querySelectorAll("dialog.app-dialog").forEach((dialog) => {
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) {
        dialog.close();
      }
    });
  });
}

function initCopyButtons() {
  document.querySelectorAll("[data-copy-target]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const targetId = btn.getAttribute("data-copy-target");
      const target = document.getElementById(targetId);
      if (!target) return;
      try {
        await navigator.clipboard.writeText(target.textContent || "");
        const prev = btn.textContent;
        btn.textContent = "Copied!";
        setTimeout(() => {
          btn.textContent = prev;
        }, 1500);
      } catch {
        // Ignore clipboard errors in restricted contexts
      }
    });
  });
}

function announce(msg) {
  const el = document.getElementById("a11y-announcer");
  if (el) el.textContent = msg;
}
