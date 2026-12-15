"use client";

import React, { useState } from "react";
import {
  UploadCloud,
  FileJson,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Download,
  Loader2,
  Play,
} from "lucide-react";
import { useToast } from "../ToastProvider";

interface DryRunPreview {
  totalRows: number;
  validCount: number;
  newCount: number;
  duplicateCount: number;
  errorCount: number;
  categoryBreakdown: { TWK: number; TIU: number; TKP: number };
  errors: Array<{ row: number; id: string; message: string }>;
  preview: Array<{ externalId: string; kat: string; sub: string; q: string }>;
}

const SAMPLE_CSV_TEMPLATE = `id,paket,kat,sub,q,pre,imageUrl,optionA,optionB,optionC,optionD,optionE,k,scoreA,scoreB,scoreC,scoreD,scoreE,p
CUSTOM-TWK-01,paket-11,TWK,Nasionalisme,"Sumpah Pemuda diikrarkan pada tanggal...",,,"20 Mei 1908","28 Oktober 1928","17 Agustus 1945","1 Juni 1945","10 November 1945",B,,,,,,"Sumpah Pemuda diikrarkan pada Kongres Pemuda II tanggal 28 Oktober 1928."
CUSTOM-TKP-01,paket-11,TKP,Pelayanan Publik,"Saat loket akan tutup masih ada lansia mengantre, sikap Anda...",,,"Menutup loket","Menyuruh pulang","Melayani dengan tuntas dan ramah","Menunda besok","Meminta antre ulang",,1,2,5,3,4,"Opsi C mencerminkan komitmen pelayanan publik terbaik (skor 5)."`;

