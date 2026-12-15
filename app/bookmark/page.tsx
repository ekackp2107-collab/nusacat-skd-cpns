import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/AppShell";
import { BookmarkClient } from "@/components/BookmarkClient";
import type { OptionKey } from "@/lib/constants";

export const metadata = {
  title: "Bookmark Soal Sulit",
};

export const dynamic = "force-dynamic";

export default async function BookmarkPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const items = await prisma.questionBookmark.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { question: true },
  });

  const serialized = items.map((b) => ({
    id: b.id,
    note: b.note,
    createdAt: b.createdAt.toISOString(),
    question: {
      id: b.question.id,
      externalId: b.question.externalId,
      kat: b.question.kat,
      sub: b.question.sub,
      q: b.question.q,
      pre: b.question.pre,
      imageUrl: b.question.imageUrl,
      o: {
        A: b.question.optionA,
        B: b.question.optionB,
        C: b.question.optionC,
        D: b.question.optionD,
        E: b.question.optionE,
      },
      k: (b.question.correctKey as OptionKey | null) ?? null,
      s:
        b.question.kat === "TKP"
          ? {
              A: b.question.scoreA ?? 0,
              B: b.question.scoreB ?? 0,
              C: b.question.scoreC ?? 0,
              D: b.question.scoreD ?? 0,
              E: b.question.scoreE ?? 0,
            }
          : null,
      p: b.question.explanation,
    },
  }));

  return (
    <AppShell user={user}>
      <BookmarkClient initialItems={serialized} />
    </AppShell>
  );
}
