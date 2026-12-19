"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import clsx from "clsx";

/* Small admin UI kit. The admin has its own neutral look (tokens re-pointed under .admin-ui in globals.css),
   separate from the public brand; see the Figma file "PENGEMBANGAN LANJUTAN LTS WKT". */

export function PageHeader({ eyebrow, title, actions, sub, badge }: { eyebrow?: ReactNode; title: string; actions?: ReactNode; sub?: ReactNode; badge?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
      <div className="flex flex-col gap-1">
        {eyebrow && <span className="text-[12px] font-medium text-faint">{eyebrow}</span>}
        <div className="flex flex-wrap items-center gap-2.5"><h1 className="text-[22px] leading-tight font-semibold tracking-[-0.015em]">{title}</h1>{badge}</div>
        {sub && <p className="text-[13px] text-mute">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={clsx("rounded-xl border border-line bg-white flex flex-col", className)}>
      {title && <h2 className="px-5 py-3.5 border-b border-line text-[14px] font-semibold">{title}</h2>}
      <div className="p-5 flex flex-col gap-4 min-w-0">{children}</div>
    </section>
  );
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: "ink" | "ghost" | "danger" | "danger-solid"; ref?: React.Ref<HTMLButtonElement> };
export function Btn({ children, kind = "ghost", className, ref, ...rest }: BtnProps) {
  return (
    <button
      ref={ref}
      {...rest}
      className={clsx(
        "inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-[13px] font-semibold leading-5 transition-colors duration-150 disabled:opacity-40 disabled:pointer-events-none",
        kind === "ink" && "bg-accent text-white hover:bg-accent-hover shadow-[0_1px_2px_rgba(16,24,40,.08)]",
        kind === "ghost" && "border border-line bg-white text-ink hover:bg-[#f4f4f5]",
        kind === "danger" && "border border-line bg-white text-error hover:bg-[#fef3f2] hover:border-[#fecdca]",
        kind === "danger-solid" && "bg-error text-white hover:bg-[#912018]",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Field({ label, hint, error, children, className }: { label: string; hint?: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <label className={clsx("flex flex-col gap-1.5", className)}>
      <span className="text-[12px] font-medium text-[#3f3f46]">{label}{hint && <span className="text-faint font-normal"> · {hint}</span>}</span>
      {children}
      {error && <span className="t-small text-error">{error}</span>}
    </label>
  );
}

type Invalid = { invalid?: boolean };
export function Input({ invalid, ...props }: React.InputHTMLAttributes<HTMLInputElement> & Invalid) {
  return <input {...props} aria-invalid={invalid || undefined} className={clsx("field !h-[38px]", invalid && "field-error", props.className)} />;
}
export function Textarea({ invalid, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & Invalid) {
  return <textarea {...props} aria-invalid={invalid || undefined} className={clsx("field !min-h-[96px]", invalid && "field-error", props.className)} />;
}
export function Select({ invalid, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & Invalid) {
  return <select {...props} aria-invalid={invalid || undefined} className={clsx("field !h-[38px]", invalid && "field-error", props.className)} />;
}

/** Shared shape for form validation: field → message. Empty object = valid. */
export type FieldErrors = Record<string, string | undefined>;
/** Scroll the first invalid control into view and focus it. */
export function focusFirstInvalid() {
  requestAnimationFrame(() => {
    const el = document.querySelector<HTMLElement>("[aria-invalid=true]");
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
    el?.focus({ preventScroll: true });
  });
}

/** Status label. Colours mean the same everywhere: new/urgent = red, warn = in progress, ok = done, info = new item, mute = not started. */
export function Pill({ tone = "mute", children }: { tone?: "mute" | "ok" | "warn" | "new" | "info"; children: ReactNode }) {
  const c = { mute: "bg-[#f4f4f5] text-[#52525b]", ok: "bg-[#ecfdf3] text-[#067647]", warn: "bg-[#fffaeb] text-[#b54708]", new: "bg-[#fef3f2] text-[#b42318]", info: "bg-[#eff4ff] text-[#3538cd]" }[tone];
  return (
    <span className={clsx("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[12px] font-medium leading-[18px] whitespace-nowrap", c)}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

export function Stat({ n, label, active, onClick }: { n: number | string; label: string; active?: boolean; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} className={clsx("flex flex-col gap-1 rounded-xl p-4 border bg-white text-left transition-colors", active ? "border-accent ring-2 ring-accent/15" : "border-line hover:border-[#d4d4d8]")}>
      <span className="text-[12px] font-medium text-mute">{label}</span>
      <span className={clsx("text-[24px] leading-tight font-semibold tracking-[-0.02em] tabular-nums", active && "text-accent")}>{n}</span>
    </button>
  );
}

/** Initials in a soft circle; colour picked from the name so it stays the same everywhere. */
export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const ini = name.replace(/[^\p{L}\s&]/gu, "").split(/\s+|&/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
  const bg = ["#e0e7ff", "#fce7f3", "#dcfce7", "#fef3c7", "#e0f2fe", "#f4f4f5"][[...name].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 6];
  return <span aria-hidden className="shrink-0 inline-flex items-center justify-center rounded-full font-semibold text-[#3f3f46]" style={{ width: size, height: size, background: bg, fontSize: Math.round(size * 0.36) }}>{ini}</span>;
}

/** A number card (Figma: "StatCard"): label, big value, quiet hint. Not clickable; for filters use Tabs. */
export function Metric({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: ReactNode; tone?: "bad" }) {
  return (
    <div className="rounded-xl border border-line bg-white p-4 flex flex-col gap-1 min-w-0">
      <span className="text-[12px] font-medium text-mute">{label}</span>
      <span className={clsx("text-[17px] sm:text-[22px] leading-tight font-semibold tracking-[-0.02em] tabular-nums truncate", tone === "bad" && "text-error")}>{value}</span>
      {hint && <span className="text-[12px] text-faint truncate">{hint}</span>}
    </div>
  );
}

/** Segmented filter tabs with counts (Figma: "Tabs"). */
export function Tabs<K extends string>({ items, value, onChange, label }: { items: { key: K; label: string; n?: number }[]; value: K; onChange: (k: K) => void; label?: string }) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex max-w-full overflow-x-auto gap-1 rounded-[9px] bg-[#efeff1] p-1">
      {items.map((it) => (
        <button key={it.key} type="button" role="tab" aria-selected={value === it.key} onClick={() => onChange(it.key)}
          className={clsx("shrink-0 inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors", value === it.key ? "bg-white text-ink shadow-[0_1px_2px_rgba(0,0,0,.08)]" : "text-mute hover:text-ink")}>
          {it.label}{it.n !== undefined && <span className="text-[11px] text-faint tabular-nums">{it.n}</span>}
        </button>
      ))}
    </div>
  );
}

/** Thin progress bar with an "n/m" label; turns green when full. */
export function Progress({ n, of, label }: { n: number; of: number; label?: string }) {
  const pct = of > 0 ? Math.min(100, (n / of) * 100) : 0;
  return (
    <span className="inline-flex items-center gap-2 text-[12px] text-mute tabular-nums">
      <span className="relative h-1.5 w-[70px] rounded-full bg-[#eeeef0] overflow-hidden"><span className={clsx("absolute inset-y-0 left-0 rounded-full", pct >= 100 ? "bg-[#17b26a]" : "bg-accent")} style={{ width: `${pct}%` }} /></span>
      {label ?? `${n}/${of}`}
    </span>
  );
}

/** Table inside a card: header row tinted, rows separated by hairlines. Use with <th>/<td> as usual. */
export const tableCard = "w-full text-left text-[13px] [&_thead_th]:bg-[#fafafa] [&_thead_th]:py-2.5 [&_thead_th]:px-4 [&_thead_th]:text-[11px] [&_thead_th]:font-semibold [&_thead_th]:uppercase [&_thead_th]:tracking-[0.04em] [&_thead_th]:text-mute [&_thead_th]:border-b [&_thead_th]:border-line [&_td]:px-4 [&_td]:py-3 [&_td]:align-middle [&_tbody_tr]:border-b [&_tbody_tr]:border-line [&_tbody_tr:last-child]:border-0 [&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-[#fafafa]";

/* ------------------------------------------------------------------ toasts
   Stacked, bottom-centre. `toast(msg)` for success, `toast(msg, true)` for
   errors (stay longer, dismissable). Call from anywhere in the admin. */
type Toast = { id: number; m: string; err: boolean };
let listener: ((m: string, err?: boolean) => void) | null = null;
export function toast(message: string, err = false) { listener?.(message, err); }
export function Toaster() {
  const [items, setItems] = useState<Toast[]>([]);
  useEffect(() => {
    let n = 0;
    listener = (m, err = false) => {
      const id = ++n;
      setItems((xs) => [...xs.slice(-3), { id, m, err }]);
      setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), err ? 6000 : 3200);
    };
    return () => { listener = null; };
  }, []);
  if (items.length === 0) return null;
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] flex flex-col items-center gap-2 pointer-events-none">
      {items.map((t) => (
        <div key={t.id} role={t.err ? "alert" : "status"} className="admin-toast pointer-events-auto rounded-lg bg-[#18181b] text-white text-[13px] px-4 py-3 flex items-center gap-3 shadow-lg max-w-[min(92vw,480px)]">
          <span className={clsx("h-2 w-2 shrink-0 rounded-full", t.err ? "bg-[#f97066]" : "bg-[#32d583]")} />
          <span>{t.m}</span>
          {t.err && <button type="button" onClick={() => setItems((xs) => xs.filter((x) => x.id !== t.id))} className="ml-1 text-white/60 hover:text-white" aria-label="Tutup">×</button>}
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ confirm
   `await confirm({ title, body, action, danger })` → boolean. One dialog,
   mounted once in the shell (<ConfirmHost/>), styled like the rest. */
export type ConfirmOptions = {
  title: string;
  body?: ReactNode;
  /** label of the confirming button, e.g. "Delete" */
  action?: string;
  cancel?: string;
  danger?: boolean;
};
type Pending = ConfirmOptions & { resolve: (ok: boolean) => void };
let confirmListener: ((p: Pending) => void) | null = null;
export function confirm(opts: ConfirmOptions): Promise<boolean> {
  if (!confirmListener) return Promise.resolve(window.confirm(opts.title));
  return new Promise((resolve) => confirmListener?.({ ...opts, resolve }));
}
export function ConfirmHost() {
  const [p, setP] = useState<Pending | null>(null);
  const okRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { confirmListener = setP; return () => { confirmListener = null; }; }, []);
  const close = useCallback((ok: boolean) => { p?.resolve(ok); setP(null); }, [p]);
  useEffect(() => {
    if (!p) return;
    okRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [p, close]);
  if (!p) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-[#18181b]/40 admin-fade" onMouseDown={(e) => { if (e.target === e.currentTarget) close(false); }}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" className="admin-pop w-full max-w-[440px] rounded-xl bg-white border border-line p-6 flex flex-col gap-4 shadow-xl">
        <h2 id="confirm-title" className="text-[17px] font-semibold leading-tight">{p.title}</h2>
        {p.body && <div className="t-small text-mute leading-relaxed">{p.body}</div>}
        <div className="flex justify-end gap-2 pt-2">
          <Btn type="button" onClick={() => close(false)}>{p.cancel ?? "Batal"}</Btn>
          <Btn ref={okRef} type="button" kind={p.danger ? "danger-solid" : "ink"} onClick={() => close(true)}>{p.action ?? "Continue"}</Btn>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ unsaved changes
   A form reports `dirty`; the tab then warns before closing, and the shell
   asks (via confirmLeave) before following any in-app link or logging out. */
const dirtyForms = new Set<symbol>();
export function useUnsavedChanges(dirty: boolean) {
  const key = useRef(Symbol("form"));
  useEffect(() => {
    const k = key.current;
    if (dirty) dirtyForms.add(k); else dirtyForms.delete(k);
    return () => { dirtyForms.delete(k); };
  }, [dirty]);
  useEffect(() => {
    if (!dirty) return;
    const onUnload = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, [dirty]);
}
export function hasUnsavedChanges() { return dirtyForms.size > 0; }
/** Ask before leaving a dirty form; resolves true when navigation may proceed. */
export async function confirmLeave() {
  if (!hasUnsavedChanges()) return true;
  const ok = await confirm({ title: "Keluar tanpa menyimpan?", body: "Perubahan di halaman ini belum disimpan dan akan hilang.", action: "Tinggalkan", danger: true, cancel: "Tetap di sini" });
  if (ok) dirtyForms.clear();
  return ok;
}

/* ------------------------------------------------------------------ loading / empty / error
   Skeleton shapes mirror the layout they stand in for, so the page does not
   jump when data lands. Empty states always say what to do next. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={clsx("admin-skel rounded bg-[#ececef]", className)} />;
}
export function SkeletonRows({ n = 5 }: { n?: number }) {
  return (
    <div aria-busy="true" aria-label="Memuat" className="rounded-xl border border-line bg-white px-4">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="flex items-center gap-6 py-4 border-b border-line last:border-0">
          <Skeleton className="h-4 w-[26%]" />
          <Skeleton className="h-3 w-[14%]" />
          <Skeleton className="h-3 w-[10%]" />
          <Skeleton className="h-3 w-[18%] ml-auto" />
        </div>
      ))}
    </div>
  );
}
export function SkeletonCards({ n = 8 }: { n?: number }) {
  return (
    <ul aria-busy="true" aria-label="Memuat" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: n }, (_, i) => (
        <li key={i} className="rounded-xl border border-line bg-white p-3 flex flex-col gap-3">
          <Skeleton className="aspect-[4/5]" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-1/2" />
        </li>
      ))}
    </ul>
  );
}
export function SkeletonForm({ fields = 6 }: { fields?: number }) {
  return (
    <div aria-busy="true" aria-label="Memuat" className="grid lg:grid-cols-2 gap-6 items-start">
      {Array.from({ length: 2 }, (_, c) => (
        <div key={c} className="rounded-xl border border-line bg-white p-5 lg:p-6 flex flex-col gap-5">
          <Skeleton className="h-3 w-24" />
          {Array.from({ length: Math.ceil(fields / 2) }, (_, i) => (
            <div key={i} className="flex flex-col gap-2"><Skeleton className="h-3 w-28" /><Skeleton className="h-11 w-full" /></div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function Empty({ title, body, action }: { title: string; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-[#d4d4d8] bg-white p-10 lg:p-14 text-center flex flex-col items-center gap-2">
      <p className="text-[15px] font-semibold">{title}</p>
      {body && <p className="t-small text-mute max-w-[44ch]">{body}</p>}
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

/** Shown when the API could not be reached: the message, and a way back. */
export function LoadError({ error, retry }: { error: string; retry: () => void }) {
  return (
    <div role="alert" className="rounded-xl border border-line bg-white p-10 text-center flex flex-col items-center gap-2">
      <p className="text-[15px] font-semibold">Halaman ini gagal dimuat.</p>
      <p className="t-small text-mute max-w-[48ch]">{error}. Cek status server di sidebar, lalu coba lagi.</p>
      <div className="pt-2"><Btn onClick={retry}>Coba lagi</Btn></div>
    </div>
  );
}

export function fmtDate(iso: string | null | undefined, withTime = false) {
  if (!iso) return "—";
  // The API stores UTC without a zone marker; read it as UTC, not as local time
  const d = new Date(/[zZ]|[+-]\d\d:\d\d$/.test(iso) || iso.length <= 10 ? iso : iso + "Z");
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}) });
}
export function daysLeft(iso: string | null) {
  if (!iso) return null;
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
}

/** The client's language (gallery, WhatsApp message, invoice): two big choices, not a dropdown. */
export function LangPick({ value, onChange }: { value: string; onChange: (v: "en" | "id") => void }) {
  return (
    <div role="radiogroup" className="grid grid-cols-2 gap-2">
      {([["en", "English"], ["id", "Bahasa Indonesia"]] as const).map(([k, l]) => (
        <button key={k} type="button" role="radio" aria-checked={value === k} onClick={() => onChange(k)}
          className={clsx("h-[38px] px-3 rounded-lg border text-[13px] font-medium transition-colors", value === k ? "border-accent text-accent bg-[#eef0ff]" : "border-line bg-white text-mute hover:bg-[#f4f4f5]")}>{l}</button>
      ))}
    </div>
  );
}
