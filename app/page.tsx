import Link from "next/link";
import Image from "next/image";
import {
  ShieldCheck,
  Timer,
  Swords,
  BookOpenCheck,
  ClipboardCheck,
  ArrowRight,
  Lock,
  EyeOff,
  Smartphone,
  BarChart3,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggle } from "@/components/ThemeToggle";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [user, questionCount, packageCount] = await Promise.all([
    getCurrentUser(),
    prisma.question.count({ where: { isActive: true } }),
    prisma.tryoutPackage.count({ where: { isActive: true } }),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)]">
      {/* Slim Single-Line Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-[#101a28]/95 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-3.5 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2">
          <Link href="/" className="shrink-0">
            <BrandLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-600 dark:text-slate-300">
            <a href="#fitur" className="hover:text-navy-900 dark:hover:text-white">
              Fitur
            </a>
            <a href="#pg" className="hover:text-navy-900 dark:hover:text-white">
              Passing Grade
            </a>
            <a href="#keamanan" className="hover:text-navy-900 dark:hover:text-white">
              Anti-Curang
            </a>
            <Link href="/tentang" className="hover:text-navy-900 dark:hover:text-white">
              Tentang
            </Link>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <ThemeToggle className="h-8 w-8 sm:h-9 sm:w-9" />
            {user ? (
              <Link
                href={user.role === "ADMIN" ? "/admin" : "/dashboard"}
                className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs sm:text-sm font-bold whitespace-nowrap"
              >
                <span>Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-2.5 sm:px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  className="px-3 sm:px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs sm:text-sm font-bold whitespace-nowrap"
                >
                  Daftar
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Compact Visual-First Hero */}
      <section className="border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0e1724]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 sm:py-14">
          <div className="grid lg:grid-cols-12 gap-6 lg:gap-10 items-center">
            {/* Copy + Side-by-side Mobile CTAs */}
            <div className="lg:col-span-6 space-y-4">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-crimson-600 dark:text-red-400">
                KepmenPANRB No. 674/2026
              </p>

              <h1 className="text-[1.7rem] sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-[-0.03em] text-navy-900 dark:text-white leading-[1.12]">
                Tryout CAT &amp; Duet SKD CPNS.
              </h1>

              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                {questionCount.toLocaleString("id-ID")} soal valid, timer 100 menit, dan sistem
                anti-kecurangan.
              </p>

              <div className="grid grid-cols-2 sm:flex gap-2.5 pt-1">
                <Link
                  href={user ? "/tryout" : "/login"}
                  className="inline-flex items-center justify-center gap-1.5 px-4 sm:px-6 py-3 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-bold text-xs sm:text-sm whitespace-nowrap shadow-xs transition-colors"
                >
                  <ClipboardCheck className="w-4 h-4 shrink-0" />
                  <span>Mulai Tryout</span>
                </Link>
                <Link
                  href={user ? "/duet" : "/login"}
                  className="inline-flex items-center justify-center gap-1.5 px-4 sm:px-6 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/80 hover:bg-slate-50 text-navy-900 dark:text-slate-100 font-bold text-xs sm:text-sm whitespace-nowrap transition-colors"
                >
                  <Swords className="w-4 h-4 text-crimson-600 dark:text-red-400 shrink-0" />
                  <span>Duet Room</span>
                </Link>
              </div>

              {/* Crisp 3-Col Metrics */}
              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <p className="font-mono text-xl sm:text-2xl font-extrabold text-navy-900 dark:text-white">
                    {questionCount.toLocaleString("id-ID")}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Soal Valid</p>
                </div>
                <div>
                  <p className="font-mono text-xl sm:text-2xl font-extrabold text-navy-900 dark:text-white">
                    {packageCount}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Paket CAT</p>
                </div>
                <div>
                  <p className="font-mono text-xl sm:text-2xl font-extrabold text-navy-900 dark:text-white">
                    100m
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Timer Server</p>
                </div>
              </div>
            </div>

            {/* Hero Visual Card (Visible Above/Near Fold on Mobile!) */}
            <div className="lg:col-span-6">
              <div className="surface-elevated rounded-2xl overflow-hidden">
                <div className="relative aspect-[16/9] w-full bg-navy-950">
                  <Image
                    src="/images/hero-banner.jpg"
                    alt="NusaCAT SKD CPNS 2026"
                    fill
                    priority
                    className="object-cover"
                  />
                </div>
                <div className="px-4 py-3 bg-white dark:bg-[#121d2d] border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Zero-Leakage &amp; Anti-Curang</span>
                  </span>
                  <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-navy-50 dark:bg-slate-800 text-navy-900 dark:text-sky-300 shrink-0">
                    110 Soal
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Modes — Ultra Clean & Scannable */}
      <section id="fitur" className="mx-auto max-w-6xl w-full px-4 sm:px-6 py-8 sm:py-14 space-y-4">
        <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-navy-900 dark:text-white">
          3 Mode Belajar
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-5">
          {[
            {
              icon: ClipboardCheck,
              bg: "bg-navy-900",
              title: "Tryout CAT",
              desc: "110 soal dalam 100 menit + Acak Pintar.",
            },
            {
              icon: BookOpenCheck,
              bg: "bg-emerald-700",
              title: "Latihan",
              desc: "Filter sub-materi, jawaban & pembahasan langsung.",
            },
            {
              icon: Swords,
              bg: "bg-crimson-600",
              title: "Duet Room",
              desc: "Adu skor real-time dengan soal acak berbeda.",
            },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <div
                key={m.title}
                className="surface-card rounded-2xl p-4 sm:p-5 flex sm:flex-col items-center sm:items-start gap-3.5"
              >
                <div
                  className={`h-10 w-10 rounded-xl ${m.bg} text-white flex items-center justify-center shrink-0`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-extrabold text-navy-900 dark:text-white">
                    {m.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                    {m.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Passing Grade Compact 3-Column Strip */}
      <section
        id="pg"
        className="border-y border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0e1724] py-8 sm:py-14"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-navy-900 dark:text-white">
              Passing Grade 2026
            </h2>
            <Link
              href="/tentang"
              className="text-xs font-bold text-navy-900 dark:text-sky-400 hover:underline whitespace-nowrap"
            >
              Kisi-kisi →
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-5">
            {[
              { code: "TWK", pg: 65, max: 150, q: "30 soal", badge: "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300" },
              { code: "TIU", pg: 80, max: 175, q: "35 soal", badge: "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300" },
              { code: "TKP", pg: 166, max: 225, q: "45 soal", badge: "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300" },
            ].map((item) => (
              <div key={item.code} className="surface-card rounded-2xl p-3.5 sm:p-5 text-center sm:text-left">
                <span className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-extrabold ${item.badge}`}>
                  {item.code}
                </span>
                <p className="font-mono text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white mt-2">
                  {item.pg}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  /{item.max} · {item.q}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Anti-Cheat Compact 2x2 Grid on Mobile */}
      <section id="keamanan" className="mx-auto max-w-6xl w-full px-4 sm:px-6 py-8 sm:py-14 space-y-4">
        <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-navy-900 dark:text-white">
          Proteksi Anti-Curang
        </h2>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4">
          {[
            { icon: Lock, title: "Kunci Terkunci", desc: "Aman di server saat ujian." },
            { icon: EyeOff, title: "Deteksi Tab", desc: "Pindah tab tercatat otomatis." },
            { icon: Timer, title: "Timer Server", desc: "Anti-reset & auto-submit." },
            { icon: ShieldCheck, title: "Blokir Copy", desc: "Anti-salin + watermark." },
            { icon: Smartphone, title: "Mobile-First", desc: "Rapi di layar 360px+." },
            { icon: BarChart3, title: "Rapor Lengkap", desc: "Skor & analisis sub-materi." },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="surface-card rounded-xl p-3.5 sm:p-5">
                <Icon className="w-4 h-4 sm:w-5 sm:h-5 text-navy-900 dark:text-sky-400 mb-2" />
                <h3 className="text-xs sm:text-sm font-extrabold text-navy-900 dark:text-white">
                  {f.title}
                </h3>
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                  {f.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Minimal Footer */}
      <footer className="mt-auto border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0e1724]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 text-xs text-slate-500 dark:text-slate-400">
          <p>
            Bank soal open-source:{" "}
            <a
              href="https://github.com/RokiFauziErenJaegar/jalurasn"
              target="_blank"
              rel="noreferrer"
              className="font-bold text-navy-900 dark:text-sky-400 hover:underline"
            >
              JalurASN (MIT © 2026)
            </a>
          </p>
          <div className="flex items-center gap-4 font-semibold">
            <Link href="/tentang" className="hover:text-navy-900 dark:hover:text-white">
              Tentang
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
