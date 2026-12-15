import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { DuetResultClient } from "@/components/DuetResultClient";

export const metadata = {
  title: "Hasil & Papan Skor Duet",
};

export const dynamic = "force-dynamic";

export default async function DuetHasilPage({
  params,
}: {
  params: Promise<{ roomCode: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { roomCode } = await params;

  return (
    <AppShell user={user}>
      <DuetResultClient roomCode={roomCode.toUpperCase()} />
    </AppShell>
  );
}
