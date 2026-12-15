import Link from "next/link";
import Image from "next/image";
import {
  ShieldCheck,
  Timer,
  Swords,
  BookOpenCheck,
  ClipboardCheck,
  CheckCircle2,
  ArrowRight,
  Lock,
  EyeOff,
  Smartphone,
  BarChart3,
  Layers,
  Award,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggle } from "@/components/ThemeToggle";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [user, questionCount, packageCount, userCount] = await Promise.all([
    getCurrentUser(),
    prisma.question.count({ where: { isActive: true } }),
    prisma.tryoutPackage.count({ where: { isActive: true } }),
    prisma.user.count(),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)]">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-[#101a28]/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/">
            <BrandLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-600 dark:text-slate-300">
            <a href="#fitur" className="hover:text-navy-900 dark:hover:text-white transition-colors">
              Fitur Utama
            </a>
            <a href="#kisi-kisi" className="hover:text-navy-900 dark:hover:text-white transition-colors">
              Passing Grade 2026
            </a>
            <a href="#anti-kecurangan" className="hover:text-navy-900 dark:hover:text-white transition-colors">
              Anti-Kecurangan
            </a>
            <Link href="/tentang" className="hover:text-navy-900 dark:hover:text-white transition-colors">
              Tentang & Lisensi
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            {user ? (
              <Link
                href={user.role === "ADMIN" ? "/admin" : "/dashboard"}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-sm font-semibold transition-colors"
              >
                <span>Buka Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-sm font-semibold shadow-sm transition-colors"
                >
                  <span>Daftar Gratis</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0e1724]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-16 lg:py-20">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-crimson-600 dark:text-red-400">
                Acuan KepmenPANRB Nomor 674 Tahun 2026
              </p>

              <h1 className="text-3xl sm:text-4xl lg:text-[2.85rem] font-extrabold tracking-[-0.03em] text-navy-900 dark:text-white leading-[1.12]">
                Simulasi CAT BKN, Latihan &amp; Duet SKD CPNS Berstandar Resmi.
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                Uji kesiapan menghadapi seleksi CPNS dengan{" "}
                <strong className="font-bold text-slate-900 dark:text-white">
                  {questionCount.toLocaleString("id-ID")} soal tervalidasi
                </strong>{" "}
                dalam {packageCount} paket penuh 110 soal/100 menit, mode Duet Room anti-contek,
                pembahasan mendalam, dan sistem pengawasan integritas otomatis.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <Link
                  href={user ? "/tryout" : "/register"}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-bold text-sm sm:text-base shadow-sm transition-all"
                >
                  <ClipboardCheck className="w-5 h-5" />
                  <span>{user ? "Mulai Tryout CAT Sekarang" : "Mulai Simulasi Gratis"}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href={user ? "/duet" : "/login"}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800 text-navy-900 dark:text-slate-100 font-bold text-sm sm:text-base transition-colors"
                >
                  <Swords className="w-5 h-5 text-crimson-600 dark:text-red-400" />
                  <span>Adu Skor Duet Room</span>
                </Link>
              </div>

              {/* Compact Trust Metrics */}
              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                <div>
                  <p className="font-mono text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white tabular-nums">
                    {questionCount.toLocaleString("id-ID")}
                  </p>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                    Bank Soal Valid
                  </p>
                </div>
                <div>
                  <p className="font-mono text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white tabular-nums">
                    {packageCount}
                  </p>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                    Paket 110 Soal
                  </p>
                </div>
                <div>
                  <p className="font-mono text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white tabular-nums">
                    100<span className="text-base font-bold">m</span>
                  </p>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                    Timer Server CAT
                  </p>
                </div>
              </div>
            </div>

            {/* Hero Illustration + Live Exam Card Preview */}
            <div className="lg:col-span-6">
              <div className="surface-elevated rounded-2xl overflow-hidden">
                <div className="relative aspect-[16/10] w-full bg-navy-950">
                  <Image
                    src="/images/hero-banner.jpg"
                    alt="Ilustrasi arsitektur simulasi digital CAT BKN NusaCAT"
                    fill
                    priority
                    className="object-cover"
                  />
                </div>
                <div className="p-4 sm:p-5 bg-white dark:bg-[#121d2d] border-t border-slate-200 dark:border-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400">
                        <ShieldCheck className="w-4 h-4" />
                      </span>
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                          Zero-Leakage API &amp; Pengawas Anti-Kecurangan
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Kunci &amp; pembahasan terkunci penuh di server sampai ujian selesai
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-navy-50 dark:bg-slate-800 text-navy-900 dark:text-sky-300">
                      {userCount} Pengguna Aktif
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Main Study Modes */}
      <section id="fitur" className="mx-auto max-w-7xl w-full px-4 sm:px-6 py-14 sm:py-20">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-navy-700 dark:text-sky-400">
            Tiga Mode Persiapan Terintegrasi
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-navy-900 dark:text-white mt-2">
            Satu ekosistem lengkap dari latihan santai hingga simulasi adu skor.
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <article className="surface-card rounded-2xl p-6 flex flex-col justify-between hover:-translate-y-0.5 transition-transform">
            <div>
              <div className="h-11 w-11 rounded-xl bg-navy-900 text-white flex items-center justify-center mb-5">
                <ClipboardCheck className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-navy-900 dark:text-white">
                Tryout CAT BKN Asli
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                10 Paket terkurasi plus generator <strong>Acak Pintar 110 Soal</strong> yang
                memprioritaskan soal belum pernah dikerjakan. Timer 100 menit berbasis server,
                autosave otomatis, dan navigator 110 nomor responsif.
              </p>
            </div>
            <ul className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                Penilaian ketat di server (anti-manipulasi)
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                Analisis akurasi 22 sub-materi &amp; pembahasan
              </li>
            </ul>
          </article>

          <article className="surface-card rounded-2xl p-6 flex flex-col justify-between hover:-translate-y-0.5 transition-transform">
            <div>
              <div className="h-11 w-11 rounded-xl bg-emerald-700 text-white flex items-center justify-center mb-5">
                <BookOpenCheck className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-navy-900 dark:text-white">
                Mode Latihan &amp; Bookmark
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                Latih kelemahan spesifik berdasarkan subtes (TWK/TIU/TKP) dan 22 sub-materi.
                Langsung tampil kunci jawaban, bobot TKP 1–5 seluruh opsi A–E, dan pembahasan
                lengkap seketika setelah memilih jawaban.
              </p>
            </div>
            <ul className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                Tandai soal sulit (Bookmark) + catatan pribadi
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                Pilihan 10, 20, 30, atau 50 soal per sesi
              </li>
            </ul>
          </article>

          <article className="surface-card rounded-2xl p-6 flex flex-col justify-between hover:-translate-y-0.5 transition-transform">
            <div>
              <div className="h-11 w-11 rounded-xl bg-crimson-600 text-white flex items-center justify-center mb-5">
                <Swords className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-navy-900 dark:text-white">
                Duet / Battle Room Real-Time
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                Buat room dengan kode 6 karakter, undang 2–10 teman, lalu bertanding serentak.
                Default <strong>Soal Acak Berbeda per Peserta</strong> (tetap 30 TWK + 35 TIU +
                45 TKP) agar adil dan mustahil saling menyontek!
              </p>
            </div>
            <ul className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                Live progress bar peserta &amp; countdown serentak
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                Papan skor tie-breaker resmi PG → TKP → TIU → TWK
              </li>
            </ul>
          </article>
        </div>
      </section>

      {/* Passing Grade & Composition Table */}
      <section
        id="kisi-kisi"
        className="border-y border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0e1724] py-14 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.15em] text-crimson-600 dark:text-red-400">
                Standar Penilaian Resmi
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-navy-900 dark:text-white mt-1.5">
                Ambang Batas (Passing Grade) SKD CPNS 2026
              </h2>
            </div>
            <Link
              href="/tentang"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-navy-900 dark:text-sky-400 hover:underline"
            >
              <span>Lihat rincian 22 sub-materi</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid sm:grid-cols-3 gap-5">
            {[
              {
                code: "TWK",
                name: "Tes Wawasan Kebangsaan",
                count: "30 Soal",
                pg: 65,
                max: 150,
                rule: "Benar +5 · Salah 0 · Kosong 0",
                topics: "Nasionalisme, Integritas, Bela Negara, Pilar Negara, Bahasa Indonesia, Sejarah",
                badgeBg: "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300",
              },
              {
                code: "TIU",
                name: "Tes Intelegensia Umum",
                count: "35 Soal",
                pg: 80,
                max: 175,
                rule: "Benar +5 · Salah 0 · Kosong 0",
                topics: "Verbal (Analogi, Silogisme, Analitis), Numerik (Deret, Hitung, Cerita), Figural",
                badgeBg: "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300",
              },
              {
                code: "TKP",
                name: "Tes Karakteristik Pribadi",
                count: "45 Soal",
                pg: 166,
                max: 225,
                rule: "Skala bobot opsi 1–5 · Kosong 0",
                topics: "Pelayanan Publik, Jejaring Kerja, Sosial Budaya, TIK, Profesionalisme, Anti Radikalisme",
                badgeBg: "bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300",
              },
            ].map((item) => (
              <div key={item.code} className="surface-card rounded-2xl p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className={`px-2.5 py-1 rounded-lg text-xs font-extrabold ${item.badgeBg}`}>
                    {item.code}
                  </span>
                  <span className="font-mono text-xs font-bold text-slate-500 dark:text-slate-400">
                    {item.count}
                  </span>
                </div>
                <h3 className="text-base font-bold text-navy-900 dark:text-white mt-3">
                  {item.name}
                </h3>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="font-mono text-3xl font-extrabold text-navy-900 dark:text-white">
                    {item.pg}
                  </span>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    / {item.max} (Ambang Batas Minimal)
                  </span>
                </div>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-3">
                  {item.rule}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                  {item.topics}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-xl bg-navy-900 text-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3">
              <Award className="w-5 h-5 text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
              <p className="text-sm leading-relaxed">
                <strong>Syarat Lulus PG:</strong> Ketiga subtes wajib memenuhi ambang batas
                sekaligus (TWK ≥ 65, TIU ≥ 80, TKP ≥ 166). Total skor maksimal <strong>550</strong>{" "}
                dalam <strong>100 menit</strong>.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Anti-Cheating & Mobile UX Section */}
      <section id="anti-kecurangan" className="mx-auto max-w-7xl w-full px-4 sm:px-6 py-14 sm:py-20">
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5">
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-emerald-700 dark:text-emerald-400">
              Integritas &amp; Keamanan Ujian
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-navy-900 dark:text-white mt-2">
              Sistem Anti-Kecurangan Berlapis dari Server hingga Layar HP.
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">
              Setiap sesi Tryout CAT dan Duet Room diproteksi agar hasil simulasi mencerminkan
              kemampuan asli Anda layaknya ruang ujian BKN sesungguhnya.
            </p>
          </div>

          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
            {[
              {
                icon: Lock,
                title: "Zero-Leakage Answer API",
                desc: "Kunci jawaban, bobot TKP, dan pembahasan sama sekali tidak dikirim ke browser saat status ujian masih IN_PROGRESS.",
              },
              {
                icon: EyeOff,
                title: "Deteksi Pindah Tab & Fullscreen",
                desc: "Pindah tab, keluar aplikasi, keluar layar penuh, atau membuka multi-tab tercatat otomatis ke server dengan batas 5 peringatan.",
              },
              {
                icon: Timer,
                title: "Timer Server Anti-Reset",
                desc: "Waktu hitung mundur 100 menit dikunci pada timestamp server. Refresh halaman tidak mereset waktu; habis waktu langsung auto-submit.",
              },
              {
                icon: ShieldCheck,
                title: "Blokir Copy-Paste & Watermark",
                desc: "Memblokir seleksi teks, klik kanan, shortcut DevTools/PrintScreen, serta menampilkan watermark identitas peserta.",
              },
              {
                icon: Smartphone,
                title: "Optimal di Layar Smartphone",
                desc: "Dirancang mobile-first (360px–430px) tanpa scroll horizontal, navigasi bawah ramah ibu jari, dan drawer navigator 110 soal.",
              },
              {
                icon: BarChart3,
                title: "Rapor Integritas & Analitik",
                desc: "Status integritas tampil di hasil tryout, papan skor Duet Room, dan panel pemantauan Admin secara transparan.",
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="surface-card rounded-xl p-5">
                  <Icon className="w-5 h-5 text-navy-900 dark:text-sky-400 mb-3" />
                  <h3 className="text-sm font-bold text-navy-900 dark:text-white">{feat.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                    {feat.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer with MIT License Attribution */}
      <footer className="mt-auto border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0e1724]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <BrandLogo />
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-lg leading-relaxed">
              Bank soal 1.100 butir open-source bersumber dari repositori{" "}
              <a
                href="https://github.com/RokiFauziErenJaegar/jalurasn"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-navy-900 dark:text-sky-400 hover:underline"
              >
                JalurASN
              </a>{" "}
              (MIT License, Copyright © 2026 Roki Fauzi). Platform ini tidak menjual janji
              kelulusan dan berkomitmen menjaga akses belajar gratis bagi seluruh pejuang CPNS.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600 dark:text-slate-400">
            <Link href="/tentang" className="hover:text-navy-900 dark:hover:text-white flex items-center gap-1">
              <Layers className="w-3.5 h-3.5" />
              Kisi-Kisi &amp; Lisensi MIT
            </Link>
            <Link href="/login" className="hover:text-navy-900 dark:hover:text-white">
              Masuk
            </Link>
            <Link href="/register" className="hover:text-navy-900 dark:hover:text-white">
              Daftar
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
