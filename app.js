// Single source for the contact address: every mailto link and visible address follows this.
const CONTACT_EMAIL = "suiyi2019926@gmail.com";

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const fmt = (n) => Math.round(n).toLocaleString("en-US");

// Contact
$$("[data-mailto]").forEach((a) => {
  const subject = a.dataset.subject;
  a.href = `mailto:${CONTACT_EMAIL}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`;
});
$$("[data-email-text]").forEach((el) => { el.textContent = CONTACT_EMAIL; });
$$("[data-copy-email]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const status = $("[data-copy-status]");
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      status.textContent = "Copied";
    } catch {
      status.textContent = "Select the address to copy it";
    }
    setTimeout(() => { status.textContent = ""; }, 2400);
  });
});

// Top bar gains a surface once the page scrolls
const topBar = $("[data-top]");
const onScroll = () => topBar.classList.toggle("is-scrolled", window.scrollY > 40);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

// Layer workbench
const bench = $("[data-bench]");
const plan = $("[data-plan]", bench);
const readout = $("[data-xy]", bench);
const hair = $$("[data-hair] path", bench);
const idleReadout = readout.textContent;

$$('input[name="mode"]', bench).forEach((input) => {
  input.addEventListener("change", () => { bench.dataset.mode = input.value; });
});
$$("[data-layer]", bench).forEach((input) => {
  const group = $(`#layer-${input.dataset.layer}`);
  const sync = () => { group.style.display = input.checked ? "" : "none"; };
  input.addEventListener("change", sync);
  sync();
});

const narrow = window.matchMedia("(max-width: 700px)");
const setViewBox = () => plan.setAttribute("viewBox", narrow.matches ? plan.dataset.narrow : plan.dataset.wide);
narrow.addEventListener("change", setViewBox);
setViewBox();

plan.addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse") return;
  const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(plan.getScreenCTM().inverse());
  const [x0, y0, w, h] = plan.getAttribute("viewBox").split(" ").map(Number);
  hair[0].setAttribute("d", `M${x0} ${p.y}H${x0 + w}`);
  hair[1].setAttribute("d", `M${p.x} ${y0}V${y0 + h}`);
  // Model origin is the south-west inner wall corner; SVG y runs down, model y runs north.
  readout.textContent = `X ${fmt(p.x)} mm  Y ${fmt(-p.y)} mm`;
  bench.dataset.live = "";
});
plan.addEventListener("pointerleave", () => {
  delete bench.dataset.live;
  readout.textContent = idleReadout;
});

// Before / after: the range input gives drag, touch and arrow keys in one control
const compare = $("[data-compare]");
const compareRange = $("input", compare);
compareRange.addEventListener("input", () => compare.style.setProperty("--pos", `${compareRange.value}%`));

// Estimator
const RATE = { basicLow: 45, basicHigh: 75, stdLow: 95, stdHigh: 140, retainer: 490, included: 8, extra: 60 };
const est = $("[data-estimator]");
const sheetsInput = $("#sheets", est);
const updateEstimate = () => {
  const n = Number(sheetsInput.value);
  const unit = n === 1 ? "sheet" : "sheets";
  const retainer = RATE.retainer + Math.max(0, n - RATE.included) * RATE.extra;
  $("[data-est-count]", est).textContent = `${n} ${unit}`;
  $("[data-est-sheet]", est).textContent =
    `Redlines $${fmt(n * RATE.basicLow)} to $${fmt(n * RATE.basicHigh)} · Full sheets $${fmt(n * RATE.stdLow)} to $${fmt(n * RATE.stdHigh)}`;
  $("[data-est-retainer]", est).textContent = `$${fmt(retainer)} for ${n} ${unit}, $${fmt(retainer / n)} per sheet`;
  // Shown only where the retainer total is below the lowest full-sheet total.
  $("[data-est-note]", est).textContent = retainer < n * RATE.stdLow ? "Saves against full-sheet rates at this volume." : "";
};
sheetsInput.addEventListener("input", updateEstimate);
updateEstimate();

// Sample sheet dialog
const SHEETS = [
  { src: "assets/sample-floorplan-1to50.jpg", title: "Floor plan 1:50", alt: "Sample sheet A-101: living and dining floor plan at 1:50 with grid bubbles, dimension strings, north arrow and scale bar." },
  { src: "assets/sample-sketch-to-cad.jpg", title: "Sketch to CAD", alt: "Sample sheet: simulated sketch of a living and dining room next to the same room drafted as a dimensioned 1:50 AutoCAD plan." },
  { src: "assets/sample-layer-schedule.jpg", title: "Layer schedule", alt: "Sample sheet A-102: master bath detail with a layer schedule showing plot colour and lineweight per layer, and a scale bar." },
  { src: "assets/sample-kitchen-remodel.png", title: "Kitchen remodel", alt: "Sample sheet: existing 3600 by 4200 mm kitchen plan next to Option A with an L-shape layout and breakfast bar." },
];
const lb = $("[data-lightbox]");
const lbImg = $("[data-lb-img]", lb);
const lbStage = $("[data-lb-stage]", lb);
const zoomButtons = $$("[data-lb-zoom]", lb);
let current = 0;

const setZoom = (zoom) => {
  lbStage.dataset.zoom = zoom;
  zoomButtons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lbZoom === zoom)));
  lbStage.scrollTo(0, 0);
};
const show = (index) => {
  current = (index + SHEETS.length) % SHEETS.length;
  const sheet = SHEETS[current];
  lbImg.src = sheet.src;
  lbImg.alt = sheet.alt;
  $("[data-lb-title]", lb).textContent = `${sheet.title}, sample sheet ${current + 1} of ${SHEETS.length}`;
  setZoom("fit");
};
$$("[data-open-sheet]").forEach((btn) => {
  btn.addEventListener("click", () => { show(Number(btn.dataset.openSheet)); lb.showModal(); });
});
zoomButtons.forEach((b) => b.addEventListener("click", () => setZoom(b.dataset.lbZoom)));
$$("[data-lb-step]", lb).forEach((b) => b.addEventListener("click", () => show(current + Number(b.dataset.lbStep))));
$("[data-lb-close]", lb).addEventListener("click", () => lb.close());
lb.addEventListener("click", (event) => { if (event.target === lb) lb.close(); });
lb.addEventListener("keydown", (event) => {
  if (lbStage.dataset.zoom === "actual") return; // arrows scroll the sheet at actual size
  if (event.key === "ArrowLeft") show(current - 1);
  if (event.key === "ArrowRight") show(current + 1);
});
