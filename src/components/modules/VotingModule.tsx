"use client";

import React, { useCallback, useState } from "react";
import {
  CheckCircle2,
  Lock,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  Vote,
} from "lucide-react";
import {
  castVoteAction,
  createPollAction,
  fetchPollingAction,
  togglePollStatusAction,
} from "@/app/actions/voting";
import type { SessionUser } from "@/lib/auth";
import type { PaginatedResult, PollDTO } from "@/types/sim";
import { useToast } from "@/components/ui/ToastProvider";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { SkeletonList } from "@/components/ui/Skeleton";

interface VotingModuleProps {
  currentUser: SessionUser | null;
  initialData: PaginatedResult<PollDTO>;
  onOpenAuth: () => void;
}

export function VotingModule({
  currentUser,
  initialData,
  onOpenAuth,
}: VotingModuleProps) {
  const { showToast } = useToast();
  const [data, setData] = useState<PaginatedResult<PollDTO>>(initialData);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [votingBusy, setVotingBusy] = useState(false);

  const [judul, setJudul] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [opsi1, setOpsi1] = useState("");
  const [opsi2, setOpsi2] = useState("");
  const [opsi3, setOpsi3] = useState("");

  const [pendingVote, setPendingVote] = useState<{
    poll: PollDTO;
    option: string;
  } | null>(null);

  const isKetuaRt = currentUser?.role === "KETUA_RT";
  const isVerified = currentUser?.statusVerifikasi === "TERVERIFIKASI";

  const loadPolls = useCallback(
    async (page = 1, append = false) => {
      setLoading(true);
      try {
        const res = await fetchPollingAction({ page, pageSize: 6 });
        if (!res.ok) {
          showToast("Gagal Memuat Polling", "error", res.error);
          return;
        }
        setData((prev) =>
          append
            ? { ...res.data, items: [...prev.items, ...res.data.items] }
            : res.data
        );
      } finally {
        setLoading(false);
      }
    },
    [showToast]
  );

  async function handleCreatePoll(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await createPollAction({
        judulMusyawarah: judul,
        deskripsi,
        opsi1,
        opsi2,
        opsi3: opsi3.trim() || null,
      });
      if (!res.ok) {
        showToast("Gagal Membuat Polling", "error", res.error);
        return;
      }
      setData((prev) => ({
        ...prev,
        total: prev.total + 1,
        items: [res.data, ...prev.items],
      }));
      setJudul("");
      setDeskripsi("");
      setOpsi1("");
      setOpsi2("");
      setOpsi3("");
      showToast("Polling Diterbitkan", "success", res.message);
    } finally {
      setCreating(false);
    }
  }

  async function confirmCastVote() {
    if (!pendingVote) return;
    setVotingBusy(true);
    try {
      const res = await castVoteAction({
        pollId: pendingVote.poll.id,
        pilihanOpsi: pendingVote.option,
      });
      if (!res.ok) {
        showToast("Vote Ditolak", "error", res.error);
        setPendingVote(null);
        return;
      }
      setData((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.id === pendingVote.poll.id ? res.data : item
        ),
      }));
      showToast("Suara Tersimpan", "success", res.message);
      setPendingVote(null);
    } finally {
      setVotingBusy(false);
    }
  }

  async function handleTogglePoll(poll: PollDTO) {
    const nextStatus = poll.statusPoll === "AKTIF" ? "DITUTUP" : "AKTIF";
    const res = await togglePollStatusAction({
      pollId: poll.id,
      statusPoll: nextStatus,
    });
    if (!res.ok) {
      showToast("Gagal Mengubah Status", "error", res.error);
      return;
    }
    setData((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === poll.id ? { ...item, statusPoll: res.data.statusPoll } : item
      ),
    }));
    showToast("Status Polling Diperbarui", "success", res.message);
  }

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Vote className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-heading text-xl font-bold text-slate-50">
                Musyawarah Warga & E-Voting (1 KK = 1 Suara)
              </h2>
              <p className="text-xs text-slate-400">
                Dilindungi unique constraint PostgreSQL pada kombinasi Poll ID & Nomor KK
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => loadPolls(1, false)}
            disabled={loading}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-500/25 bg-white/5 px-3 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            Refresh Hasil
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {isKetuaRt && (
          <div className="glass-card rounded-2xl p-5 lg:col-span-1">
            <div className="flex items-center gap-2">
              <PlusCircle className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              <h3 className="font-heading text-lg font-bold text-slate-50">
                Buat Polling Musyawarah
              </h3>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Khusus Ketua RT untuk membuka pemungutan suara warga baru.
            </p>

            <form onSubmit={handleCreatePoll} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  Judul Musyawarah
                </label>
                <input
                  type="text"
                  required
                  minLength={5}
                  value={judul}
                  onChange={(e) => setJudul(e.target.value)}
                  placeholder="Contoh: Penambahan Portal Otomatis..."
                  className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  Deskripsi Latar Belakang
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={10}
                  value={deskripsi}
                  onChange={(e) => setDeskripsi(e.target.value)}
                  placeholder="Jelaskan konteks keputusan yang akan divoting..."
                  className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  Pilihan Opsi 1
                </label>
                <input
                  type="text"
                  required
                  value={opsi1}
                  onChange={(e) => setOpsi1(e.target.value)}
                  placeholder="Opsi pertama"
                  className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  Pilihan Opsi 2
                </label>
                <input
                  type="text"
                  required
                  value={opsi2}
                  onChange={(e) => setOpsi2(e.target.value)}
                  placeholder="Opsi kedua"
                  className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  Pilihan Opsi 3 (Opsional)
                </label>
                <input
                  type="text"
                  value={opsi3}
                  onChange={(e) => setOpsi3(e.target.value)}
                  placeholder="Kosongkan jika hanya 2 opsi"
                  className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={creating}
                className="min-h-[44px] w-full rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
              >
                {creating ? "Menerbitkan..." : "Buka Polling E-Voting"}
              </button>
            </form>
          </div>
        )}

        <div className={isKetuaRt ? "space-y-4 lg:col-span-2" : "space-y-4 lg:col-span-3"}>
          {loading && data.items.length === 0 ? (
            <SkeletonList rows={2} />
          ) : data.items.length === 0 ? (
            <div className="glass-card rounded-2xl p-6 text-center text-sm text-slate-400">
              Belum ada agenda musyawarah e-voting.
            </div>
          ) : (
            data.items.map((poll) => {
              const isActive = poll.statusPoll === "AKTIF";
              const alreadyVoted = Boolean(poll.userVotedOption);

              return (
                <article
                  key={poll.id}
                  className="glass-card rounded-2xl p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                            isActive
                              ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                              : "border-slate-400/30 bg-slate-500/15 text-slate-300"
                          }`}
                        >
                          {poll.statusPoll}
                        </span>
                        <span className="text-xs text-slate-400">
                          {poll.tanggalBuatLabel}
                        </span>
                      </div>
                      <h3 className="mt-1.5 font-heading text-lg font-bold text-slate-50">
                        {poll.judulMusyawarah}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-slate-300">
                        {poll.deskripsi}
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/20 bg-[#0b1913] px-3 py-1.5 text-xs font-bold tabular-nums text-emerald-300">
                        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                        {poll.totalSuara} Suara KK
                      </span>
                    </div>
                  </div>

                  {/* Opsi & Grafik Bar Persentase Real-Time */}
                  <div className="space-y-2.5">
                    {poll.options.map((opt) => {
                      const isChosen = poll.userVotedOption === opt.label;
                      const canVoteHere = isActive && isVerified && !alreadyVoted;

                      return (
                        <div
                          key={opt.label}
                          className={`rounded-xl border p-3.5 transition-all ${
                            isChosen
                              ? "border-emerald-400 bg-emerald-500/10"
                              : "border-emerald-500/20 bg-[#0b1913]"
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              {isChosen && (
                                <CheckCircle2
                                  className="h-4 w-4 shrink-0 text-emerald-400"
                                  aria-hidden="true"
                                />
                              )}
                              <span className="text-sm font-semibold text-slate-100">
                                {opt.label}
                              </span>
                            </div>

                            <div className="flex items-center gap-3">
                              <span className="font-mono text-xs font-bold tabular-nums text-emerald-300">
                                {opt.percentage}% ({opt.count} KK)
                              </span>
                              {canVoteHere && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPendingVote({ poll, option: opt.label })
                                  }
                                  className="min-h-[36px] rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                                >
                                  Pilih Opsi Ini
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-green-400 transition-all duration-500"
                              style={{ width: `${opt.percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-emerald-500/15 pt-3 text-xs">
                    {!currentUser ? (
                      <button
                        type="button"
                        onClick={onOpenAuth}
                        className="font-semibold text-emerald-300 hover:underline cursor-pointer"
                      >
                        Masuk akun warga terverifikasi untuk memberikan suara KK Anda →
                      </button>
                    ) : !isVerified ? (
                      <span className="text-amber-300">
                        Akun berstatus PENDING — menunggu verifikasi pengurus sebelum ikut voting.
                      </span>
                    ) : alreadyVoted ? (
                      <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        Hak suara KK {currentUser.noKk} sudah digunakan: {poll.userVotedOption}
                      </span>
                    ) : isActive ? (
                      <span className="text-slate-400">
                        KK {currentUser.noKk} belum memilih. Klik &ldquo;Pilih Opsi Ini&rdquo; untuk voting.
                      </span>
                    ) : (
                      <span className="text-slate-400">
                        Pemungutan suara untuk musyawarah ini telah ditutup.
                      </span>
                    )}

                    {isKetuaRt && (
                      <button
                        type="button"
                        onClick={() => handleTogglePoll(poll)}
                        className="min-h-[36px] rounded-lg border border-emerald-500/25 bg-white/5 px-3 py-1 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
                      >
                        {isActive ? "Tutup Polling" : "Buka Kembali"}
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          )}

          {data.hasMore && (
            <div className="text-center">
              <button
                type="button"
                disabled={loading}
                onClick={() => loadPolls(data.page + 1, true)}
                className="min-h-[42px] rounded-lg border border-emerald-500/25 bg-white/5 px-5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                {loading ? "Memuat..." : "Muat Polling Lainnya"}
              </button>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(pendingVote)}
        title="Konfirmasi Kirim Suara E-Voting"
        message={`Nomor KK ${currentUser?.noKk ?? ""} hanya dapat memilih 1 kali pada "${pendingVote?.poll.judulMusyawarah ?? ""}". Pilihan Anda: "${pendingVote?.option ?? ""}". Lanjutkan?`}
        confirmLabel="Kirim Suara Sekarang"
        loading={votingBusy}
        onConfirm={confirmCastVote}
        onCancel={() => setPendingVote(null)}
      />
    </div>
  );
}
