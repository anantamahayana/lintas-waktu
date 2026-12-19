"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/admin-api";
import { Btn, Empty, LoadError, PageHeader, SkeletonRows, Tabs } from "@/components/admin/ui";

type Item = { id: number; at: string; kind: string; title: string; link: string | null; read: boolean };
type Group = "gallery" | "invoice" | "proof" | "inquiry";
const groupOf = (k: string): Group => (k.startsWith("gallery") ? "gallery" : k.startsWith("proof") ? "proof" : k.startsWith("inquiry") ? "inquiry" : "invoice");
const BADGE: Record<Group, [string, string, string]> = { gallery: ["◧", "#eef0ff", "#4f46e5"], invoice: ["Rp", "#ecfdf3", "#067647"], proof: ["▤", "#fdf2fa", "#c11574"], inquiry: ["✉", "#fffaeb", "#b54708"] };
const dayLabel = (iso: string) => {
  const d = new Date(iso), t = new Date(), y = new Date(Date.now() - 86400000);
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  return same(d, t) ? "Hari ini" : same(d, y) ? "Kemarin" : d.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" });
};
const when = (iso: string) => {
  const d = new Date(iso), mins = Math.round((Date.now() - d.getTime()) / 60000);
  if (mins < 1) return "baru saja";
  if (mins < 60) return `${mins} menit lalu`;
  if (mins < 24 * 60) return `${Math.round(mins / 60)} jam lalu`;
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short" }) + " · " + d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
};

/** What clients did, newest first. Opening the page marks everything as read. */
export default function ActivityPage() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [tab, setTab] = useState<"all" | Group>("all");
  useEffect(() => {
    api.get<{ items: Item[] }>("/api/admin/activity?limit=150")
      .then((r) => { setItems(r.items); if (r.items.some((x) => !x.read)) api.post("/api/admin/activity/read").catch(() => {}); })
      .catch((e) => setErr(e instanceof Error ? e.message : "Gagal"));
  }, []);
  const shown = (items ?? []).filter((x) => tab === "all" || groupOf(x.kind) === tab);
  const days: [string, Item[]][] = [];
  for (const x of shown) { const l = dayLabel(x.at); const last = days[days.length - 1]; if (last && last[0] === l) last[1].push(x); else days.push([l, [x]]); }
  const n = (g: Group) => (items ?? []).filter((x) => groupOf(x.kind) === g).length;
  return (
    <>
      <PageHeader title="Aktivitas" sub="Yang dilakukan klien di galeri, proof album, invoice, dan form situs · membuka halaman ini menandai semuanya dibaca" />
      <div className="mb-4"><Tabs label="Saring aktivitas" value={tab} onChange={setTab} items={[{ key: "all", label: "Semua", n: items?.length }, { key: "gallery", label: "Galeri", n: n("gallery") }, { key: "invoice", label: "Invoice", n: n("invoice") }, { key: "proof", label: "Proof album", n: n("proof") }, { key: "inquiry", label: "Pesan", n: n("inquiry") }]} /></div>
      {err ? <LoadError error={err} retry={() => location.reload()} />
        : items === null ? <SkeletonRows n={8} />
        : shown.length === 0 ? <Empty title="Belum ada aktivitas." body="Saat klien membuka galeri, proof, invoice atau kuitansi, atau mengirim pesan, aktivitasnya muncul di sini." action={tab !== "all" ? <Btn onClick={() => setTab("all")}>Tampilkan semua</Btn> : undefined} />
        : (
          <div className="flex flex-col gap-5">
            {days.map(([label, xs]) => (
              <section key={label} className="flex flex-col gap-2">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-faint">{label}</h2>
                <ol className="rounded-xl border border-line bg-white overflow-hidden">
                  {xs.map((x) => {
                    const [ic, bg, fg] = BADGE[groupOf(x.kind)];
                    const row = (
                      <div className="flex items-center gap-3 px-4 py-3">
                        <span aria-hidden className="shrink-0 h-[30px] w-[30px] rounded-lg inline-flex items-center justify-center text-[12px] font-semibold" style={{ background: bg, color: fg }}>{ic}</span>
                        <span className={`flex-1 min-w-0 text-[13px] ${x.read ? "text-[#3f3f46]" : "font-semibold"}`}>{x.title}</span>
                        <span className="text-[12px] text-faint whitespace-nowrap">{when(x.at)}</span>
                        <span className={`h-2 w-2 rounded-full ${x.read ? "" : "bg-accent"}`} aria-label={x.read ? undefined : "baru"} />
                      </div>
                    );
                    return <li key={x.id} className="border-b border-line last:border-0">{x.link ? <Link href={x.link} className="block hover:bg-[#fafafa]">{row}</Link> : row}</li>;
                  })}
                </ol>
              </section>
            ))}
          </div>
        )}
    </>
  );
}
