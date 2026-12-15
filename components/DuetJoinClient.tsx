"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, KeyRound, ArrowRight, Loader2 } from "lucide-react";
import { useToast } from "./ToastProvider";

export function DuetJoinClient() {
  const router = useRouter();
  const { toast } = useToast();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (cleaned.length < 4) {
      setError("Masukkan kode room 6 karakter yang valid.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/duet/rooms/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: cleaned }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal bergabung ke room.");
        return;
      }
      toast({ title: `Berhasil bergabung ke Room ${data.code}`, variant: "success" });
      router.push(`/duet/${data.code}`);
    } catch {
      setError("Koneksi gagal. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto space-y-6 animate-fade-up">
      <div className="flex items-center gap-3">
        <Link
          href="/duet"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-xl font-extrabold text-navy-900 dark:text-white">
            Gabung Room Duet
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Masukkan 6 karakter kode undangan dari Host room.
          </p>
        </div>
      </div>

      <form onSubmit={handleJoin} className="surface-elevated rounded-2xl p-6 space-y-5">
        <div className="h-12 w-12 rounded-2xl bg-crimson-50 dark:bg-red-950/60 text-crimson-600 dark:text-red-400 flex items-center justify-center mx-auto">
          <KeyRound className="w-6 h-6" />
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <div>
          <label
            htmlFor="join-code"
            className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2 text-center"
          >
            Kode Room (6 Karakter)
          </label>
          <input
            id="join-code"
            type="text"
            required
            maxLength={8}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
            placeholder="ASN84K"
            className="w-full px-4 py-4 rounded-xl border-2 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/70 text-center font-mono text-2xl font-extrabold tracking-[0.28em] uppercase text-navy-900 dark:text-white focus:outline-none focus:border-navy-900 dark:focus:border-sky-400"
          />
        </div>

        <button
          id="join-duet-submit-btn"
          type="submit"
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-navy-900 hover:bg-navy-800 disabled:opacity-60 text-white font-extrabold text-sm cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Memeriksa Room...</span>
            </>
          ) : (
            <>
              <span>Masuk ke Lobby Room</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>
    </div>
  );
}
