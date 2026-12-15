import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiUser, setSessionCookie } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(80),
  targetInstansi: z.string().trim().max(100).nullable().optional(),
});

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Password saat ini wajib diisi"),
    newPassword: z.string().min(8, "Password baru minimal 8 karakter").max(100),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Konfirmasi password baru tidak cocok",
    path: ["confirmPassword"],
  });

export async function PATCH(request: NextRequest) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await request.json();

    if (body.action === "change_password") {
      const parsed = changePasswordSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Data password tidak valid." },
          { status: 400 }
        );
      }

      const fullUser = await prisma.user.findUnique({ where: { id: user.id } });
      if (!fullUser || !verifyPassword(parsed.data.currentPassword, fullUser.passwordHash)) {
        return NextResponse.json(
          { error: "Password saat ini tidak sesuai." },
          { status: 400 }
        );
      }

      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: hashPassword(parsed.data.newPassword) },
      });

      return NextResponse.json({ message: "Password berhasil diperbarui." });
    }

    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data profil tidak valid." },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        name: parsed.data.name,
        targetInstansi: parsed.data.targetInstansi || null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        targetInstansi: true,
      },
    });

    await setSessionCookie({
      userId: updated.id,
      email: updated.email,
      name: updated.name,
      role: updated.role,
    });

    return NextResponse.json({ user: updated, message: "Profil berhasil disimpan." });
  } catch (err) {
    console.error("Profile update error:", err);
    return NextResponse.json({ error: "Gagal memperbarui profil." }, { status: 500 });
  }
}
