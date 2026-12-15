import Link from "next/link";
import { ArrowLeft, BookOpen, ShieldCheck, Scale, CheckCircle2 } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { CATEGORY_META, SUBMATERI_BY_CATEGORY } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

export const metadata = {
  title: "Tentang, Kisi-Kisi KepmenPANRB 674/2026 & Lisensi MIT",
};

export const dynamic = "force-dynamic";

export default async function TentangPage() {
  const counts = await prisma.question.groupBy({
    by: ["kat", "sub"],
    where: { isActive: true },
    _count: { _all: true },
  });

  const countLookup = new Map<string, number>();
  for (const row of counts) {
    countLookup.set(`${row.kat}::${row.sub}`, row._count._all);
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)]">
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#101a28]/95 backdrop-blur-md">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/">
            <BrandLogo />
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-navy-900 text-white text-xs sm:text-sm font-semibold hover:bg-navy-800"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-crimson-600 dark:text-red-400">
            Informasi Resmi &amp; Transparansi Platform
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-navy-900 dark:text-white mt-1.5">
            Kisi-Kisi SKD CPNS 2026, Anti-Kecurangan &amp; Lisensi Open-Source
          </h1>
        </div>

        {/* Kisi-Kisi Section */}
        <section className="surface-card rounded-2xl p-6 space-y-6">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-navy-900 dark:text-sky-400" />
            <h2 className="text-lg font-bold text-navy-900 dark:text-white">
              Distribusi Bank Soal &amp; Kisi-Kisi KepmenPANRB No. 674/2026
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-5">
            {(["TWK", "TIU", "TKP"] as const).map((kat) => {
              const meta = CATEGORY_META[kat];
              return (
                <div
                  key={kat}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 bg-slate-50/70 dark:bg-slate-900/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold text-navy-900 dark:text-white">
                      {meta.label} ({meta.count} soal/paket)
                    </span>
                    <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      PG: {meta.pg}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-3">
                    {meta.fullName} · Skor maks {meta.max}
                  </p>
                  <ul className="space-y-1.5">
                    {SUBMATERI_BY_CATEGORY[kat].map((sub) => (
                      <li
                        key={sub}
                        className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300"
                      >
                        <span>{sub}</span>
                        <span className="font-mono font-semibold text-slate-500 dark:text-slate-400">
                          {countLookup.get(`${kat}::${sub}`) ?? 0} soal
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        {/* Anti-Cheat Policy */}
        <section className="surface-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
            <h2 className="text-lg font-bold text-navy-900 dark:text-white">
              Mekanisme Integritas &amp; Anti-Kecurangan CAT
            </h2>
          </div>
          <ul className="grid sm:grid-cols-2 gap-3 text-sm text-slate-600 dark:text-slate-300">
            {[
              "Payload API ujian saat IN_PROGRESS sama sekali tidak menyertakan kunci jawaban, bobot TKP, maupun pembahasan.",
              "Countdown 100 menit dihitung dari server timestamp (startedAt + durationSeconds), kebal refresh & manipulasi jam perangkat.",
              "Pemantauan pindah tab (visibilitychange), kehilangan fokus jendela, keluar fullscreen, dan deteksi multi-tab tercatat ke database.",
              "Pemblokiran seleksi teks, copy-paste, klik kanan, dan shortcut DevTools/PrintScreen ditambah watermark identitas peserta.",
              "Batas 5 pelanggaran berat secara otomatis menyelesaikan ujian dan mencatat lencana integritas pada rapor & papan skor Duet.",
              "Pada Mode Duet Room default, setiap peserta memperoleh 110 soal acak berbeda dengan kuota proporsional 30 TWK + 35 TIU + 45 TKP.",
            ].map((line) => (
              <li key={line} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{line}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* MIT License Attribution */}
        <section className="surface-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Scale className="w-5 h-5 text-navy-900 dark:text-sky-400" />
            <h2 className="text-lg font-bold text-navy-900 dark:text-white">
              Atribusi Bank Soal Open-Source (JalurASN — MIT License)
            </h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Seluruh 1.100 butir soal SKD CPNS awal (10 paket x 110 soal) bersumber dari repositori
            open-source{" "}
            <a
              href="https://github.com/RokiFauziErenJaegar/jalurasn"
              target="_blank"
              rel="noreferrer"
              className="font-bold text-navy-900 dark:text-sky-400 hover:underline"
            >
              github.com/RokiFauziErenJaegar/jalurasn
            </a>{" "}
            di bawah Lisensi MIT. NusaCAT menghormati penuh pesan pembuat repositori untuk tidak
            menjual janji kelulusan serta menjaga akses belajar gratis dan bermartabat bagi seluruh
            pejuang CPNS Indonesia.
          </p>
          <pre className="rounded-xl bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-4 text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto leading-relaxed whitespace-pre-wrap">
{`MIT License

Copyright (c) 2026 Roki Fauzi

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.`}
          </pre>
        </section>
      </main>
    </div>
  );
}
