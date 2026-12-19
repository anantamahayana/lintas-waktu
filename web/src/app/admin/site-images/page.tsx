"use client";

import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { api, type ProjectPhoto } from "@/lib/admin-api";
import { Btn, Card, Field, Input, LoadError, PageHeader, SkeletonCards, confirm, toast } from "@/components/admin/ui";
import { FrameEditor, type FramePreview } from "@/components/admin/FrameEditor";
import type { Frame } from "@/lib/frame";
import { dummyPhoto } from "@/lib/dummy-photos";

/** The template photo the site shows while a slot is empty (same seed as the page's <Photo/>). */
const seedOf = (slot: string) => (slot === "hero" ? "hero-2" : slot);
const PAGE_ID: Record<string, string> = { Home: "Beranda", About: "Tentang", Services: "Layanan", Contact: "Kontak" };
const DESC_ID: Record<string, string> = {
  hero: "Foto pembuka layar penuh", "card-wedding": "Kartu pengantar · Wedding", "card-prewedding": "Kartu pengantar · Pre-wedding", "card-personal": "Kartu pengantar · Personal",
  "behind-main": "Di balik kamera · potret", cta: "Ajakan penutup · lebar", "about-portrait": "Potret di atas", "about-1": "Deret empat · 1", "about-2": "Deret empat · 2", "about-3": "Deret empat · 3", "about-4": "Deret empat · 4",
  "service-banner": "Banner atas", "service-wedding": "Wedding", "service-prewedding": "Pre-wedding", "service-editorial": "Editorial & Model", "service-event": "Event", "service-personal": "Personal", "contact-1": "Foto di samping formulir",
};

type Slot = { slot: string; page: string; description: string; file_id: string | null; frame: Frame | null };

/** The real shapes each slot is shown in (computer / phone), and whether its layout can show a whole photo. */
const SHAPES: Record<string, { previews: FramePreview[]; whole?: boolean }> = {
  hero: { previews: [{ label: "Komputer", ratio: 1.9 }, { label: "HP", ratio: 0.6 }] },
  "card-wedding": { previews: [{ label: "Kartu", ratio: 3 / 4 }], whole: true },
  "card-prewedding": { previews: [{ label: "Kartu", ratio: 3 / 4 }], whole: true },
  "card-personal": { previews: [{ label: "Kartu", ratio: 3 / 4 }], whole: true },
  "behind-main": { previews: [{ label: "Komputer", ratio: 1.1 }, { label: "HP", ratio: 0.93 }], whole: true },
  cta: { previews: [{ label: "Lebar", ratio: 21 / 9 }], whole: true },
  "about-portrait": { previews: [{ label: "Potret", ratio: 4 / 5 }], whole: true },
  "about-1": { previews: [{ label: "Strip", ratio: 3 / 4 }], whole: true },
  "about-2": { previews: [{ label: "Strip", ratio: 3 / 4 }], whole: true },
  "about-3": { previews: [{ label: "Strip", ratio: 3 / 4 }], whole: true },
  "about-4": { previews: [{ label: "Strip", ratio: 3 / 4 }], whole: true },
  "service-banner": { previews: [{ label: "Komputer", ratio: 3.5 }, { label: "HP", ratio: 1 }] },
  "service-wedding": { previews: [{ label: "Komputer", ratio: 5 / 6 }, { label: "HP", ratio: 4 / 5 }], whole: true },
  "service-editorial": { previews: [{ label: "Komputer", ratio: 5 / 6 }, { label: "HP", ratio: 4 / 5 }], whole: true },
  "service-prewedding": { previews: [{ label: "Komputer", ratio: 5 / 6 }, { label: "HP", ratio: 4 / 5 }], whole: true },
  "service-event": { previews: [{ label: "Komputer", ratio: 5 / 6 }, { label: "HP", ratio: 4 / 5 }], whole: true },
  "service-personal": { previews: [{ label: "Komputer", ratio: 5 / 6 }, { label: "HP", ratio: 4 / 5 }], whole: true },
  "contact-1": { previews: [{ label: "Komputer", ratio: 4 / 5 }], whole: true },
};
type Data = { folder_id: string; photos: ProjectPhoto[]; slots: Slot[]; folder_error: string | null };

/**
 * The photographs on the pages themselves. One Drive folder, one photo per slot.
 * Until a slot is set, the site shows its placeholder — the list makes that visible.
 */
