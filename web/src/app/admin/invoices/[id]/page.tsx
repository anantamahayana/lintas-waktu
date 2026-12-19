"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, type Invoice, type InvoiceBusiness, type InvoicePayment } from "@/lib/admin-api";
import { Btn, Field, Input, LoadError, PageHeader, Pill, Progress, Select, SkeletonForm, confirm, fmtDate, toast } from "@/components/admin/ui";
import { InvoiceForm } from "@/components/admin/InvoiceForm";
import { money } from "@/components/invoice/InvoiceDoc";

export default function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [inv, setInv] = useState<Invoice | null>(null);
  const [biz, setBiz] = useState<InvoiceBusiness | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const load = useCallback(() => {
    Promise.all([api.get<Invoice>(`/api/admin/invoices/${id}`), api.get<InvoiceBusiness>("/api/admin/invoice-settings")])
      .then(([i, b]) => { setInv(i); setBiz(b); setErr(null); })
      .catch((e) => setErr(e instanceof Error ? e.message : "Gagal"));
  }, [id]);
  useEffect(() => { load(); }, [load]);

  if (err) return <LoadError error={err} retry={() => { setErr(null); load(); }} />;
  if (!inv || !biz) return <SkeletonForm fields={8} />;

  const t = inv.totals;
  const setStatus = async (status: Invoice["status"], ask?: Parameters<typeof confirm>[0]) => {
    if (ask && !(await confirm(ask))) return;
    try { const r = await api.post<Invoice>(`/api/admin/invoices/${inv.id}/status`, { status }); setInv(r); toast({ sent: "Ditandai terkirim", paid: "Ditandai lunas", void: "Dibatalkan", draft: "Kembali ke draf" }[status] ?? "Tersimpan"); }
    catch (e) { toast(e instanceof Error ? e.message : "Gagal", true); }
  };
  const copyLink = () => { navigator.clipboard.writeText(inv.public_url); toast("Link disalin"); };
  const wa = () => {
    const first = inv.client_name.split(" ")[0];
    const text = inv.lang === "id"
      ? `Halo ${first}, berikut ${inv.kind === "quote" ? "penawaran" : "invoice"} ${inv.number} dari ${biz.name}:\n${inv.public_url}${inv.kind !== "quote" && t.balance > 0 ? `\n\nSisa tagihan: ${money(t.balance, inv.currency)}${inv.due_at ? ` sebelum ${fmtDate(inv.due_at)}` : ""}` : ""}\n\nTerima kasih!`
      : `Hi ${first}, here is your ${inv.kind === "quote" ? "quotation" : "invoice"} ${inv.number} from ${biz.name}:\n${inv.public_url}${inv.kind !== "quote" && t.balance > 0 ? `\n\nBalance due: ${money(t.balance, inv.currency)}${inv.due_at ? ` by ${fmtDate(inv.due_at)}` : ""}` : ""}\n\nThank you!`;
    window.open(`https://wa.me/${inv.client_wa}?text=${encodeURIComponent(text)}`, "_blank", "noreferrer");
  };
  const duplicate = async () => {
    try { const r = await api.post<Invoice>(`/api/admin/invoices/${inv.id}/duplicate`); toast(`${r.number} dibuat`); router.push(`/admin/invoices/${r.id}`); }
    catch (e) { toast(e instanceof Error ? e.message : "Gagal", true); }
  };

  const overdue = inv.status === "sent" && inv.kind === "invoice" && !!inv.due_at && inv.due_at < new Date().toISOString().slice(0, 10);
  const pill = inv.status === "paid" ? <Pill tone="ok">Lunas</Pill> : inv.status === "void" ? <Pill tone="mute">Batal</Pill> : overdue ? <Pill tone="new">Lewat tempo</Pill> : inv.status === "sent" ? <Pill tone={t.deposit_paid > 0 ? "warn" : "info"}>{t.deposit_paid > 0 ? "DP diterima" : "Terkirim"}</Pill> : <Pill tone="mute">Draf</Pill>;
  const box = "rounded-xl border border-line bg-white overflow-hidden";
  const row = (k: string, v: React.ReactNode) => <div key={k} className="flex justify-between gap-4 px-5 py-2.5 border-b border-line last:border-0 text-[12px]"><dt className="text-mute shrink-0">{k}</dt><dd className="text-right font-medium min-w-0">{v}</dd></div>;

  return (
    <>
      <PageHeader
        eyebrow={<Link href="/admin/invoices" className="hover:text-ink">← Invoice</Link>}
        title={inv.number}
        badge={pill}
        sub={<>{inv.kind === "quote" ? "Penawaran" : "Invoice"} · {inv.client_name} · terbit {fmtDate(inv.issued_at)}{inv.due_at ? <> · jatuh tempo {fmtDate(inv.due_at)}</> : null} · {inv.lang === "id" ? "Bahasa Indonesia" : "English"}</>}
        actions={
          <>
            {inv.status === "draft" && <Btn kind="ink" onClick={() => setStatus("sent", { title: `Kirim ${inv.number}?`, body: "Link klien menjadi aktif. Dokumen masih bisa diubah setelahnya; klien selalu melihat versi terbaru.", action: "Tandai terkirim" })}>Tandai terkirim</Btn>}
            {inv.status !== "draft" && inv.status !== "void" && <Btn onClick={copyLink}>Salin link klien</Btn>}
            {inv.status !== "draft" && inv.status !== "void" && <Btn onClick={wa}>Kirim via WhatsApp</Btn>}
            <a className="action" href={`/admin/invoices/${inv.id}/print`} target="_blank" rel="noreferrer">Cetak / PDF</a>
            {inv.status === "sent" && <Btn kind="ink" onClick={() => setStatus("paid", { title: `Tandai ${inv.number} lunas?`, body: `${money(t.total, inv.currency)} dibayar penuh. Dokumen mendapat cap Lunas dan tidak bisa diubah lagi.`, action: "Tandai lunas" })}>Tandai lunas</Btn>}
            {inv.status !== "void" && inv.status !== "draft" && <Btn kind="danger" onClick={() => setStatus("void", { title: `Batalkan ${inv.number}?`, body: "Link tetap terbuka tetapi dokumen diberi cap Batal. Pakai ini daripada menghapus invoice yang sudah dikirim atau lunas.", action: "Batalkan", danger: true })}>Batal (void)</Btn>}
            <Btn onClick={duplicate}>Duplikat</Btn>
            <Link href={`/admin/calendar?invoice=${inv.id}`} className="action">Tambah ke kalender</Link>
          </>
        }
      />
      <div className="grid lg:grid-cols-[1fr_340px] gap-4 items-start mb-6">
        <div className="min-w-0">
          {inv.kind === "invoice" && inv.status !== "void"
            ? <Payments inv={inv} biz={biz} onChange={setInv} />
            : <div className={`${box} px-5 py-4 text-[13px] text-mute`}>{inv.kind === "quote" ? "Penawaran tidak menerima pembayaran. Duplikat menjadi invoice saat klien setuju." : "Invoice ini dibatalkan; pembayaran tidak bisa dicatat."}</div>}
        </div>
        <div className="flex flex-col gap-4">
          <section className={box}>
            <h2 className="px-5 py-3.5 border-b border-line text-[14px] font-semibold">Status</h2>
            <dl>
              {row("Status", pill)}
              {row("Dikirim ke klien", inv.sent_at ? fmtDate(inv.sent_at, true) : "belum")}
              {inv.paid_at && row("Lunas", fmtDate(inv.paid_at))}
              {inv.status !== "draft" && row("Link klien", <button type="button" onClick={copyLink} className="text-accent hover:underline">salin</button>)}
              {inv.status !== "draft" && row("Kode verifikasi", <span className="inline-flex items-center gap-2"><span className="font-mono tracking-[0.12em]">{inv.verify_code}</span><a href={inv.verify_url} target="_blank" rel="noreferrer" className="text-accent hover:underline">cek ↗</a></span>)}
              {inv.session_id && row("Sesi galeri", <Link href={`/admin/sessions/${inv.session_id}`} className="text-accent hover:underline">{inv.session_client ?? "buka"} →</Link>)}
            </dl>
            {inv.sent_hash && inv.sent_hash !== inv.current_hash && <p className="px-5 py-3 border-t border-line bg-[#fef3f2] text-[12px] text-error">Diubah setelah dikirim: salinan klien sudah berbeda. Link menampilkan versi baru; kirim ulang ke klien.</p>}
          </section>
          <History id={inv.id} stamp={inv.updated_at} />
        </div>
      </div>
      <h2 className="mb-3 text-[14px] font-semibold">Isi dokumen</h2>
      <InvoiceForm key={inv.updated_at} invoice={inv} business={biz} />
    </>
  );
}

