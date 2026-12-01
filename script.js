"use strict";

/**
 * Konstanta pemodelan matematika sesuai LKPD STEM:
 * - 22 hari efektif sekolah per bulan
 * - 1 m³ = 1.000 Liter
 */
const HARI_EFEKTIF_BULAN = 22;
const LITER_PER_M3 = 1000;
const STORAGE_KEY = "lkpd_stem_kalkulator_air_v1";

/**
 * Dataset awal minimal 4 titik fasilitas air sekolah dalam struktur Array of Objects.
 * Dapat diubah/ditambah oleh siswa sesuai hasil audit lapangan menggunakan botol takar & stopwatch.
 */
const DATA_AWAL_FASILITAS = [
  {
    id: 1,
    namaFasilitas: "Keran Wudu Putra (Masjid)",
    kategori: "Wudu",
    debitLiterPerMenit: 6.0,
    durasiMenit: 2.5,
    frekuensiHarian: 2,
    jumlahPengguna: 180
  },
  {
    id: 2,
    namaFasilitas: "Toilet & WC Siswa Lantai 1",
    kategori: "Toilet",
    debitLiterPerMenit: 8.0,
    durasiMenit: 1.5,
    frekuensiHarian: 2,
    jumlahPengguna: 220
  },
  {
    id: 3,
    namaFasilitas: "Wastafel Cuci Tangan & Kantin",
    kategori: "Cuci Tangan",
    debitLiterPerMenit: 4.5,
    durasiMenit: 1.2,
    frekuensiHarian: 2,
    jumlahPengguna: 200
  },
  {
    id: 4,
    namaFasilitas: "Keran Taman & Halaman Depan",
    kategori: "Taman",
    debitLiterPerMenit: 10.0,
    durasiMenit: 12.0,
    frekuensiHarian: 2,
    jumlahPengguna: 2
  }
];

// State utama aplikasi berbasis Array of Objects
let dataFasilitasAir = loadStoredData();
let scenarioLogs = [];
let activePresetLabel = "Skenario Kustom";
let activeChartTab = "bar";

// Referensi elemen DOM
const el = {
  kpiDailyTotal: document.getElementById("kpiDailyTotal"),
  kpiDailySim: document.getElementById("kpiDailySim"),
  kpiMonthlyTotal: document.getElementById("kpiMonthlyTotal"),
  kpiMonthlySim: document.getElementById("kpiMonthlySim"),
  kpiLinearEq: document.getElementById("kpiLinearEq"),
  kpiLinearGrad: document.getElementById("kpiLinearGrad"),
  kpiCostTotal: document.getElementById("kpiCostTotal"),
  kpiTankInfo: document.getElementById("kpiTankInfo"),

  schoolStatusBadge: document.getElementById("schoolStatusBadge"),
  schoolStatusMessage: document.getElementById("schoolStatusMessage"),
  gradientMeaningText: document.getElementById("gradientMeaningText"),
  wastefulShareBadge: document.getElementById("wastefulShareBadge"),
  wastefulFacilityName: document.getElementById("wastefulFacilityName"),
  wastefulFacilityMeta: document.getElementById("wastefulFacilityMeta"),
  wastefulRecommendation: document.getElementById("wastefulRecommendation"),

  simTargetCategory: document.getElementById("simTargetCategory"),
  simDebitRange: document.getElementById("simDebitRange"),
  simDebitValue: document.getElementById("simDebitValue"),
  simDurationRange: document.getElementById("simDurationRange"),
  simDurationValue: document.getElementById("simDurationValue"),
  durationClampHint: document.getElementById("durationClampHint"),
  inputConstC: document.getElementById("inputConstC"),
  inputTariff: document.getElementById("inputTariff"),
  inputTankCap: document.getElementById("inputTankCap"),

  simInitMonth: document.getElementById("simInitMonth"),
  simNewMonth: document.getElementById("simNewMonth"),
  simInitCost: document.getElementById("simInitCost"),
  simNewCost: document.getElementById("simNewCost"),
  simSavingsPct: document.getElementById("simSavingsPct"),
  simSavingsCost: document.getElementById("simSavingsCost"),
  simTankCompare: document.getElementById("simTankCompare"),
  simValidStatus: document.getElementById("simValidStatus"),
  btnResetSim: document.getElementById("btnResetSim"),
  btnRecordScenario: document.getElementById("btnRecordScenario"),

  barChartWrapper: document.getElementById("barChartWrapper"),
  linearChartWrapper: document.getElementById("linearChartWrapper"),
  facilityBarChart: document.getElementById("facilityBarChart"),
  linearModelChart: document.getElementById("linearModelChart"),
  barChartTooltip: document.getElementById("barChartTooltip"),
  linearChartTooltip: document.getElementById("linearChartTooltip"),
  legendBaseEq: document.getElementById("legendBaseEq"),
  legendSimEq: document.getElementById("legendSimEq"),
  chartCaption: document.getElementById("chartCaption"),

  billTariffInput: document.getElementById("billTariffInput"),
  billDailyVol: document.getElementById("billDailyVol"),
  billMonthlyVol: document.getElementById("billMonthlyVol"),
  billMonthlyCost: document.getElementById("billMonthlyCost"),
  billYearlyCost: document.getElementById("billYearlyCost"),

  searchInput: document.getElementById("searchInput"),
  filterCategory: document.getElementById("filterCategory"),
  btnToggleForm: document.getElementById("btnToggleForm"),
  btnResetDefaultData: document.getElementById("btnResetDefaultData"),

  facilityForm: document.getElementById("facilityForm"),
  formTitle: document.getElementById("formTitle"),
  editFacilityId: document.getElementById("editFacilityId"),
  btnCancelForm: document.getElementById("btnCancelForm"),
  helperVolume: document.getElementById("helperVolume"),
  helperSeconds: document.getElementById("helperSeconds"),
  btnCalcDebit: document.getElementById("btnCalcDebit"),
  fieldName: document.getElementById("fieldName"),
  fieldCategory: document.getElementById("fieldCategory"),
  fieldDebit: document.getElementById("fieldDebit"),
  fieldDuration: document.getElementById("fieldDuration"),
  fieldFrequency: document.getElementById("fieldFrequency"),
  fieldUsers: document.getElementById("fieldUsers"),
  formError: document.getElementById("formError"),

  facilityTableBody: document.getElementById("facilityTableBody"),
  facilityTableFoot: document.getElementById("facilityTableFoot"),
  scenarioLogBody: document.getElementById("scenarioLogBody"),
  btnClearLog: document.getElementById("btnClearLog"),

  guideModal: document.getElementById("guideModal"),
  btnGuideModal: document.getElementById("btnGuideModal"),
  btnCloseGuide: document.getElementById("btnCloseGuide")
};

