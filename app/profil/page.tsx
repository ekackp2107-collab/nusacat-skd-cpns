import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/AppShell";
import { ProfileClient } from "@/components/ProfileClient";

export const metadata = {
  title: "Profil Peserta",
};

export const dynamic = "force-dynamic";

export default async function ProfilPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [totalAttempts, passedCount, bookmarkCount] = await Promise.all([
    prisma.attempt.count({ where: { userId: user.id, status: "SUBMITTED" } }),
    prisma.attempt.count({
      where: { userId: user.id, status: "SUBMITTED", isPassedPg: true },
    }),
    prisma.questionBookmark.count({ where: { userId: user.id } }),
  ]);

  return (
    <AppShell user={user}>
      <ProfileClient
        user={{
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          targetInstansi: user.targetInstansi,
          createdAt: user.createdAt.toISOString(),
        }}
        stats={{ totalAttempts, passedCount, bookmarkCount }}
      />
    </AppShell>
  );
}
