"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/admin-api";
import { Avatar, Empty, Input, LoadError, PageHeader, Pill, SkeletonRows, Tabs, fmtDate, tableCard } from "@/components/admin/ui";
import { money } from "@/components/invoice/InvoiceDoc";
import { countsText, type ClientSummary } from "@/lib/clients";

/** Everyone the studio has worked with, built from galleries, proofs, invoices, bookings and inquiries. */
export default function ClientsPage() {
  const [rows, setRows] = useState<ClientSummary[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "due">("all");
  useEffect(() => { api.get<ClientSummary[]>("/api/admin/clients").then(setRows).catch((e) => setErr(e instanceof Error ? e.message : "Gagal")); }, []);
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (rows ?? []).filter((c) => (filter === "all" || c.balance > 0) && (!t || c.name.toLowerCase().includes(t) || c.wa.includes(t.replace(/\D/g, "") || "§") || c.email.includes(t)));
  }, [rows, q, filter]);
  return (
    <>
      <PageHeader title="Klien" sub="Dikumpulkan otomatis dari galeri, proof, invoice, kalender, dan pesan (dicocokkan lewat nomor WhatsApp, email, atau nama)" />
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <Tabs label="Saring klien" value={filter} onChange={setFilter} items={[{ key: "all", label: "Semua", n: rows?.length }, { key: "due", label: "Belum lunas", n: rows?.filter((c) => c.balance > 0).length }]} />
        <Input placeholder="Cari nama, nomor, email…" value={q} onChange={(e) => setQ(e.target.value)} className="sm:!w-[260px] sm:ml-auto" />
      </div>
      {err ? <LoadError error={err} retry={() => location.reload()} />
        : rows === null ? <SkeletonRows n={8} />
        : shown.length === 0 ? <Empty title={rows.length ? "Tidak ada yang cocok." : "Belum ada klien."} body={rows.length ? "Coba kata kunci lain." : "Klien muncul di sini begitu kamu membuat galeri, invoice, atau booking."} />
        : (
          <div className="rounded-xl border border-line bg-white overflow-hidden">
            <table className={tableCard}>
              <thead><tr><th>Klien</th><th className="hidden md:table-cell">Aktivitas</th><th>Pembayaran</th><th className="hidden sm:table-cell">Terakhir</th></tr></thead>
              <tbody>
                {shown.map((c) => (
                  <tr key={c.id}>
                    <td><Link href={`/admin/clients/${c.id}`} className="flex items-center gap-3 min-w-0"><Avatar name={c.name} /><span className="flex flex-col min-w-0"><span className="font-medium truncate">{c.name}</span><span className="text-[12px] text-mute truncate">{c.wa ? `+${c.wa}` : c.email || "—"}</span></span></Link></td>
                    <td className="hidden md:table-cell text-mute">{countsText(c.counts)}</td>
                    <td>{c.balance > 0 ? <Pill tone="new">Sisa {money(c.balance, "IDR")}</Pill> : c.counts.invoice ? <Pill tone="ok">Lunas</Pill> : <span className="text-faint">—</span>}</td>
                    <td className="hidden sm:table-cell text-mute whitespace-nowrap">{fmtDate(c.last_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
    </>
  );
}
