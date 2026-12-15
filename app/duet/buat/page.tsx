import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { DuetCreateClient } from "@/components/DuetCreateClient";

export const metadata = {
  title: "Buat Room Duet SKD CPNS",
};

export const dynamic = "force-dynamic";

export default async function DuetBuatPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <AppShell user={user}>
      <DuetCreateClient />
    </AppShell>
  );
}
