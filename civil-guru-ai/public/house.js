// Estimate aur Elevation screens
const RATE_KEY = "civilguru_rates";
const inr = (n) => "₹" + Math.round(n).toLocaleString("en-IN");
let lastEstimate = null;
function savedRates() { try { return JSON.parse(localStorage.getItem(RATE_KEY)) || {}; } catch (e) { return {}; } }
function openPanel(id) { $("side").classList.remove("open"); document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("show", p.id === id)); if (id === "elevPanel") drawElevation(); }
function closePanels() { document.querySelectorAll(".panel").forEach((p) => p.classList.remove("show")); }

function renderRates() {
  const r = savedRates();
  $("rates").innerHTML = Object.entries(Estimator.RATES).map(([id, [name, unit, def]]) =>
    `<label>${name} (₹ / ${unit})<input type="number" min="0" data-rate="${id}" value="${r[id] ?? def}"></label>`).join("");
}
function readRates() {
  const r = {};
  document.querySelectorAll("[data-rate]").forEach((i) => { if (i.value !== "") r[i.dataset.rate] = Number(i.value); });
  try { localStorage.setItem(RATE_KEY, JSON.stringify(r)); } catch (e) {}
  return r;
}
function resetRates() { try { localStorage.removeItem(RATE_KEY); } catch (e) {} renderRates(); }
function formData() {
  const v = (id) => Number($(id).value);
  return { unit: $("eUnit").value, length: v("eL"), breadth: v("eB"), height: v("eH"), floors: v("eF"), rooms: v("eR"), baths: v("eBa"), quality: $("eQ").value };
}
function runEstimate() {
  try {
    const d = formData(), res = Estimator.estimate(d, readRates());
    lastEstimate = { d, res };
    $("eOut").innerHTML = `<div class="total"><small>Anumaanit kul kharcha</small><b>${inr(res.total)}</b><span>${res.built.toLocaleString("en-IN")} sqft built-up · ${inr(res.perSqft)} / sqft</span></div>
      <div class="scroll"><table><tr><th>Saamaan</th><th>Matra</th><th>Rate</th><th>Rakam</th></tr>
      ${res.items.map((i) => `<tr><td>${i.name}</td><td>${i.quantity.toLocaleString("en-IN")} ${i.unit}</td><td>${inr(i.rate)}</td><td>${inr(i.amount)}</td></tr>`).join("")}
      <tr><td colspan="3">Anya / contingency (5%)</td><td>${inr(res.extra)}</td></tr><tr><th colspan="3">Total</th><th>${inr(res.total)}</th></tr></table></div>
      <p class="warn">Ye mota andaza hai. Zameen, naksha pass, boring, boundary wall aur interior shamil nahi. Rate apne shahar ke dukaandaar se confirm karein aur structure design engineer se karwayein.</p>
      <div class="btns"><button onclick="downloadCsv()">⬇ Excel (CSV)</button><button onclick="shareEstimate()">📲 WhatsApp</button><button class="p" onclick="toElevation()">🏠 Is ghar ka elevation</button></div>`;
  } catch (e) { lastEstimate = null; $("eOut").innerHTML = `<p class="warn">⚠️ ${e.message}</p>`; }
}
function downloadCsv() {
  const { res } = lastEstimate;
  const rows = [["Saamaan", "Matra", "Unit", "Rate", "Rakam"], ...res.items.map((i) => [i.name, i.quantity, i.unit, i.rate, i.amount]), ["Contingency 5%", "", "", "", res.extra], ["Total", "", "", "", res.total]];
  downloadBlob(new Blob(["﻿" + rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n")], { type: "text/csv" }), "ghar-estimate.csv");
}
function shareEstimate() {
  const { d, res } = lastEstimate;
  const t = `Civil Guru AI - Ghar Estimate\n${d.length} x ${d.breadth} ${d.unit}, ${d.floors} floor, ${d.rooms} room\nTotal: ${inr(res.total)} (${inr(res.perSqft)}/sqft)\n` + res.items.slice(0, 5).map((i) => `${i.name}: ${i.quantity} ${i.unit}`).join("\n");
  window.open("https://wa.me/?text=" + encodeURIComponent(t), "_blank", "noopener");
}
function calcEmi() {
  const P = Number($("emiP").value), r = Number($("emiR").value) / 1200, n = Number($("emiY").value) * 12;
  if (!(P > 0 && n > 0 && r >= 0)) { $("emiOut").textContent = "Loan rakam, byaj aur saal daalein."; return; }
  const emi = r ? (P * r * (1 + r) ** n) / ((1 + r) ** n - 1) : P / n;
  $("emiOut").textContent = `EMI: ${inr(emi)} / mahina · kul byaj: ${inr(emi * n - P)}`;
}

/* ---- elevation ---- */
function elevOpts() { return { width: Number($("vW").value), floors: Number($("vF").value), height: Number($("vH").value), style: $("vS").value }; }
function drawElevation() { $("vOut").innerHTML = Elevation.elevationSVG(elevOpts()); }
function toElevation() {
  const { d } = lastEstimate, k = d.unit === "m" ? 3.28084 : 1;
  $("vW").value = Math.round(d.breadth * k * 10) / 10; $("vF").value = d.floors; $("vH").value = Math.round(d.height * k * 10) / 10;
  openPanel("elevPanel");
}
function elevPng() {
  const url = URL.createObjectURL(new Blob([Elevation.elevationSVG(elevOpts())], { type: "image/svg+xml" }));
  const img = new Image();
  img.onload = () => {
    const c = document.createElement("canvas"); c.width = 1800; c.height = 1280;
    c.getContext("2d").drawImage(img, 0, 0, 1800, 1280); URL.revokeObjectURL(url);
    c.toBlob((b) => downloadBlob(b, "front-elevation.png"), "image/png");
  };
  img.src = url;
}
async function aiPhoto() {
  const btn = $("aiBtn"); btn.disabled = true; $("aiOut").textContent = "AI photo ban rahi hai... (1 minute tak lag sakta hai)";
  try {
    const r = await fetch("/api/elevation", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...elevOpts(), notes: $("vN").value }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || "Server error " + r.status);
    const src = `data:${d.image.mimeType};base64,${d.image.data}`;
    $("aiOut").innerHTML = `<img src="${src}" alt="AI elevation"><a href="${src}" download="ai-elevation.${d.image.mimeType.split("/")[1]}">⬇ Photo download</a>`;
  } catch (e) { $("aiOut").textContent = "⚠️ " + e.message; }
  btn.disabled = false;
}
renderRates();
