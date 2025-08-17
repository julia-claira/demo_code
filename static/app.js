const docSelect = document.getElementById("docSelect");
const content = document.getElementById("content");
function showStatus(text) {
  content.innerHTML = `
    <div class="status">
      <div class="spinner" aria-hidden="true"></div>
      <div class="label">${text}</div>
    </div>
  `;
}
function delay(ms) { return new Promise(res => setTimeout(res, ms)); }
async function stagedLoading() {
  openOverlay();
  await delay(2000);
  setStage('predicting');
  await delay(2000);
}
let categoryNames = {};

async function loadCategories() {
  const resp = await fetch("/api/categories");
  if (!resp.ok) throw new Error("Failed to load categories");
  categoryNames = await resp.json();
}

function displayCategory(p) {
  const key = String(p);
  return categoryNames[key] || `Category ${p}`;
}

let map, marker;

let overlayEl = null;
function ensureOverlay() {
  if (overlayEl) return overlayEl;
  overlayEl = document.createElement('div');
  overlayEl.className = 'overlay';
  overlayEl.innerHTML = `
    <div class="loader-card">
      <div class="loader-title">Scanning document</div>
      <div class="steps">
        <div class="step" id="step-loading"><span class="dot"></span><span>Loading</span></div>
        <div class="step" id="step-predicting"><span class="dot"></span><span>Predicting</span></div>
      </div>
      <div class="progress"><div class="bar"></div></div>
      <div class="loader-hint subtle">Demo mode: simulating model inference…</div>
    </div>
  `;
  document.body.appendChild(overlayEl);
  return overlayEl;
}
function resetProgress() {
  const bar = ensureOverlay().querySelector('.bar');
  // restart CSS animation
  bar.style.animation = 'none';
  // trigger reflow
  void bar.offsetWidth;
  bar.style.animation = 'load 4s linear forwards';
}
function setStage(stage) {
  const root = ensureOverlay();
  const a = root.querySelector('#step-loading');
  const b = root.querySelector('#step-predicting');
  a.classList.toggle('active', stage === 'loading' || stage === 'predicting');
  b.classList.toggle('active', stage === 'predicting');
}
function openOverlay() {
  ensureOverlay();
  resetProgress();
  setStage('loading');
  overlayEl.classList.add('show');
}
function closeOverlay() {
  if (overlayEl) overlayEl.classList.remove('show');
}

function initMap() {
  map = L.map('map').setView([39.5, -98.35], 4);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);
  marker = L.marker([39.5, -98.35]).addTo(map).bindPopup('Select a document');
}

function updateMap(docName, data) {
  marker.setLatLng([39.5, -98.35]);
  marker.bindPopup(`Current document: <b>${docName}</b>`).openPopup();
}

function renderDoc(docName, data) {
  const preds = (data.predictions || []).slice(0, 2);
  const sents = (data.sentences || []).slice(0, 2);

  const col = (idx) => {
    const p = preds[idx] !== undefined ? preds[idx] : "—";
    const title = displayCategory(p);
    const idBadge = (p !== "—") ? `<span class="subtle"> (ID ${p})</span>` : "";
    const cls = idx === 0 ? "p1" : "p2";
    const list = (sents[idx] || []).map(txt => `<li>${txt}</li>`).join("");
    return `
      <div class="col card">
        <span class="pill ${cls}">${title}${idBadge}</span>
        <h3>Relevant Sentences</h3>
        <ul>${list || "<li class='subtle'>No sentences</li>"}</ul>
      </div>
    `;
  };

  content.innerHTML = `
    <div class="row" style="justify-content: space-between; align-items: baseline;">
      <div><strong>Document:</strong> ${docName}</div>
      <div class="subtle">Predicted categories:</div>
    </div>
    <div class="predictions">
      ${col(0)}
      ${col(1)}
    </div>
  `;
}

async function loadDocs() {
  const resp = await fetch("/api/docs");
  if (!resp.ok) throw new Error("Failed to load docs");
  return resp.json();
}

async function loadDoc(docName) {
  const resp = await fetch(`/api/doc/${encodeURIComponent(docName)}`);
  if (!resp.ok) throw new Error("Failed to load document: " + docName);
  return resp.json();
}

async function init() {
  initMap();
  try { await loadCategories(); } catch (e) { console.warn('No categories mapping loaded:', e); }

  let docs;
  try {
    docs = await loadDocs();
    docSelect.innerHTML = "";
    const placeholder = document.createElement("option");
    placeholder.textContent = "Select a document";
    placeholder.value = "";
    placeholder.disabled = true;
    placeholder.selected = true;
    docSelect.appendChild(placeholder);

    for (const d of docs) {
      const opt = document.createElement("option");
      opt.value = d;
      opt.textContent = d;
      docSelect.appendChild(opt);
    }
  } catch (e) {
    console.error(e);
    docSelect.innerHTML = "<option>Failed to load docs</option>";
    return;
  }

    docSelect.addEventListener("change", async (e) => {
      const name = e.target.value;

      // NEW: disable UI & kick off loader
      docSelect.disabled = true;

      try {
        // NEW: run the fake loader in parallel with the real fetch
        const [data] = await Promise.all([
          loadDoc(name),
          stagedLoading()            // <- this opens the overlay and does Loading→Predicting
        ]);

        renderDoc(name, data);
        updateMap(name, data);
      } catch (err) {
        console.error(err);
        content.innerHTML = "<div class='subtle'>Failed to load document details.</div>";
      } finally {
        // NEW: always clean up
        closeOverlay();
        docSelect.disabled = false;
      }
    });

}

window.addEventListener("DOMContentLoaded", init);
