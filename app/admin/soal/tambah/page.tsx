import { prisma } from "@/lib/prisma";
import { QuestionFormClient } from "@/components/admin/QuestionFormClient";

export const metadata = {
  title: "Tambah Soal | Admin",
};

export const dynamic = "force-dynamic";

export default async function AdminTambahSoalPage() {
  const packages = await prisma.tryoutPackage.findMany({
    select: { code: true, title: true },
    orderBy: { code: "asc" },
  });

  return <QuestionFormClient mode="create" packages={packages} />;
}
