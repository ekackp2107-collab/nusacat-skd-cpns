import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";
import { rawImportQuestionSchema } from "@/lib/validation";
import { isValidTkpScorePermutation } from "@/lib/skd-scoring";
import { QuestionCategory } from "@prisma/client";

interface NormalizedImportRow {
  externalId: string;
  paketCode: string | null;
  kat: QuestionCategory;
  sub: string;
  q: string;
  pre: string | null;
  imageUrl: string | null;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  optionE: string;
  correctKey: string | null;
  scoreA: number | null;
  scoreB: number | null;
  scoreC: number | null;
  scoreD: number | null;
  scoreE: number | null;
  explanation: string;
}

function parseCsvText(csv: string): Record<string, string>[] {
  const rows: string[][] = [];
  let cur: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < csv.length; i++) {
    const ch = csv[i];
    const next = csv[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        cur.push(cell);
        cell = "";
      } else if (ch === "\n") {
        cur.push(cell.replace(/\r$/, ""));
        if (cur.some((v) => v.trim() !== "")) rows.push(cur);
        cur = [];
        cell = "";
      } else {
        cell += ch;
      }
    }
  }
  if (cell.length > 0 || cur.length > 0) {
    cur.push(cell.replace(/\r$/, ""));
    if (cur.some((v) => v.trim() !== "")) rows.push(cur);
  }

  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim());
  return rows.slice(1).map((r) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = (r[idx] ?? "").trim();
    });
    return obj;
  });
}

function convertCsvRowToRaw(row: Record<string, string>) {
  const kat = (row.kat || "").toUpperCase();
  return {
    id: row.id || row.externalId || "",
    paket: row.paket || row.paketCode || null,
    kat,
    sub: row.sub || "",
    q: row.q || "",
    pre: row.pre || null,
    imageUrl: row.imageUrl || null,
    o: {
      A: row.optionA || row.oA || "",
      B: row.optionB || row.oB || "",
      C: row.optionC || row.oC || "",
      D: row.optionD || row.oD || "",
      E: row.optionE || row.oE || "",
    },
    k: kat === "TKP" ? null : (row.k || row.correctKey || "").toUpperCase() || null,
    s:
      kat === "TKP"
        ? {
            A: Number(row.scoreA || row.sA || 0),
            B: Number(row.scoreB || row.sB || 0),
            C: Number(row.scoreC || row.sC || 0),
            D: Number(row.scoreD || row.sD || 0),
            E: Number(row.scoreE || row.sE || 0),
          }
        : null,
    p: row.p || row.explanation || "",
  };
}

