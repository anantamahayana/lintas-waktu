"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { ApiError, api, type Booking, type BookingStatus, type Invoice } from "@/lib/admin-api";
import { Btn, Field, Input, LoadError, PageHeader, Select, Textarea, confirm, focusFirstInvalid, toast, useUnsavedChanges, type FieldErrors } from "@/components/admin/ui";

/* ------------------------------------------------------------------ date helpers (local, no TZ surprises) */
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parse = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (s: string, n: number) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const DOW = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const long = (s: string) => parse(s).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

const STATUS: Record<BookingStatus, { label: string; chip: string; dot: string }> = {
  tentative: { label: "Sementara", chip: "border border-dashed border-[#f79009] bg-[#fffaeb] text-[#b54708]", dot: "bg-[#fffaeb] border border-dashed border-[#f79009]" },
  booked: { label: "Dipesan", chip: "bg-[#eef0ff] text-[#3538cd]", dot: "bg-accent" },
  blocked: { label: "Diblokir", chip: "bg-[#f4f4f5] text-[#52525b]", dot: "bg-[#a1a1aa]" },
  done: { label: "Selesai", chip: "bg-[#ecfdf3] text-[#067647]", dot: "bg-[#17b26a]" },
  cancelled: { label: "Batal", chip: "line-through text-faint border border-line", dot: "bg-white border border-line" },
};
const KINDS = [["wedding", "Wedding"], ["prewedding", "Pre-wedding"], ["editorial", "Editorial"], ["event", "Event"], ["personal", "Personal"], ["block", "Blokir (pribadi / perjalanan)"]] as const;