type Ev = { at: string; action: string; detail: { fields?: string[]; hash?: string; total?: number; from?: string; after_sent?: boolean } };
const LABEL: Record<string, string> = { created: "Dibuat", updated: "Diubah", sent: "Ditandai terkirim", paid: "Ditandai lunas", void: "Dibatalkan", draft: "Kembali ke draf", duplicated: "Diduplikat", payment: "Pembayaran diterima", payment_removed: "Pembayaran dihapus" };

const METHOD: Record<InvoicePayment["method"], string> = { transfer: "Transfer bank", qris: "QRIS", cash: "Tunai", other: "Lainnya" };
const today = () => new Date().toISOString().slice(0, 10);

/** Money in: record a booking fee, instalment or settlement; each gets a receipt the client can open. */
function Payments({ inv, biz, onChange }: { inv: Invoice; biz: InvoiceBusiness; onChange: (i: Invoice) => void }) {
  const t = inv.totals;
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(String(t.balance));
  const [paidOn, setPaidOn] = useState(today());
  const [method, setMethod] = useState<InvoicePayment["method"]>("transfer");
  const [busy, setBusy] = useState(false);
  const half = Math.round(t.total / 2);
  const start = () => { setAmount(String(inv.payments.length === 0 && t.balance === t.total ? half : t.balance)); setPaidOn(today()); setOpen(true); };
  const save = async () => {
    const n = Number(amount.replace(/\D/g, ""));
    if (!n || n > t.balance) { toast(`Isi 1 – ${money(t.balance, inv.currency)}`, true); return; }
    setBusy(true);
    try { const r = await api.post<Invoice>(`/api/admin/invoices/${inv.id}/payments`, { amount: n, paid_on: paidOn, method }); onChange(r); setOpen(false); toast(r.status === "paid" ? "Lunas" : "Pembayaran dicatat"); }
    catch (e) { toast(e instanceof Error ? e.message : "Gagal", true); }
    finally { setBusy(false); }
  };
  const remove = async (p: InvoicePayment) => {
    if (!(await confirm({ title: `Hapus ${p.receipt_no}?`, body: `${money(p.amount, inv.currency)} tanggal ${fmtDate(p.paid_on)}. Sisa tagihan naik lagi dan link kuitansinya tidak berlaku.`, action: "Hapus", danger: true }))) return;
    try { await api.del(`/api/admin/invoices/${inv.id}/payments/${p.id}`); onChange(await api.get<Invoice>(`/api/admin/invoices/${inv.id}`)); toast("Pembayaran dihapus"); }
    catch (e) { toast(e instanceof Error ? e.message : "Gagal", true); }
  };
  const waReceipt = (p: InvoicePayment, i: number) => {
    const first = inv.client_name.split(" ")[0];
    const after = inv.payments.slice(0, i + 1).reduce((a, x) => a + x.amount, 0), left = Math.max(0, t.total - after);
    const text = inv.lang === "id"
      ? `Halo ${first}, terima kasih — pembayaran ${money(p.amount, inv.currency)} sudah kami terima 🙏\nKuitansi ${p.receipt_no}: ${p.receipt_url}${left > 0 ? `\n\nSisa tagihan: ${money(left, inv.currency)}${inv.due_at ? ` sebelum ${fmtDate(inv.due_at)}` : ""}.` : "\n\nTagihan sudah lunas."}\n\n${biz.name}`
      : `Hi ${first}, thank you — we've received your payment of ${money(p.amount, inv.currency)} 🙏\nReceipt ${p.receipt_no}: ${p.receipt_url}${left > 0 ? `\n\nBalance due: ${money(left, inv.currency)}${inv.due_at ? ` by ${fmtDate(inv.due_at)}` : ""}.` : "\n\nThe invoice is now paid in full."}\n\n${biz.name}`;
    window.open(`https://wa.me/${inv.client_wa}?text=${encodeURIComponent(text)}`, "_blank", "noreferrer");
  };
  return (
    <section className="rounded-xl border border-line bg-white overflow-hidden">
      <div className="flex items-center gap-3 px-5 py-3.5 border-b border-line">
        <h2 className="flex-1 text-[14px] font-semibold">Pembayaran</h2>
        {t.balance > 0 && !open && <Btn kind="ink" onClick={start}>+ Terima pembayaran</Btn>}
      </div>
      <div className="px-5 py-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-line">
        <span className="text-[13px] font-medium tabular-nums">{money(t.deposit_paid, inv.currency)} <span className="text-mute font-normal">dari {money(t.total, inv.currency)}</span></span>
        <Progress n={t.deposit_paid} of={t.total} label={`${t.total ? Math.round((t.deposit_paid / t.total) * 100) : 0}%`} />
        <span className={`ml-auto text-[13px] font-semibold tabular-nums ${t.balance > 0 ? "" : "text-[#067647]"}`}>{t.balance > 0 ? `Sisa ${money(t.balance, inv.currency)}` : "Lunas"}</span>
      </div>
      {inv.payments.length === 0 && !open && <p className="px-5 py-4 text-[13px] text-mute">Belum ada pembayaran. Catat DP atau transfer di sini; klien mendapat link kuitansi.</p>}
      {inv.payments.map((p, i) => (
        <div key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 border-b border-line last:border-0 text-[13px]">
          <span className="flex flex-col"><span className="font-medium">{p.receipt_no}</span><span className="text-[12px] text-mute">{fmtDate(p.paid_on)} · {METHOD[p.method]}</span></span>
          <span className="grow" />
          <span className="tabular-nums font-semibold">{money(p.amount, inv.currency)}</span>
          <span className="flex gap-3 text-[12px] font-medium">
            <a href={p.receipt_url} target="_blank" rel="noreferrer" className="text-accent hover:underline">Kuitansi ↗</a>
            {inv.client_wa && <button type="button" className="text-accent hover:underline" onClick={() => waReceipt(p, i)}>Kirim WhatsApp</button>}
            <button type="button" className="text-error hover:underline" onClick={() => remove(p)}>Hapus</button>
          </span>
        </div>
      ))}
      {open && (
        <div className="px-5 py-4 bg-[#fafafa] border-t border-line grid sm:grid-cols-3 gap-4 items-end">
          <Field label="Jumlah" hint={`sisa ${money(t.balance, inv.currency)}`}><Input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus /></Field>
          <Field label="Tanggal diterima"><Input type="date" value={paidOn} onChange={(e) => setPaidOn(e.target.value)} /></Field>
          <Field label="Cara bayar"><Select value={method} onChange={(e) => setMethod(e.target.value as InvoicePayment["method"])}>{Object.entries(METHOD).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
          <div className="sm:col-span-3 flex flex-wrap gap-2">
            <Btn kind="ink" onClick={save} disabled={busy}>{busy ? "Menyimpan…" : "Catat pembayaran"}</Btn>
            <Btn onClick={() => setAmount(String(half > t.balance ? t.balance : half))}>50%</Btn>
            <Btn onClick={() => setAmount(String(t.balance))}>Lunasi sisa</Btn>
            <Btn onClick={() => setOpen(false)}>Batal</Btn>
          </div>
        </div>
      )}
    </section>
  );
}

/** Audit trail — who did what to this document, and when. */
function History({ id, stamp }: { id: string; stamp: string }) {
  const [rows, setRows] = useState<Ev[] | null>(null);
  useEffect(() => { api.get<Ev[]>(`/api/admin/invoices/${id}/events`).then(setRows).catch(() => setRows([])); }, [id, stamp]);
  if (!rows || rows.length === 0) return null;
  return (
    <section className="rounded-xl border border-line bg-white overflow-hidden">
      <h2 className="px-5 py-3.5 border-b border-line text-[14px] font-semibold">Riwayat</h2>
      <ol>
        {rows.map((e, i) => (
          <li key={i} className="px-5 py-2.5 border-b border-line last:border-0 text-[12px]">
            <span className="block text-[13px] font-medium">
              {LABEL[e.action] ?? e.action}
              {e.detail.after_sent && <span className="text-error font-normal"> (setelah dikirim)</span>}
            </span>
            <span className="text-mute">
              {fmtDate(e.at, true)}
              {e.detail.fields && <> · {e.detail.fields.join(", ")}</>}
              {e.detail.from && <> · dari {e.detail.from}</>}
              {e.detail.hash && <span className="font-mono text-faint"> · {e.detail.hash.slice(0, 8)}</span>}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
