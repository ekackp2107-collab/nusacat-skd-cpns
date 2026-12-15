import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { ResultClient } from "@/components/ResultClient";

export const metadata = {
  title: "Hasil Tryout & Pembahasan Lengkap",
};

export const dynamic = "force-dynamic";

export default async function HasilPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { attemptId } = await params;

  return (
    <AppShell user={user}>
      <ResultClient attemptId={attemptId} />
    </AppShell>
  );
}