export default function CalendarPage() {
  const today = iso(new Date());
  const [ym, setYm] = useState(() => today.slice(0, 7));
  const [rows, setRows] = useState<Booking[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [editing, setEditing] = useState<Booking | { start_date: string; invoice_id?: string } | null>(null);
  // /admin/calendar?invoice=<id> (from an invoice page): open the sheet pre-linked to it
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("invoice");
    if (!id) return;
    const t = setTimeout(() => setEditing({ start_date: today, invoice_id: id }), 0);
    return () => clearTimeout(t);
  }, [today]);

  const load = useCallback(() => {
    const first = `${ym}-01`;
    const from = addDays(first, -7), to = addDays(first, 45);
    api.get<Booking[]>(`/api/admin/bookings?from=${from}&to=${to}`).then((x) => { setRows(x); setErr(null); }).catch((e) => setErr(e instanceof Error ? e.message : "Gagal"));
  }, [ym]);
  useEffect(() => { load(); }, [load]);

  // month grid: Monday-first, 6 rows
  const days = useMemo(() => {
    const [y, m] = ym.split("-").map(Number);
    const first = new Date(y, m - 1, 1);
    const offset = (first.getDay() + 6) % 7;
    const start = new Date(y, m - 1, 1 - offset);
    return Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return iso(d); });
  }, [ym]);
  const byDay = useMemo(() => {
    const map: Record<string, Booking[]> = {};
    for (const b of rows ?? []) for (let d = b.start_date; d <= b.end_date; d = addDays(d, 1)) (map[d] ??= []).push(b);
    return map;
  }, [rows]);
  const shift = (n: number) => { const [y, m] = ym.split("-").map(Number); const d = new Date(y, m - 1 + n, 1); setYm(iso(d).slice(0, 7)); };
  const upcoming = (rows ?? []).filter((b) => b.end_date >= today && b.status !== "cancelled").sort((a, b) => a.start_date.localeCompare(b.start_date)).slice(0, 8);

  return (
    <>
      <PageHeader
        title={`${MONTHS[Number(ym.slice(5)) - 1]} ${ym.slice(0, 4)}`}
        sub={rows ? `${(rows ?? []).filter((b) => b.start_date.slice(0, 7) === ym && b.status !== "blocked" && b.status !== "cancelled").length} booking bulan ini · hanya admin yang melihat detail` : "Hanya admin yang melihat detail"}
        actions={
          <>
            <div className="flex items-center gap-1">
              <Btn onClick={() => shift(-1)} aria-label="Bulan sebelumnya">‹</Btn>
              <Btn onClick={() => setYm(today.slice(0, 7))}>Hari ini</Btn>
              <Btn onClick={() => shift(1)} aria-label="Bulan berikutnya">›</Btn>
            </div>
            <Btn kind="ink" onClick={() => setEditing({ start_date: today })}>+ Tambah booking</Btn>
          </>
        }
      />

      <div className="flex flex-wrap gap-x-5 gap-y-2 mb-4 text-[12px] text-mute">
        {(Object.keys(STATUS) as BookingStatus[]).map((s) => <span key={s} className="inline-flex items-center gap-2"><span className={clsx("h-2.5 w-2.5 rounded-full", STATUS[s].dot)} />{STATUS[s].label}</span>)}
      </div>

      {err ? <LoadError error={err} retry={() => { setErr(null); load(); }} /> : (
        <div className="rounded-xl border border-line bg-white overflow-hidden">
          <div className="grid grid-cols-7 border-b border-line">{DOW.map((d) => <span key={d} className="text-[10px] font-semibold uppercase tracking-[0.05em] text-faint px-2.5 py-2">{d}</span>)}</div>
          <div className="grid grid-cols-7">
            {days.map((d, i) => {
              const inMonth = d.slice(0, 7) === ym;
              const list = byDay[d] ?? [];
              const taken = list.some((b) => b.status === "booked" || b.status === "blocked" || b.status === "done");
              return (
                <div key={d} className={clsx("min-h-[96px] lg:min-h-[112px] border-line p-1.5 flex flex-col gap-1 relative group", i % 7 !== 6 && "border-r", i < 35 && "border-b", !inMonth && "bg-[#fafafa] text-faint", taken && inMonth && "bg-[#fcfcfd]")}>
                  <button type="button" onClick={() => setEditing({ start_date: d })} className="flex items-center justify-between" aria-label={`Tambah booking pada ${long(d)}`}>
                    <span className={clsx("text-[12px] font-medium tabular-nums h-6 w-6 flex items-center justify-center rounded-full", d === today && "bg-accent text-white font-semibold")}>{Number(d.slice(8))}</span>
                    <span className="text-[13px] text-faint opacity-0 group-hover:opacity-100 transition-opacity">+</span>
                  </button>
                  {list.slice(0, 3).map((b) => (
                    <button key={b.id} type="button" onClick={() => setEditing(b)} title={`${b.title}${b.location ? ` · ${b.location}` : ""}`} className={clsx("text-left text-[11px] font-medium leading-tight rounded px-1.5 py-0.5 truncate", STATUS[b.status].chip, rows === null && "invisible")}>
                      {b.start_time && d === b.start_date ? `${b.start_time} ` : ""}{b.title}
                    </button>
                  ))}
                  {list.length > 3 && <span className="t-small !text-[11px] text-faint px-1.5">+{list.length - 3} lagi</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {upcoming.length > 0 && (
        <section className="mt-6 rounded-xl border border-line bg-white overflow-hidden">
          <h2 className="px-5 py-3.5 border-b border-line text-[14px] font-semibold">Akan datang</h2>
          <ul>
            {upcoming.map((b) => (
              <li key={b.id} className="border-b border-line last:border-0 px-5 py-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
                <span className={clsx("h-2 w-2 rounded-full shrink-0", STATUS[b.status].dot)} />
                <button type="button" onClick={() => setEditing(b)} className="font-medium hover:text-accent text-left">{b.title}</button>
                <span className="text-[12px] text-mute">{b.location}</span>
                {b.conflicts.length > 0 && <span className="text-[12px] text-error">bentrok dengan {b.conflicts.join(", ")}</span>}
                {b.invoice_number && <Link href={`/admin/invoices/${b.invoice_id}`} className="text-[12px] text-accent hover:underline">{b.invoice_number}</Link>}
                <span className="grow" />
                <span className={clsx("rounded px-1.5 py-0.5 text-[11px] font-medium", STATUS[b.status].chip)}>{STATUS[b.status].label}</span>
                <span className="text-[12px] tabular-nums text-mute whitespace-nowrap">{long(b.start_date)}{b.end_date !== b.start_date && ` → ${long(b.end_date).slice(0, 6)}`}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {editing && <BookingSheet initial={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
    </>
  );
}

/* ------------------------------------------------------------------ side sheet: create / edit one booking */
type Values = { title: string; kind: string; status: BookingStatus; start_date: string; end_date: string; start_time: string; location: string; client_name: string; client_wa: string; notes: string; invoice_id: string; public: boolean };

function BookingSheet({ initial, onClose, onSaved }: { initial: Booking | { start_date: string; invoice_id?: string }; onClose: () => void; onSaved: () => void }) {
  const existing = "id" in initial ? initial : null;
  const init: Values = existing
    ? { title: existing.title, kind: existing.kind, status: existing.status, start_date: existing.start_date, end_date: existing.end_date, start_time: existing.start_time ?? "", location: existing.location ?? "", client_name: existing.client_name ?? "", client_wa: existing.client_wa ?? "", notes: existing.notes ?? "", invoice_id: existing.invoice_id ?? "", public: existing.public }
    : { title: "", kind: "wedding", status: "tentative", start_date: initial.start_date, end_date: initial.start_date, start_time: "", location: "", client_name: "", client_wa: "", notes: "", invoice_id: initial.invoice_id ?? "", public: true };
  const [v, setV] = useState<Values>(init);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const dirty = JSON.stringify(v) !== JSON.stringify(init);
  useUnsavedChanges(dirty);
  useEffect(() => {
    api.get<Invoice[]>("/api/admin/invoices").then((l) => {
      const list = l.filter((i) => i.status !== "void");
      setInvoices(list);
      // arrived pre-linked from an invoice page: fill title/client from it
      const i = init.invoice_id ? list.find((x) => x.id === init.invoice_id) : null;
      if (i) setV((s) => ({ ...s, title: s.title || i.event_label || i.client_name, client_name: s.client_name || i.client_name, client_wa: s.client_wa || i.client_phone || "" }));
    }).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const set = <K extends keyof Values>(k: K) => (e: { target: { value: string } }) => { setV((s) => ({ ...s, [k]: e.target.value })); if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined })); };
  const isBlock = v.kind === "block";
  const pickInvoice = (id: string) => {
    const i = invoices.find((x) => x.id === id);
    setV((s) => ({ ...s, invoice_id: id, title: s.title || i?.event_label || i?.client_name || "", client_name: s.client_name || i?.client_name || "", client_wa: s.client_wa || i?.client_phone || "" }));
  };

  function validate(): FieldErrors {
    const e: FieldErrors = {};
    if (!v.title.trim()) e.title = isBlock ? "Tulis untuk apa blokirnya (mis. Libur, Minggu editing)." : "Beri nama — biasanya nama pasangan atau acaranya.";
    if (!v.start_date) e.start_date = "Pilih tanggal.";
    if (v.end_date && v.end_date < v.start_date) e.end_date = "Selesai sebelum mulai.";
    if (v.start_time && !/^\d{2}:\d{2}$/.test(v.start_time)) e.start_time = "Pakai format JJ:MM.";
    return e;
  }

  async function save() {
    const errs = validate();
    setErrors(errs);
    if (Object.values(errs).some(Boolean)) { focusFirstInvalid(); return; }
    setBusy(true);
    try {
      const body = { ...v, status: isBlock && v.status === "tentative" ? "blocked" : v.status, end_date: v.end_date || v.start_date, start_time: v.start_time || null, location: v.location || null, client_name: v.client_name || null, client_wa: v.client_wa || null, notes: v.notes || null, invoice_id: v.invoice_id || null };
      const r = existing ? await api.patch<Booking>(`/api/admin/bookings/${existing.id}`, body) : await api.post<Booking>("/api/admin/bookings", body);
      toast(existing ? "Tersimpan" : "Ditambahkan ke kalender");
      if (r.conflicts.length) toast(`Perhatian: bentrok dengan ${r.conflicts.join(", ")}`, true);
      onSaved();
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fields).length) { setErrors(err.fields); focusFirstInvalid(); }
      toast(err instanceof Error ? err.message : "Gagal menyimpan", true);
    } finally { setBusy(false); }
  }
  async function remove() {
    if (!existing) return;
    if (!(await confirm({ title: `Hapus “${existing.title}” dari kalender?`, body: "Kalau klien batal, lebih baik tandai Batal supaya catatannya tetap ada. Hapus hanya untuk entri yang salah.", action: "Hapus", danger: true }))) return;
    try { await api.del(`/api/admin/bookings/${existing.id}`); toast("Dihapus"); onSaved(); } catch (err) { toast(err instanceof Error ? err.message : "Gagal", true); }
  }
  const close = async () => { if (!dirty || (await confirm({ title: "Buang perubahan?", action: "Buang", danger: true, cancel: "Lanjut mengubah" }))) onClose(); };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#18181b]/30 admin-fade" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <aside role="dialog" aria-modal="true" aria-label={existing ? "Ubah booking" : "Booking baru"} className="admin-pop w-full max-w-[460px] h-full overflow-y-auto bg-white border-l border-line p-6 flex flex-col gap-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-[12px] font-medium text-faint">{existing ? "Booking" : "Booking baru"}</span>
            <span className="font-serif text-[26px] leading-tight">{v.title || long(v.start_date)}</span>
          </div>
          <button type="button" onClick={close} aria-label="Tutup" className="text-mute hover:text-ink text-[18px]">✕</button>
        </div>
        {existing && existing.conflicts.length > 0 && <p className="t-small text-error border border-error/40 p-3">Overlaps: {existing.conflicts.join(", ")}</p>}

        <Field label="Jenis">
          <Select value={v.kind} onChange={set("kind")}>{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
        </Field>
        <Field label={isBlock ? "Untuk apa" : "Judul"} error={errors.title}><Input invalid={!!errors.title} value={v.title} onChange={set("title")} placeholder={isBlock ? "Libur · Minggu editing" : "Ayu & Marco"} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Dari" error={errors.start_date}><Input invalid={!!errors.start_date} type="date" value={v.start_date} onChange={(e) => setV((s) => ({ ...s, start_date: e.target.value, end_date: s.end_date < e.target.value ? e.target.value : s.end_date }))} /></Field>
          <Field label="Sampai" hint="hari yang sama kalau kosong" error={errors.end_date}><Input invalid={!!errors.end_date} type="date" value={v.end_date} min={v.start_date} onChange={set("end_date")} /></Field>
        </div>
        {!isBlock && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Status">
                <Select value={v.status} onChange={set("status")}>{(["tentative", "booked", "done", "cancelled"] as const).map((s) => <option key={s} value={s}>{STATUS[s].label}</option>)}</Select>
              </Field>
              <Field label="Jam mulai" hint="opsional" error={errors.start_time}><Input invalid={!!errors.start_time} value={v.start_time} onChange={set("start_time")} placeholder="14:00" /></Field>
            </div>
            <Field label="Lokasi" hint="opsional"><Input value={v.location} onChange={set("location")} placeholder="Uluwatu" /></Field>
            <Field label="Invoice / penawaran" hint="opsional — pembayaran di invoice ini mengonfirmasi booking">
              <Select value={v.invoice_id} onChange={(e) => pickInvoice(e.target.value)}>
                <option value="">—</option>
                {invoices.map((i) => <option key={i.id} value={i.id}>{i.number} · {i.client_name}{i.event_label ? ` · ${i.event_label}` : ""}</option>)}
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Klien" hint="opsional"><Input value={v.client_name} onChange={set("client_name")} /></Field>
              <Field label="WhatsApp" hint="opsional"><Input value={v.client_wa} onChange={set("client_wa")} placeholder="+62 812…" /></Field>
            </div>
          </>
        )}
        <Field label="Catatan" hint="opsional"><Textarea value={v.notes} onChange={set("notes")} rows={3} /></Field>
        <div className="mt-auto pt-4 flex flex-wrap gap-2">
          <Btn kind="ink" type="button" onClick={save} disabled={busy || (!!existing && !dirty)}>{busy ? "Menyimpan…" : existing ? (dirty ? "Simpan perubahan" : "Tersimpan") : "Tambah ke kalender"}</Btn>
          <Btn type="button" onClick={close}>Tutup</Btn>
          {existing && <Btn type="button" kind="danger" className="ml-auto" onClick={remove}>Hapus</Btn>}
        </div>
      </aside>
    </div>
  );
}
