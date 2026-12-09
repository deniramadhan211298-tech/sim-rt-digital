"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser, requireVerifiedUser } from "@/lib/auth";
import { queryPolling } from "@/lib/queries";
import { castVoteSchema, createPollSchema } from "@/lib/validators";
import { formatWibDateTime } from "@/lib/format";
import type { ActionResult } from "@/app/actions/auth";
import type { PaginatedResult, PollDTO } from "@/types/sim";

export async function fetchPollingAction(params?: {
  page?: number;
  pageSize?: number;
}): Promise<ActionResult<PaginatedResult<PollDTO>>> {
  try {
    const user = await getCurrentUser();
    const data = await queryPolling({
      ...params,
      noKkCurrent: user?.noKk ?? null,
    });
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal memuat polling e-voting.",
    };
  }
}

export async function createPollAction(
  input: unknown
): Promise<ActionResult<PollDTO>> {
  try {
    await requireVerifiedUser(["KETUA_RT"]);
    const parsed = createPollSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Data polling tidak valid.",
      };
    }

    const created = await prisma.evotingPolling.create({
      data: {
        judulMusyawarah: parsed.data.judulMusyawarah,
        deskripsi: parsed.data.deskripsi,
        opsi1: parsed.data.opsi1,
        opsi2: parsed.data.opsi2,
        opsi3: parsed.data.opsi3 || null,
        statusPoll: "AKTIF",
      },
    });

    revalidatePath("/");

    const options = [created.opsi1, created.opsi2, created.opsi3]
      .filter((x): x is string => Boolean(x))
      .map((label) => ({ label, count: 0, percentage: 0 }));

    return {
      ok: true,
      message: "Musyawarah E-Voting baru berhasil diterbitkan.",
      data: {
        id: created.id,
        judulMusyawarah: created.judulMusyawarah,
        deskripsi: created.deskripsi,
        statusPoll: created.statusPoll,
        tanggalBuatLabel: formatWibDateTime(created.tanggalBuat),
        totalSuara: 0,
        options,
        userVotedOption: null,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal membuat polling baru.",
    };
  }
}

const toggleSchema = z.object({
  pollId: z.string().min(1),
  statusPoll: z.enum(["AKTIF", "DITUTUP"]),
});

export async function togglePollStatusAction(
  input: unknown
): Promise<ActionResult<{ id: string; statusPoll: "AKTIF" | "DITUTUP" }>> {
  try {
    await requireVerifiedUser(["KETUA_RT"]);
    const parsed = toggleSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: "Payload status polling tidak valid." };
    }

    const updated = await prisma.evotingPolling.update({
      where: { id: parsed.data.pollId },
      data: { statusPoll: parsed.data.statusPoll },
      select: { id: true, statusPoll: true },
    });

    revalidatePath("/");

    return {
      ok: true,
      message: `Polling diubah menjadi ${updated.statusPoll}.`,
      data: updated,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal mengubah status polling.",
    };
  }
}

export async function castVoteAction(
  input: unknown
): Promise<ActionResult<PollDTO>> {
  try {
    const user = await requireVerifiedUser();
    const parsed = castVoteSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Pilihan voting tidak valid.",
      };
    }

    const poll = await prisma.evotingPolling.findUnique({
      where: { id: parsed.data.pollId },
    });

    if (!poll) {
      return { ok: false, error: "Polling musyawarah tidak ditemukan." };
    }

    if (poll.statusPoll !== "AKTIF") {
      return {
        ok: false,
        error: "Polling musyawarah ini sudah ditutup oleh Ketua RT.",
      };
    }

    const validOptions = [poll.opsi1, poll.opsi2, poll.opsi3].filter(
      (x): x is string => Boolean(x)
    );
    if (!validOptions.includes(parsed.data.pilihanOpsi)) {
      return { ok: false, error: "Opsi yang dipilih tidak terdaftar pada polling." };
    }

    try {
      await prisma.evotingSuara.create({
        data: {
          pollId: poll.id,
          noKk: user.noKk,
          pilihanOpsi: parsed.data.pilihanOpsi,
        },
      });
    } catch (dbErr: unknown) {
      if (
        typeof dbErr === "object" &&
        dbErr !== null &&
        "code" in dbErr &&
        (dbErr as { code?: string }).code === "P2002"
      ) {
        return {
          ok: false,
          error: `Nomor KK Anda (${user.noKk}) sudah memberikan suara pada musyawarah ini (1 KK = 1 Suara).`,
        };
      }
      throw dbErr;
    }

    const refreshed = await prisma.evotingPolling.findUniqueOrThrow({
      where: { id: poll.id },
      include: { suara: { select: { noKk: true, pilihanOpsi: true } } },
    });

    revalidatePath("/");

    const totalSuara = refreshed.suara.length;
    const options = validOptions.map((label) => {
      const count = refreshed.suara.filter((s) => s.pilihanOpsi === label).length;
      return {
        label,
        count,
        percentage: totalSuara > 0 ? Math.round((count / totalSuara) * 100) : 0,
      };
    });

    return {
      ok: true,
      message: `Suara KK ${user.noKk} berhasil direkam.`,
      data: {
        id: refreshed.id,
        judulMusyawarah: refreshed.judulMusyawarah,
        deskripsi: refreshed.deskripsi,
        statusPoll: refreshed.statusPoll,
        tanggalBuatLabel: formatWibDateTime(refreshed.tanggalBuat),
        totalSuara,
        options,
        userVotedOption: parsed.data.pilihanOpsi,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal menyimpan suara e-voting.",
    };
  }
}
