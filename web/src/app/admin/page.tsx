"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { api, type Booking, type Inquiry, type Invoice, type InvoiceBusiness, type SessionOut } from "@/lib/admin-api";
import { Btn, Metric, PageHeader, Pill, Progress, Skeleton, daysLeft, fmtDate, tableCard } from "@/components/admin/ui";
import { SystemStatus } from "@/components/admin/SystemStatus";
import { money } from "@/components/invoice/InvoiceDoc";
import { dayDiff, remindWa } from "@/lib/remind";

const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const KIND: Record<string, string> = { wedding: "Wedding", prewedding: "Pre-wedding", editorial: "Editorial", event: "Event", personal: "Personal", other: "Belum pasti" };
const box = "rounded-xl border border-line bg-white overflow-hidden";

type Data = { sessions: SessionOut[]; invoices: Invoice[]; biz: InvoiceBusiness | null; inquiries: Inquiry[]; bookings: Booking[] };

/** Beranda: what needs doing now, then the week at a glance. Every source loads on its own, so one failing API call never blanks the page. */
export default function Dashboard() {
  const [d, setD] = useState<Data | null>(null);
  useEffect(() => {
    const today = isoDay(new Date()), to = isoDay(new Date(Date.now() + 14 * 86400000));
    const safe = <T,>(p: Promise<T>, fallback: T) => p.catch(() => fallback);
    Promise.all([
      safe(api.get<SessionOut[]>("/api/admin/sessions"), []),
      safe(api.get<Invoice[]>("/api/admin/invoices"), []),
      safe(api.get<InvoiceBusiness>("/api/admin/invoice-settings"), null),
      safe(api.get<Inquiry[]>("/api/admin/inquiries"), []),
      safe(api.get<Booking[]>(`/api/admin/bookings?from=${today}&to=${to}`), []),
    ]).then(([sessions, invoices, biz, inquiries, bookings]) => setD({ sessions, invoices, biz, inquiries, bookings }));
  }, []);

  const now = new Date();
  const hour = now.getHours();
  const greet = hour < 11 ? "Selamat pagi" : hour < 15 ? "Selamat siang" : hour < 19 ? "Selamat sore" : "Selamat malam";
  const dateLine = now.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  if (!d) {
    return (
      <>
        <PageHeader title={greet} sub={dateLine} />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-[92px] !rounded-xl" />)}</div>
        <Skeleton className="h-[260px] !rounded-xl" />
      </>
    );
  }

  const today = isoDay(now), month = today.slice(0, 7);
  const active = d.sessions.filter((s) => s.status !== "completed");
  const choosing = active.filter((s) => s.first_opened_at);
  const unopened = active.filter((s) => !s.first_opened_at);
  const idr = d.invoices.filter((i) => i.currency === "IDR" && i.kind === "invoice" && i.status !== "void");
  const unpaid = idr.filter((i) => i.status === "sent" && i.totals.balance > 0);
  const received = idr.reduce((a, i) => a + i.payments.filter((p) => p.paid_on.slice(0, 7) === month).reduce((x, p) => x + p.amount, 0), 0);
  const late = unpaid.filter((i) => i.due_at && i.due_at < today);

  // Perlu tindakan: things that wait on us, most urgent first
  type Todo = { key: string; tone: "new" | "warn" | "info" | "ok"; badge: string; title: string; sub: string; action: ReactNode };
  const todos: Todo[] = [];
  for (const i of d.invoices.filter((i) => i.kind === "invoice" && i.status === "sent" && i.totals.balance > 0 && i.due_at && dayDiff(i.due_at) <= 7).sort((a, b) => a.due_at!.localeCompare(b.due_at!))) {
    const n = dayDiff(i.due_at!);
    todos.push({ key: "i" + i.id, tone: n < 0 ? "new" : "warn", badge: n < 0 ? "Lewat tempo" : "Jatuh tempo", title: `${i.number} · ${i.client_name}`, sub: `Sisa ${money(i.totals.balance, i.currency)} · ${n < 0 ? `telat ${-n} hari` : n === 0 ? "hari ini" : `${n} hari lagi`}`,
      action: i.client_wa && d.biz ? <Btn onClick={() => remindWa(i, d.biz!)}>Ingatkan</Btn> : <Link href={`/admin/invoices/${i.id}`} className="action">Buka</Link> });
  }
  for (const s of d.sessions.filter((s) => s.status === "completed" && s.submitted_at && now.getTime() - new Date(s.submitted_at + (s.submitted_at.endsWith("Z") ? "" : "Z")).getTime() < 7 * 86400000)) {
    todos.push({ key: "s" + s.id, tone: "ok", badge: "Selesai memilih", title: `${s.client_name} memilih ${s.selected_count + s.extra_count} foto`, sub: `Dikirim ${fmtDate(s.submitted_at, true)} · siap diekspor`, action: <Link href={`/admin/sessions/${s.id}`} className="action">Lihat pilihan</Link> });
  }
  for (const q of d.inquiries.filter((q) => q.status === "new")) {
    todos.push({ key: "q" + q.id, tone: "info", badge: "Pesan baru", title: `${q.name}${q.partner ? ` & ${q.partner}` : ""}`, sub: `${KIND[q.kind] ?? q.kind}${q.date ? ` · ${q.date}` : ""} · ${fmtDate(q.created_at)}`, action: <Link href="/admin/inquiries" className="action">Balas</Link> });
  }
  for (const s of active.filter((s) => { const n = daysLeft(s.expires_at); return n !== null && n <= 2; })) {
    todos.push({ key: "e" + s.id, tone: "warn", badge: "Mau berakhir", title: `Galeri ${s.client_name}`, sub: `Berakhir ${fmtDate(s.expires_at)} · ${s.draft_count}/${s.photo_limit} dipilih`, action: <Link href={`/admin/sessions/${s.id}`} className="action">Buka</Link> });
  }

  const recent = [...d.sessions].sort((a, b) => (b.last_seen_at ?? b.created_at).localeCompare(a.last_seen_at ?? a.created_at)).slice(0, 5);
  const agenda = d.bookings.filter((b) => b.status !== "cancelled" && b.end_date >= today).sort((a, b) => a.start_date.localeCompare(b.start_date)).slice(0, 5);

  return (
    <>
      <PageHeader
        title={greet}
        sub={`${dateLine} · ${todos.length ? `${todos.length} hal perlu ditindaklanjuti` : "tidak ada yang mendesak"}`}
        actions={<><Link href="/admin/invoices/new" className="action">+ Invoice baru</Link><Link href="/admin/sessions/new" className="ink-btn">+ Sesi galeri baru</Link></>}
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <Metric label="Sesi galeri aktif" value={String(active.length)} hint={`${choosing.length} sedang memilih`} />
        <Metric label="Menunggu klien" value={String(unopened.length)} hint="link belum dibuka" />
        <Metric label="Belum dibayar" value={money(unpaid.reduce((a, i) => a + i.totals.balance, 0), "IDR")} hint={`${unpaid.length} invoice${late.length ? ` · ${late.length} lewat tempo` : ""}`} tone={late.length ? "bad" : undefined} />
        <Metric label={`Diterima ${now.toLocaleDateString("id-ID", { month: "long" })}`} value={money(received, "IDR")} hint="dari semua pembayaran" />
      </div>

      <div className="grid lg:grid-cols-[1fr_340px] gap-4 items-start">
        <div className="flex flex-col gap-4 min-w-0">
          <section className={box}>
            <h2 className="px-5 py-3.5 border-b border-line text-[14px] font-semibold">Perlu tindakan</h2>
            {todos.length === 0 ? <p className="px-5 py-6 text-[13px] text-mute">Semua beres. Tidak ada tagihan jatuh tempo, pilihan baru, atau pesan yang belum dibalas.</p> : (
              <ul>
                {todos.map((t) => (
                  <li key={t.key} className="flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-1.5 px-5 py-3 border-b border-line last:border-0">
                    <span className="w-full sm:w-[120px] shrink-0"><Pill tone={t.tone}>{t.badge}</Pill></span>
                    <span className="flex-1 min-w-0"><span className="block text-[13px] font-medium truncate">{t.title}</span><span className="block text-[12px] text-mute truncate">{t.sub}</span></span>
                    {t.action}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={box}>
            <div className="flex items-center px-5 py-3.5 border-b border-line"><h2 className="flex-1 text-[14px] font-semibold">Sesi galeri terbaru</h2><Link href="/admin/sessions" className="text-[12px] font-medium text-accent hover:underline">Lihat semua</Link></div>
            {recent.length === 0 ? <p className="px-5 py-6 text-[13px] text-mute">Belum ada sesi galeri.</p> : (
              <table className={tableCard}>
                <thead><tr><th>Klien</th><th className="hidden sm:table-cell">Foto dipilih</th><th>Status</th><th className="hidden md:table-cell">Berakhir</th></tr></thead>
                <tbody>
                  {recent.map((s) => {
                    const n = s.status === "completed" ? s.selected_count : s.draft_count, left = daysLeft(s.expires_at);
                    return (
                      <tr key={s.id}>
                        <td><Link href={`/admin/sessions/${s.id}`} className="font-medium hover:text-accent">{s.client_name}</Link></td>
                        <td className="hidden sm:table-cell"><Progress n={n} of={s.photo_limit} /></td>
                        <td>{s.status === "completed" ? <Pill tone="ok">Selesai</Pill> : left !== null && left <= 2 ? <Pill tone="new">Mau berakhir</Pill> : s.first_opened_at ? <Pill tone="warn">Memilih</Pill> : <Pill tone="mute">Belum dibuka</Pill>}</td>
                        <td className="hidden md:table-cell text-mute">{s.status === "completed" ? "—" : left !== null ? `${left} hari` : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </section>
        </div>

        <div className="flex flex-col gap-4">
          <section className={box}>
            <div className="flex items-center px-5 py-3.5 border-b border-line"><h2 className="flex-1 text-[14px] font-semibold">Agenda 2 minggu</h2><Link href="/admin/calendar" className="text-[12px] font-medium text-accent hover:underline">Kalender</Link></div>
            {agenda.length === 0 ? <p className="px-5 py-5 text-[13px] text-mute">Belum ada booking.</p> : (
              <ul>
                {agenda.map((b) => {
                  const dt = new Date(b.start_date + "T00:00:00");
                  return (
                    <li key={b.id} className="flex items-center gap-3 px-5 py-2.5 border-b border-line last:border-0">
                      <span className="w-10 shrink-0 rounded-lg bg-[#eef0ff] text-accent text-center py-1 leading-tight"><span className="block text-[9px] font-semibold uppercase">{dt.toLocaleDateString("id-ID", { weekday: "short" })}</span><span className="block text-[15px] font-semibold">{dt.getDate()}</span></span>
                      <span className="min-w-0"><span className="block text-[13px] font-medium truncate">{b.title}</span><span className="block text-[12px] text-mute truncate">{[b.start_time, b.location].filter(Boolean).join(" · ") || (b.status === "tentative" ? "belum pasti" : "")}</span></span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className={box}>
            <div className="flex items-center px-5 py-3.5 border-b border-line"><h2 className="flex-1 text-[14px] font-semibold">Invoice belum lunas</h2><Link href="/admin/invoices" className="text-[12px] font-medium text-accent hover:underline">Semua</Link></div>
            {unpaid.length === 0 ? <p className="px-5 py-5 text-[13px] text-mute">Semua invoice lunas.</p> : (
              <ul>
                {unpaid.slice(0, 5).map((i) => (
                  <li key={i.id} className="border-b border-line last:border-0">
                    <Link href={`/admin/invoices/${i.id}`} className="flex items-center gap-3 px-5 py-2.5 hover:bg-[#fafafa]">
                      <span className="flex-1 min-w-0"><span className="block text-[13px] font-medium truncate">{i.client_name}</span><span className="block text-[12px] text-mute">{i.number}</span></span>
                      <span className="flex flex-col items-end gap-1"><span className="text-[13px] font-semibold tabular-nums">{money(i.totals.balance, i.currency)}</span>{i.due_at && i.due_at < today ? <Pill tone="new">Lewat tempo</Pill> : <span className="text-[11px] text-faint">{i.due_at ? fmtDate(i.due_at) : ""}</span>}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <SystemStatus />
        </div>
      </div>
    </>
  );
}
