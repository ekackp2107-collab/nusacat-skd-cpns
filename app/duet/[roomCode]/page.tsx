import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { DuetLobbyClient } from "@/components/DuetLobbyClient";

export const metadata = {
  title: "Lobby Room Duet",
};

export const dynamic = "force-dynamic";

export default async function DuetRoomPage({
  params,
}: {
  params: Promise<{ roomCode: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { roomCode } = await params;

  return (
    <AppShell user={user}>
      <DuetLobbyClient roomCode={roomCode.toUpperCase()} />
    </AppShell>
  );
}
