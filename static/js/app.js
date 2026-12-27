const LEG_NAMES = [
  "Makkah Pak (First Leg)",
  "Madina Pak",
  "Makkah Pak (Second Leg)",
];

const PACKAGE_LABELS = {
  shuttle: "Shuttle",
  walk_10_15: "10–15 Min Walk",
  walk_5_10: "5–10 Min Walk",
  walk_15_20: "15–20 Min Walk (Outside Kubri)",
};

const state = {
  days: 15,
  packageType: "shuttle",
  customNights: false,
  hasRamzan: false,
  separateRoom: false,
  lastQuote: null,
};

const els = {
  ticket: document.getElementById("ticketInput"),
  visaSar: document.getElementById("visaSarInput"),
  visaHint: document.getElementById("visaPkrHint"),
  days: document.getElementById("daysInput"),
  dayPills: document.querySelectorAll(".day-pill"),
  tierCards: document.querySelectorAll(".tier-card"),
  customNightsToggle: document.getElementById("customNightsToggle"),
  legNightsInputs: [
    document.getElementById("makkah1Nights"),
    document.getElementById("madinaNights"),
    document.getElementById("makkah2Nights"),
  ],
  nightsMatchBadge: document.getElementById("nightsMatchBadge"),
  separateRoomToggle: document.getElementById("separateRoomToggle"),
  separateBedsBox: document.getElementById("separateBedsBox"),
  separateBedsInput: document.getElementById("separateBedsInput"),
  ramzanToggle: document.getElementById("ramzanToggle"),
  avgInput: document.getElementById("avgInput"),
  calculateBtn: document.getElementById("calculateBtn"),
  calcSpinner: document.getElementById("calcSpinner"),
  calcBtnText: document.getElementById("calcBtnText"),
  shareCard: document.getElementById("shareCard"),
  pageLoader: document.getElementById("pageLoader"),
  appShell: document.getElementById("appShell"),
  errorBanner: document.getElementById("errorBanner"),
  // Share card elements
  cardTierBadge: document.getElementById("cardTierBadge"),
  cardPriceValue: document.getElementById("cardPriceValue"),
  cardRoomMeta: document.getElementById("cardRoomMeta"),
  cardDaysMeta: document.getElementById("cardDaysMeta"),
  itineraryList: document.getElementById("itineraryList"),
  // Breakdown elements
  bdHotel: document.getElementById("bdHotel"),
  bdTicket: document.getElementById("bdTicket"),
  bdVisa: document.getElementById("bdVisa"),
  bdMargin: document.getElementById("bdMargin"),
  bdService: document.getElementById("bdService"),
  bdTotal: document.getElementById("bdTotal"),
  // Actions
  downloadPngBtn: document.getElementById("downloadPngBtn"),
  copyTextBtn: document.getElementById("copyTextBtn"),
  printBtn: document.getElementById("printBtn"),
  toast: document.getElementById("toast"),
};

function formatPKR(num) {
  return "PKR " + Math.round(num).toLocaleString("en-PK");
}

function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add("show");
  setTimeout(() => els.toast.classList.remove("show"), 2600);
}

function computeDefaultNights(days) {
  const madina = Math.trunc(days / 2 - 1);
  const makkah1 = Math.trunc((days - madina) / 2);
  return [makkah1, madina, makkah1];
}

function syncNightsFromDays() {
  if (state.customNights) return;
  const [m1, md, m2] = computeDefaultNights(state.days);
  els.legNightsInputs[0].value = m1;
  els.legNightsInputs[1].value = md;
  els.legNightsInputs[2].value = m2;
  syncAllLegsUI();
}

function syncAllLegsUI() {
  const totalEntered = els.legNightsInputs.reduce(
    (sum, inp) => sum + (parseInt(inp.value, 10) || 0),
    0
  );
  const matches = !state.customNights || totalEntered === state.days;
  els.nightsMatchBadge.textContent = !state.customNights
    ? `Auto (${totalEntered} nights)`
    : matches
    ? `Matches ${state.days} days`
    : `Sum is ${totalEntered} / ${state.days} days`;
  els.nightsMatchBadge.style.background = matches ? "#e4f2f2" : "#fdecec";
  els.nightsMatchBadge.style.color = matches ? "#094f52" : "#9b1c1c";

  for (let i = 0; i < 3; i++) {
    const legTotal = Math.max(0, parseInt(els.legNightsInputs[i].value, 10) || 0);
    document.getElementById(`legBadge${i}`).textContent = `${legTotal} Nights`;

    const ramzanBox = document.getElementById(`ramzanBox${i}`);
    const ramzanNightsInput = document.getElementById(`ramzanNights${i}`);
    const normalRateField = document.getElementById(`normalRateField${i}`);
    const ramzanRateField = document.getElementById(`ramzanRateField${i}`);
    const splitSummary = document.getElementById(`splitSummary${i}`);

    ramzanNightsInput.max = legTotal;
    if (parseInt(ramzanNightsInput.value, 10) > legTotal) {
      ramzanNightsInput.value = legTotal;
    }

    if (!state.hasRamzan) {
      ramzanBox.classList.add("hidden");
      ramzanRateField.classList.add("hidden");
      normalRateField.classList.remove("hidden");
      splitSummary.classList.add("hidden");
    } else {
      ramzanBox.classList.remove("hidden");
      splitSummary.classList.remove("hidden");
      const ramzanNights = Math.min(
        legTotal,
        Math.max(0, parseInt(ramzanNightsInput.value, 10) || 0)
      );
      const normalNights = legTotal - ramzanNights;

      document.getElementById(`normalTag${i}`).textContent = `Normal: ${normalNights}n`;
      document.getElementById(`ramzanTag${i}`).textContent = `Ramzan Sharif: ${ramzanNights}n`;

      normalRateField.classList.toggle("hidden", normalNights === 0);
      ramzanRateField.classList.toggle("hidden", ramzanNights === 0);
    }
  }
}