export function AdminImportClient() {
  const { toast } = useToast();
  const [format, setFormat] = useState<"json" | "csv">("json");
  const [rawText, setRawText] = useState("");
  const [fileName, setFileName] = useState("");
  const [defaultPaket, setDefaultPaket] = useState("");
  const [duplicateMode, setDuplicateMode] = useState<"skip" | "update">("skip");

  const [checking, setChecking] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [preview, setPreview] = useState<DryRunPreview | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    if (file.name.toLowerCase().endsWith(".csv")) setFormat("csv");
    else setFormat("json");

    // Auto-detect paket-XX from filename like paket-01.json
    const match = file.name.match(/(paket-\d{2})/i);
    if (match) setDefaultPaket(match[1].toLowerCase());

    const text = await file.text();
    setRawText(text);
    setPreview(null);
  };

  const runValidation = async () => {
    if (!rawText.trim()) {
      toast({ title: "Pilih file atau tempel konten JSON/CSV terlebih dahulu", variant: "warning" });
      return;
    }
    setChecking(true);
    try {
      const res = await fetch("/api/admin/questions/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          format,
          dryRun: true,
          duplicateMode,
          defaultPaket: defaultPaket.trim() || null,
          jsonText: format === "json" ? rawText : undefined,
          csvText: format === "csv" ? rawText : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Validasi gagal", description: json.error, variant: "error" });
        return;
      }
      setPreview(json);
      toast({
        title: `Validasi selesai: ${json.validCount} valid, ${json.errorCount} error`,
        variant: json.errorCount === 0 ? "success" : "warning",
      });
    } finally {
      setChecking(false);
    }
  };

  const commitImport = async () => {
    setCommitting(true);
    try {
      const res = await fetch("/api/admin/questions/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          format,
          dryRun: false,
          duplicateMode,
          defaultPaket: defaultPaket.trim() || null,
          jsonText: format === "json" ? rawText : undefined,
          csvText: format === "csv" ? rawText : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Import gagal", description: json.error, variant: "error" });
        return;
      }
      toast({
        title: "Import Bank Soal Berhasil!",
        description: `Ditambahkan: ${json.insertedCount}, Diperbarui: ${json.updatedCount}, Dilewati: ${json.skippedCount}.`,
        variant: "success",
      });
      setPreview(null);
    } finally {
      setCommitting(false);
    }
  };

  const downloadCsvTemplate = () => {
    const blob = new Blob([SAMPLE_CSV_TEMPLATE], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "template-import-soal-nusacat.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy-900 dark:text-white">
            Import Massal &amp; Export Backup Bank Soal
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Dukung upload langsung <code>bank_soal_skd_cpns_1100_validated.json</code>, file{" "}
            <code>paket-01..10.json</code>, atau format CSV.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              window.location.href = "/api/admin/questions/export?format=json";
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Backup JSON
          </button>
          <button
            type="button"
            onClick={() => {
              window.location.href = "/api/admin/questions/export?format=csv";
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Backup CSV
          </button>
          <button
            type="button"
            onClick={downloadCsvTemplate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Template CSV
          </button>
        </div>
      </div>

      {/* Upload & Config Card */}
      <div className="surface-card rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
              Format File
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setFormat("json")}
                className={`inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                  format === "json"
                    ? "bg-navy-900 text-white border-navy-900"
                    : "border-slate-300 dark:border-slate-700"
                }`}
              >
                <FileJson className="w-4 h-4" /> JSON
              </button>
              <button
                type="button"
                onClick={() => setFormat("csv")}
                className={`inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                  format === "csv"
                    ? "bg-navy-900 text-white border-navy-900"
                    : "border-slate-300 dark:border-slate-700"
                }`}
              >
                <FileSpreadsheet className="w-4 h-4" /> CSV
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
              Penanganan ID Duplikat
            </label>
            <select
              value={duplicateMode}
              onChange={(e) => setDuplicateMode(e.target.value as "skip" | "update")}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm"
            >
              <option value="skip">Lewati ID yang sudah ada (Skip)</option>
              <option value="update">Perbarui data soal lama (Upsert)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
              Default Kode Paket (opsional)
            </label>
            <input
              type="text"
              value={defaultPaket}
              onChange={(e) => setDefaultPaket(e.target.value)}
              placeholder="Misal: paket-01"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs sm:text-sm"
            />
          </div>
        </div>

        {/* File Drop Input */}
        <label className="block rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-navy-900 dark:hover:border-sky-400 p-6 text-center cursor-pointer transition-colors">
          <UploadCloud className="w-8 h-8 text-navy-700 dark:text-sky-400 mx-auto mb-2" />
          <p className="text-sm font-bold text-navy-900 dark:text-white">
            {fileName ? `File dipilih: ${fileName}` : "Klik untuk pilih file .json atau .csv"}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Atau tempel langsung isi JSON/CSV pada kotak di bawah
          </p>
          <input
            type="file"
            accept=".json,.csv,application/json,text/csv"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        <div>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
            Konten {format.toUpperCase()} ({rawText.length.toLocaleString("id-ID")} karakter)
          </label>
          <textarea
            rows={7}
            value={rawText}
            onChange={(e) => {
              setRawText(e.target.value);
              setPreview(null);
            }}
            placeholder={
              format === "json"
                ? '[{"id":"P11-TWK-01","kat":"TWK","sub":"Nasionalisme","q":"...","o":{"A":"...","B":"...","C":"...","D":"...","E":"..."},"k":"B","p":"..."}]'
                : SAMPLE_CSV_TEMPLATE
            }
            className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs"
          />
        </div>

        <button
          type="button"
          disabled={checking || !rawText.trim()}
          onClick={runValidation}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-navy-900 hover:bg-navy-800 disabled:opacity-50 text-white text-sm font-bold cursor-pointer"
        >
          {checking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
          <span>Validasi &amp; Preview Sebelum Simpan</span>
        </button>
      </div>

      {/* Dry Run Validation Results */}
      {preview && (
        <div className="surface-elevated rounded-2xl p-5 sm:p-6 space-y-5 animate-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-navy-900 dark:text-white">
              Hasil Validasi Otomatis
            </h2>
            <span className="font-mono text-xs font-bold text-slate-500">
              TWK {preview.categoryBreakdown.TWK} · TIU {preview.categoryBreakdown.TIU} · TKP{" "}
              {preview.categoryBreakdown.TKP}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3">
              <p className="font-mono text-xl font-extrabold text-navy-900 dark:text-white">
                {preview.validCount}
              </p>
              <p className="text-[11px] text-slate-500">Soal Valid</p>
            </div>
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 p-3">
              <p className="font-mono text-xl font-extrabold text-emerald-700 dark:text-emerald-400">
                {preview.newCount}
              </p>
              <p className="text-[11px] text-emerald-700 dark:text-emerald-300">Soal Baru</p>
            </div>
            <div className="rounded-xl bg-amber-50 dark:bg-amber-950/50 p-3">
              <p className="font-mono text-xl font-extrabold text-amber-700 dark:text-amber-400">
                {preview.duplicateCount}
              </p>
              <p className="text-[11px] text-amber-700 dark:text-amber-300">
                Duplikat ({duplicateMode === "skip" ? "Dilewati" : "Diperbarui"})
              </p>
            </div>
            <div className="rounded-xl bg-red-50 dark:bg-red-950/50 p-3">
              <p className="font-mono text-xl font-extrabold text-crimson-600 dark:text-red-400">
                {preview.errorCount}
              </p>
              <p className="text-[11px] text-red-700 dark:text-red-300">Error Format</p>
            </div>
          </div>

          {preview.errors.length > 0 && (
            <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50/70 dark:bg-red-950/30 p-4 space-y-2">
              <p className="text-xs font-extrabold text-red-800 dark:text-red-300 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" /> Daftar Baris Error (maks 50 ditampilkan):
              </p>
              <ul className="space-y-1 max-h-44 overflow-y-auto text-xs font-mono text-red-700 dark:text-red-300">
                {preview.errors.map((err, i) => (
                  <li key={i}>
                    Baris #{err.row} ({err.id}): {err.message}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {preview.preview.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Preview Sampel Soal Valid:
              </p>
              <div className="space-y-2">
                {preview.preview.map((row) => (
                  <div
                    key={row.externalId}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 text-xs flex items-start gap-2.5"
                  >
                    <span className="font-mono font-bold text-navy-900 dark:text-sky-300 shrink-0">
                      {row.externalId}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-bold shrink-0">
                      {row.kat}
                    </span>
                    <span className="text-slate-700 dark:text-slate-300 line-clamp-1">
                      {row.q}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="button"
              disabled={committing || preview.validCount === 0}
              onClick={commitImport}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-sm font-extrabold cursor-pointer"
            >
              {committing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menyimpan ke Database...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    Simpan {duplicateMode === "skip" ? preview.newCount : preview.validCount} Soal
                    ke Database
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
