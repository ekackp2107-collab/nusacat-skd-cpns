import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { ExamRoomClient } from "@/components/ExamRoomClient";

export const metadata = {
  title: "Ruang Ujian CAT BKN",
};

export const dynamic = "force-dynamic";

export default async function UjianPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { attemptId } = await params;
  return <ExamRoomClient attemptId={attemptId} />;
}
