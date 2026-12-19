"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api, type SessionOut } from "@/lib/admin-api";
import { SystemStatus } from "@/components/admin/SystemStatus";
import { DueInvoices } from "@/components/admin/DueInvoices";
import { Btn, Input, PageHeader, Pill, Progress, Tabs, daysLeft, fmtDate, tableCard, Empty, LoadError, SkeletonRows } from "@/components/admin/ui";

type Filter = "all" | "new" | "choosing" | "unopened" | "completed" | "deadline";

export default function SessionsPage() {
  const [rows, setRows] = useState<SessionOut[] | null>(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const [err, setErr] = useState<string | null>(null);
  const load = () => { api.get<SessionOut[]>("/api/admin/sessions").then((x) => { setRows(x); setErr(null); }).catch((e) => setErr(e instanceof Error ? e.message : "Failed")); };
  useEffect(() => { load(); }, []);

  const buckets = useMemo(() => {
    const all = rows ?? [];
    const is = {
      new: (s: SessionOut) => s.is_new,
      choosing: (s: SessionOut) => s.status === "pending" && !!s.first_opened_at,
      unopened: (s: SessionOut) => s.status === "pending" && !s.first_opened_at,
      completed: (s: SessionOut) => s.status === "completed",
      deadline: (s: SessionOut) => s.status === "pending" && daysLeft(s.expires_at) !== null && (daysLeft(s.expires_at) as number) <= 2,
    };
    return { is, counts: Object.fromEntries(Object.entries(is).map(([k, f]) => [k, all.filter(f).length])) as Record<keyof typeof is, number> };
  }, [rows]);

  const shown = useMemo(() => {
    let list = rows ?? [];
    if (filter !== "all") list = list.filter(buckets.is[filter]);
    if (q.trim()) list = list.filter((s) => s.client_name.toLowerCase().includes(q.toLowerCase()));
    return list;
  }, [rows, filter, q, buckets]);

  const statusOf = (s: SessionOut) => {
    if (s.status === "completed") return <Pill tone="ok">Selesai</Pill>;
    const d = daysLeft(s.expires_at);
    if (d !== null && d <= 2) return <Pill tone="new">Batas waktu dekat</Pill>;
    if (!s.first_opened_at) return <Pill tone="mute">Belum dibuka</Pill>;
    return <Pill tone="warn">Sedang memilih</Pill>;
  };

  const active = (rows ?? []).filter((s) => s.status !== "completed").length;
  const FILTERS: { key: Filter; label: string }[] = [{ key: "all", label: "Semua" }, { key: "new", label: "Baru" }, { key: "choosing", label: "Memilih" }, { key: "unopened", label: "Belum dibuka" }, { key: "completed", label: "Selesai" }, { key: "deadline", label: "Mau berakhir" }];
  const reload = () => api.get<SessionOut[]>("/api/admin/sessions").then(setRows).catch(() => {});

  return (
    <>
      <PageHeader
        title="Sesi galeri"
        sub={rows ? `${active} sesi aktif · klien memilih foto lewat link + PIN` : "Klien memilih foto lewat link + PIN"}
        actions={
          <>
            <Btn onClick={reload}>Muat ulang</Btn>
            <Link href="/admin/sessions/new" className="ink-btn">+ Sesi baru</Link>
          </>
        }
      />

      <SystemStatus />
      <DueInvoices />
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <Tabs label="Saring sesi" value={filter} onChange={setFilter} items={FILTERS.map((f) => ({ ...f, n: f.key === "all" ? rows?.length : buckets.counts[f.key as Exclude<Filter, "all">] }))} />
        <Input placeholder="Cari nama klien…" value={q} onChange={(e) => setQ(e.target.value)} className="sm:!w-[240px] sm:ml-auto" />
      </div>

      {err ? (
        <LoadError error={err} retry={() => { setErr(null); load(); }} />
      ) : rows === null ? (
        <SkeletonRows n={6} />
      ) : shown.length === 0 ? (
        filter !== "all" || q
          ? <Empty title="Tidak ada sesi yang cocok." body="Coba saringan lain atau kosongkan pencarian." action={<Btn onClick={() => { setFilter("all"); setQ(""); }}>Tampilkan semua</Btn>} />
          : <Empty title="Belum ada galeri klien." body="Satu sesi mengubah folder Google Drive menjadi galeri privat ber-PIN tempat klien memilih foto favoritnya." action={<Link href="/admin/sessions/new" className="ink-btn">Buat sesi pertama</Link>} />
      ) : (
        <div className="rounded-xl border border-line bg-white overflow-hidden">
          <table className={tableCard}>
            <thead>
              <tr>
                <th>Klien</th>
                <th className="hidden md:table-cell">Foto dipilih</th>
                <th>Status</th>
                <th className="hidden md:table-cell">PIN</th>
                <th className="hidden lg:table-cell">Terakhir dibuka</th>
                <th className="hidden lg:table-cell">Berakhir</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((s) => {
                const picked = s.status === "completed" ? s.selected_count : s.draft_count;
                const d = daysLeft(s.expires_at);
                return (
                  <tr key={s.id}>
                    <td>
                      <Link href={`/admin/sessions/${s.id}`} className="flex items-center gap-3 min-w-0">
                        <span className="shrink-0 w-12 h-9 rounded-md bg-[#efeff1] overflow-hidden">
                          {s.preview_urls[0] && <img src={api.img(s.preview_urls[0])} alt="" className="w-full h-full object-cover" />}
                        </span>
                        <span className="flex flex-col min-w-0">
                          <span className="font-medium flex items-center gap-2 truncate">{s.client_name}{s.is_new && <Pill tone="info">Baru</Pill>}</span>
                          <span className="text-[12px] text-mute truncate">{s.notes?.split("\n")[0] || `/g/${s.slug}`}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="hidden md:table-cell"><Progress n={picked} of={s.photo_limit} label={`${picked}/${s.photo_limit}${s.status === "completed" && s.extra_count ? ` +${s.extra_count}` : ""}`} /></td>
                    <td>{statusOf(s)}</td>
                    <td className="hidden md:table-cell text-mute">{s.has_pin ? <span className="font-mono tracking-[0.15em]">{s.pin ?? "••••"}</span> : "—"}</td>
                    <td className="hidden lg:table-cell text-mute">{s.status === "completed" ? `Dikirim ${fmtDate(s.submitted_at)}` : s.last_seen_at ? fmtDate(s.last_seen_at, true) : "Belum dibuka"}</td>
                    <td className="hidden lg:table-cell text-mute">{s.status === "completed" ? "—" : s.expires_at ? `${d} hari · ${fmtDate(s.expires_at)}` : "Tanpa batas"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {rows && shown.length > 0 && <p className="mt-3 text-[12px] text-mute">Menampilkan {shown.length} dari {rows.length} sesi</p>}
    </>
  );
}