function buildPayload() {
  const legs = [];
  for (let i = 0; i < 3; i++) {
    const totalNights = Math.max(0, parseInt(els.legNightsInputs[i].value, 10) || 0);
    const ramzanNights = state.hasRamzan
      ? Math.min(totalNights, Math.max(0, parseInt(document.getElementById(`ramzanNights${i}`).value, 10) || 0))
      : 0;
    const normalNights = totalNights - ramzanNights;
    const normalRate = parseInt(document.getElementById(`normalRate${i}`).value, 10) || 0;
    const ramzanRate = state.hasRamzan
      ? parseInt(document.getElementById(`ramzanRate${i}`).value, 10) || 0
      : 0;

    legs.push({
      name: LEG_NAMES[i],
      normal_nights: normalNights,
      normal_rate: normalRate,
      ramzan_nights: ramzanNights,
      ramzan_rate: ramzanRate,
    });
  }

  return {
    package_type: state.packageType,
    ticket: parseInt(els.ticket.value, 10) || 0,
    visa_sar: parseInt(els.visaSar.value, 10) || 0,
    avg_taken: parseFloat(els.avgInput.value) || 0,
    separate_room: state.separateRoom,
    separate_room_beds: state.separateRoom
      ? parseInt(els.separateBedsInput.value, 10) || 0
      : 0,
    legs,
  };
}

function renderQuote(quote) {
  state.lastQuote = quote;
  els.cardTierBadge.textContent = PACKAGE_LABELS[quote.package_type] || "Umrah Package";
  els.cardPriceValue.textContent = formatPKR(quote.final_rate);
  els.cardDaysMeta.textContent = `${quote.total_nights} Nights Total`;
  els.cardRoomMeta.textContent = state.separateRoom
    ? "Private Room"
    : "Sharing Room";

  const cityLabels = [
    (n) => `First ${n} Nights in Makkah Pak`,
    (n) => `Next ${n} Nights in Madina Pak`,
    (n) => `Next ${n} Nights in Makkah Pak`,
  ];

  els.itineraryList.innerHTML = quote.legs
    .map((leg, idx) => {
      let sub = "Standard Rate";
      if (leg.ramzan_nights > 0 && leg.normal_nights > 0) {
        sub = `${leg.normal_nights} Normal + ${leg.ramzan_nights} Ramzan Sharif`;
      } else if (leg.ramzan_nights > 0) {
        sub = `All ${leg.ramzan_nights} Nights Ramzan Sharif`;
      }
      return `
        <div class="itinerary-item">
          <div class="itinerary-left">
            <span class="step-dot">${idx + 1}</span>
            <div>
              <div class="itinerary-text">${cityLabels[idx](leg.total_nights)}</div>
              <div class="itinerary-sub">${sub}</div>
            </div>
          </div>
          <span class="nights-badge">${leg.total_nights} Nights</span>
        </div>
      `;
    })
    .join("");

  els.bdHotel.textContent = `${formatPKR(quote.hotel_pkr)} (${quote.total_hotel_sar.toLocaleString()} SAR)`;
  els.bdTicket.textContent = formatPKR(quote.ticket_pkr);
  els.bdVisa.textContent = `${formatPKR(quote.visa_pkr)} (${quote.visa_sar} SAR)`;
  els.bdMargin.textContent = formatPKR(quote.surcharge_2pct);
  els.bdService.textContent = formatPKR(quote.service_fee);
  els.bdTotal.textContent = formatPKR(quote.final_rate);
}

async function calculateQuote() {
  els.errorBanner.style.display = "none";
  const totalEntered = els.legNightsInputs.reduce(
    (sum, inp) => sum + (parseInt(inp.value, 10) || 0),
    0
  );
  if (state.customNights && totalEntered !== state.days) {
    els.errorBanner.textContent = `Nights mismatch: leg nights add up to ${totalEntered}, expected ${state.days}.`;
    els.errorBanner.style.display = "block";
    return;
  }

  els.calculateBtn.disabled = true;
  els.calcSpinner.classList.remove("hidden");
  els.calcBtnText.textContent = "Calculating…";
  els.shareCard.classList.add("is-loading");

  try {
    const res = await fetch("/api/calculate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildPayload()),
    });
    const data = await res.json();
    if (!res.ok) {
      els.errorBanner.textContent = data.error || "Unable to calculate package.";
      els.errorBanner.style.display = "block";
      return;
    }
    renderQuote(data);
  } catch (err) {
    els.errorBanner.textContent = "Network error while calculating quote.";
    els.errorBanner.style.display = "block";
  } finally {
    els.calculateBtn.disabled = false;
    els.calcSpinner.classList.add("hidden");
    els.calcBtnText.textContent = "Calculate Package & Update Card";
    els.shareCard.classList.remove("is-loading");
  }
}

