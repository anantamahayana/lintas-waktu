"use client";

import { use, useCallback, useEffect, useState, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { API_URL, ApiError, api, fillWaTemplate, type CacheStatus, type SessionDetail, type SiteSettings } from "@/lib/admin-api";
import { Btn, Empty, Field, Input, LangPick, PageHeader, Pill, Tabs, Textarea, confirm, daysLeft, fmtDate, focusFirstInvalid, toast, useUnsavedChanges, type ConfirmOptions, type FieldErrors, LoadError, SkeletonForm } from "@/components/admin/ui";

// Chrome/Edge on desktop can write straight into a chosen folder (no zip, no extracting)
const canPickFolder = typeof window !== "undefined" && "showDirectoryPicker" in window;

async function saveXmpToFolder(id: string): Promise<number> {
  type Picker = (o: { id?: string; mode?: "read" | "readwrite" }) => Promise<FileSystemDirectoryHandle>;
  let dir: FileSystemDirectoryHandle;
  try {
    dir = await (window as unknown as { showDirectoryPicker: Picker }).showDirectoryPicker({ id: "raw-folder", mode: "readwrite" });
  } catch {
    return 0; // cancelled
  }
  const { files } = await api.get<{ files: { name: string; content: string }[] }>(`/api/admin/sessions/${id}/export/xmp-files`);
  for (const f of files) {
    const h = await dir.getFileHandle(f.name, { create: true });
    const w = await h.createWritable();
    await w.write(f.content);
    await w.close();
  }
  return files.length;
}

export default function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [s, setS] = useState<SessionDetail | null>(null);
  const [cache, setCache] = useState<CacheStatus | null>(null);
  const [site, setSite] = useState<SiteSettings | null>(null);
  useEffect(() => { api.get<SiteSettings>("/api/admin/site-settings").then(setSite).catch(() => {}); }, []);
  const [editing, setEditing] = useState(false);

  const [err, setErr] = useState<string | null>(null);
  const [view, setView] = useState<number | null>(null);
  const [tab, setTab] = useState<"picks" | "notes">("picks");
  const load = useCallback(() => api.get<SessionDetail>(`/api/admin/sessions/${id}`).then((x) => { setS(x); setErr(null); }).catch((e) => setErr(e instanceof Error ? e.message : "Gagal")), [id]);
  useEffect(() => { load(); }, [load]);

  // cache progress while the gallery is being prepared
  useEffect(() => {
    if (!s) return;
    let stop = false;
    const tick = async () => {
      const c = await api.get<CacheStatus>(`/api/admin/sessions/${id}/cache`).catch(() => null);
      if (stop) return;
      setCache(c);
      if (c && !c.ready) setTimeout(tick, 3000);
    };
    tick();
    return () => { stop = true; };
  }, [s?.id, id, s]);

  // live picks while pending
  useEffect(() => {
    if (!s || s.status !== "pending") return;
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [s, load]);

  if (err && !s) return <LoadError error={err} retry={() => { setErr(null); load(); }} />;
  if (!s) return <SkeletonForm fields={8} />;

  const act = async (label: string, fn: () => Promise<unknown>, ask?: ConfirmOptions) => {
    if (ask && !(await confirm(ask))) return;
    try { await fn(); toast(label); await load(); } catch (e) { toast(e instanceof Error ? e.message : "Gagal", true); }
  };
  const nPicks = s.selected_count + s.extra_count;

  // Message text comes from Site settings → WhatsApp message templates, one per language; the
  // session's language picks the template and how the deadline date is written.
  const isId = s.lang === "id";
  const template = (isId ? site?.whatsapp_template_id : site?.whatsapp_template)
    || (isId ? "Halo {name}! Galeri Anda sudah siap: {link}\nPIN {pin}\nSilakan pilih {package} foto sebelum {deadline}.\n— {studio}" : "Hi {name}! Your gallery is ready: {link}\nPIN {pin}\nPlease choose {package} photographs by {deadline}.\n— {studio}");
  const deadline = s.expires_at ? new Date(s.expires_at).toLocaleDateString(isId ? "id-ID" : "en-GB", { day: "numeric", month: "long", year: "numeric" }) : null;
  const waText = fillWaTemplate(template, {
    name: s.client_name, link: s.gallery_url, pin: s.has_pin ? (s.pin ?? (isId ? "[PIN tidak diketahui — buat yang baru]" : "[PIN unknown — set a new one]")) : null,
    package: s.photo_limit, extras: s.max_limit, deadline, studio: site?.studio_name || "Lintas Waktu",
  });
  const waHref = `https://wa.me/${s.client_wa ?? ""}?text=${encodeURIComponent(waText)}`;

  // Sharing before the thumbnails are ready makes the client the one who waits (and the tiles stay
  // grey on a phone). Ask once; the photographer can still send it.
  const preparing = s.status !== "completed" && !!cache && !cache.ready;
  const okToShare = () => !preparing || confirm({
    title: "Galeri masih disiapkan",
    body: `${cache!.thumb} dari ${cache!.total} foto sudah siap. Kalau klien membuka sekarang, sisanya dimuat lambat. Tetap bagikan, atau tunggu sampai muncul “Galeri siap”?`,
    action: "Tetap bagikan",
    cancel: "Tunggu",
  });
  const copyLink = async () => {
    if (!(await okToShare())) return;
    try { await navigator.clipboard.writeText(s.gallery_url); toast("Link disalin"); } catch { toast("Gagal menyalin — pilih link di bagian Sesi", true); }
  };
  const sendWa = async (e: MouseEvent) => {
    if (!preparing) return; // plain link
    e.preventDefault();
    if (!(await okToShare())) return;
    if (!window.open(waHref, "_blank", "noreferrer")) window.location.href = waHref; // popup blocked after the dialog
  };

  const status = s.status === "completed" ? <Pill tone="ok">Selesai · dikirim {fmtDate(s.submitted_at)}</Pill>
    : cache && !cache.ready ? <Pill tone="warn">Menyiapkan galeri… {cache.thumb} / {cache.total}</Pill>
    : s.first_opened_at ? <Pill tone="warn">Sedang memilih</Pill> : <Pill tone="mute">Galeri siap · belum dibuka</Pill>;

  const picks = s.status === "completed" ? s.selected_photos.map((p) => ({ id: p.drive_file_id, name: p.filename, note: p.note, extra: p.is_extra })) : s.draft_photos.map((p) => ({ id: p.drive_file_id, name: p.filename, note: p.note, extra: false }));
  const notes = picks.filter((p) => p.note);
  const copyNames = async () => {
    try {
      const r = await fetch(`${API_URL}/api/admin/sessions/${id}/export/filenames`, { headers: { authorization: `Bearer ${localStorage.getItem("lw_admin_token")}` } });
      await navigator.clipboard.writeText(await r.text()); toast("Nama file disalin");
    } catch { toast("Gagal menyalin nama file", true); }
  };
  const dl = (path: string, name: string) => api.download(path, name).catch((e) => toast(e.message, true));
  const row = (k: string, v: React.ReactNode) => <div key={k} className="flex justify-between gap-4 px-5 py-2.5 border-b border-line last:border-0 text-[12px]"><dt className="text-mute shrink-0">{k}</dt><dd className="text-right font-medium min-w-0">{v}</dd></div>;
  const tool = (title: string, sub: string, onClick: () => void, disabled = false) => (
    <button type="button" onClick={onClick} disabled={disabled} className="w-full flex items-center gap-3 px-5 py-2.5 border-b border-line last:border-0 text-left hover:bg-[#fafafa] disabled:opacity-40 disabled:pointer-events-none">
      <span className="flex-1 min-w-0"><span className="block text-[13px] font-medium">{title}</span><span className="block text-[12px] text-mute">{sub}</span></span>
      <span aria-hidden className="text-faint">›</span>
    </button>
  );
  const box = "rounded-xl border border-line bg-white overflow-hidden";
  const head = (t: string, right?: React.ReactNode) => <div className="flex items-center gap-3 px-5 py-3.5 border-b border-line"><h2 className="flex-1 text-[14px] font-semibold">{t}</h2>{right}</div>;

  return (
    <>
      <PageHeader
        eyebrow={<Link href="/admin/sessions" className="hover:text-ink">← Sesi galeri</Link>}
        title={s.client_name}
        badge={status}
        sub={<>{s.gallery_url.replace(/^https?:\/\//, "")} · dibuat {fmtDate(s.created_at)}{s.last_seen_at ? <> · klien terakhir aktif {fmtDate(s.last_seen_at, true)}</> : null}</>}
        actions={
          <>
            <a className="action" href={`${s.gallery_url}?preview=1`} target="_blank" rel="noreferrer" title="Membuka galeri sebagai fotografer: tanpa PIN, tidak ada yang tersimpan, tombol Kirim nonaktif">Pratinjau</a>
            <Btn onClick={copyLink}>Salin link</Btn>
            <a className="ink-btn" href={waHref} target="_blank" rel="noreferrer" onClick={sendWa} title={`Pesan dalam ${isId ? "Bahasa Indonesia" : "English"} · ${s.client_wa ? `membuka chat dengan +${s.client_wa}` : "nomor klien belum disimpan — WhatsApp akan memintamu memilih kontak"}`}>Kirim WhatsApp · {isId ? "ID" : "EN"}</a>
          </>
        }
      />

      <div className="grid lg:grid-cols-[1fr_340px] gap-4 items-start">
        {/* Picks */}
        <div className="flex flex-col gap-3 min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <Tabs label="Tampilan" value={tab} onChange={setTab} items={[{ key: "picks", label: s.status === "completed" ? "Pilihan klien" : "Pilihan sementara", n: picks.length }, { key: "notes", label: "Catatan klien", n: notes.length }]} />
            <span className="text-[12px] text-mute">{picks.length} / {s.photo_limit}{s.extra_count > 0 ? ` +${s.extra_count} ekstra` : ""} · {s.status === "completed" ? "final" : "diperbarui otomatis tiap 15 detik"}</span>
          </div>
          {tab === "picks" ? (
            picks.length === 0 ? (
              <Empty title="Belum ada pilihan." body={s.first_opened_at ? "Klien sudah membuka galeri tapi belum memilih foto." : "Kirim link dan PIN ke klien untuk mulai."} />
            ) : (
              <ul className="grid grid-cols-3 sm:grid-cols-4 xl:grid-cols-5 gap-2.5">
                {picks.map((p, k) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => setView(k)} aria-label={`Lihat besar: ${p.name}`} className="relative block w-full aspect-[4/3] rounded-lg bg-[#efeff1] overflow-hidden group cursor-zoom-in">
                      <img src={api.img(`/api/gallery/${s.slug}/img/${p.id}?size=thumb`, s.gallery_token)} alt={p.name} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" loading="lazy" />
                      {p.note && <span className="absolute left-1.5 top-1.5 rounded-full bg-accent text-white text-[10px] font-semibold px-2 py-0.5">✎ catatan</span>}
                      {p.extra && <span className="absolute right-1.5 top-1.5 rounded-full bg-[#18181b] text-white text-[10px] font-semibold px-2 py-0.5">Ekstra</span>}
                      <span className="absolute left-1.5 bottom-1.5 max-w-[calc(100%-12px)] truncate rounded bg-black/55 text-white text-[10px] font-medium px-1.5 py-0.5">{p.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )
          ) : notes.length === 0 ? (
            <Empty title="Belum ada catatan." body="Klien bisa menulis catatan di setiap foto yang dipilih." />
          ) : (
            <div className={box}>
              <ul className="divide-y divide-line">
                {notes.map((p) => (
                  <li key={p.id} className="px-5 py-3 flex gap-4 items-start">
                    <button type="button" onClick={() => setView(picks.indexOf(p))} className="shrink-0 w-16 aspect-[4/3] rounded-md overflow-hidden bg-[#efeff1]"><img src={api.img(`/api/gallery/${s.slug}/img/${p.id}?size=thumb`, s.gallery_token)} alt="" className="w-full h-full object-cover" loading="lazy" /></button>
                    <div className="min-w-0"><button type="button" onClick={() => setView(picks.indexOf(p))} className="text-[12px] font-medium text-accent hover:underline">{p.name}</button><p className="text-[13px] mt-0.5">{p.note}</p></div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Side */}
        <div className="flex flex-col gap-4">
          <section className={box}>
            {head("Detail sesi", !editing && <button type="button" className="text-[12px] font-medium text-accent hover:underline" onClick={() => setEditing(true)}>Ubah</button>)}
            {!editing ? (
              <dl>
                {row("Link", <a href={s.gallery_url} target="_blank" rel="noreferrer" className="text-accent hover:underline break-all">/g/{s.slug}</a>)}
                {row("PIN", s.has_pin
                  ? (s.pin ? <span className="inline-flex items-center gap-2"><span className="font-mono tracking-[0.25em]">{s.pin}</span><button type="button" className="text-accent hover:underline font-medium" onClick={() => { navigator.clipboard.writeText(s.pin!); toast("PIN disalin"); }}>salin</button></span>
                    : <span className="text-mute font-normal">lama · tekan Ubah untuk membuat baru</span>)
                  : <span className="text-mute font-normal">tanpa PIN</span>)}
                {row("WhatsApp", s.client_wa ? <a href={`https://wa.me/${s.client_wa}`} target="_blank" rel="noreferrer" className="text-accent hover:underline font-mono">+{s.client_wa}</a> : <span className="text-mute font-normal">belum disimpan</span>)}
                {row("Bahasa klien", isId ? "Indonesia" : "English")}
                {row("Batas foto", <span>{s.photo_limit}{s.max_limit ? ` · maks ${s.max_limit}` : ""}{cache && cache.total > 0 && s.photo_limit > cache.total && <span className="block text-error font-normal">Folder hanya berisi {cache.total} foto. Turunkan paket atau tambah foto, lalu sinkronkan.</span>}</span>)}
                {row("Berakhir", s.expires_at ? `${fmtDate(s.expires_at)} · ${daysLeft(s.expires_at)} hari` : "—")}
                {row("Folder Drive", <a href={`https://drive.google.com/drive/folders/${s.drive_folder_id}`} target="_blank" rel="noreferrer" className="text-accent hover:underline">buka ↗</a>)}
                {row("Foto di folder", cache ? `${cache.total} · ${cache.ready ? "siap" : "disiapkan"}` : "—")}
                {s.notes && row("Catatan", <span className="font-normal whitespace-pre-line">{s.notes}</span>)}
              </dl>
            ) : (
              <div className="p-5"><EditForm s={s} onDone={() => { setEditing(false); load(); }} /></div>
            )}
          </section>

          <section className={box}>
            {head("Aktivitas klien")}
            <dl>
              {row("Pertama dibuka", fmtDate(s.first_opened_at, true))}
              {row("Terakhir dilihat", fmtDate(s.last_seen_at, true))}
              {row("Catatan ditulis", String(notes.length))}
              {row("Dibuat", fmtDate(s.created_at))}
            </dl>
          </section>

          <section className={box}>
            {head("Alat")}
            {tool("Sinkronkan folder Drive", "Ambil foto baru atau yang berubah dari folder", () => act("Folder dibaca ulang", () => api.post(`/api/admin/sessions/${id}/sync`)))}
            {picks.length > 0 && tool("Lihat pilihan besar", "Periksa satu per satu dengan catatan klien", () => setView(0))}
            {s.status === "completed" && <>
              {canPickFolder && tool("Simpan XMP ke folder RAW", "Tandai pilihan klien di Lightroom / Capture One", () => { saveXmpToFolder(id).then((n) => n && toast(`${n} file XMP ditulis — buka foldernya di Lightroom/Capture One`)).catch((e) => toast(e instanceof Error ? e.message : "Gagal", true)); })}
              {tool("Unduh XMP (.zip)", "Untuk diekstrak ke folder RAW", () => dl(`/api/admin/sessions/${id}/export/xmp`, `${s.client_name}-xmp.zip`))}
              {tool("Unduh CSV", "Daftar pilihan dan catatan", () => dl(`/api/admin/sessions/${id}/export/csv`, `${s.client_name}.csv`))}
              {tool("Salin nama file", `${picks.length} nama, untuk dicari di Lightroom`, copyNames)}
            </>}
          </section>

          <section className={box}>
            {head("Lainnya")}
            <div className="p-5 flex flex-col gap-3">
              <div className="flex flex-wrap gap-2">
                {s.status === "completed" && <Btn onClick={() => act("Dibuka lagi", () => api.post(`/api/admin/sessions/${id}/reopen`), { title: "Buka lagi untuk perubahan?", body: <>{s.client_name} bisa mengubah pilihannya lagi; {nPicks} foto yang sudah dikirim menjadi pilihan awal. Kamu akan menerima kiriman baru saat klien menekan Kirim.</>, action: "Buka lagi" })}>Buka lagi untuk perubahan</Btn>}
                <Btn onClick={() => act("Semua perangkat dikeluarkan", () => api.post(`/api/admin/sessions/${id}/relock`), { title: "Kunci ulang semua perangkat?", body: "Semua yang pernah membuka galeri ini harus memasukkan PIN lagi. Pilihan mereka tetap tersimpan.", action: "Kunci ulang" })}>Kunci ulang semua perangkat</Btn>
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] font-medium">
                <button type="button" className="text-error hover:underline" onClick={() => act("Pilihan dihapus", () => api.post(`/api/admin/sessions/${id}/reset`), { title: "Hapus semua pilihan?", body: <>Semua pilihan, catatan, dan tanda dari {s.client_name} dihapus{nPicks ? <> ({nPicks} foto sejauh ini)</> : null}. Klien mulai dari nol. Tidak bisa dibatalkan.</>, action: "Hapus semuanya", danger: true })}>Hapus semua pilihan</button>
                <button type="button" className="text-error hover:underline" onClick={() => act(`Sesi ${s.client_name} dihapus`, async () => { await api.del(`/api/admin/sessions/${id}`); router.push("/admin/sessions"); }, { title: `Hapus sesi ${s.client_name}?`, body: "Link galeri langsung tidak berfungsi dan pilihan, catatan, serta ekspor hilang permanen. Foto di Google Drive tidak disentuh.", action: "Hapus sesi", danger: true })}>Hapus sesi</button>
              </div>
            </div>
          </section>
        </div>
      </div>
      {view !== null && picks[view] && (
        <PickViewer picks={picks} index={view} onIndex={setView} onClose={() => setView(null)}
          src={(id, size) => api.img(`/api/gallery/${s.slug}/img/${id}?size=${size}`, s.gallery_token)} />
      )}
    </>
  );
}

type Pick = { id: string; name: string; note: string | null; extra: boolean };

/** Large view of the client's picks: ← → / swipe to move, Esc or ✕ to close. Shows the thumbnail at once, the full image when loaded. */
function PickViewer({ picks, index, onIndex, onClose, src }: { picks: Pick[]; index: number; onIndex: (k: number) => void; onClose: () => void; src: (id: string, size: "thumb" | "full") => string }) {
  const p = picks[index], n = picks.length;
  const [loaded, setLoaded] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const go = useCallback((d: number) => onIndex((index + d + n) % n), [index, n, onIndex]);
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); else if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1); };
    window.addEventListener("keydown", on);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", on); document.body.style.overflow = prev; };
  }, [go, onClose]);
  useEffect(() => { for (const d of [1, -1]) { const q = picks[(index + d + n) % n]; if (q) { const im = new Image(); im.src = src(q.id, "full"); } } }, [index, n, picks, src]);
  const [touch, setTouch] = useState<number | null>(null);
  return (
    <div className="fixed inset-0 z-50 bg-[#0d0c0b] text-white flex flex-col admin-fade" role="dialog" aria-modal="true" aria-label={`Foto ${index + 1} dari ${n}`}
      onTouchStart={(e) => setTouch(e.touches[0].clientX)} onTouchEnd={(e) => { if (touch === null) return; const dx = e.changedTouches[0].clientX - touch; setTouch(null); if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); }}>
      <div className="h-14 shrink-0 px-4 flex items-center gap-4">
        <span className="t-mono text-white/70">{index + 1} / {n}</span>
        <span className="t-mono text-white truncate">{p.name}</span>
        {p.extra && <span className="bg-[#c9a84c] text-ink t-mono !text-[10px] px-1.5 py-0.5">Ekstra</span>}
        <span className="grow" />
        <button type="button" onClick={() => { navigator.clipboard.writeText(p.name); toast("Nama file disalin"); }} className="t-mono text-white/70 hover:text-white">Salin nama</button>
        <button type="button" onClick={onClose} aria-label="Tutup" className="h-10 w-10 rounded-full hover:bg-white/10 flex items-center justify-center text-[22px]">×</button>
      </div>
      <div className="relative flex-1 min-h-0 flex items-center justify-center px-14" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
        <img key={p.id + "t"} src={src(p.id, "thumb")} alt="" aria-hidden className="absolute max-w-[calc(100%-112px)] max-h-full object-contain blur-[2px]" style={{ opacity: loaded === p.id ? 0 : 1 }} />
        <img key={p.id} src={src(p.id, "full")} alt={p.name} onLoad={() => setLoaded(p.id)} onError={() => setFailed(p.id)} className="relative max-w-full max-h-full object-contain select-none" style={{ opacity: loaded === p.id ? 1 : 0 }} draggable={false} />
        {loaded !== p.id && <span className="absolute bottom-4 t-mono text-white/60">{failed === p.id ? "Foto besar gagal dimuat — coba Sinkronkan folder Drive" : "Memuat foto besar…"}</span>}
        {n > 1 && <>
          <button type="button" onClick={() => go(-1)} aria-label="Sebelumnya" className="absolute left-2 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full bg-white/10 hover:bg-white/20 text-[24px]">‹</button>
          <button type="button" onClick={() => go(1)} aria-label="Berikutnya" className="absolute right-2 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full bg-white/10 hover:bg-white/20 text-[24px]">›</button>
        </>}
      </div>
      <div className="shrink-0 px-4 py-3 min-h-14 flex items-center justify-center text-center">
        {p.note ? <p className="t-small max-w-[70ch]"><span className="text-[#c9a84c]">Catatan klien:</span> {p.note}</p> : <p className="t-small text-white/40">Tanpa catatan · ← → untuk pindah, Esc untuk menutup</p>}
      </div>
    </div>
  );
}

function EditForm({ s, onDone }: { s: SessionDetail; onDone: () => void }) {
  const [v, setV] = useState({
    client_name: s.client_name, drive_folder_id: s.drive_folder_id, photo_limit: s.photo_limit, max_limit: s.max_limit ?? "",
    pin: "", expires_at: s.expires_at ? s.expires_at.slice(0, 10) : "", notes: s.notes ?? "", client_wa: s.client_wa ?? "", lang: s.lang ?? "en",
  });
  const [busy, setBusy] = useState(false);
  const [initial] = useState(v);
  const dirty = JSON.stringify(v) !== JSON.stringify(initial);
  useUnsavedChanges(dirty);
  const [errors, setErrors] = useState<FieldErrors>({});
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => {
    setV((x) => ({ ...x, [k]: e.target.value }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
  };
  function validate(): FieldErrors {
    const e: FieldErrors = {};
    if (!v.client_name.trim()) e.client_name = "Isi nama klien.";
    if (!v.drive_folder_id.trim()) e.drive_folder_id = "Tempel link atau ID folder Google Drive.";
    const limit = Number(v.photo_limit);
    if (!Number.isInteger(limit) || limit < 1) e.photo_limit = "Minimal 1 foto.";
    if (v.max_limit !== "" && Number(v.max_limit) < limit) e.max_limit = `Minimal sebesar paket (${limit}), atau kosongkan.`;
    if (v.pin && !/^\d{4}$/.test(v.pin)) e.pin = "Tepat 4 angka.";
    if (v.client_wa && v.client_wa.replace(/\D/g, "").length < 8) e.client_wa = "Nomor dengan kode negara, mis. +62 812 3456 7890.";
    return e;
  }
  async function save() {
    const errs = validate();
    setErrors(errs);
    if (Object.values(errs).some(Boolean)) { focusFirstInvalid(); return; }
    if (v.pin !== "" && !(await confirm({ title: "Ganti PIN?", body: "PIN lama langsung tidak berlaku — jangan lupa kirim PIN baru ke klien.", action: "Ganti PIN" }))) return;
    if (v.drive_folder_id !== s.drive_folder_id && !(await confirm({ title: "Ganti folder Drive?", body: "Pilihan untuk foto yang tidak ada di folder baru akan dihapus dari galeri.", action: "Ganti folder" }))) return;
    setBusy(true);
    try {
      await api.patch(`/api/admin/sessions/${s.id}`, {
        client_name: v.client_name, drive_folder_id: v.drive_folder_id, photo_limit: Number(v.photo_limit),
        max_limit: v.max_limit === "" ? null : Number(v.max_limit), notes: v.notes || null, client_wa: v.client_wa, lang: v.lang,
        ...(v.pin !== "" ? { pin: v.pin } : {}),
        ...(v.expires_at ? { expires_at: new Date(v.expires_at + "T23:59:59").toISOString() } : { clear_expiry: true }),
      });
      toast("Tersimpan"); onDone();
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.fields).length) { setErrors(e.fields); focusFirstInvalid(); }
      toast(e instanceof Error ? e.message : "Gagal", true);
    } finally { setBusy(false); }
  }
  return (
    <div className="flex flex-col gap-4">
      <Field label="Nama klien" error={errors.client_name}><Input invalid={!!errors.client_name} value={v.client_name} onChange={set("client_name")} /></Field>
      <Field label="WhatsApp klien" hint="opsional · dengan kode negara" error={errors.client_wa}><Input invalid={!!errors.client_wa} inputMode="tel" value={v.client_wa} onChange={set("client_wa")} placeholder="+62 812 3456 7890" /></Field>
      <Field label="Bahasa klien" hint="galeri dan pesan WhatsApp"><LangPick value={v.lang} onChange={(l) => setV((x) => ({ ...x, lang: l }))} /></Field>
      <Field label="Folder Drive" error={errors.drive_folder_id}><Input invalid={!!errors.drive_folder_id} value={v.drive_folder_id} onChange={set("drive_folder_id")} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Paket" error={errors.photo_limit}><Input invalid={!!errors.photo_limit} type="number" min={1} value={v.photo_limit} onChange={set("photo_limit")} /></Field>
        <Field label="Maks" error={errors.max_limit}><Input invalid={!!errors.max_limit} type="number" min={1} value={v.max_limit} onChange={set("max_limit")} /></Field>
        <Field label={s.has_pin ? "PIN" : "Tambah PIN"} hint={s.has_pin ? "kosong = tetap" : "4 angka, opsional"} error={errors.pin}>
          <div className="flex gap-2">
            <Input invalid={!!errors.pin} inputMode="numeric" maxLength={4} value={v.pin} onChange={set("pin")} placeholder={s.pin ?? "••••"} />
            <Btn type="button" onClick={() => setV((x) => ({ ...x, pin: String(Math.floor(1000 + Math.random() * 9000)) }))}>Acak</Btn>
          </div>
        </Field>
        <Field label="Berakhir"><Input type="date" value={v.expires_at} onChange={set("expires_at")} /></Field>
      </div>
      <Field label="Catatan"><Textarea value={v.notes} onChange={set("notes")} /></Field>
      <div className="flex gap-2"><Btn kind="ink" onClick={save} disabled={busy}>Simpan</Btn><Btn onClick={onDone}>Batal</Btn></div>
    </div>
  );
}
