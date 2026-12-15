import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";

/**
 * DELETE /api/attempts/reset-all
 * Allows a user to reset all their own solo tryout attempts (TRYOUT_PAKET & TRYOUT_ACAK)
 * so they can start fresh from 0 with clean stats and full random unseen pool.
 */
export async function DELETE() {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  try {
    const res = await prisma.attempt.deleteMany({
      where: {
        userId: user.id,
        mode: { in: ["TRYOUT_PAKET", "TRYOUT_ACAK"] },
      },
    });

    return NextResponse.json({
      deletedCount: res.count,
      ok: true,
    });
  } catch (error) {
    console.error("Reset all attempts error:", error);
    return NextResponse.json({ error: "Gagal mereset riwayat." }, { status: 500 });
  }
}
