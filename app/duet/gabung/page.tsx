import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { DuetJoinClient } from "@/components/DuetJoinClient";

export const metadata = {
  title: "Gabung Room Duet",
};

export const dynamic = "force-dynamic";

export default async function DuetGabungPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <AppShell user={user}>
      <DuetJoinClient />
    </AppShell>
  );
}
