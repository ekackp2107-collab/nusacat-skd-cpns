import fs from "node:fs";
import path from "node:path";
import { PrismaClient, QuestionCategory, UserRole } from "@prisma/client";
import { hashPassword } from "../lib/password";

const prisma = new PrismaClient();

interface RawQuestion {
  id: string;
  paket?: string;
  kat: "TWK" | "TIU" | "TKP";
  sub: string;
  q: string;
  pre?: string | null;
  imageUrl?: string | null;
  o: {
    A: string;
    B: string;
    C: string;
    D: string;
    E: string;
  };
  k?: "A" | "B" | "C" | "D" | "E";
  s?: {
    A: number;
    B: number;
    C: number;
    D: number;
    E: number;
  };
  p: string;
}

const PACKAGE_DESCRIPTIONS: Record<string, { title: string; description: string }> = {
  "paket-01": {
    title: "Paket Tryout 01 — Fondasi SKD Nasional",
    description: "Simulasi CAT BKN penuh 110 soal (30 TWK, 35 TIU, 45 TKP) standar KepmenPANRB No. 674/2026.",
  },
  "paket-02": {
    title: "Paket Tryout 02 — Pemantapan Penalaran & Integritas",
    description: "Fokus penguatan silogisme, numerik, pilar negara, dan studi kasus pelayanan publik.",
  },
  "paket-03": {
    title: "Paket Tryout 03 — Akselerasi Figural & Analitis",
    description: "Latihan keseimbangan kecepatan hitung, pola figural serial, dan profesionalisme ASN.",
  },
  "paket-04": {
    title: "Paket Tryout 04 — Simulasi HOTS Kebangsaan",
    description: "Skenario implementatif bela negara, bahasa Indonesia baku, dan jejaring kerja.",
  },
  "paket-05": {
    title: "Paket Tryout 05 — Evaluasi Paruh Persiapan",
    description: "Paket kalibrasi target ambang batas TWK ≥ 65, TIU ≥ 80, dan TKP ≥ 166.",
  },
  "paket-06": {
    title: "Paket Tryout 06 — Fokus TIK & Anti Radikalisme",
    description: "Pendalaman transformasi digital birokrasi, literasi sosial budaya, dan deret angka.",
  },
  "paket-07": {
    title: "Paket Tryout 07 — Ketahanan Konsentrasi 100 Menit",
    description: "Dirancang menyerupai ritme ujian resmi CAT BKN dengan variasi sub-materi merata.",
  },
  "paket-08": {
    title: "Paket Tryout 08 — Penguatan Perbandingan & Soal Cerita",
    description: "Kombinasi soal cerita kuantitatif, nasionalisme, dan dilema etika pelayanan.",
  },
  "paket-09": {
    title: "Paket Tryout 09 — Pra-Final Kompetisi SKD",
    description: "Simulasi kompetitif untuk menguji konsistensi kelulusan passing grade ketiga subtes.",
  },
  "paket-10": {
    title: "Paket Tryout 10 — Grand Tryout CAT BKN 2026",
    description: "Paket puncak terkurasi dengan 110 butir tervalidasi penuh dari bank soal open-source JalurASN.",
  },
};