/* ==========================================================================
   Utilitas Keandalan & Pemformatan Angka (Anti-NaN & Anti-Negatif)
   ========================================================================== */

function safeNonNegative(value, fallback = 0) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    return fallback;
  }
  return num;
}

function formatNumber(num, decimals = 0) {
  const clean = Number.isFinite(num) ? num : 0;
  return clean.toLocaleString("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

function formatRupiah(amount) {
  const clean = Number.isFinite(amount) ? Math.round(amount) : 0;
  return "Rp " + clean.toLocaleString("id-ID");
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function loadStoredData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return structuredCloneCompat(DATA_AWAL_FASILITAS);
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return structuredCloneCompat(DATA_AWAL_FASILITAS);
    }
    return parsed
      .filter((item) => item && typeof item === "object" && item.namaFasilitas)
      .map((item, idx) => ({
        id: Number(item.id) || idx + 1,
        namaFasilitas: String(item.namaFasilitas),
        kategori: String(item.kategori || "Lainnya"),
        debitLiterPerMenit: safeNonNegative(item.debitLiterPerMenit, 1),
        durasiMenit: safeNonNegative(item.durasiMenit, 1),
        frekuensiHarian: safeNonNegative(item.frekuensiHarian, 1),
        jumlahPengguna: safeNonNegative(item.jumlahPengguna, 1)
      }));
  } catch {
    return structuredCloneCompat(DATA_AWAL_FASILITAS);
  }
}

function saveStoredData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dataFasilitasAir));
  } catch {
    // Abaikan jika penyimpanan lokal dibatasi oleh mode privat browser
  }
}

