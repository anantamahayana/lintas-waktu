"use client";

import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { api, type Inquiry, type InquiryStatus } from "@/lib/admin-api";
import { Btn, Field, PageHeader, Pill, Tabs, Textarea, confirm, fmtDate, toast, Empty, LoadError, SkeletonRows } from "@/components/admin/ui";

const STATUSES: InquiryStatus[] = ["new", "replied", "booked", "closed"];
const TONE: Record<InquiryStatus, "info" | "warn" | "ok" | "mute"> = { new: "info", replied: "warn", booked: "ok", closed: "mute" };
const SLABEL: Record<InquiryStatus, string> = { new: "Baru", replied: "Dibalas", booked: "Jadi booking", closed: "Selesai" };
const KIND: Record<string, string> = { wedding: "Wedding", prewedding: "Pre-wedding", editorial: "Editorial / Model", event: "Event", personal: "Personal", other: "Belum pasti" };
const BUDGET: Record<string, string> = { b1: "< IDR 5M / USD 300", b2: "IDR 5–15M / USD 300–950", b3: "IDR 15–30M / USD 950–1.9k", b4: "> IDR 30M / USD 1.9k", b5: "Diskusi dulu",
  r1: "< IDR 1M / USD 65", r2: "IDR 1–3M / USD 65–190", r3: "IDR 3–5M / USD 190–310", r4: "> IDR 5M / USD 310" }; // b1–b4: ranges before the Sep 2026 prices

