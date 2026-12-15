import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAdmin } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { Prisma } from "@prisma/client";

export async function GET(request: NextRequest) {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search")?.trim() || "";
  const role = searchParams.get("role");

  const where: Prisma.UserWhereInput = {};
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { email: { contains: search } },
      { targetInstansi: { contains: search } },
    ];
  }
  if (role === "USER" || role === "ADMIN") {
    where.role = role;
  }

  const users = await prisma.user.findMany({
    where,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      targetInstansi: true,
      isActive: true,
      createdAt: true,
      attempts: {
        where: { status: "SUBMITTED" },
        select: {
          scoreTotal: true,
          isPassedPg: true,
          violationCount: true,
        },
      },
      _count: {
        select: {
          attempts: true,
          violations: true,
        },
      },
    },
  });

  return NextResponse.json({
    users: users.map((u) => {
      const bestScore = u.attempts.reduce((max, a) => Math.max(max, a.scoreTotal), 0);
      const passedCount = u.attempts.filter((a) => a.isPassedPg).length;
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        targetInstansi: u.targetInstansi,
        isActive: u.isActive,
        createdAt: u.createdAt,
        totalAttempts: u._count.attempts,
        submittedAttempts: u.attempts.length,
        passedCount,
        bestScore,
        totalViolations: u._count.violations,
      };
    }),
  });
}

export async function PATCH(request: NextRequest) {
  const { user: currentAdmin, errorResponse } = await requireApiAdmin();
  if (errorResponse || !currentAdmin) return errorResponse!;

  try {
    const body = await request.json();
    const { id, role, isActive, newPassword } = body as {
      id?: string;
      role?: "USER" | "ADMIN";
      isActive?: boolean;
      newPassword?: string;
    };

    if (!id) {
      return NextResponse.json({ error: "ID user wajib diisi." }, { status: 400 });
    }

    if (id === currentAdmin.id && (role === "USER" || isActive === false)) {
      return NextResponse.json(
        { error: "Anda tidak dapat menurunkan role atau menonaktifkan akun Anda sendiri." },
        { status: 400 }
      );
    }

    const data: Record<string, unknown> = {};
    if (role === "USER" || role === "ADMIN") data.role = role;
    if (typeof isActive === "boolean") data.isActive = isActive;
    if (typeof newPassword === "string" && newPassword.length >= 8) {
      data.passwordHash = hashPassword(newPassword);
    } else if (typeof newPassword === "string" && newPassword.length > 0) {
      return NextResponse.json(
        { error: "Password reset minimal 8 karakter." },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
      },
    });

    return NextResponse.json({ user: updated });
  } catch (error) {
    console.error("Admin update user error:", error);
    return NextResponse.json({ error: "Gagal memperbarui data user." }, { status: 500 });
  }
}