function structuredCloneCompat(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/* ==========================================================================
   Inti Perhitungan Matematis & Logika Looping/Percabangan (STEM)
   ========================================================================== */

/**
 * Menghitung volume harian 1 fasilitas: V = Q * t * f * n (Liter/hari).
 */
function hitungVolumeHarian(fasilitas) {
  const q = safeNonNegative(fasilitas.debitLiterPerMenit);
  const t = safeNonNegative(fasilitas.durasiMenit);
  const f = safeNonNegative(fasilitas.frekuensiHarian);
  const n = safeNonNegative(fasilitas.jumlahPengguna);
  return q * t * f * n;
}

/**
 * Konversi volume harian (Liter) ke volume bulanan (m³/bulan), asumsi 22 hari efektif.
 */
function konversiKeMeterKubikBulan(volumeHarianLiter) {
  return (safeNonNegative(volumeHarianLiter) * HARI_EFEKTIF_BULAN) / LITER_PER_M3;
}

/**
 * Evaluasi status efisiensi per fasilitas berdasarkan persentase kontribusi & debit
 * menggunakan percabangan if-else.
 */
function evaluasiStatusFasilitas(volumeFasilitas, totalHarian, debitQ) {
  if (totalHarian <= 0) {
    return { label: "Aman", cssClass: "status-aman" };
  }
  const porsi = (volumeFasilitas / totalHarian) * 100;

  if (porsi >= 35 || (debitQ >= 9 && volumeFasilitas >= 2000)) {
    return { label: "Boros", cssClass: "status-boros" };
  } else if (porsi >= 20 || debitQ >= 7) {
    return { label: "Waspada", cssClass: "status-waspada" };
  } else {
    return { label: "Aman", cssClass: "status-aman" };
  }
}

/**
 * Evaluasi status efisiensi keseluruhan sekolah menggunakan percabangan if-else.
 */
function evaluasiStatusSekolah(totalHarianLiter, jumlahFasilitas) {
  if (jumlahFasilitas === 0 || totalHarianLiter === 0) {
    return {
      label: "Data Kosong",
      cssClass: "status-waspada",
      pesan: "Belum ada data fasilitas air. Tambahkan minimal 4 titik fasilitas hasil pengukuran lapangan."
    };
  }

  if (totalHarianLiter > 15000) {
    return {
      label: "Boros",
      cssClass: "status-boros",
      pesan: `Total konsumsi mencapai ${formatNumber(totalHarianLiter)} L/hari (> 15.000 L/hari). Diperlukan pembatasan bukaan keran dan edukasi perilaku hemat air.`
    };
  } else if (totalHarianLiter >= 8000) {
    return {
      label: "Waspada",
      cssClass: "status-waspada",
      pesan: `Total konsumsi berada pada kategori sedang-tinggi (${formatNumber(totalHarianLiter)} L/hari). Optimalkan durasi pemakaian dan cek potensi keran bocor.`
    };
  } else {
    return {
      label: "Aman",
      cssClass: "status-aman",
      pesan: `Total konsumsi tergolong efisien (${formatNumber(totalHarianLiter)} L/hari). Pertahankan pengawasan debit keran dan jadwal pemeliharaan rutin.`
    };
  }
}

/**
 * Menghasilkan rekomendasi teknis & perilaku IPAS berdasarkan kategori fasilitas terboros.
 */
function buatRekomendasiKategori(kategori, namaFasilitas) {
  if (kategori === "Wudu") {
    return `Pada "${namaFasilitas}", pasang aerator atau katup pembatas bukaan keran agar debit turun 25–30%, serta sosialisasikan menutup keran saat menyela bagian wudu (mengurangi durasi aliran terbuang).`;
  } else if (kategori === "Toilet") {
    return `Pada "${namaFasilitas}", periksa katup pelampung/flush agar tidak rembes terus-menerus dan gunakan sistem dual-flush atau gayung terukur untuk menekan pemborosan.`;
  } else if (kategori === "Cuci Tangan" || kategori === "Kantin") {
    return `Pada "${namaFasilitas}", gunakan keran tekan otomatis (self-closing tap) atau biasakan mematikan keran selama 20 detik saat menyabuni tangan/peralatan.`;
  } else if (kategori === "Taman") {
    return `Pada "${namaFasilitas}", lakukan penyiraman pada pagi/sore hari untuk mengurangi penguapan, dan manfaatkan tampungan air bekas takaran/wudu.`;
  } else {
    return `Pada "${namaFasilitas}", lakukan pengecekan sambungan pipa dari kebocoran mikro dan batasi bukaan katup utama sesuai kebutuhan.`;
  }
}

/**
 * Memproses seluruh Array of Objects dengan perulangan (looping) untuk menghasilkan
 * data awal, hasil simulasi What-If, persamaan linear f(x) = mx + c, dan fasilitas terboros.
 */
function prosesAnalisisLengkap() {
  const targetKategori = el.simTargetCategory.value;
  const reduksiDebitPct = safeNonNegative(el.simDebitRange.value, 0);
  const kurangiDurasi = safeNonNegative(el.simDurationRange.value, 0);
  const konstantaC = safeNonNegative(el.inputConstC.value, 0);
  const tarifPerM3 = safeNonNegative(el.inputTariff.value, 5000);
  const kapasitasTandon = Math.max(100, safeNonNegative(el.inputTankCap.value, 5000));

  let totalHarianAwal = 0;
  let totalHarianSimulasi = 0;
  let fasilitasTerboros = null;
  let volumeTerboros = -1;
  let adaDurasiTerbatas = false;

  const rincianFasilitas = [];

  // Perulangan (looping) utama membaca seluruh objek pada dataFasilitasAir
  for (const item of dataFasilitasAir) {
    const volAwal = hitungVolumeHarian(item);
    totalHarianAwal += volAwal;

    // Cek apakah objek ini termasuk target simulasi (if-else)
    const kenaSimulasi = targetKategori === "Semua" || item.kategori === targetKategori;
    let debitBaru = item.debitLiterPerMenit;
    let durasiBaru = item.durasiMenit;

    if (kenaSimulasi) {
      debitBaru = item.debitLiterPerMenit * (1 - reduksiDebitPct / 100);
      if (kurangiDurasi > 0 && item.durasiMenit > 0) {
        const hasilKurang = item.durasiMenit - kurangiDurasi;
        if (hasilKurang < 0.1) {
          durasiBaru = 0.1;
          adaDurasiTerbatas = true;
        } else {
          durasiBaru = hasilKurang;
        }
      }
    }

    const volSimulasi =
      safeNonNegative(debitBaru) *
      safeNonNegative(durasiBaru) *
      safeNonNegative(item.frekuensiHarian) *
      safeNonNegative(item.jumlahPengguna);

    totalHarianSimulasi += volSimulasi;

    // Deteksi 1 fasilitas terboros dengan percabangan if
    if (volAwal > volumeTerboros) {
      volumeTerboros = volAwal;
      fasilitasTerboros = item;
    }

    rincianFasilitas.push({
      ...item,
      volumeAwal: volAwal,
      volumeSimulasi: volSimulasi
    });
  }

  const bulananAwalM3 = konversiKeMeterKubikBulan(totalHarianAwal);
  const bulananSimM3 = konversiKeMeterKubikBulan(totalHarianSimulasi);
  const hematBulananM3 = Math.max(0, bulananAwalM3 - bulananSimM3);
  const hematPersen = bulananAwalM3 > 0 ? (hematBulananM3 / bulananAwalM3) * 100 : 0;

  const biayaAwal = bulananAwalM3 * tarifPerM3;
  const biayaSim = bulananSimM3 * tarifPerM3;
  const hematBiaya = Math.max(0, biayaAwal - biayaSim);

  const isiUlangTandon = totalHarianAwal / kapasitasTandon;
  const isiUlangTandonSim = totalHarianSimulasi / kapasitasTandon;

  return {
    rincianFasilitas,
    totalHarianAwal,
    totalHarianSimulasi,
    bulananAwalM3,
    bulananSimM3,
    hematBulananM3,
    hematPersen,
    konstantaC,
    tarifPerM3,
    biayaAwal,
    biayaSim,
    hematBiaya,
    isiUlangTandon,
    isiUlangTandonSim,
    kapasitasTandon,
    fasilitasTerboros,
    volumeTerboros,
    adaDurasiTerbatas
  };
}

/* ==========================================================================
   Pembaruan Antarmuka (KPI, Analisis, Simulasi, Tabel, & Grafik)
   ========================================================================== */

function formatPersamaanLinear(m, c) {
  const mStr = formatNumber(m, 0);
  const cStr = formatNumber(c, 0);
  return c > 0 ? `f(x) = ${mStr}x + ${cStr}` : `f(x) = ${mStr}x + 0`;
}

let isInitialLoad = true;
let chartAnimFrameId = null;
let lastBarHitboxes = [];
let lastLinearState = null;

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function animateKpiNumber(element, targetVal, formatter, duration = 650) {
  if (!element) return;
  if (typeof requestAnimationFrame !== "function" || prefersReducedMotion()) {
    element.textContent = formatter(targetVal);
    return;
  }

  const startTime = performance.now();
  const startVal = 0;

  function step(now) {
    const elapsed = now - startTime;
    const t = Math.min(1, elapsed / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    const current = startVal + (targetVal - startVal) * eased;
    element.textContent = formatter(current);
    if (t < 1) {
      requestAnimationFrame(step);
    } else {
      element.textContent = formatter(targetVal);
    }
  }
  requestAnimationFrame(step);
}

function renderDashboard() {
  const hasil = prosesAnalisisLengkap();

  // 1. Update label kontrol simulasi
  el.simDebitValue.textContent = `${safeNonNegative(el.simDebitRange.value)}%`;
  el.simDurationValue.textContent = `${safeNonNegative(el.simDurationRange.value).toFixed(1)} menit`;
  el.durationClampHint.hidden = !hasil.adaDurasiTerbatas;

  // 2. Kartu KPI (dengan animasi count-up saat muat awal)
  if (isInitialLoad) {
    animateKpiNumber(el.kpiDailyTotal, hasil.totalHarianAwal, (v) => `${formatNumber(v, 0)} L/hari`);
    animateKpiNumber(el.kpiMonthlyTotal, hasil.bulananAwalM3, (v) => `${formatNumber(v, 2)} m³/bln`);
    animateKpiNumber(el.kpiCostTotal, hasil.biayaAwal, (v) => `${formatRupiah(v)}/bln`);
  } else {
    el.kpiDailyTotal.textContent = `${formatNumber(hasil.totalHarianAwal, 0)} L/hari`;
    el.kpiMonthlyTotal.textContent = `${formatNumber(hasil.bulananAwalM3, 2)} m³/bln`;
    el.kpiCostTotal.textContent = `${formatRupiah(hasil.biayaAwal)}/bln`;
  }

  if (el.kpiDailySim) el.kpiDailySim.textContent = `Simulasi: ${formatNumber(hasil.totalHarianSimulasi, 0)} L/hari`;
  if (el.kpiMonthlySim) el.kpiMonthlySim.textContent = `Simulasi: ${formatNumber(hasil.bulananSimM3, 2)} m³/bln`;

  el.kpiLinearEq.textContent = formatPersamaanLinear(hasil.totalHarianAwal, hasil.konstantaC);
  if (el.kpiLinearGrad) el.kpiLinearGrad.textContent = `Gradien m = ${formatNumber(hasil.totalHarianAwal, 0)} L/hari`;
  if (el.kpiTankInfo) el.kpiTankInfo.textContent = `Isi ulang tandon (${formatNumber(hasil.kapasitasTandon)} L): ${formatNumber(hasil.isiUlangTandon, 1)}×/hari`;

  // 3. Analisis Status Sekolah & Makna Gradien
  const statusSekolah = evaluasiStatusSekolah(hasil.totalHarianAwal, dataFasilitasAir.length);
  el.schoolStatusBadge.textContent = statusSekolah.label;
  el.schoolStatusBadge.className = `status-pill ${statusSekolah.cssClass}`;
  el.schoolStatusMessage.textContent = statusSekolah.pesan;

  el.gradientMeaningText.textContent =
    `Nilai gradien m = ${formatNumber(hasil.totalHarianAwal, 0)} berarti setiap bertambah 1 hari efektif sekolah, akumulasi air bertambah ${formatNumber(hasil.totalHarianAwal, 0)} Liter. Semakin kecil gradien (garis lebih landai pada grafik), semakin efisien penggunaan air sekolah.`;

  // 4. Deteksi 1 Fasilitas Terboros
  if (hasil.fasilitasTerboros && hasil.totalHarianAwal > 0) {
    const porsiTerboros = (hasil.volumeTerboros / hasil.totalHarianAwal) * 100;
    el.wastefulShareBadge.textContent = `${formatNumber(porsiTerboros, 1)}% dari total`;
    el.wastefulFacilityName.textContent = hasil.fasilitasTerboros.namaFasilitas;
    el.wastefulFacilityMeta.textContent =
      `Kategori: ${hasil.fasilitasTerboros.kategori} • Konsumsi: ${formatNumber(hasil.volumeTerboros, 0)} L/hari (${formatNumber(konversiKeMeterKubikBulan(hasil.volumeTerboros), 2)} m³/bulan)`;
    el.wastefulRecommendation.textContent = buatRekomendasiKategori(
      hasil.fasilitasTerboros.kategori,
      hasil.fasilitasTerboros.namaFasilitas
    );
  } else {
    el.wastefulShareBadge.textContent = "0%";
    el.wastefulFacilityName.textContent = "Belum ada fasilitas terdeteksi";
    el.wastefulFacilityMeta.textContent = "Tambahkan data fasilitas air untuk memulai analisis.";
    el.wastefulRecommendation.textContent = "-";
  }

  // 5. Ringkasan Simulasi What-If
  el.simInitMonth.textContent = `${formatNumber(hasil.bulananAwalM3, 2)} m³`;
  el.simNewMonth.textContent = `${formatNumber(hasil.bulananSimM3, 2)} m³`;
  if (el.simInitCost) el.simInitCost.textContent = formatRupiah(hasil.biayaAwal);
  if (el.simNewCost) el.simNewCost.textContent = formatRupiah(hasil.biayaSim);
  el.simSavingsPct.textContent = `${formatNumber(hasil.hematPersen, 1)}% (${formatNumber(hasil.hematBulananM3, 2)} m³)`;
  el.simSavingsCost.textContent = formatRupiah(hasil.hematBiaya);
  if (el.simTankCompare) {
    el.simTankCompare.textContent = `Isi ulang tandon (${formatNumber(hasil.kapasitasTandon)} L): ${formatNumber(hasil.isiUlangTandon, 1)}×/hari → ${formatNumber(hasil.isiUlangTandonSim, 1)}×/hari`;
  }

  const isOutputValid =
    Number.isFinite(hasil.bulananAwalM3) &&
    Number.isFinite(hasil.bulananSimM3) &&
    hasil.bulananSimM3 >= 0;
  el.simValidStatus.textContent = isOutputValid ? "Status Output: Valid (Bebas NaN/Negatif)" : "Status Output: Perlu Cek Input";

  // 5b. Panel Konversi Biaya Tagihan (PDAM & Finansial)
  if (el.billDailyVol) el.billDailyVol.textContent = `${formatNumber(hasil.totalHarianAwal, 1)} L/hari`;
  if (el.billMonthlyVol) el.billMonthlyVol.textContent = `${formatNumber(hasil.bulananAwalM3, 2)} m³`;
  if (el.billMonthlyCost) el.billMonthlyCost.textContent = formatRupiah(hasil.biayaAwal);
  if (el.billYearlyCost) el.billYearlyCost.textContent = formatRupiah(hasil.biayaAwal * 12);

  // 6. Render Tabel & Grafik
  renderTable(hasil);
  renderCharts(hasil, isInitialLoad);
  isInitialLoad = false;
}

function renderTable(hasil) {
  const keyword = el.searchInput.value.trim().toLowerCase();
  const filterCat = el.filterCategory.value;

  // Filter Array of Objects menggunakan looping/filter
  const filteredRows = hasil.rincianFasilitas.filter((item) => {
    const matchName = item.namaFasilitas.toLowerCase().includes(keyword);
    const matchCat = filterCat === "Semua" || item.kategori === filterCat;
    return matchName && matchCat;
  });

  if (filteredRows.length === 0) {
    el.facilityTableBody.innerHTML = `
      <tr>
        <td colspan="12" class="empty-cell">
          Tidak ada data fasilitas yang sesuai filter. Klik <strong>+ Tambah Fasilitas</strong> atau ubah filter pencarian.
        </td>
      </tr>
    `;
    el.facilityTableFoot.innerHTML = "";
    return;
  }

  let rowsHtml = "";
  let totalFilteredVol = 0;

  for (let i = 0; i < filteredRows.length; i++) {
    const item = filteredRows[i];
    totalFilteredVol += item.volumeAwal;
    const porsi = hasil.totalHarianAwal > 0 ? (item.volumeAwal / hasil.totalHarianAwal) * 100 : 0;
    const biayaFasilitas = konversiKeMeterKubikBulan(item.volumeAwal) * hasil.tarifPerM3;
    const status = evaluasiStatusFasilitas(item.volumeAwal, hasil.totalHarianAwal, item.debitLiterPerMenit);

    rowsHtml += `
      <tr>
        <td>${i + 1}</td>
        <td><strong>${escapeHtml(item.namaFasilitas)}</strong></td>
        <td><span class="cat-badge">${escapeHtml(item.kategori)}</span></td>
        <td class="num">${formatNumber(item.debitLiterPerMenit, 2)}</td>
        <td class="num">${formatNumber(item.durasiMenit, 1)}</td>
        <td class="num">${formatNumber(item.frekuensiHarian, 0)}</td>
        <td class="num">${formatNumber(item.jumlahPengguna, 0)}</td>
        <td class="num"><strong>${formatNumber(item.volumeAwal, 0)}</strong></td>
        <td class="num">${formatNumber(porsi, 1)}%</td>
        <td class="num">${formatRupiah(biayaFasilitas)}</td>
        <td><span class="status-pill ${status.cssClass}">${status.label}</span></td>
        <td>
          <div class="row-actions">
            <button type="button" class="btn btn-outline btn-sm" data-action="edit" data-id="${item.id}">Edit</button>
            <button type="button" class="btn btn-danger-soft btn-sm" data-action="delete" data-id="${item.id}">Hapus</button>
          </div>
        </td>
      </tr>
    `;
  }

  el.facilityTableBody.innerHTML = rowsHtml;

  const isFiltered = keyword !== "" || filterCat !== "Semua";
  const totalFilteredCost = konversiKeMeterKubikBulan(totalFilteredVol) * hasil.tarifPerM3;
  el.facilityTableFoot.innerHTML = `
    <tr>
      <td colspan="7">${isFiltered ? "Total Konsumsi Harian (Hasil Filter)" : "Total Konsumsi Air Sekolah per Hari (V_total)"}</td>
      <td class="num">${formatNumber(totalFilteredVol, 0)} L/hari</td>
      <td class="num">${hasil.totalHarianAwal > 0 ? formatNumber((totalFilteredVol / hasil.totalHarianAwal) * 100, 1) : "0.0"}%</td>
      <td class="num">${formatRupiah(totalFilteredCost)}/bln</td>
      <td colspan="2">${formatNumber(konversiKeMeterKubikBulan(totalFilteredVol), 2)} m³/bln</td>
    </tr>
  `;
}

/* ==========================================================================
   Grafik Offline HTML5 Canvas (Tanpa Library Eksternal)
   ========================================================================== */

function setupHiDpiCanvas(canvas, logicalWidth, logicalHeight) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = logicalWidth * dpr;
  canvas.height = logicalHeight * dpr;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

function renderCharts(hasil, animate = false) {
  el.legendBaseEq.textContent = `Baseline: ${formatPersamaanLinear(hasil.totalHarianAwal, hasil.konstantaC)}`;
  el.legendSimEq.textContent = `Simulasi: ${formatPersamaanLinear(hasil.totalHarianSimulasi, hasil.konstantaC)}`;

  if (chartAnimFrameId && typeof cancelAnimationFrame === "function") {
    cancelAnimationFrame(chartAnimFrameId);
    chartAnimFrameId = null;
  }

  const drawFrame = (progress) => {
    if (activeChartTab === "bar") {
      drawFacilityBarChart(hasil, progress);
    } else {
      drawLinearModelChart(hasil, progress);
    }
  };

  if (!animate || typeof requestAnimationFrame !== "function" || prefersReducedMotion()) {
    drawFrame(1);
    return;
  }

  const startTime = performance.now();
  const duration = 550;

  function step(now) {
    const t = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    drawFrame(eased);
    if (t < 1) {
      chartAnimFrameId = requestAnimationFrame(step);
    } else {
      chartAnimFrameId = null;
    }
  }
  chartAnimFrameId = requestAnimationFrame(step);
}

function drawEmptyCanvasMessage(ctx, w, h, message) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#5C7B8A";
  ctx.font = '600 14px "Inter", "Nunito Sans", system-ui, sans-serif';
  ctx.textAlign = "center";
  ctx.fillText(message, w / 2, h / 2);
}

function drawRoundedTopBar(ctx, x, y, width, height, radius) {
  if (height <= 0) return;
  const r = Math.min(radius, width / 2, height);
  ctx.beginPath();
  ctx.moveTo(x, y + height);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height);
  ctx.closePath();
  ctx.fill();
}