// Event bindings
els.visaSar.addEventListener("input", () => {
  const sar = parseInt(els.visaSar.value, 10) || 0;
  els.visaHint.textContent = `= ${formatPKR(sar * 75)} (× 75)`;
});

els.days.addEventListener("input", () => {
  state.days = Math.max(1, parseInt(els.days.value, 10) || 1);
  els.dayPills.forEach((p) =>
    p.classList.toggle("active", parseInt(p.dataset.days, 10) === state.days)
  );
  syncNightsFromDays();
});

els.dayPills.forEach((pill) => {
  pill.addEventListener("click", () => {
    state.days = parseInt(pill.dataset.days, 10);
    els.days.value = state.days;
    els.dayPills.forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    syncNightsFromDays();
    calculateQuote();
  });
});

els.tierCards.forEach((card) => {
  card.addEventListener("click", () => {
    state.packageType = card.dataset.tier;
    els.tierCards.forEach((c) => c.classList.remove("active"));
    card.classList.add("active");
    calculateQuote();
  });
});

els.customNightsToggle.addEventListener("change", () => {
  state.customNights = els.customNightsToggle.checked;
  els.legNightsInputs.forEach((inp) => {
    inp.readOnly = !state.customNights;
  });
  if (!state.customNights) syncNightsFromDays();
});

els.legNightsInputs.forEach((inp) => {
  inp.addEventListener("input", syncAllLegsUI);
});

els.separateRoomToggle.addEventListener("change", () => {
  state.separateRoom = els.separateRoomToggle.checked;
  els.separateBedsBox.classList.toggle("hidden", !state.separateRoom);
});

els.ramzanToggle.addEventListener("change", () => {
  state.hasRamzan = els.ramzanToggle.checked;
  syncAllLegsUI();
});

for (let i = 0; i < 3; i++) {
  document.getElementById(`ramzanNights${i}`).addEventListener("input", syncAllLegsUI);
}

els.calculateBtn.addEventListener("click", calculateQuote);

els.downloadPngBtn.addEventListener("click", async () => {
  const card = document.getElementById("shareCard");
  if (typeof html2canvas !== "function") {
    showToast("Image exporter loading, please try again.");
    return;
  }
  const origText = els.downloadPngBtn.textContent;
  els.downloadPngBtn.disabled = true;
  els.downloadPngBtn.textContent = "Generating PNG…";
  try {
    const canvas = await html2canvas(card, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
    });
    const link = document.createElement("a");
    link.download = "urwat-il-wusqa-umrah-package.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
    showToast("Shareable card downloaded!");
  } finally {
    els.downloadPngBtn.disabled = false;
    els.downloadPngBtn.textContent = origText;
  }
});

els.copyTextBtn.addEventListener("click", async () => {
  if (!state.lastQuote) return;
  const q = state.lastQuote;
  const lines = [
    `*Urwat il Wusqa Travels (Lic. 8488)*`,
    `Package: ${PACKAGE_LABELS[q.package_type] || "Umrah Package"}`,
    `*Price: ${formatPKR(q.final_rate)}*`,
    ``,
    `• First ${q.legs[0].total_nights} Nights in Makkah Pak`,
    `• Next ${q.legs[1].total_nights} Nights in Madina Pak`,
    `• Next ${q.legs[2].total_nights} Nights in Makkah Pak`,
    ``,
    `✅ Visa Included`,
    `✅ Ticket Included`,
    `✅ Hotel Included`,
    `✅ Transport Included`,
    `✅ Zyarat Included`,
    ``,
    `Authorized Signatory: Rana Zafar Iqbal`,
  ];
  await navigator.clipboard.writeText(lines.join("\n"));
  showToast("WhatsApp quote copied!");
});

els.printBtn.addEventListener("click", () => window.print());

function preloadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = resolve;
    img.onerror = resolve;
    img.src = src;
  });
}

async function initApp() {
  syncNightsFromDays();
  const readyTasks = Promise.all([
    calculateQuote(),
    preloadImage("/static/images/logoutw.png"),
    preloadImage("/static/images/bg-haramain.jpg"),
    document.fonts ? document.fonts.ready : Promise.resolve(),
  ]);
  const safetyTimeout = new Promise((resolve) => setTimeout(resolve, 2500));
  await Promise.race([readyTasks, safetyTimeout]);

  els.appShell.classList.remove("is-hidden");
  els.pageLoader.classList.add("fade-out");
  setTimeout(() => els.pageLoader.remove(), 400);
}

initApp();
