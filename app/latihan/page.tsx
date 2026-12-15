import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { PracticeClient } from "@/components/PracticeClient";

export const metadata = {
  title: "Mode Latihan Soal & Pembahasan",
};

export const dynamic = "force-dynamic";

export default async function LatihanPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <AppShell user={user}>
      <Suspense fallback={<div className="h-64 rounded-2xl surface-card animate-pulse" />}>
        <PracticeClient />
      </Suspense>
    </AppShell>
  );
}