function createVerticalGradient(ctx, topY, bottomY, topColor, bottomColor) {
  if (typeof ctx.createLinearGradient !== "function") return topColor;
  const grad = ctx.createLinearGradient(0, topY, 0, bottomY);
  grad.addColorStop(0, topColor);
  grad.addColorStop(1, bottomColor);
  return grad;
}

function drawFacilityBarChart(hasil, progress = 1) {
  const w = 1120;
  const h = 360;
  const ctx = setupHiDpiCanvas(el.facilityBarChart, w, h);
  const fontFamily = '"Plus Jakarta Sans", "Inter", system-ui, sans-serif';

  if (hasil.rincianFasilitas.length === 0) {
    drawEmptyCanvasMessage(ctx, w, h, "Tambahkan minimal 1 fasilitas untuk melihat grafik perbandingan.");
    return;
  }

  ctx.clearRect(0, 0, w, h);
  const pad = { top: 36, right: 32, bottom: 72, left: 82 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  let maxVal = 100;
  for (const item of hasil.rincianFasilitas) {
    if (item.volumeAwal > maxVal) maxVal = item.volumeAwal;
    if (item.volumeSimulasi > maxVal) maxVal = item.volumeSimulasi;
  }
  const yMax = Math.ceil(maxVal * 1.18);

  // Grid & label sumbu Y
  const steps = 4;
  ctx.font = `600 12px ${fontFamily}`;
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (let i = 0; i <= steps; i++) {
    const val = (yMax / steps) * i;
    const y = pad.top + plotH - (val / yMax) * plotH;
    ctx.strokeStyle = i === 0 ? "#DCE8F0" : "#F1F8FC";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(w - pad.right, y);
    ctx.stroke();

    ctx.fillStyle = "#71889A";
    ctx.fillText(formatNumber(val, 0), pad.left - 12, y);
  }

  // Satuan sumbu Y
  ctx.save();
  ctx.fillStyle = "#71889A";
  ctx.font = `600 11px ${fontFamily}`;
  ctx.textAlign = "left";
  ctx.fillText("L/hari", 8, pad.top - 16);
  ctx.restore();

  // Pasangan batang per fasilitas
  const count = hasil.rincianFasilitas.length;
  const groupW = plotW / count;
  const barW = Math.min(44, Math.max(16, (groupW - 32) / 2));
  lastBarHitboxes = [];

  for (let i = 0; i < count; i++) {
    const item = hasil.rincianFasilitas[i];
    const centerX = pad.left + i * groupW + groupW / 2;

    const hBase = (item.volumeAwal / yMax) * plotH * progress;
    const hSim = (item.volumeSimulasi / yMax) * plotH * progress;

    // Batang awal (Deep Blue #003F70)
    ctx.fillStyle = "#003F70";
    drawRoundedTopBar(ctx, centerX - barW - 4, pad.top + plotH - hBase, barW, hBase, 5);

    // Batang simulasi (Medium Blue #1676B9)
    ctx.fillStyle = "#1676B9";
    drawRoundedTopBar(ctx, centerX + 4, pad.top + plotH - hSim, barW, hSim, 5);

    lastBarHitboxes.push({
      x1: centerX - barW - 10,
      x2: centerX + barW + 10,
      yTop: Math.min(pad.top + plotH - hBase, pad.top + plotH - hSim),
      centerX,
      item
    });

    // Nilai di atas batang awal
    ctx.fillStyle = "#153B56";
    ctx.font = `600 11px ${fontFamily}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText(formatNumber(item.volumeAwal * progress, 0), centerX - barW / 2 - 4, pad.top + plotH - hBase - 6);

    // Nilai di atas batang simulasi jika berbeda
    if (Math.abs(item.volumeAwal - item.volumeSimulasi) >= 1) {
      ctx.fillStyle = "#005A9C";
      ctx.fillText(formatNumber(item.volumeSimulasi * progress, 0), centerX + barW / 2 + 4, pad.top + plotH - hSim - 6);
    }

    // Label sumbu X
    ctx.fillStyle = "#153B56";
    ctx.font = `600 12px ${fontFamily}`;
    ctx.textBaseline = "top";
    const maxChars = count <= 5 ? 24 : 16;
    const shortName =
      item.namaFasilitas.length > maxChars ? item.namaFasilitas.slice(0, maxChars - 1) + "…" : item.namaFasilitas;
    ctx.fillText(shortName, centerX, pad.top + plotH + 14);

    ctx.fillStyle = "#71889A";
    ctx.font = `500 11px ${fontFamily}`;
    ctx.fillText(item.kategori, centerX, pad.top + plotH + 34);
  }
}

function drawLinearModelChart(hasil, progress = 1) {
  const w = 1120;
  const h = 360;
  const ctx = setupHiDpiCanvas(el.linearModelChart, w, h);
  const fontFamily = '"Plus Jakarta Sans", "Inter", system-ui, sans-serif';

  if (hasil.rincianFasilitas.length === 0 && hasil.konstantaC === 0) {
    drawEmptyCanvasMessage(ctx, w, h, "Tambahkan fasilitas air untuk memplot garis fungsi linear f(x) = mx + c.");
    return;
  }

  ctx.clearRect(0, 0, w, h);
  const pad = { top: 36, right: 48, bottom: 58, left: 88 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const maxDay = HARI_EFEKTIF_BULAN;
  const endBase = hasil.totalHarianAwal * maxDay + hasil.konstantaC;
  const endSim = hasil.totalHarianSimulasi * maxDay + hasil.konstantaC;
  const yMax = Math.max(1000, Math.ceil(Math.max(endBase, endSim) * 1.18));

  const xToPx = (day) => pad.left + (day / maxDay) * plotW;
  const yToPx = (val) => pad.top + plotH - (val / yMax) * plotH;

  // Grid Y
  ctx.font = `600 12px ${fontFamily}`;
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (let i = 0; i <= 4; i++) {
    const val = (yMax / 4) * i;
    const y = yToPx(val);
    ctx.strokeStyle = i === 0 ? "#DCE8F0" : "#F1F8FC";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(w - pad.right, y);
    ctx.stroke();

    ctx.fillStyle = "#71889A";
    ctx.fillText(`${formatNumber(val / 1000, 1)} m³`, pad.left - 12, y);
  }

  // Sumbu X (hari ke-0 sampai 22)
  const xTicks = [0, 5, 11, 16, 22];
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  for (const day of xTicks) {
    const x = xToPx(day);
    ctx.fillStyle = "#71889A";
    ctx.fillText(`Hari ${day}`, x, pad.top + plotH + 14);
  }

  const curDay = maxDay * progress;
  const curBase = hasil.totalHarianAwal * curDay + hasil.konstantaC;
  const curSim = hasil.totalHarianSimulasi * curDay + hasil.konstantaC;

  // Garis Baseline f(x) = m_awal*x + c (Deep Blue #003F70)
  ctx.strokeStyle = "#003F70";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(xToPx(0), yToPx(hasil.konstantaC));
  ctx.lineTo(xToPx(curDay), yToPx(curBase));
  ctx.stroke();

  // Garis Simulasi f(x) = m_sim*x + c (Medium Blue #1676B9)
  ctx.strokeStyle = "#1676B9";
  ctx.lineWidth = 2.5;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.moveTo(xToPx(0), yToPx(hasil.konstantaC));
  ctx.lineTo(xToPx(curDay), yToPx(curSim));
  ctx.stroke();
  ctx.setLineDash([]);

  // Titik akhir
  drawDot(ctx, xToPx(curDay), yToPx(curBase), "#003F70");
  drawDot(ctx, xToPx(curDay), yToPx(curSim), "#1676B9");

  lastLinearState = { pad, plotW, plotH, maxDay, yMax, hasil };

  if (progress >= 0.98) {
    ctx.font = `600 12px ${fontFamily}`;
    ctx.textAlign = "right";
    ctx.fillStyle = "#003F70";
    ctx.fillText(`${formatNumber(endBase / 1000, 2)} m³`, xToPx(maxDay) - 10, yToPx(endBase) - 12);

    if (Math.abs(endBase - endSim) > yMax * 0.04) {
      ctx.fillStyle = "#1676B9";
      ctx.fillText(`${formatNumber(endSim / 1000, 2)} m³`, xToPx(maxDay) - 10, yToPx(endSim) + 16);
    }
  }
}

function drawDot(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

/* ==========================================================================
   Pengelolaan Form CRUD Fasilitas, Preset Skenario, & Log Tabel 2 LKPD
   ========================================================================== */

function openFacilityForm(editItem = null) {
  el.formError.hidden = true;
  el.facilityForm.hidden = false;

  if (editItem) {
    el.formTitle.textContent = "Edit Data Fasilitas Air";
    el.editFacilityId.value = String(editItem.id);
    el.fieldName.value = editItem.namaFasilitas;
    el.fieldCategory.value = editItem.kategori;
    el.fieldDebit.value = editItem.debitLiterPerMenit;
    el.fieldDuration.value = editItem.durasiMenit;
    el.fieldFrequency.value = editItem.frekuensiHarian;
    el.fieldUsers.value = editItem.jumlahPengguna;
  } else {
    el.formTitle.textContent = "Tambah Titik Fasilitas Air";
    el.editFacilityId.value = "";
    el.facilityForm.reset();
    el.helperVolume.value = "1";
  }

  el.fieldName.focus();
}

function closeFacilityForm() {
  el.facilityForm.hidden = true;
  el.formError.hidden = true;
  el.editFacilityId.value = "";
}

function showFormError(msg) {
  el.formError.textContent = msg;
  el.formError.hidden = false;
}

function handleFacilitySubmit(event) {
  event.preventDefault();

  const nama = el.fieldName.value.trim();
  const kategori = el.fieldCategory.value;
  const debit = Number(el.fieldDebit.value);
  const durasi = Number(el.fieldDuration.value);
  const frekuensi = Number(el.fieldFrequency.value);
  const pengguna = Number(el.fieldUsers.value);

  if (!nama) {
    showFormError("Nama fasilitas & lokasi wajib diisi.");
    return;
  }
  if (!Number.isFinite(debit) || debit <= 0) {
    showFormError("Debit air (Q) harus berupa angka lebih besar dari 0.");
    return;
  }
  if (!Number.isFinite(durasi) || durasi <= 0) {
    showFormError("Durasi pemakaian (t) harus berupa angka lebih besar dari 0.");
    return;
  }
  if (!Number.isFinite(frekuensi) || frekuensi <= 0) {
    showFormError("Frekuensi harian (f) minimal bernilai 1.");
    return;
  }
  if (!Number.isFinite(pengguna) || pengguna <= 0) {
    showFormError("Jumlah pengguna (n) minimal bernilai 1.");
    return;
  }

  const editId = el.editFacilityId.value ? Number(el.editFacilityId.value) : null;

  if (editId !== null) {
    for (let i = 0; i < dataFasilitasAir.length; i++) {
      if (dataFasilitasAir[i].id === editId) {
        dataFasilitasAir[i] = {
          id: editId,
          namaFasilitas: nama,
          kategori,
          debitLiterPerMenit: debit,
          durasiMenit: durasi,
          frekuensiHarian: frekuensi,
          jumlahPengguna: pengguna
        };
        break;
      }
    }
  } else {
    let maxId = 0;
    for (const item of dataFasilitasAir) {
      if (item.id > maxId) maxId = item.id;
    }
    dataFasilitasAir.push({
      id: maxId + 1,
      namaFasilitas: nama,
      kategori,
      debitLiterPerMenit: debit,
      durasiMenit: durasi,
      frekuensiHarian: frekuensi,
      jumlahPengguna: pengguna
    });
  }

  saveStoredData();
  closeFacilityForm();
  renderDashboard();
}

function handleCalculateFieldDebit() {
  const volume = Number(el.helperVolume.value);
  const seconds = Number(el.helperSeconds.value);

  if (!Number.isFinite(volume) || volume <= 0 || !Number.isFinite(seconds) || seconds <= 0) {
    showFormError("Isi Volume Wadah (L) dan Waktu Pengisian (detik) dengan angka positif (> 0).");
    return;
  }

  el.formError.hidden = true;
  const debit = (volume / seconds) * 60;
  el.fieldDebit.value = debit.toFixed(2);
}

function applyPresetScenario(presetKey, clickedButton) {
  document.querySelectorAll(".btn-chip").forEach((btn) => btn.classList.remove("active"));
  if (clickedButton) clickedButton.classList.add("active");

  if (presetKey === "s1") {
    el.simTargetCategory.value = "Wudu";
    el.simDebitRange.value = "25";
    el.simDurationRange.value = "0";
    activePresetLabel = "Skenario 1: Pembatasan bukaan keran wudu";
  } else if (presetKey === "s2") {
    el.simTargetCategory.value = "Semua";
    el.simDebitRange.value = "0";
    el.simDurationRange.value = "1";
    activePresetLabel = "Skenario 2: Pengurangan durasi pemakaian rata-rata";
  } else if (presetKey === "s3") {
    el.simTargetCategory.value = "Semua";
    el.simDebitRange.value = "20";
    el.simDurationRange.value = "0.5";
    activePresetLabel = "Skenario 3: Kombinasi penghematan kelompok";
  }

  renderDashboard();
}

function resetSimulationControls() {
  document.querySelectorAll(".btn-chip").forEach((btn) => btn.classList.remove("active"));
  el.simTargetCategory.value = "Semua";
  el.simDebitRange.value = "0";
  el.simDurationRange.value = "0";
  el.inputConstC.value = "0";
  activePresetLabel = "Skenario Kustom";
  renderDashboard();
}

function recordCurrentScenarioLog() {
  const hasil = prosesAnalisisLengkap();
  const target = el.simTargetCategory.value;
  const redDebit = safeNonNegative(el.simDebitRange.value);
  const redDurasi = safeNonNegative(el.simDurationRange.value);

  const perubahanParts = [];
  if (redDebit > 0) perubahanParts.push(`Debit ${target} -${redDebit}%`);
  if (redDurasi > 0) perubahanParts.push(`Durasi ${target} -${redDurasi.toFixed(1)} menit`);
  if (perubahanParts.length === 0) perubahanParts.push("Tidak ada perubahan (Baseline)");

  const statusText =
    Number.isFinite(hasil.bulananSimM3) && hasil.bulananSimM3 >= 0 ? "Valid" : "Error";

  scenarioLogs.push({
    skenario: activePresetLabel,
    parameter: perubahanParts.join(", "),
    awalM3: hasil.bulananAwalM3,
    baruM3: hasil.bulananSimM3,
    hematPct: hasil.hematPersen,
    hematBiaya: hasil.hematBiaya,
    status: statusText
  });

  renderScenarioLogs();
}

function renderScenarioLogs() {
  if (scenarioLogs.length === 0) {
    el.scenarioLogBody.innerHTML = `
      <tr>
        <td colspan="8" class="empty-cell">
          <div class="empty-state">
            <svg viewBox="0 0 40 40" fill="none" width="36" height="36" aria-hidden="true">
              <path d="M20 7C20 7 12.5 15.6 12.5 21.5C12.5 25.64 15.86 29 20 29C24.14 29 27.5 25.64 27.5 21.5C27.5 15.6 20 7 20 7Z" stroke="#1676B9" stroke-width="1.6" stroke-linejoin="round" />
            </svg>
            <p>Belum ada skenario yang dicatat. Pilih skenario pada panel Simulasi What-If lalu klik <strong>+ Catat ke Tabel Uji</strong>.</p>
          </div>
        </td>
      </tr>
    `;
    return;
  }

  let html = "";
  for (let i = 0; i < scenarioLogs.length; i++) {
    const row = scenarioLogs[i];
    const pillClass = row.status === "Valid" ? "status-aman" : "status-boros";
    html += `
      <tr>
        <td>${i + 1}</td>
        <td><strong>${escapeHtml(row.skenario)}</strong></td>
        <td>${escapeHtml(row.parameter)}</td>
        <td class="num">${formatNumber(row.awalM3, 2)}</td>
        <td class="num">${formatNumber(row.baruM3, 2)}</td>
        <td class="num"><strong>${formatNumber(row.hematPct, 1)}%</strong></td>
        <td class="num">${formatRupiah(row.hematBiaya)}</td>
        <td><span class="status-pill ${pillClass}">${row.status}</span></td>
      </tr>
    `;
  }
  el.scenarioLogBody.innerHTML = html;
}

/* ==========================================================================
   Event Listeners
   ========================================================================== */

function bindEvents() {
  // Kontrol simulasi real-time
  const markCustomAndRender = () => {
    document.querySelectorAll(".btn-chip").forEach((btn) => btn.classList.remove("active"));
    activePresetLabel = "Skenario Kustom";
    renderDashboard();
  };

  el.simTargetCategory.addEventListener("change", markCustomAndRender);
  el.simDebitRange.addEventListener("input", markCustomAndRender);
  el.simDurationRange.addEventListener("input", markCustomAndRender);
  el.inputConstC.addEventListener("input", renderDashboard);
  el.inputTariff.addEventListener("input", () => {
    if (el.billTariffInput) el.billTariffInput.value = el.inputTariff.value;
    renderDashboard();
  });
  if (el.billTariffInput) {
    el.billTariffInput.addEventListener("input", () => {
      el.inputTariff.value = el.billTariffInput.value;
      renderDashboard();
    });
  }
  el.inputTankCap.addEventListener("input", renderDashboard);

  el.btnResetSim.addEventListener("click", resetSimulationControls);
  el.btnRecordScenario.addEventListener("click", recordCurrentScenarioLog);

  document.querySelectorAll(".btn-chip").forEach((btn) => {
    btn.addEventListener("click", () => applyPresetScenario(btn.dataset.preset, btn));
  });

  // Tab grafik
  document.querySelectorAll(".tab-pill").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".tab-pill").forEach((t) => {
        t.classList.remove("active");
        t.setAttribute("aria-selected", "false");
      });
      tab.classList.add("active");
      tab.setAttribute("aria-selected", "true");
      activeChartTab = tab.dataset.chartTab;

      const showBar = activeChartTab === "bar";
      el.barChartWrapper.hidden = !showBar;
      el.linearChartWrapper.hidden = showBar;
      el.chartCaption.textContent = showBar
        ? "Menampilkan perbandingan volume air harian (V = Q × t × f × n) pada setiap fasilitas sekolah."
        : "Menampilkan grafik fungsi linear f(x) = mx + c selama 22 hari efektif. Kemiringan garis menunjukkan besar gradien konsumsi harian (m).";

      renderCharts(prosesAnalisisLengkap(), true);
    });
  });

  // Tooltip interaktif pada grafik Canvas
  if (el.facilityBarChart && el.barChartTooltip) {
    el.facilityBarChart.addEventListener("mousemove", (event) => {
      if (!lastBarHitboxes.length) return;
      const rect = el.facilityBarChart.getBoundingClientRect();
      const scaleX = 1120 / rect.width;
      const mx = (event.clientX - rect.left) * scaleX;
      const hit = lastBarHitboxes.find((b) => mx >= b.x1 && mx <= b.x2);
      if (!hit) {
        el.barChartTooltip.hidden = true;
        return;
      }
      const { item, centerX, yTop } = hit;
      const leftPct = (centerX / 1120) * 100;
      const topPx = Math.max(18, (yTop / 360) * rect.height);
      el.barChartTooltip.innerHTML =
        `<strong>${escapeHtml(item.namaFasilitas)}</strong><br/>` +
        `Awal: ${formatNumber(item.volumeAwal, 0)} L/hari<br/>` +
        `Simulasi: ${formatNumber(item.volumeSimulasi, 0)} L/hari`;
      el.barChartTooltip.style.left = `${leftPct.toFixed(1)}%`;
      el.barChartTooltip.style.top = `${topPx.toFixed(0)}px`;
      el.barChartTooltip.hidden = false;
    });
    el.facilityBarChart.addEventListener("mouseleave", () => {
      el.barChartTooltip.hidden = true;
    });
  }

  if (el.linearModelChart && el.linearChartTooltip) {
    el.linearModelChart.addEventListener("mousemove", (event) => {
      if (!lastLinearState) return;
      const { pad, plotW, maxDay, hasil } = lastLinearState;
      const rect = el.linearModelChart.getBoundingClientRect();
      const mx = ((event.clientX - rect.left) / rect.width) * 1120;
      if (mx < pad.left || mx > pad.left + plotW) {
        el.linearChartTooltip.hidden = true;
        return;
      }
      const day = Math.round(((mx - pad.left) / plotW) * maxDay);
      const baseM3 = (hasil.totalHarianAwal * day + hasil.konstantaC) / 1000;
      const simM3 = (hasil.totalHarianSimulasi * day + hasil.konstantaC) / 1000;
      const leftPct = ((pad.left + (day / maxDay) * plotW) / 1120) * 100;
      el.linearChartTooltip.innerHTML =
        `<strong>Hari ke-${day}</strong><br/>` +
        `Baseline: ${formatNumber(baseM3, 2)} m³<br/>` +
        `Simulasi: ${formatNumber(simM3, 2)} m³`;
      el.linearChartTooltip.style.left = `${leftPct.toFixed(1)}%`;
      el.linearChartTooltip.style.top = `48px`;
      el.linearChartTooltip.hidden = false;
    });
    el.linearModelChart.addEventListener("mouseleave", () => {
      el.linearChartTooltip.hidden = true;
    });
  }

  // Ripple coordinate tracking pada tombol
  document.addEventListener("pointerdown", (event) => {
    const btn = event.target.closest(".btn");
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    btn.style.setProperty("--ripple-x", `${x.toFixed(1)}%`);
    btn.style.setProperty("--ripple-y", `${y.toFixed(1)}%`);
  });

  // Pencarian & filter tabel
  el.searchInput.addEventListener("input", () => renderTable(prosesAnalisisLengkap()));
  el.filterCategory.addEventListener("change", () => renderTable(prosesAnalisisLengkap()));

  // Tombol form & reset data awal
  el.btnToggleForm.addEventListener("click", () => {
    if (el.facilityForm.hidden) {
      openFacilityForm(null);
    } else {
      closeFacilityForm();
    }
  });
  el.btnCancelForm.addEventListener("click", closeFacilityForm);
  el.btnCalcDebit.addEventListener("click", handleCalculateFieldDebit);
  el.facilityForm.addEventListener("submit", handleFacilitySubmit);

  el.btnResetDefaultData.addEventListener("click", () => {
    dataFasilitasAir = structuredCloneCompat(DATA_AWAL_FASILITAS);
    saveStoredData();
    closeFacilityForm();
    renderDashboard();
  });

  // Aksi Edit & Hapus per baris (Event Delegation)
  el.facilityTableBody.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-action]");
    if (!btn) return;

    const id = Number(btn.dataset.id);
    const action = btn.dataset.action;

    if (action === "edit") {
      const targetItem = dataFasilitasAir.find((item) => item.id === id);
      if (targetItem) openFacilityForm(targetItem);
    } else if (action === "delete") {
      dataFasilitasAir = dataFasilitasAir.filter((item) => item.id !== id);
      saveStoredData();
      renderDashboard();
    }
  });

  el.btnClearLog.addEventListener("click", () => {
    scenarioLogs = [];
    renderScenarioLogs();
  });

  // Modal panduan
  el.btnGuideModal.addEventListener("click", () => {
    el.guideModal.hidden = false;
  });
  el.btnCloseGuide.addEventListener("click", () => {
    el.guideModal.hidden = true;
  });
  el.guideModal.addEventListener("click", (event) => {
    if (event.target === el.guideModal) {
      el.guideModal.hidden = true;
    }
  });
}

// Inisialisasi aplikasi saat DOM siap
document.addEventListener("DOMContentLoaded", () => {
  bindEvents();
  renderDashboard();
});
