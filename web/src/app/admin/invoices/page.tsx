"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api, type Invoice, type InvoiceStatus } from "@/lib/admin-api";
import { Btn, Empty, Input, LoadError, Metric, PageHeader, Pill, SkeletonRows, Tabs, fmtDate, tableCard } from "@/components/admin/ui";
import { money } from "@/components/invoice/InvoiceDoc";

type Filter = "all" | InvoiceStatus | "overdue" | "quote";

export default function InvoicesPage() {
  const [rows, setRows] = useState<Invoice[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const load = () => { api.get<Invoice[]>("/api/admin/invoices").then((x) => { setRows(x); setErr(null); }).catch((e) => setErr(e instanceof Error ? e.message : "Gagal")); };
  useEffect(() => { load(); }, []);

  const today = new Date().toISOString().slice(0, 10);
  const is = useMemo(() => ({
    draft: (i: Invoice) => i.status === "draft",
    sent: (i: Invoice) => i.status === "sent",
    paid: (i: Invoice) => i.status === "paid",
    void: (i: Invoice) => i.status === "void",
    overdue: (i: Invoice) => i.status === "sent" && i.kind === "invoice" && !!i.due_at && i.due_at < today,
    quote: (i: Invoice) => i.kind === "quote",
  }), [today]);
  const all = rows ?? [];
  const n = (f: (i: Invoice) => boolean) => all.filter(f).length;
  // Money cards add up rupiah only (USD invoices are rare and listed in the table)
  const idr = all.filter((i) => i.currency === "IDR" && i.kind === "invoice" && i.status !== "void");
  const month = today.slice(0, 7);
  const sum = (xs: Invoice[], f: (i: Invoice) => number) => xs.reduce((a, i) => a + f(i), 0);
  const billed = idr.filter((i) => i.issued_at.slice(0, 7) === month);
  const received = sum(idr, (i) => i.payments.filter((p) => p.paid_on.slice(0, 7) === month).reduce((a, p) => a + p.amount, 0));
  const unpaid = idr.filter((i) => i.status === "sent" && i.totals.balance > 0);
  const late = idr.filter(is.overdue);
  const monthName = new Date().toLocaleDateString("id-ID", { month: "long" });

  const shown = useMemo(() => {
    let list = all;
    if (filter !== "all") list = list.filter(is[filter]);
    if (q.trim()) list = list.filter((i) => `${i.client_name} ${i.number} ${i.event_label ?? ""}`.toLowerCase().includes(q.toLowerCase()));
    return list;
  }, [all, filter, q, is]);

  const pill = (i: Invoice) => {
    if (i.status === "paid") return <Pill tone="ok">Lunas</Pill>;
    if (i.status === "void") return <Pill tone="mute">Batal (void)</Pill>;
    if (is.overdue(i)) return <Pill tone="new">Lewat tempo</Pill>;
    if (i.status === "sent") return <Pill tone="warn">{i.kind === "quote" ? "Penawaran terkirim" : "Terkirim"}</Pill>;
    return <Pill tone="mute">Draf</Pill>;
  };

  const FILTERS: { key: Filter; label: string; f?: (i: Invoice) => boolean }[] = [{ key: "all", label: "Semua" }, { key: "draft", label: "Draf", f: is.draft }, { key: "sent", label: "Terkirim", f: is.sent }, { key: "overdue", label: "Lewat tempo", f: is.overdue }, { key: "paid", label: "Lunas", f: is.paid }, { key: "void", label: "Batal", f: is.void }, { key: "quote", label: "Penawaran", f: is.quote }];

  return (
    <>
      <PageHeader
        title="Invoice"
        sub="Penawaran, invoice, dan kuitansi"
        actions={<Link href="/admin/invoices/new" className="ink-btn">+ Invoice baru</Link>}
      />

      {rows && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
          <Metric label={`Ditagih ${monthName}`} value={money(sum(billed, (i) => i.totals.total), "IDR")} hint={`${billed.length} invoice`} />
          <Metric label={`Diterima ${monthName}`} value={money(received, "IDR")} hint="dari semua pembayaran" />
          <Metric label="Belum dibayar" value={money(sum(unpaid, (i) => i.totals.balance), "IDR")} hint={`${unpaid.length} invoice`} />
          <Metric label="Lewat jatuh tempo" value={money(sum(late, (i) => i.totals.balance), "IDR")} hint={late.length ? `${late.length} invoice · kirim pengingat` : "tidak ada"} tone={late.length ? "bad" : undefined} />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <Tabs label="Saring invoice" value={filter} onChange={setFilter} items={FILTERS.map((x) => ({ key: x.key, label: x.label, n: x.f ? n(x.f) : all.length }))} />
        <Input placeholder="Cari nomor atau klien…" value={q} onChange={(e) => setQ(e.target.value)} className="sm:!w-[240px] sm:ml-auto" />
      </div>

      {err ? <LoadError error={err} retry={() => { setErr(null); load(); }} /> : rows === null ? <SkeletonRows n={5} /> : shown.length === 0 ? (
        all.length === 0
          ? <Empty title="Belum ada invoice." body="Buat invoice atau penawaran dalam semenit: klien, rincian, DP — lalu bagikan link yang bisa dibuka dan dicetak klien. Data bisnis dan rekening ada di Pengaturan." action={<Link href="/admin/invoices/new" className="ink-btn">Buat invoice pertama</Link>} />
          : <Empty title="Tidak ada yang cocok." body="Coba saringan atau kata kunci lain." action={<Btn onClick={() => { setFilter("all"); setQ(""); }}>Tampilkan semua</Btn>} />
      ) : (
        <div className="rounded-xl border border-line bg-white overflow-hidden">
          <table className={tableCard}>
            <thead>
              <tr>
                <th>Nomor</th>
                <th>Klien</th>
                <th className="hidden lg:table-cell">Terbit</th>
                <th className="hidden lg:table-cell">Jatuh tempo</th>
                <th className="text-right hidden md:table-cell">Total</th>
                <th className="text-right hidden md:table-cell">Sisa</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((i) => (
                <tr key={i.id}>
                  <td className="font-semibold whitespace-nowrap"><Link href={`/admin/invoices/${i.id}`} className="hover:text-accent">{i.number}</Link></td>
                  <td><Link href={`/admin/invoices/${i.id}`} className="flex flex-col min-w-0"><span className="font-medium truncate">{i.client_name}</span><span className="text-[12px] text-mute truncate">{i.kind === "quote" ? "Penawaran" : i.event_label || "—"}</span></Link></td>
                  <td className="hidden lg:table-cell text-mute whitespace-nowrap">{fmtDate(i.issued_at)}</td>
                  <td className="hidden lg:table-cell text-mute whitespace-nowrap">{i.due_at ? fmtDate(i.due_at) : "—"}</td>
                  <td className="text-right tabular-nums font-semibold hidden md:table-cell whitespace-nowrap">{money(i.totals.total, i.currency)}</td>
                  <td className="text-right tabular-nums text-mute hidden md:table-cell whitespace-nowrap">{i.status === "paid" || i.status === "void" ? "—" : money(i.totals.balance, i.currency)}</td>
                  <td>{pill(i)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {rows && shown.length > 0 && <p className="mt-3 text-[12px] text-mute">Menampilkan {shown.length} dari {all.length}</p>}
    </>
  );
}
