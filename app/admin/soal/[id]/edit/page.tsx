import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { QuestionFormClient } from "@/components/admin/QuestionFormClient";
import type { OptionKey } from "@/lib/constants";

export const metadata = {
  title: "Edit Soal | Admin",
};

export const dynamic = "force-dynamic";

export default async function AdminEditSoalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [question, packages] = await Promise.all([
    prisma.question.findUnique({ where: { id } }),
    prisma.tryoutPackage.findMany({
      select: { code: true, title: true },
      orderBy: { code: "asc" },
    }),
  ]);

  if (!question) notFound();

  return (
    <QuestionFormClient
      mode="edit"
      packages={packages}
      initial={{
        id: question.id,
        externalId: question.externalId,
        paketCode: question.paketCode ?? "",
        kat: question.kat,
        sub: question.sub,
        q: question.q,
        pre: question.pre ?? "",
        imageUrl: question.imageUrl ?? "",
        optionA: question.optionA,
        optionB: question.optionB,
        optionC: question.optionC,
        optionD: question.optionD,
        optionE: question.optionE,
        correctKey: (question.correctKey as OptionKey) ?? "A",
        scoreA: question.scoreA ?? 5,
        scoreB: question.scoreB ?? 4,
        scoreC: question.scoreC ?? 3,
        scoreD: question.scoreD ?? 2,
        scoreE: question.scoreE ?? 1,
        explanation: question.explanation,
        isActive: question.isActive,
      }}
    />
  );
}
