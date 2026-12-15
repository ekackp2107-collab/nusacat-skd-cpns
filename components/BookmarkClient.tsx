"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Bookmark, Trash2, BookOpenCheck, ChevronDown, ChevronUp } from "lucide-react";
import { OPTION_KEYS, type OptionKey } from "@/lib/constants";
import { useToast } from "./ToastProvider";

interface BookmarkedItem {
  id: string;
  note: string | null;
  createdAt: string;
  question: {
    id: string;
    externalId: string;
    kat: "TWK" | "TIU" | "TKP";
    sub: string;
    q: string;
    pre: string | null;
    imageUrl: string | null;
    o: Record<OptionKey, string>;
    k: OptionKey | null;
    s: Record<OptionKey, number> | null;
    p: string;
  };
}

export function BookmarkClient({ initialItems }: { initialItems: BookmarkedItem[] }) {
  const { toast } = useToast();
  const [items, setItems] = useState(initialItems);
  const [filterKat, setFilterKat] = useState<"ALL" | "TWK" | "TIU" | "TKP">("ALL");
  const [expandedId, setExpandedId] = useState<string | null>(initialItems[0]?.id ?? null);

  const filtered = items.filter((i) => filterKat === "ALL" || i.question.kat === filterKat);

  const removeBookmark = async (questionId: string) => {
    const res = await fetch(`/api/bookmarks?questionId=${encodeURIComponent(questionId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setItems((prev) => prev.filter((item) => item.question.id !== questionId));
      toast({ title: "Bookmark dihapus", variant: "info" });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-amber-600 dark:text-amber-400">
            Koleksi Soal Sulit
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-navy-900 dark:text-white mt-1">
            Bookmark Soal ({items.length})
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Kumpulan soal yang Anda tandai dari Mode Latihan maupun Pembahasan Tryout.
          </p>
        </div>

        {items.length > 0 && (
          <Link
            href="/latihan?bookmarked=1"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-sm font-bold shrink-0"
          >
            <BookOpenCheck className="w-4 h-4" />
            <span>Latih Soal Bookmark</span>
          </Link>
        )}
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {(["ALL", "TWK", "TIU", "TKP"] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setFilterKat(k)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              filterKat === k
                ? "bg-navy-900 text-white border-navy-900 dark:bg-sky-500 dark:text-slate-950"
                : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
            }`}
          >
            {k === "ALL" ? `Semua (${items.length})` : k}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="surface-card rounded-2xl p-10 text-center space-y-3">
          <Bookmark className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-base font-bold text-slate-700 dark:text-slate-200">
            Belum ada soal tersimpan di kategori ini
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Klik tombol Bookmark saat berlatih soal atau meninjau hasil tryout untuk menyimpannya di sini.
          </p>
          <Link
            href="/latihan"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-navy-900 text-white text-xs font-bold mt-2"
          >
            Buka Mode Latihan
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const q = item.question;
            const open = expandedId === item.id;
            return (
              <div key={item.id} className="surface-card rounded-2xl overflow-hidden">
                <div className="p-4 sm:p-5 flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setExpandedId(open ? null : item.id)}
                    className="flex-1 text-left min-w-0 cursor-pointer"
                  >
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <span className="px-2 py-0.5 rounded text-[11px] font-extrabold bg-navy-100 dark:bg-sky-950 text-navy-900 dark:text-sky-300">
                        {q.kat}
                      </span>
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {q.sub}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {q.externalId}
                      </span>
                    </div>
                    <p className="text-sm sm:text-[15px] font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                      {q.q}
                    </p>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setExpandedId(open ? null : item.id)}
                      aria-label="Toggle detail"
                      className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeBookmark(q.id)}
                      aria-label="Hapus bookmark"
                      className="p-2 rounded-lg text-slate-400 hover:text-crimson-600 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {open && (
                  <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-4">
                    {q.pre && (
                      <pre className="figural-pre rounded-xl bg-slate-100 dark:bg-slate-900 p-3.5 text-slate-900 dark:text-slate-100">
                        {q.pre}
                      </pre>
                    )}

                    <div className="space-y-2">
                      {OPTION_KEYS.map((opt) => {
                        const isBest =
                          q.kat === "TKP" ? q.s?.[opt] === 5 : q.k === opt;
                        return (
                          <div
                            key={opt}
                            className={`rounded-xl px-3.5 py-2.5 text-sm flex items-start justify-between gap-2 border ${
                              isBest
                                ? "border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 font-semibold text-emerald-950 dark:text-emerald-100"
                                : "border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                            }`}
                          >
                            <span>
                              <strong className="font-mono mr-2">{opt}.</strong>
                              {q.o[opt]}
                            </span>
                            {q.kat === "TKP" && q.s && (
                              <span className="font-mono text-xs font-bold shrink-0">
                                +{q.s[opt]}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-4 border border-slate-200 dark:border-slate-800">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                        Pembahasan
                      </p>
                      <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                        {q.p}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
