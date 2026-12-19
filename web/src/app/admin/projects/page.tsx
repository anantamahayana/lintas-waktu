"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { api, type Category, type Project } from "@/lib/admin-api";
import { Btn, PageHeader, Pill, Tabs, toast, Empty, LoadError, SkeletonCards } from "@/components/admin/ui";

const CATS: (Category | "all" | "draft")[] = ["all", "wedding", "prewedding", "editorial", "event", "personal", "draft"];
const LABEL: Record<string, string> = { all: "Semua", wedding: "Wedding", prewedding: "Pre-wedding", editorial: "Editorial", event: "Event", personal: "Personal", draft: "Draf" };

export default function ProjectsPage() {
  const [rows, setRows] = useState<Project[] | null>(null);
  const [cat, setCat] = useState<(typeof CATS)[number]>("all");
  const [reorder, setReorder] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const load = () => { return api.get<Project[]>("/api/admin/projects").then((x) => { setRows(x); setErr(null); }).catch((e) => setErr(e instanceof Error ? e.message : "Gagal")); };
  useEffect(() => { load(); }, []);

  const shown = useMemo(() => {
    const all = rows ?? [];
    if (cat === "all") return all;
    if (cat === "draft") return all.filter((p) => !p.published);
    return all.filter((p) => p.category === cat);
  }, [rows, cat]);

  const move = (i: number, d: -1 | 1) => {
    if (!rows) return;
    const j = i + d;
    if (j < 0 || j >= rows.length) return;
    const next = [...rows];
    [next[i], next[j]] = [next[j], next[i]];
    setRows(next);
  };
  const saveOrder = async () => {
    if (!rows) return;
    try { await api.post("/api/admin/projects/reorder", rows.map((p) => p.id)); toast("Urutan tersimpan"); setReorder(false); load(); }
    catch (e) { toast(e instanceof Error ? e.message : "Gagal", true); }
  };

  return (
    <>
      <PageHeader
        title="Proyek"
        sub={reorder ? "Pindahkan dengan ↑ ↓, lalu Simpan urutan" : "Portofolio yang tampil di halaman Pekerjaan"}
        actions={
          <>
            {reorder ? <Btn kind="ink" onClick={saveOrder}>Simpan urutan</Btn> : <Btn onClick={() => { setCat("all"); setReorder(true); }}>Ubah urutan</Btn>}
            <Link href="/admin/projects/new" className="ink-btn">+ Proyek baru</Link>
          </>
        }
      />

      <div className={clsx("mb-4", reorder && "opacity-50 pointer-events-none")}>
        <Tabs label="Kategori" value={cat} onChange={setCat} items={CATS.map((c) => ({ key: c, label: LABEL[c], n: c === "all" ? rows?.length : c === "draft" ? rows?.filter((p) => !p.published).length : rows?.filter((p) => p.category === c).length }))} />
      </div>

      {err ? <LoadError error={err} retry={() => { setErr(null); load(); }} /> : rows === null ? <SkeletonCards /> : shown.length === 0 ? (
        rows.length === 0
          ? <Empty title="Belum ada proyek portofolio." body="Setiap proyek adalah folder Google Drive berisi JPEG ukuran web plus cerita singkat dalam bahasa Inggris dan Indonesia. Proyek yang terbit muncul di website dalam hitungan detik." action={<Link href="/admin/projects/new" className="ink-btn">Tambah proyek pertama</Link>} />
          : <Empty title="Tidak ada yang cocok dengan filter ini." body="Ubah kategori atau status terbit di atas." />
      ) : (
        <ul className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {shown.map((p, i) => (
            <li key={p.id} className="rounded-xl border border-line bg-white overflow-hidden flex flex-col">
              <Link href={`/admin/projects/${p.id}`} className="relative block aspect-[4/3] bg-[#efeff1] overflow-hidden">
                {p.cover_url && <img src={api.img(p.cover_url)} alt="" className="w-full h-full object-cover" loading="lazy" />}
                <span className="absolute left-2 top-2 rounded bg-black/55 text-white text-[10px] font-semibold px-1.5 py-0.5">#{(rows?.indexOf(p) ?? i) + 1}</span>
              </Link>
              <div className="flex flex-col gap-0.5 px-3.5 pt-3">
                <Link href={`/admin/projects/${p.id}`} className="text-[14px] font-semibold hover:text-accent">{p.title}</Link>
                <span className="text-[12px] text-mute truncate">{LABEL[p.category]} · {p.location} · {p.date_label}</span>
              </div>
              <div className="flex items-center justify-between px-3.5 pt-2 pb-3.5 mt-auto">
                <Pill tone={p.published ? "ok" : "mute"}>{p.published ? (p.featured ? "Terbit · unggulan" : "Terbit") : "Draf"}</Pill>
                {reorder ? (
                  <span className="flex gap-1">
                    <Btn className="!px-2 !py-1" onClick={() => move(i, -1)}>↑</Btn>
                    <Btn className="!px-2 !py-1" onClick={() => move(i, 1)}>↓</Btn>
                  </span>
                ) : (
                  <Link href={`/admin/projects/${p.id}`} className="text-[12px] font-medium text-accent hover:underline">Ubah</Link>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-6 text-[12px] text-faint max-w-[70ch]">Galeri dibaca dari satu folder Google Drive per proyek — sama seperti sesi galeri klien. Sampul, judul, cerita, dan urutan diatur di sini; foto dikelola di Drive.</p>
    </>
  );
}
