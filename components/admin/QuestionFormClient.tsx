"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, Loader2, CheckCircle2, AlertTriangle } from "lucide-react";
import { OPTION_KEYS, SUBMATERI_BY_CATEGORY, type CategoryKey, type OptionKey } from "@/lib/constants";
import { isValidTkpScorePermutation } from "@/lib/skd-scoring";
import { useToast } from "../ToastProvider";

export interface QuestionFormInitial {
  id?: string;
  externalId: string;
  paketCode: string;
  kat: CategoryKey;
  sub: string;
  q: string;
  pre: string;
  imageUrl: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  optionE: string;
  correctKey: OptionKey;
  scoreA: number;
  scoreB: number;
  scoreC: number;
  scoreD: number;
  scoreE: number;
  explanation: string;
  isActive: boolean;
}

export function QuestionFormClient({
  mode,
  initial,
  packages,
}: {
  mode: "create" | "edit";
  initial?: QuestionFormInitial;
  packages: Array<{ code: string; title: string }>;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [externalId, setExternalId] = useState(
    initial?.externalId ?? `CUSTOM-${Date.now().toString().slice(-5)}`
  );
  const [paketCode, setPaketCode] = useState(initial?.paketCode ?? "");
  const [kat, setKat] = useState<CategoryKey>(initial?.kat ?? "TWK");
  const [sub, setSub] = useState(initial?.sub ?? SUBMATERI_BY_CATEGORY.TWK[0]);
  const [customSub, setCustomSub] = useState("");
  const [q, setQ] = useState(initial?.q ?? "");
  const [pre, setPre] = useState(initial?.pre ?? "");
  const [imageUrl, setImageUrl] = useState(initial?.imageUrl ?? "");
  const [options, setOptions] = useState<Record<OptionKey, string>>({
    A: initial?.optionA ?? "",
    B: initial?.optionB ?? "",
    C: initial?.optionC ?? "",
    D: initial?.optionD ?? "",
    E: initial?.optionE ?? "",
  });
  const [correctKey, setCorrectKey] = useState<OptionKey>(initial?.correctKey ?? "A");
  const [scores, setScores] = useState<Record<OptionKey, number>>({
    A: initial?.scoreA ?? 5,
    B: initial?.scoreB ?? 4,
    C: initial?.scoreC ?? 3,
    D: initial?.scoreD ?? 2,
    E: initial?.scoreE ?? 1,
  });
  const [explanation, setExplanation] = useState(initial?.explanation ?? "");
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [saving, setSaving] = useState(false);

  const subChoices = SUBMATERI_BY_CATEGORY[kat];
  const tkpValid = useMemo(() => isValidTkpScorePermutation(scores), [scores]);

  const handleCategoryChange = (nextKat: CategoryKey) => {
    setKat(nextKat);
    if (!SUBMATERI_BY_CATEGORY[nextKat].includes(sub)) {
      setSub(SUBMATERI_BY_CATEGORY[nextKat][0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (kat === "TKP" && !tkpValid) {
      toast({
        title: "Bobot TKP belum valid",
        description: "Bobot opsi A–E harus permutasi unik 1, 2, 3, 4, 5 tanpa angka ganda.",
        variant: "error",
      });
      return;
    }

    setSaving(true);
    try {
      const finalSub = sub === "__CUSTOM__" ? customSub.trim() : sub;
      const payload = {
        externalId: externalId.trim(),
        paketCode: paketCode || null,
        kat,
        sub: finalSub,
        q,
        pre: pre.trim() ? pre : null,
        imageUrl: imageUrl.trim() ? imageUrl.trim() : null,
        optionA: options.A,
        optionB: options.B,
        optionC: options.C,
        optionD: options.D,
        optionE: options.E,
        correctKey: kat === "TKP" ? null : correctKey,
        scoreA: kat === "TKP" ? scores.A : null,
        scoreB: kat === "TKP" ? scores.B : null,
        scoreC: kat === "TKP" ? scores.C : null,
        scoreD: kat === "TKP" ? scores.D : null,
        scoreE: kat === "TKP" ? scores.E : null,
        explanation,
        isActive,
      };

      const url =
        mode === "edit" && initial?.id
          ? `/api/admin/questions/${initial.id}`
          : "/api/admin/questions";
      const res = await fetch(url, {
        method: mode === "edit" ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Gagal menyimpan soal", description: json.error, variant: "error" });
        return;
      }

      toast({
        title: mode === "edit" ? "Soal berhasil diperbarui" : "Soal baru berhasil ditambahkan",
        variant: "success",
      });
      router.push("/admin/soal");
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/admin/soal"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-navy-900 dark:text-white">
            {mode === "edit" ? `Edit Soal (${initial?.externalId})` : "Tambah Soal Baru"}
          </h1>
          <p className="text-xs text-slate-500">
            Mendukung soal teks, figural monospace (`pre`), URL gambar, kunci TWK/TIU, dan validasi
            permutasi TKP 1–5.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="surface-card rounded-2xl p-5 sm:p-7 space-y-6">
        {/* Metadata Row */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
              ID Unik Soal
            </label>
            <input
              type="text"
              required
              value={externalId}
              onChange={(e) => setExternalId(e.target.value)}
              placeholder="P11-TWK-01"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
              Kategori Subtes
            </label>
            <select
              value={kat}
              onChange={(e) => handleCategoryChange(e.target.value as CategoryKey)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-bold"
            >
              <option value="TWK">TWK</option>
              <option value="TIU">TIU</option>
              <option value="TKP">TKP</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
              Sub-Materi
            </label>
            <select
              value={subChoices.includes(sub) ? sub : "__CUSTOM__"}
              onChange={(e) => {
                setSub(e.target.value);
                if (e.target.value !== "__CUSTOM__") setCustomSub("");
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            >
              {subChoices.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
              <option value="__CUSTOM__">+ Tambah Sub-Materi Baru...</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
              Paket Tryout (Opsional)
            </label>
            <select
              value={paketCode}
              onChange={(e) => setPaketCode(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            >
              <option value="">Pool Umum (Acak/Latihan)</option>
              {packages.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.code}
                </option>
              ))}
            </select>
          </div>
        </div>

        {(sub === "__CUSTOM__" || !subChoices.includes(sub)) && (
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
              Nama Sub-Materi Kustom
            </label>
            <input
              type="text"
              required
              value={sub === "__CUSTOM__" ? customSub : sub}
              onChange={(e) => {
                setSub("__CUSTOM__");
                setCustomSub(e.target.value);
              }}
              placeholder="Contoh: Penalaran Matriks"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
          </div>
        )}

        {/* Question Body */}
        <div>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
            Teks Pertanyaan (`q`)
          </label>
          <textarea
            required
            rows={4}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tulis teks soal lengkap di sini..."
            className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm leading-relaxed"
          />
        </div>

        {/* Optional Figural Monospace & Image URL */}
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
              Pola Monospace Figural (`pre`, opsional)
            </label>
            <textarea
              rows={3}
              value={pre}
              onChange={(e) => setPre(e.target.value)}
              placeholder="Contoh: ○●   ○●●   ○●●●   ?"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-sm"
            />
            {pre.trim() && (
              <pre className="figural-pre mt-2 rounded-lg bg-slate-100 dark:bg-slate-800 p-2.5 text-xs">
                {pre}
              </pre>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
              URL Gambar Soal (`imageUrl`, opsional)
            </label>
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://contoh.com/figural-01.png"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
            {imageUrl.trim() && (
              <div className="mt-2 rounded-lg border border-slate-200 dark:border-slate-700 p-2 bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl}
                  alt="Preview gambar soal"
                  className="max-h-28 mx-auto object-contain"
                />
              </div>
            )}
          </div>
        </div>

        {/* 5 Options A-E + Dynamic Scoring */}
        <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-navy-900 dark:text-white">
              Opsi Jawaban A–E &amp; {kat === "TKP" ? "Bobot Skor TKP (1–5)" : "Kunci Jawaban"}
            </h2>
            {kat === "TKP" && (
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold ${
                  tkpValid
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                    : "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
                }`}
              >
                {tkpValid ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Permutasi 1–5 Valid
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5" /> Wajib unik 1, 2, 3, 4, 5!
                  </>
                )}
              </span>
            )}
          </div>

          <div className="space-y-2.5">
            {OPTION_KEYS.map((opt) => (
              <div key={opt} className="flex flex-col sm:flex-row sm:items-center gap-2">
                <div className="flex items-center gap-2 flex-1">
                  <span className="h-9 w-9 rounded-lg bg-slate-100 dark:bg-slate-800 font-mono text-xs font-extrabold flex items-center justify-center shrink-0">
                    {opt}
                  </span>
                  <input
                    type="text"
                    required
                    value={options[opt]}
                    onChange={(e) => setOptions((prev) => ({ ...prev, [opt]: e.target.value }))}
                    placeholder={`Teks opsi ${opt}`}
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>

                {kat === "TKP" ? (
                  <div className="flex items-center gap-1.5 sm:w-32">
                    <span className="text-xs font-bold text-slate-500">Bobot:</span>
                    <select
                      value={scores[opt]}
                      onChange={(e) =>
                        setScores((prev) => ({ ...prev, [opt]: Number(e.target.value) }))
                      }
                      className="flex-1 px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-sm font-bold"
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          {n} poin
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer sm:w-32">
                    <input
                      type="radio"
                      name="correctKey"
                      checked={correctKey === opt}
                      onChange={() => setCorrectKey(opt)}
                      className="accent-emerald-600"
                    />
                    <span className="text-xs font-bold">Kunci {opt}</span>
                  </label>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Explanation */}
        <div>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
            Pembahasan Lengkap (`p`, wajib)
          </label>
          <textarea
            required
            rows={4}
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder="Jelaskan alasan jawaban benar atau urutan prioritas TKP..."
            className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm leading-relaxed"
          />
        </div>

        {/* Active Switch & Submit */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
          <label className="inline-flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 accent-navy-900"
            />
            <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
              Aktifkan soal untuk Tryout, Latihan &amp; Duet
            </span>
          </label>

          <button
            type="submit"
            disabled={saving || (kat === "TKP" && !tkpValid)}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-navy-900 hover:bg-navy-800 disabled:opacity-50 text-white text-sm font-extrabold cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{mode === "edit" ? "Simpan Perubahan" : "Simpan Soal Baru"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