async function main() {
  console.log("🚀 Memulai seeding database NusaCAT SKD CPNS 2026...");

  const adminEmail = (process.env.ADMIN_EMAIL || "admin@nusacat.id").toLowerCase().trim();
  const adminPassword = process.env.ADMIN_PASSWORD || "AdminCPNS2026!";
  const saputraEmail = (process.env.USER1_EMAIL || "saputra@nusacat.id").toLowerCase().trim();
  const saputraPassword = process.env.USER1_PASSWORD || "SaputraCPNS2026!";
  const leoniEmail = (process.env.USER2_EMAIL || "leoni@nusacat.id").toLowerCase().trim();
  const leoniPassword = process.env.USER2_PASSWORD || "LeoniCPNS2026!";

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: "Admin NusaCAT",
      passwordHash: hashPassword(adminPassword),
      role: UserRole.ADMIN,
      isActive: true,
    },
    create: {
      name: "Admin NusaCAT",
      email: adminEmail,
      passwordHash: hashPassword(adminPassword),
      role: UserRole.ADMIN,
      targetInstansi: "Badan Kepegawaian Negara (Pengelola)",
      isActive: true,
    },
  });
  console.log(`✅ Akun ADMIN siap: ${admin.email}`);

  const saputra = await prisma.user.upsert({
    where: { email: saputraEmail },
    update: {
      name: "Saputra",
      passwordHash: hashPassword(saputraPassword),
      role: UserRole.USER,
      isActive: true,
    },
    create: {
      name: "Saputra",
      email: saputraEmail,
      passwordHash: hashPassword(saputraPassword),
      role: UserRole.USER,
      targetInstansi: "Kementerian Keuangan RI",
      isActive: true,
    },
  });
  console.log(`✅ Akun USER 1 siap: ${saputra.name} (${saputra.email})`);

  const leoni = await prisma.user.upsert({
    where: { email: leoniEmail },
    update: {
      name: "Leoni",
      passwordHash: hashPassword(leoniPassword),
      role: UserRole.USER,
      isActive: true,
    },
    create: {
      name: "Leoni",
      email: leoniEmail,
      passwordHash: hashPassword(leoniPassword),
      role: UserRole.USER,
      targetInstansi: "Kementerian Kesehatan RI",
      isActive: true,
    },
  });
  console.log(`✅ Akun USER 2 siap: ${leoni.name} (${leoni.email})`);

  // 1. Create 10 curated Tryout Packages
  for (let i = 1; i <= 10; i++) {
    const code = `paket-${String(i).padStart(2, "0")}`;
    const meta = PACKAGE_DESCRIPTIONS[code] || {
      title: `Paket Tryout ${String(i).padStart(2, "0")}`,
      description: "Paket simulasi SKD CPNS 110 soal dalam 100 menit.",
    };
    await prisma.tryoutPackage.upsert({
      where: { code },
      update: {
        title: meta.title,
        description: meta.description,
        durationSeconds: 6000,
        isActive: true,
      },
      create: {
        code,
        title: meta.title,
        description: meta.description,
        durationSeconds: 6000,
        isActive: true,
      },
    });
  }
  console.log("✅ 10 Paket Tryout (paket-01 s.d. paket-10) siap.");

  // 2. Load and upsert all 1,100 validated questions
  const jsonPath = path.join(process.cwd(), "data", "bank_soal_skd_cpns_1100_validated.json");
  if (!fs.existsSync(jsonPath)) {
    throw new Error(`File bank soal tidak ditemukan di: ${jsonPath}`);
  }

  const rawText = fs.readFileSync(jsonPath, "utf-8");
  const rawQuestions = JSON.parse(rawText) as RawQuestion[];
  console.log(`📚 Membaca ${rawQuestions.length} soal tervalidasi dari JSON...`);

  const batchSize = 100;
  let processed = 0;

  for (let i = 0; i < rawQuestions.length; i += batchSize) {
    const chunk = rawQuestions.slice(i, i + batchSize);
    await prisma.$transaction(
      chunk.map((item) => {
        const isTkp = item.kat === "TKP";
        return prisma.question.upsert({
          where: { externalId: item.id },
          update: {
            paketCode: item.paket ?? null,
            kat: item.kat as QuestionCategory,
            sub: item.sub,
            q: item.q,
            pre: item.pre ?? null,
            imageUrl: item.imageUrl ?? null,
            optionA: item.o.A,
            optionB: item.o.B,
            optionC: item.o.C,
            optionD: item.o.D,
            optionE: item.o.E,
            correctKey: isTkp ? null : (item.k ?? null),
            scoreA: isTkp ? (item.s?.A ?? null) : null,
            scoreB: isTkp ? (item.s?.B ?? null) : null,
            scoreC: isTkp ? (item.s?.C ?? null) : null,
            scoreD: isTkp ? (item.s?.D ?? null) : null,
            scoreE: isTkp ? (item.s?.E ?? null) : null,
            explanation: item.p,
            isActive: true,
          },
          create: {
            externalId: item.id,
            paketCode: item.paket ?? null,
            kat: item.kat as QuestionCategory,
            sub: item.sub,
            q: item.q,
            pre: item.pre ?? null,
            imageUrl: item.imageUrl ?? null,
            optionA: item.o.A,
            optionB: item.o.B,
            optionC: item.o.C,
            optionD: item.o.D,
            optionE: item.o.E,
            correctKey: isTkp ? null : (item.k ?? null),
            scoreA: isTkp ? (item.s?.A ?? null) : null,
            scoreB: isTkp ? (item.s?.B ?? null) : null,
            scoreC: isTkp ? (item.s?.C ?? null) : null,
            scoreD: isTkp ? (item.s?.D ?? null) : null,
            scoreE: isTkp ? (item.s?.E ?? null) : null,
            explanation: item.p,
            isActive: true,
            createdById: admin.id,
          },
        });
      })
    );
    processed += chunk.length;
    console.log(`   -> ${processed}/${rawQuestions.length} soal tersimpan...`);
  }

  const [twkCount, tiuCount, tkpCount] = await Promise.all([
    prisma.question.count({ where: { kat: "TWK", isActive: true } }),
    prisma.question.count({ where: { kat: "TIU", isActive: true } }),
    prisma.question.count({ where: { kat: "TKP", isActive: true } }),
  ]);

  console.log(
    `🎉 Seeding selesai! Total aktif: ${twkCount + tiuCount + tkpCount} soal (TWK=${twkCount}, TIU=${tiuCount}, TKP=${tkpCount}).`
  );
}

main()
  .catch((err) => {
    console.error("❌ Seeding gagal:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