export async function POST(request: NextRequest) {
  const { user, errorResponse } = await requireApiAdmin();
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await request.json();
    const format: "json" | "csv" = body.format === "csv" ? "csv" : "json";
    const dryRun: boolean = Boolean(body.dryRun);
    const duplicateMode: "skip" | "update" =
      body.duplicateMode === "update" ? "update" : "skip";
    const defaultPaket: string | null =
      typeof body.defaultPaket === "string" && body.defaultPaket.trim()
        ? body.defaultPaket.trim()
        : null;

    let rawList: unknown[] = [];
    if (format === "csv") {
      if (typeof body.csvText !== "string") {
        return NextResponse.json({ error: "csvText wajib diisi." }, { status: 400 });
      }
      rawList = parseCsvText(body.csvText).map(convertCsvRowToRaw);
    } else {
      if (Array.isArray(body.items)) {
        rawList = body.items;
      } else if (typeof body.jsonText === "string") {
        const parsedJson = JSON.parse(body.jsonText);
        rawList = Array.isArray(parsedJson) ? parsedJson : [parsedJson];
      } else {
        return NextResponse.json({ error: "Payload JSON harus berupa array soal." }, { status: 400 });
      }
    }

    if (rawList.length === 0) {
      return NextResponse.json({ error: "Tidak ada baris soal yang ditemukan." }, { status: 400 });
    }

    const validRows: NormalizedImportRow[] = [];
    const errors: Array<{ row: number; id: string; message: string }> = [];
    const seenInPayload = new Set<string>();

    rawList.forEach((raw, idx) => {
      const rowNum = idx + 1;
      const result = rawImportQuestionSchema.safeParse(raw);
      if (!result.success) {
        const rawId =
          typeof raw === "object" && raw !== null && "id" in raw
            ? String((raw as { id?: unknown }).id ?? "-")
            : "-";
        errors.push({
          row: rowNum,
          id: rawId,
          message: result.error.issues[0]?.message || "Struktur soal tidak valid",
        });
        return;
      }

      const d = result.data;
      if (seenInPayload.has(d.id)) {
        errors.push({
          row: rowNum,
          id: d.id,
          message: "Duplikat ID di dalam file import yang sama",
        });
        return;
      }
      seenInPayload.add(d.id);

      const isTkp = d.kat === "TKP";
      if (isTkp) {
        if (!d.s || !isValidTkpScorePermutation(d.s)) {
          errors.push({
            row: rowNum,
            id: d.id,
            message: "Bobot TKP harus permutasi unik 1, 2, 3, 4, 5",
          });
          return;
        }
      } else if (!d.k) {
        errors.push({
          row: rowNum,
          id: d.id,
          message: `Soal ${d.kat} wajib memiliki kunci jawaban k (A–E)`,
        });
        return;
      }

      validRows.push({
        externalId: d.id,
        paketCode: d.paket || defaultPaket || null,
        kat: d.kat,
        sub: d.sub,
        q: d.q,
        pre: d.pre ?? null,
        imageUrl: d.imageUrl ?? null,
        optionA: d.o.A,
        optionB: d.o.B,
        optionC: d.o.C,
        optionD: d.o.D,
        optionE: d.o.E,
        correctKey: isTkp ? null : (d.k ?? null),
        scoreA: isTkp ? (d.s?.A ?? null) : null,
        scoreB: isTkp ? (d.s?.B ?? null) : null,
        scoreC: isTkp ? (d.s?.C ?? null) : null,
        scoreD: isTkp ? (d.s?.D ?? null) : null,
        scoreE: isTkp ? (d.s?.E ?? null) : null,
        explanation: d.p,
      });
    });

    const existingRecords = await prisma.question.findMany({
      where: { externalId: { in: validRows.map((r) => r.externalId) } },
      select: { externalId: true },
    });
    const existingSet = new Set(existingRecords.map((r) => r.externalId));

    const newRows = validRows.filter((r) => !existingSet.has(r.externalId));
    const duplicateRows = validRows.filter((r) => existingSet.has(r.externalId));

    const categoryBreakdown = {
      TWK: validRows.filter((r) => r.kat === "TWK").length,
      TIU: validRows.filter((r) => r.kat === "TIU").length,
      TKP: validRows.filter((r) => r.kat === "TKP").length,
    };

    if (dryRun) {
      return NextResponse.json({
        dryRun: true,
        totalRows: rawList.length,
        validCount: validRows.length,
        newCount: newRows.length,
        duplicateCount: duplicateRows.length,
        errorCount: errors.length,
        categoryBreakdown,
        errors: errors.slice(0, 50),
        preview: validRows.slice(0, 8),
      });
    }

    // Commit to PostgreSQL in chunks
    let insertedCount = 0;
    let updatedCount = 0;
    const skippedCount = duplicateMode === "skip" ? duplicateRows.length : 0;

    if (newRows.length > 0) {
      const insertChunk = 50;
      for (let i = 0; i < newRows.length; i += insertChunk) {
        const chunk = newRows.slice(i, i + insertChunk);
        const res = await prisma.question.createMany({
          data: chunk.map((r) => ({
            ...r,
            isActive: true,
            createdById: user.id,
          })),
        });
        insertedCount += res.count;
      }
    }

    if (duplicateMode === "update" && duplicateRows.length > 0) {
      const chunkSize = 50;
      for (let i = 0; i < duplicateRows.length; i += chunkSize) {
        const chunk = duplicateRows.slice(i, i + chunkSize);
        await prisma.$transaction(
          chunk.map((r) =>
            prisma.question.update({
              where: { externalId: r.externalId },
              data: {
                paketCode: r.paketCode,
                kat: r.kat,
                sub: r.sub,
                q: r.q,
                pre: r.pre,
                imageUrl: r.imageUrl,
                optionA: r.optionA,
                optionB: r.optionB,
                optionC: r.optionC,
                optionD: r.optionD,
                optionE: r.optionE,
                correctKey: r.correctKey,
                scoreA: r.scoreA,
                scoreB: r.scoreB,
                scoreC: r.scoreC,
                scoreD: r.scoreD,
                scoreE: r.scoreE,
                explanation: r.explanation,
              },
            })
          )
        );
        updatedCount += chunk.length;
      }
    }

    return NextResponse.json({
      dryRun: false,
      insertedCount,
      updatedCount,
      skippedCount,
      errorCount: errors.length,
      categoryBreakdown,
      errors: errors.slice(0, 50),
    });
  } catch (error) {
    console.error("Admin import error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal memproses import soal." },
      { status: 400 }
    );
  }
}
