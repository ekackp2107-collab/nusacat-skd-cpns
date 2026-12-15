"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  PlusCircle,
  UploadCloud,
  Download,
  Edit3,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import { useToast } from "../ToastProvider";

interface AdminQuestionRow {
  id: string;
  externalId: string;
  paketCode: string | null;
  kat: "TWK" | "TIU" | "TKP";
  sub: string;
  q: string;
  pre: string | null;
  correctKey: string | null;
  scoreA: number | null;
  scoreB: number | null;
  scoreC: number | null;
  scoreD: number | null;
  scoreE: number | null;
  isActive: boolean;
}

export function AdminQuestionsClient() {
  const { toast } = useToast();
  const [items, setItems] = useState<AdminQuestionRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);

  const [search, setSearch] = useState("");
  const [kat, setKat] = useState("ALL");
  const [sub, setSub] = useState("ALL");
  const [paket, setPaket] = useState("ALL");
  const [status, setStatus] = useState("all");

  const [subsList, setSubsList] = useState<Array<{ sub: string; kat: string }>>([]);
  const [paketsList, setPaketsList] = useState<Array<{ code: string; title: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<AdminQuestionRow | null>(null);

  const fetchQuestions = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set("search", search.trim());
      if (kat !== "ALL") qs.set("kat", kat);
      if (sub !== "ALL") qs.set("sub", sub);
      if (paket !== "ALL") qs.set("paket", paket);
      if (status !== "all") qs.set("status", status);
      qs.set("page", String(page));
      qs.set("pageSize", String(pageSize));

      const res = await fetch(`/api/admin/questions?${qs.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) return;
      setItems(json.items);
      setTotal(json.total);
      setTotalPages(json.totalPages);
      setSubsList(json.filters?.subs ?? []);
      setPaketsList(json.filters?.pakets ?? []);
    } finally {
      setLoading(false);
    }
  }, [kat, page, pageSize, paket, search, status, sub]);

  useEffect(() => {
    const t = setTimeout(fetchQuestions, 200);
    return () => clearTimeout(t);
  }, [fetchQuestions]);

  const toggleActive = async (row: AdminQuestionRow) => {
    const res = await fetch(`/api/admin/questions/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !row.isActive }),
    });
    if (res.ok) {
      setItems((prev) =>
        prev.map((q) => (q.id === row.id ? { ...q, isActive: !q.isActive } : q))
      );
      toast({
        title: !row.isActive ? "Soal diaktifkan" : "Soal dijadikan Draft",
        variant: "success",
      });
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`/api/admin/questions/${deleteTarget.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast({ title: `Soal ${deleteTarget.externalId} dihapus`, variant: "info" });
      setDeleteTarget(null);
      fetchQuestions();
    } else {
      toast({ title: "Gagal menghapus soal", variant: "error" });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy-900 dark:text-white">
            Manajemen Bank Soal ({total.toLocaleString("id-ID")})
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Cari, filter, tambah, edit, import massal, dan export backup bank soal SKD CPNS.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/soal/tambah"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-bold"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Tambah Soal</span>
          </Link>
          <Link
            href="/admin/soal/import"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold"
          >
            <UploadCloud className="w-4 h-4" />
            <span>Import</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              window.location.href = "/api/admin/questions/export?format=json";
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>JSON</span>
          </button>
          <button
            type="button"
            onClick={() => {
              window.location.href = "/api/admin/questions/export?format=csv";
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      <div className="surface-card rounded-2xl p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari teks soal, ID (P1-TWK-01), atau sub-materi..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/70 text-xs sm:text-sm"
          />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={kat}
            onChange={(e) => {
              setKat(e.target.value);
              setSub("ALL");
              setPage(1);
            }}
            className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm"
          >
            <option value="ALL">Semua Kategori</option>
            <option value="TWK">TWK</option>
            <option value="TIU">TIU</option>
            <option value="TKP">TKP</option>
          </select>

          <select
            value={sub}
            onChange={(e) => {
              setSub(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm"
          >
            <option value="ALL">Semua Sub-Materi</option>
            {subsList
              .filter((s) => kat === "ALL" || s.kat === kat)
              .map((s) => (
                <option key={`${s.kat}-${s.sub}`} value={s.sub}>
                  [{s.kat}] {s.sub}
                </option>
              ))}
          </select>

          <select
            value={paket}
            onChange={(e) => {
              setPaket(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm"
          >
            <option value="ALL">Semua Paket</option>
            {paketsList.map((p) => (
              <option key={p.code} value={p.code}>
                {p.code}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm"
          >
            <option value="all">Semua Status</option>
            <option value="active">Aktif</option>
            <option value="draft">Draft</option>
          </select>
        </div>
      </div>

      {/* Results List */}
      {loading ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-navy-900 dark:text-sky-400" />
        </div>
      ) : items.length === 0 ? (
        <div className="surface-card rounded-2xl p-10 text-center text-sm text-slate-500">
          Tidak ada soal yang cocok dengan filter pencarian.
        </div>
      ) : (
        <>
          {/* Mobile Stacked Cards */}
          <div className="lg:hidden space-y-3">
            {items.map((row) => (
              <div key={row.id} className="surface-card rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-mono text-xs font-extrabold text-navy-900 dark:text-sky-300">
                      {row.externalId}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-slate-100 dark:bg-slate-800">
                      {row.kat}
                    </span>
                    <span className="text-[11px] text-slate-500">{row.sub}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleActive(row)}
                    className={`text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                      row.isActive ? "text-emerald-600" : "text-slate-400"
                    }`}
                  >
                    {row.isActive ? (
                      <ToggleRight className="w-5 h-5" />
                    ) : (
                      <ToggleLeft className="w-5 h-5" />
                    )}
                    {row.isActive ? "Aktif" : "Draft"}
                  </button>
                </div>

                <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 line-clamp-3 leading-relaxed">
                  {row.q}
                </p>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span className="font-mono text-[11px] text-slate-500">
                    {row.kat === "TKP"
                      ? `TKP: A=${row.scoreA} B=${row.scoreB} C=${row.scoreC} D=${row.scoreD} E=${row.scoreE}`
                      : `Kunci: ${row.correctKey}`}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Link
                      href={`/admin/soal/${row.id}/edit`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(row)}
                      className="p-1.5 rounded-lg text-crimson-600 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden lg:block surface-card rounded-2xl overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5 w-36">ID / Paket</th>
                  <th className="px-4 py-3.5 w-44">Kategori / Sub</th>
                  <th className="px-4 py-3.5">Pertanyaan</th>
                  <th className="px-4 py-3.5 w-32">Kunci / Bobot</th>
                  <th className="px-4 py-3.5 w-24">Status</th>
                  <th className="px-4 py-3.5 w-28 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {items.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3.5 align-top">
                      <p className="font-mono text-xs font-extrabold text-navy-900 dark:text-sky-300">
                        {row.externalId}
                      </p>
                      <p className="text-[11px] text-slate-400">{row.paketCode || "Umum"}</p>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                          row.kat === "TWK"
                            ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                            : row.kat === "TIU"
                            ? "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                            : "bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300"
                        }`}
                      >
                        {row.kat}
                      </span>
                      <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mt-1">
                        {row.sub}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <p className="text-xs text-slate-800 dark:text-slate-200 line-clamp-2 leading-relaxed">
                        {row.q}
                      </p>
                      {row.pre && (
                        <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[10px] text-slate-500">
                          + Figural Pre
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 align-top font-mono text-xs font-bold">
                      {row.kat === "TKP" ? (
                        <span className="text-[11px] text-teal-700 dark:text-teal-300">
                          {row.scoreA}-{row.scoreB}-{row.scoreC}-{row.scoreD}-{row.scoreE}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                          Kunci: {row.correctKey}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <button
                        type="button"
                        onClick={() => toggleActive(row)}
                        className={`inline-flex items-center gap-1 text-xs font-bold cursor-pointer ${
                          row.isActive ? "text-emerald-600" : "text-slate-400"
                        }`}
                      >
                        {row.isActive ? (
                          <ToggleRight className="w-5 h-5" />
                        ) : (
                          <ToggleLeft className="w-5 h-5" />
                        )}
                        {row.isActive ? "Aktif" : "Draft"}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 align-top text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          href={`/admin/soal/${row.id}/edit`}
                          className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                          title="Edit Soal"
                        >
                          <Edit3 className="w-4 h-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(row)}
                          className="p-2 rounded-lg text-crimson-600 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
                          title="Hapus Soal"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>
                Halaman {page} dari {totalPages} ({total.toLocaleString("id-ID")} soal)
              </span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              >
                <option value={20}>20 / hal</option>
                <option value={50}>50 / hal</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" /> Prev
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="max-w-md w-full surface-elevated rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-extrabold text-navy-900 dark:text-white">
              Hapus Soal {deleteTarget.externalId}?
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Soal akan dihapus permanen dari database. Jika ingin menyembunyikannya sementara,
              gunakan tombol status <strong>Draft</strong>.
            </p>
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="flex-1 py-2.5 rounded-xl bg-crimson-600 hover:bg-crimson-700 text-white text-xs font-extrabold cursor-pointer"
              >
                Ya, Hapus Permanen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
