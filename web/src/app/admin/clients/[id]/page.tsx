"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/admin-api";
import { Avatar, LoadError, Metric, Pill, SkeletonForm, fmtDate } from "@/components/admin/ui";
import { money } from "@/components/invoice/InvoiceDoc";
import { countsText, type ClientSummary } from "@/lib/clients";

type Item = { type: string; id: string; title: string; status: string; at: string; link: string; amount: number | null; balance: number | null; currency: string | null };
type Payment = { receipt_no: string; amount: number; currency: string; paid_on: string; invoice_number: string; receipt_url: string };
type Detail = ClientSummary & { names: string[]; items: Item[]; payments: Payment[] };
const TYPE: Record<string, string> = { session: "Galeri", proof: "Proof album", invoice: "Invoice", booking: "Booking", inquiry: "Pesan" };
const STATUS: Record<string, string> = { completed: "Selesai", pending: "Berjalan", paid: "Lunas", sent: "Terkirim", draft: "Draf", void: "Batal", approved: "Disetujui", open: "Terbuka", booked: "Pasti", tentative: "Belum pasti", blocked: "Diblokir", done: "Selesai", cancelled: "Batal", new: "Baru", replied: "Dibalas", archived: "Diarsipkan" };
const tone = (s: string): "ok" | "warn" | "mute" | "new" => (["completed", "paid", "approved", "booked", "done"].includes(s) ? "ok" : ["sent", "pending", "open", "tentative"].includes(s) ? "warn" : s === "new" ? "new" : "mute");

/** One client: every gallery, proof, invoice, payment, booking and message, newest first. */
export default function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [c, setC] = useState<Detail | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { api.get<Detail>(`/api/admin/clients/${id}`).then(setC).catch((e) => setErr(e instanceof Error ? e.message : "Gagal")); }, [id]);
  if (err) return <LoadError error={err} retry={() => location.reload()} />;
  if (!c) return <SkeletonForm fields={6} />;
  const paid = c.payments.reduce((a, p) => a + (p.currency === "IDR" ? p.amount : 0), 0);
  const next = c.items.filter((x) => x.type === "booking" && x.at.slice(0, 10) >= new Date().toISOString().slice(0, 10)).sort((a, b) => a.at.localeCompare(b.at))[0];
  const box = "rounded-xl border border-line bg-white overflow-hidden";
  return (
    <>
      <Link href="/admin/clients" className="inline-block mb-3 text-[12px] font-medium text-faint hover:text-ink">← Klien</Link>
      <section className={`${box} mb-4`}>
        <div className="flex flex-wrap items-center gap-4 px-5 py-4">
          <Avatar name={c.name} size={52} />
          <div className="flex-1 min-w-[200px]">
            <h1 className="text-[20px] font-semibold tracking-[-0.015em]">{c.name}</h1>
            <p className="text-[13px] text-mute">{[c.wa && `+${c.wa}`, c.email, countsText(c.counts)].filter(Boolean).join(" · ")}</p>
            {c.names.length > 1 && <p className="text-[12px] text-faint mt-0.5">Juga tercatat sebagai: {c.names.filter((n) => n !== c.name).join(", ")}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            {c.wa && <a className="action" href={`https://wa.me/${c.wa}`} target="_blank" rel="noreferrer">WhatsApp</a>}
            <Link className="action" href="/admin/sessions/new">Galeri baru</Link>
            <Link className="ink-btn" href="/admin/invoices/new">+ Invoice baru</Link>
          </div>
        </div>
      </section>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <Metric label="Sudah dibayar" value={money(paid, "IDR")} hint={`${c.payments.length} pembayaran`} />
        <Metric label="Sisa tagihan" value={c.balance > 0 ? money(c.balance, "IDR") : "—"} tone={c.balance > 0 ? "bad" : undefined} hint={c.balance > 0 ? "belum lunas" : "tidak ada"} />
        <Metric label="Galeri & proof" value={String((c.counts.session ?? 0) + (c.counts.proof ?? 0))} hint={`${c.counts.session ?? 0} galeri · ${c.counts.proof ?? 0} proof`} />
        <Metric label="Acara berikutnya" value={next ? fmtDate(next.at) : "—"} hint={next ? next.title : "belum ada booking"} />
      </div>
      <div className="grid lg:grid-cols-[1fr_340px] gap-4 items-start">
        <section className={box}>
          <h2 className="px-5 py-3.5 border-b border-line text-[14px] font-semibold">Riwayat</h2>
          {c.items.length === 0 ? <p className="px-5 py-8 text-center text-[13px] text-mute">Belum ada riwayat.</p> : (
            <ol>
              {c.items.map((x) => (
                <li key={x.type + x.id} className="border-b border-line last:border-0">
                  <Link href={x.link} className="flex items-center gap-3 px-5 py-3 hover:bg-[#fafafa]">
                    <span className="w-[92px] shrink-0 text-[11px] font-semibold uppercase tracking-[0.04em] text-faint">{TYPE[x.type] ?? x.type}</span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-[13px] font-medium truncate">{x.title}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-mute">
                        <Pill tone={tone(x.status)}>{STATUS[x.status] ?? x.status}</Pill>
                        {x.amount !== null && x.currency && <span className="tabular-nums">{money(x.amount, x.currency)}{x.balance ? <> · sisa {money(x.balance, x.currency)}</> : null}</span>}
                      </span>
                    </span>
                    <span className="shrink-0 text-[12px] text-faint whitespace-nowrap">{fmtDate(x.at)}</span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>
        <div className="flex flex-col gap-4">
          <section className={box}>
            <h2 className="px-5 py-3.5 border-b border-line text-[14px] font-semibold">Kontak</h2>
            <dl className="text-[12px]">
              {[["WhatsApp", c.wa ? <a key="w" href={`https://wa.me/${c.wa}`} target="_blank" rel="noreferrer" className="text-accent hover:underline">+{c.wa}</a> : "—"], ["Email", c.email || "—"], ["Terakhir aktif", fmtDate(c.last_at)]].map(([k, v]) => (
                <div key={String(k)} className="flex justify-between gap-4 px-5 py-2.5 border-b border-line last:border-0"><dt className="text-mute">{k}</dt><dd className="font-medium text-right truncate">{v}</dd></div>
              ))}
            </dl>
          </section>
          <section className={box}>
            <h2 className="px-5 py-3.5 border-b border-line text-[14px] font-semibold">Pembayaran</h2>
            {c.payments.length === 0 ? <p className="px-5 py-4 text-[12px] text-mute">Belum ada pembayaran.</p> : (
              <ul className="text-[12px]">
                {c.payments.map((p) => (
                  <li key={p.receipt_no} className="flex items-center gap-3 px-5 py-2.5 border-b border-line last:border-0 tabular-nums">
                    <span className="flex-1 min-w-0"><a href={p.receipt_url} target="_blank" rel="noreferrer" className="block font-medium text-accent hover:underline">{p.receipt_no}</a><span className="text-faint">{p.invoice_number} · {fmtDate(p.paid_on)}</span></span>
                    <span className="font-semibold">{money(p.amount, p.currency)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
