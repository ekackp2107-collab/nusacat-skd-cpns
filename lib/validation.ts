import { z } from "zod";
import { isValidTkpScorePermutation } from "./skd-scoring";

export const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid").toLowerCase(),
  password: z.string().min(1, "Password wajib diisi"),
});

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Nama lengkap minimal 2 karakter")
      .max(80, "Nama terlalu panjang"),
    email: z.string().trim().email("Format email tidak valid").toLowerCase(),
    targetInstansi: z.string().trim().max(100).optional().or(z.literal("")),
    password: z
      .string()
      .min(8, "Password minimal 8 karakter")
      .max(100, "Password maksimal 100 karakter"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi password tidak cocok",
    path: ["confirmPassword"],
  });

export const questionUpsertSchema = z
  .object({
    externalId: z.string().trim().min(2, "ID Soal minimal 2 karakter").max(60),
    paketCode: z.string().trim().max(40).nullable().optional(),
    kat: z.enum(["TWK", "TIU", "TKP"]),
    sub: z.string().trim().min(2, "Sub-materi wajib diisi").max(80),
    q: z.string().trim().min(5, "Teks pertanyaan terlalu pendek"),
    pre: z.string().nullable().optional(),
    imageUrl: z
      .string()
      .trim()
      .url("URL gambar tidak valid")
      .nullable()
      .optional()
      .or(z.literal("")),
    optionA: z.string().trim().min(1, "Opsi A wajib diisi"),
    optionB: z.string().trim().min(1, "Opsi B wajib diisi"),
    optionC: z.string().trim().min(1, "Opsi C wajib diisi"),
    optionD: z.string().trim().min(1, "Opsi D wajib diisi"),
    optionE: z.string().trim().min(1, "Opsi E wajib diisi"),
    correctKey: z.enum(["A", "B", "C", "D", "E"]).nullable().optional(),
    scoreA: z.coerce.number().int().min(1).max(5).nullable().optional(),
    scoreB: z.coerce.number().int().min(1).max(5).nullable().optional(),
    scoreC: z.coerce.number().int().min(1).max(5).nullable().optional(),
    scoreD: z.coerce.number().int().min(1).max(5).nullable().optional(),
    scoreE: z.coerce.number().int().min(1).max(5).nullable().optional(),
    explanation: z.string().trim().min(5, "Pembahasan wajib diisi"),
    isActive: z.boolean().optional().default(true),
  })
  .superRefine((data, ctx) => {
    if (data.kat === "TKP") {
      if (
        data.scoreA == null ||
        data.scoreB == null ||
        data.scoreC == null ||
        data.scoreD == null ||
        data.scoreE == null
      ) {
        ctx.addIssue({
          code: "custom",
          message: "Soal TKP wajib mengisi bobot skor 1–5 untuk seluruh opsi A–E",
          path: ["scoreA"],
        });
        return;
      }
      if (
        !isValidTkpScorePermutation({
          A: data.scoreA,
          B: data.scoreB,
          C: data.scoreC,
          D: data.scoreD,
          E: data.scoreE,
        })
      ) {
        ctx.addIssue({
          code: "custom",
          message: "Bobot TKP A–E harus berupa permutasi unik angka 1, 2, 3, 4, 5 (tidak boleh ganda)",
          path: ["scoreA"],
        });
      }
    } else {
      if (!data.correctKey) {
        ctx.addIssue({
          code: "custom",
          message: `Soal ${data.kat} wajib memiliki 1 kunci jawaban (A–E)`,
          path: ["correctKey"],
        });
      }
    }
  });

export const rawImportQuestionSchema = z.object({
  id: z.string().trim().min(2),
  paket: z.string().trim().optional().nullable(),
  kat: z.enum(["TWK", "TIU", "TKP"]),
  sub: z.string().trim().min(2),
  q: z.string().trim().min(3),
  pre: z.string().optional().nullable(),
  imageUrl: z.string().optional().nullable(),
  o: z.object({
    A: z.string().trim().min(1),
    B: z.string().trim().min(1),
    C: z.string().trim().min(1),
    D: z.string().trim().min(1),
    E: z.string().trim().min(1),
  }),
  k: z.enum(["A", "B", "C", "D", "E"]).optional().nullable(),
  s: z
    .object({
      A: z.coerce.number().int().min(1).max(5),
      B: z.coerce.number().int().min(1).max(5),
      C: z.coerce.number().int().min(1).max(5),
      D: z.coerce.number().int().min(1).max(5),
      E: z.coerce.number().int().min(1).max(5),
    })
    .optional()
    .nullable(),
  p: z.string().trim().min(3),
});

export const createDuetRoomSchema = z.object({
  title: z.string().trim().min(3, "Nama room minimal 3 karakter").max(80),
  format: z.enum(["STANDARD_110", "SPRINT_55"]).default("STANDARD_110"),
  randomMode: z
    .enum(["DIFFERENT_RANDOM_PER_USER", "SAME_SET_SHUFFLED"])
    .default("DIFFERENT_RANDOM_PER_USER"),
  maxParticipants: z.coerce.number().int().min(2).max(10).default(2),
  antiCheatStrict: z.boolean().default(true),
});

export const saveAnswerSchema = z.object({
  questionId: z.string().min(1),
  selectedOption: z.enum(["A", "B", "C", "D", "E"]).nullable().optional(),
  isFlagged: z.boolean().optional(),
  timeSpentDeltaSec: z.number().int().min(0).max(600).optional(),
});

export const violationSchema = z.object({
  type: z.enum([
    "TAB_SWITCH",
    "WINDOW_BLUR",
    "EXIT_FULLSCREEN",
    "COPY_ATTEMPT",
    "CONTEXT_MENU",
    "DEVTOOLS_SHORTCUT",
    "SCREENSHOT_KEY",
    "MULTI_TAB",
  ]),
  detail: z.string().max(300).optional(),
  questionIndex: z.number().int().min(1).max(200).optional(),
});