export default function SiteImagesPage() {
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [folder, setFolder] = useState("");
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState<Slot | null>(null);
  const [framing, setFraming] = useState<Slot | null>(null);

  const load = () => api.get<Data>("/api/admin/site-images").then((d) => { setData(d); setFolder(d.folder_id); setErr(null); }).catch((e) => setErr(e instanceof Error ? e.message : "Gagal"));
  useEffect(() => { load(); }, []);

  const byId = useMemo(() => Object.fromEntries((data?.photos ?? []).map((p) => [p.file_id, p])), [data]);
  const pages = useMemo(() => Array.from(new Set((data?.slots ?? []).map((s) => s.page))), [data]);
  const setCount = (data?.slots ?? []).filter((s) => s.file_id).length;

  async function saveFolder() {
    if (data?.folder_id && folder.trim() !== data.folder_id && setCount > 0) {
      if (!(await confirm({ title: "Ganti folder?", body: `${setCount} foto yang sudah dipilih berasal dari folder sekarang dan akan dikosongkan. Website menampilkan foto contoh sampai kamu memilih lagi.`, action: "Ganti folder", danger: true }))) return;
    }
    setBusy(true);
    try { const d = await api.put<Data>("/api/admin/site-images", { folder_id: folder.trim() }); setData(d); setFolder(d.folder_id); toast(d.folder_id ? `Folder dibaca · ${d.photos.length} foto` : "Folder dikosongkan"); }
    catch (e) { toast(e instanceof Error ? e.message : "Gagal", true); } finally { setBusy(false); }
  }
  async function assign(slot: string, file_id: string | null) {
    try { const d = await api.put<Data>("/api/admin/site-images", { slots: { [slot]: file_id } }); setData(d); setPicking(null); toast(file_id ? "Foto dipasang — tampil di website sebentar lagi" : "Kembali ke foto template"); }
    catch (e) { toast(e instanceof Error ? e.message : "Gagal", true); }
  }
  async function resetAll() {
    const set = (data?.slots ?? []).filter((x) => x.file_id || x.frame);
    if (!set.length) return;
    if (!(await confirm({ title: "Kembalikan semua ke template?", body: `${set.length} tempat kembali memakai foto template dan potongannya dihapus. Foto di Google Drive tidak disentuh.`, action: "Kembalikan semua", danger: true }))) return;
    try {
      const d = await api.put<Data>("/api/admin/site-images", { slots: Object.fromEntries(set.map((x) => [x.slot, null])), frames: Object.fromEntries(set.map((x) => [x.slot, null])) });
      setData(d); toast("Semua kembali ke foto template");
    } catch (e) { toast(e instanceof Error ? e.message : "Gagal", true); }
  }
  async function saveFrame(slot: string, frame: Frame | null) {
    try { const d = await api.put<Data>("/api/admin/site-images", { frames: { [slot]: frame } }); setData(d); setFraming(null); toast("Komposisi tersimpan — tampil di website sebentar lagi"); }
    catch (e) { toast(e instanceof Error ? e.message : "Gagal", true); }
  }
  async function sync() {
    try { const d = await api.post<Data>("/api/admin/site-images/sync"); setData(d); toast(`Folder dibaca ulang · ${d.photos.length} foto`); }
    catch (e) { toast(e instanceof Error ? e.message : "Gagal", true); }
  }

  return (
    <>
      <PageHeader title="Foto situs" sub="Foto template tampil sampai kamu menggantinya dengan foto dari folder Drive" actions={<>{setCount > 0 && <Btn kind="danger" onClick={resetAll}>Kembalikan semua ke template</Btn>}{data?.folder_id && <Btn onClick={sync}>Sinkronkan folder</Btn>}</>} />

      {err ? <LoadError error={err} retry={() => { setErr(null); load(); }} /> : !data ? <SkeletonCards n={4} /> : (
        <div className="flex flex-col gap-6">
          <Card title="Folder Google Drive">
            <p className="t-small text-mute">Satu folder berisi foto untuk halaman website (JPEG ukuran web). Lalu pilih foto untuk tiap slot di bawah. Proyek portofolio punya foldernya sendiri.</p>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input value={folder} onChange={(e) => setFolder(e.target.value)} placeholder="https://drive.google.com/drive/folders/…" />
              <Btn kind="ink" onClick={saveFolder} disabled={busy || folder.trim() === data.folder_id}>{busy ? "Membaca…" : data.folder_id ? "Ganti folder" : "Pakai folder ini"}</Btn>
            </div>
            {data.folder_error && <p className="t-small text-error">{data.folder_error}</p>}
            {data.folder_id && !data.folder_error && <p className="t-small text-mute">{data.photos.length} foto di folder · {setCount} dari {data.slots.length} tempat memakai fotomu{setCount < data.slots.length && ", sisanya foto template"}</p>}
            {!data.folder_id && <p className="t-small text-mute">Semua tempat sekarang memakai foto template. Atur folder dulu untuk menggantinya.</p>}
          </Card>

          {pages.map((page) => (
            <Card key={page} title={PAGE_ID[page] ?? page}>
              <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {data.slots.filter((s) => s.page === page).map((s) => {
                  const p = s.file_id ? byId[s.file_id] : null;
                  return (
                    <li key={s.slot} className="flex flex-col gap-2">
                      <button type="button" onClick={() => (data.folder_id ? setPicking(s) : toast("Atur folder Google Drive dulu di atas", true))} className="group relative aspect-[4/3] overflow-hidden rounded-lg border border-line hover:border-accent transition-colors text-left" title="Ganti foto">
                        <img src={p ? api.img(p.thumb_url) : dummyPhoto(seedOf(s.slot), 640)} alt="" className={clsx("w-full h-full object-cover", !p && "saturate-[.85]")} loading="lazy" style={p && s.frame ? { objectPosition: `${s.frame.x}% ${s.frame.y}%` } : undefined} />
                        <span className={clsx("absolute left-2 top-2 rounded-full px-2 py-0.5 text-[11px] font-semibold", p ? "bg-accent text-white" : "bg-white/90 text-[#3f3f46]")}>{p ? "Fotomu" : "Template"}</span>
                        <span className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/35 transition-colors"><span className="rounded-lg bg-white px-3 py-1.5 text-[12px] font-semibold text-ink opacity-0 group-hover:opacity-100 transition-opacity">Ganti foto</span></span>
                      </button>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-col"><span className="text-[13px] font-medium">{DESC_ID[s.slot] ?? s.description}</span><span className="text-[11px] text-faint">{p ? p.filename : "foto template"}</span></div>
                        {p && (
                          <span className="flex flex-col items-end gap-1 shrink-0">
                            <button type="button" onClick={() => setFraming(s)} className="text-[12px] font-medium text-accent hover:underline">Atur potongan{s.frame ? " ✓" : ""}</button>
                            <button type="button" onClick={() => assign(s.slot, null)} className="text-[12px] font-medium text-mute hover:text-error">Kembali ke template</button>
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Card>
          ))}
        </div>
      )}

      {framing && data && framing.file_id && byId[framing.file_id] && (
        <FrameEditor
          src={api.img(byId[framing.file_id].full_url)}
          title={`${framing.page} · ${framing.description}`}
          value={framing.frame}
          previews={SHAPES[framing.slot]?.previews ?? [{ label: "Bingkai", ratio: 4 / 5 }]}
          allowWhole={SHAPES[framing.slot]?.whole}
          onSave={(f) => saveFrame(framing.slot, f)}
          onClose={() => setFraming(null)}
        />
      )}

      {picking && data && (
        <div className="fixed inset-0 z-50 bg-[#18181b]/40 flex items-end sm:items-center justify-center p-4 admin-fade" onMouseDown={(e) => { if (e.target === e.currentTarget) setPicking(null); }}>
          <div role="dialog" aria-modal="true" className="admin-pop w-full max-w-[880px] max-h-[86vh] rounded-xl overflow-hidden bg-white border border-line flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-line">
              <div className="flex flex-col"><span className="text-[12px] text-faint">{picking.page}</span><span className="text-[16px] font-semibold leading-tight">{picking.description}</span></div>
              <button type="button" onClick={() => setPicking(null)} aria-label="Tutup" className="h-8 w-8 rounded-lg text-mute hover:bg-[#f4f4f5] hover:text-ink text-[20px]">×</button>
            </div>
            <ul className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-1.5 p-4 overflow-y-auto">
              {data.photos.map((p) => (
                <li key={p.file_id}>
                  <button type="button" onClick={() => assign(picking.slot, p.file_id)} title={p.filename} className={clsx("block w-full aspect-square rounded-md bg-[#efeff1] overflow-hidden border-2 transition-colors", picking.file_id === p.file_id ? "border-accent" : "border-transparent hover:border-[#d4d4d8]")}>
                    <img src={api.img(p.thumb_url)} alt="" className="w-full h-full object-cover" loading="lazy" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
