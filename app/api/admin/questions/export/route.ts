import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";
import { QuestionCategory } from "@prisma/client";

function escapeCsvCell(val: string | number | null | undefined): string {
  const str = val == null ? "" : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(request: NextRequest) {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format") === "csv" ? "csv" : "json";
  const kat = searchParams.get("kat")?.toUpperCase();
  const paket = searchParams.get("paket")?.trim();

  const where: { kat?: QuestionCategory; paketCode?: string } = {};
  if (kat === "TWK" || kat === "TIU" || kat === "TKP") {
    where.kat = kat;
  }
  if (paket && paket !== "ALL") {
    where.paketCode = paket;
  }

  const questions = await prisma.question.findMany({
    where,
    orderBy: [{ paketCode: "asc" }, { externalId: "asc" }],
  });

  if (format === "csv") {
    const header = [
      "id",
      "paket",
      "kat",
      "sub",
      "q",
      "pre",
      "imageUrl",
      "optionA",
      "optionB",
      "optionC",
      "optionD",
      "optionE",
      "k",
      "scoreA",
      "scoreB",
      "scoreC",
      "scoreD",
      "scoreE",
      "p",
    ].join(",");

    const lines = questions.map((item) =>
      [
        item.externalId,
        item.paketCode,
        item.kat,
        item.sub,
        item.q,
        item.pre,
        item.imageUrl,
        item.optionA,
        item.optionB,
        item.optionC,
        item.optionD,
        item.optionE,
        item.correctKey,
        item.scoreA,
        item.scoreB,
        item.scoreC,
        item.scoreD,
        item.scoreE,
        item.explanation,
      ]
        .map(escapeCsvCell)
        .join(",")
    );

    const csvContent = [header, ...lines].join("\n");
    return new NextResponse(csvContent, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="bank-soal-nusacat-${Date.now()}.csv"`,
      },
    });
  }

  const jsonPayload = questions.map((item) => {
    const base: Record<string, unknown> = {
      id: item.externalId,
      paket: item.paketCode,
      kat: item.kat,
      sub: item.sub,
      q: item.q,
      o: {
        A: item.optionA,
        B: item.optionB,
        C: item.optionC,
        D: item.optionD,
        E: item.optionE,
      },
    };
    if (item.pre) base.pre = item.pre;
    if (item.imageUrl) base.imageUrl = item.imageUrl;
    if (item.kat === "TKP") {
      base.s = {
        A: item.scoreA,
        B: item.scoreB,
        C: item.scoreC,
        D: item.scoreD,
        E: item.scoreE,
      };
    } else {
      base.k = item.correctKey;
    }
    base.p = item.explanation;
    return base;
  });

  return new NextResponse(JSON.stringify(jsonPayload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="bank-soal-nusacat-${Date.now()}.json"`,
    },
  });
}