export default function InquiriesPage() {
  const [rows, setRows] = useState<Inquiry[] | null>(null);
  const [filter, setFilter] = useState<InquiryStatus | "all">("all");
  const [sel, setSel] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const load = () => { return api.get<Inquiry[]>("/api/admin/inquiries").then((x) => { setRows(x); setErr(null); }).catch((e) => setErr(e instanceof Error ? e.message : "Gagal")); };
  useEffect(() => { load(); }, []);

  const shown = useMemo(() => (rows ?? []).filter((i) => filter === "all" || i.status === filter), [rows, filter]);
  const cur = rows?.find((i) => i.id === sel) ?? shown[0] ?? null;

  const counts = Object.fromEntries(STATUSES.map((s) => [s, (rows ?? []).filter((i) => i.status === s).length])) as Record<InquiryStatus, number>;

  async function setStatus(i: Inquiry, status: InquiryStatus) {
    try { await api.patch(`/api/admin/inquiries/${i.id}`, { status }); toast(`Ditandai ${SLABEL[status].toLowerCase()}`); load(); } catch (e) { toast(e instanceof Error ? e.message : "Gagal", true); }
  }
  async function saveNote(i: Inquiry, note: string) {
    try { await api.patch(`/api/admin/inquiries/${i.id}`, { internal_note: note }); toast("Catatan tersimpan"); load(); } catch (e) { toast(e instanceof Error ? e.message : "Gagal", true); }
  }
  async function remove(i: Inquiry) {
    const ok = await confirm({ title: `Hapus pesan dari ${i.name}?`, body: "Pesan, statusnya, dan catatanmu terhapus permanen. Ekspor CSV dulu kalau ingin menyimpan arsipnya.", action: "Hapus", danger: true });
    if (!ok) return;
    try { await api.del(`/api/admin/inquiries/${i.id}`); setSel(null); toast(`Pesan dari ${i.name} dihapus`); load(); } catch (e) { toast(e instanceof Error ? e.message : "Gagal", true); }
  }

  const csv = () => {
    const head = ["created", "name", "partner", "email", "based", "kind", "date", "location", "budget", "status", "message"];
    const lines = (rows ?? []).map((i) => [i.created_at, i.name, i.partner, i.email, i.based, i.kind, i.date, i.location, i.budget, i.status, i.message].map((x) => `"${String(x ?? "").replace(/"/g, '""')}"`).join(","));
    const blob = new Blob([[head.join(","), ...lines].join("\n")], { type: "text/csv" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "inquiries.csv" });
    a.click();
  };

  // The reply follows the language the visitor wrote in (the site locale of the form)
  const wa = (i: Inquiry) => `https://wa.me/?text=${encodeURIComponent(i.locale === "id"
    ? `Halo ${i.name.split(" ")[0]}, terima kasih sudah menghubungi kami soal ${KIND[i.kind] ?? i.kind}${i.date ? ` di ${i.date}` : ""}. Kami dari Lintas Waktu.`
    : `Hi ${i.name.split(" ")[0]}, thank you for your message about a ${KIND[i.kind] ?? i.kind}${i.date ? ` in ${i.date}` : ""}. Lintas Waktu here.`)}`;

  const box = "rounded-xl border border-line bg-white overflow-hidden";
  return (
    <>
      <PageHeader title="Pesan masuk" sub={rows ? `Dari formulir kontak di situs · ${counts.new} belum dibalas` : "Dari formulir kontak di situs"} actions={<Btn onClick={csv}>Ekspor CSV</Btn>} />

      {err ? <LoadError error={err} retry={() => { setErr(null); load(); }} /> : rows === null ? <SkeletonRows n={5} /> : rows.length === 0 ? (
        <Empty title="Belum ada pesan masuk." body="Pesan dari formulir kontak website masuk ke sini, lengkap dengan tanggal, lokasi, dan budget. Kamu bisa membalas lewat WhatsApp sekali ketuk." action={<a href="/contact" target="_blank" rel="noreferrer" className="action">Buka halaman kontak ↗</a>} />
      ) : (
        <>
          <div className="mb-4"><Tabs label="Saring pesan" value={filter} onChange={setFilter} items={[{ key: "all", label: "Semua", n: rows.length }, ...STATUSES.map((st) => ({ key: st, label: SLABEL[st], n: counts[st] }))]} /></div>
          <div className="grid lg:grid-cols-[400px_1fr] gap-4 items-start">
            <ul className={box}>
              {shown.map((i) => (
                <li key={i.id} className="border-b border-line last:border-0">
                  <button type="button" onClick={() => setSel(i.id)} className={clsx("w-full text-left px-4 py-3 flex items-start gap-3 transition-colors", cur?.id === i.id ? "bg-[#f5f6ff]" : "hover:bg-[#fafafa]")}>
                    <span className={clsx("mt-1.5 h-2 w-2 shrink-0 rounded-full", i.status === "new" && "bg-accent")} />
                    <span className="flex-1 min-w-0">
                      <span className="flex items-baseline gap-2"><span className={clsx("flex-1 text-[13px] truncate", i.status === "new" ? "font-semibold" : "font-medium")}>{i.name}{i.partner ? ` & ${i.partner}` : ""}</span><span className="text-[11px] text-faint whitespace-nowrap">{fmtDate(i.created_at)}</span></span>
                      <span className="block text-[12px] font-medium text-mute truncate">{KIND[i.kind] ?? i.kind}{i.date ? ` · ${i.date}` : ""}</span>
                      <span className="block text-[12px] text-faint truncate">{i.message}</span>
                    </span>
                  </button>
                </li>
              ))}
              {shown.length === 0 && <li className="p-8 text-center text-[13px] text-mute">Tidak ada pesan di sini. <button type="button" className="text-accent hover:underline" onClick={() => setFilter("all")}>Tampilkan semua</button></li>}
            </ul>

            {cur && (
              <section className={box}>
                <div className="flex flex-wrap items-center gap-3 px-5 py-4 border-b border-line">
                  <div className="flex-1 min-w-[200px]">
                    <div className="flex items-center gap-2"><h2 className="text-[16px] font-semibold">{cur.name}{cur.partner ? ` & ${cur.partner}` : ""}</h2><Pill tone={TONE[cur.status]}>{SLABEL[cur.status]}</Pill></div>
                    <p className="text-[12px] text-mute"><a className="hover:underline" href={`mailto:${cur.email}`}>{cur.email}</a> · formulir {cur.locale.toUpperCase()} · {fmtDate(cur.created_at, true)}</p>
                  </div>
                  <a className="action" href={`mailto:${cur.email}?subject=${encodeURIComponent(cur.locale === "id" ? "Re: pesan Anda — Lintas Waktu" : "Re: your inquiry — Lintas Waktu")}`}>Balas email</a>
                  <a className="ink-btn" href={wa(cur)} target="_blank" rel="noreferrer">Balas WhatsApp</a>
                </div>
                <dl className="flex flex-wrap gap-x-8 gap-y-3 px-5 py-4 border-b border-line">
                  {[["Layanan", KIND[cur.kind] ?? cur.kind], ["Tanggal", cur.date], ["Lokasi", cur.location], ["Domisili", cur.based], ["Anggaran", cur.budget ? BUDGET[cur.budget] ?? cur.budget : null]].filter(([, v]) => v).map(([k, v]) => (
                    <div key={String(k)} className="flex flex-col gap-0.5"><dt className="text-[10px] font-semibold uppercase tracking-[0.05em] text-faint">{k}</dt><dd className="text-[13px] font-medium">{v}</dd></div>
                  ))}
                </dl>
                <p className="px-5 py-4 border-b border-line text-[13px] leading-[1.65] text-[#3f3f46] whitespace-pre-wrap">{cur.message}</p>
                <div className="px-5 py-4 flex flex-col gap-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-[12px] font-medium text-[#3f3f46]">Status</span>
                    <Tabs label="Status pesan" value={cur.status} onChange={(st) => setStatus(cur, st)} items={STATUSES.map((st) => ({ key: st, label: SLABEL[st] }))} />
                  </div>
                  <NoteEditor key={cur.id} initial={cur.internal_note ?? ""} onSave={(n) => saveNote(cur, n)} onDelete={() => remove(cur)} />
                </div>
              </section>
            )}
          </div>
        </>
      )}
    </>
  );
}

/** Keyed by inquiry id so the draft resets when another inquiry is selected. */
function NoteEditor({ initial, onSave, onDelete }: { initial: string; onSave: (n: string) => void; onDelete: () => void }) {
  const [note, setNote] = useState(initial);
  return (
    <>
      <Field label="Catatan internal"><Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="Dibalas 18 Sep — menunggu tanggal. Follow up 25 Sep." /></Field>
      <div className="flex items-center justify-between gap-3">
        <Btn kind="ink" onClick={() => onSave(note)} disabled={note === initial}>Simpan catatan</Btn>
        <button type="button" onClick={onDelete} className="text-[13px] font-medium text-error hover:underline">Hapus pesan</button>
      </div>
    </>
  );
}
