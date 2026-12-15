export type CategoryKey = "TWK" | "TIU" | "TKP";
export type OptionKey = "A" | "B" | "C" | "D" | "E";

export const OPTION_KEYS: OptionKey[] = ["A", "B", "C", "D", "E"];

export const SKD_RULES = {
  REGULATION: "KepmenPANRB Nomor 674 Tahun 2026",
  STANDARD: {
    TOTAL_QUESTIONS: 110,
    DURATION_SECONDS: 6000, // 100 menit
    QUOTA: { TWK: 30, TIU: 35, TKP: 45 },
    PASSING_GRADE: { TWK: 65, TIU: 80, TKP: 166 },
    MAX_SCORE: { TWK: 150, TIU: 175, TKP: 225, TOTAL: 550 },
  },
  SPRINT_DUET: {
    TOTAL_QUESTIONS: 55,
    DURATION_SECONDS: 3000, // 50 menit
    QUOTA: { TWK: 15, TIU: 18, TKP: 22 },
    // Proporsional terhadap ambang batas resmi
    PASSING_GRADE: { TWK: 35, TIU: 40, TKP: 81 },
    MAX_SCORE: { TWK: 75, TIU: 90, TKP: 110, TOTAL: 275 },
  },
} as const;

export const SUBMATERI_BY_CATEGORY: Record<CategoryKey, string[]> = {
  TWK: [
    "Nasionalisme",
    "Integritas",
    "Bela Negara",
    "Pilar Negara",
    "Bahasa Indonesia",
    "Sejarah Kebangsaan",
  ],
  TIU: [
    "Analogi",
    "Silogisme",
    "Analitis",
    "Berhitung",
    "Deret Angka",
    "Perbandingan Kuantitatif",
    "Soal Cerita",
    "Figural Analogi",
    "Figural Ketidaksamaan",
    "Figural Serial",
  ],
  TKP: [
    "Pelayanan Publik",
    "Jejaring Kerja",
    "Sosial Budaya",
    "Teknologi Informasi",
    "Profesionalisme",
    "Anti Radikalisme",
  ],
};

export const CATEGORY_META: Record<
  CategoryKey,
  { label: string; fullName: string; pg: number; max: number; count: number; color: string }
> = {
  TWK: {
    label: "TWK",
    fullName: "Tes Wawasan Kebangsaan",
    pg: 65,
    max: 150,
    count: 30,
    color: "#B91C1C",
  },
  TIU: {
    label: "TIU",
    fullName: "Tes Intelegensia Umum",
    pg: 80,
    max: 175,
    count: 35,
    color: "#1D4ED8",
  },
  TKP: {
    label: "TKP",
    fullName: "Tes Karakteristik Pribadi",
    pg: 166,
    max: 225,
    count: 45,
    color: "#0F766E",
  },
};

export const VIOLATION_META: Record<
  string,
  { label: string; description: string; isStrike: boolean }
> = {
  TAB_SWITCH: {
    label: "Pindah Tab / Aplikasi",
    description: "Peserta meninggalkan tab atau jendela ujian aktif.",
    isStrike: true,
  },
  WINDOW_BLUR: {
    label: "Kehilangan Fokus Jendela",
    description: "Jendela browser kehilangan fokus ke aplikasi lain.",
    isStrike: true,
  },
  EXIT_FULLSCREEN: {
    label: "Keluar Layar Penuh",
    description: "Peserta keluar dari mode Fullscreen CAT saat ujian berlangsung.",
    isStrike: true,
  },
  MULTI_TAB: {
    label: "Multi-Tab Terdeteksi",
    description: "Sesi ujian yang sama dibuka di lebih dari satu tab browser.",
    isStrike: true,
  },
  DEVTOOLS_SHORTCUT: {
    label: "Shortcut Developer Tools",
    description: "Upaya membuka Inspect Element / DevTools atau View Source.",
    isStrike: true,
  },
  SCREENSHOT_KEY: {
    label: "Tombol Tangkap Layar",
    description: "Tombol PrintScreen / tangkapan layar terdeteksi saat ujian.",
    isStrike: true,
  },
  COPY_ATTEMPT: {
    label: "Upaya Salin / Tempel",
    description: "Upaya menyalin, memotong, atau menempel teks soal.",
    isStrike: false,
  },
  CONTEXT_MENU: {
    label: "Klik Kanan Diblokir",
    description: "Menu konteks klik kanan diblokir di ruang ujian.",
    isStrike: false,
  },
};
