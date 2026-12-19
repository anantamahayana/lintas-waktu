"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import clsx from "clsx";
import { api, token } from "@/lib/admin-api";
import { confirm, confirmLeave, hasUnsavedChanges } from "@/components/admin/ui";

/* Lucide-style 24px outline icons, inlined (no icon library). */
const ICONS: Record<string, string> = {
  home: "M4 3h6v8H4zM14 3h6v5h-6zM14 12h6v9h-6zM4 15h6v6H4z",
  activity: "M22 12h-4l-3 9L9 3l-3 9H2",
  images: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm4 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm12 8-3.1-3.1a2 2 0 0 0-2.8 0L6 21",
  users: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm13 18v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
  calendar: "M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm11-2v4M8 2v4M3 10h18",
  file: "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7ZM14 2v4a2 2 0 0 0 2 2h4M10 13H8m8 4H8",
  inbox: "M22 12h-6l-2 3h-4l-2-3H2m3.5-6.9L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1Z",
  folder: "M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.7-.9l-.8-1.2A2 2 0 0 0 7.9 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z",
  type: "M4 7V4h16v3M9 20h6M12 4v16",
  image: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm4 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm12 8-5-5L5 21",
  settings: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm0-7v3m0 14v3M4.9 4.9 7 7m10 10 2.1 2.1M2 12h3m14 0h3M4.9 19.1 7 17M17 7l2.1-2.1",
  external: "M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6",
  logout: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5m5 5H9",
  menu: "M4 6h16M4 12h16M4 18h16",
  chevron: "m9 18 6-6-6-6",
};
export function Icon({ name, className }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={clsx("h-4 w-4 shrink-0", className)}>
      <path d={ICONS[name]} />
    </svg>
  );
}

type Item = { href: string; label: string; icon: string; match?: (p: string) => boolean };
const groups: { label: string; items: Item[] }[] = [
  { label: "", items: [{ href: "/admin", label: "Beranda", icon: "home", match: (p) => p === "/admin" }, { href: "/admin/activity", label: "Aktivitas", icon: "activity" }] },
  { label: "Galeri klien", items: [{ href: "/admin/sessions", label: "Sesi galeri", icon: "images" }] },
  { label: "Bisnis", items: [{ href: "/admin/clients", label: "Klien", icon: "users" }, { href: "/admin/calendar", label: "Kalender", icon: "calendar" }, { href: "/admin/invoices", label: "Invoice", icon: "file" }, { href: "/admin/inquiries", label: "Pesan masuk", icon: "inbox" }] },
  { label: "Website", items: [{ href: "/admin/projects", label: "Proyek", icon: "folder" }, { href: "/admin/content", label: "Teks situs", icon: "type" }, { href: "/admin/site-images", label: "Foto situs", icon: "image" }] },
];
const settingsItem: Item = { href: "/admin/settings", label: "Pengaturan", icon: "settings" };
const allItems = [...groups.flatMap((g) => g.items), settingsItem];
const isActive = (it: Item, p: string) => (it.match ? it.match(p) : p.startsWith(it.href));

function subscribeStorage(cb: () => void) {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isLogin = pathname === "/admin/login";
  const [open, setOpen] = useState(false);
  // Token presence, read without a hydration mismatch (server snapshot = false)
  const hasToken = useSyncExternalStore(subscribeStorage, () => !!token.get(), () => false);

  // Gate: no token → login. Reads storage directly — effects only run on the
  // client, so this avoids the hydration snapshot (false) racing the redirect.
  useEffect(() => {
    if (!isLogin && !token.get()) router.replace("/admin/login");
  }, [isLogin, router, pathname]);

  // Unsaved changes: intercept in-app links (capture phase, before Next's
  // Link handler) and ask first. External links are left to `beforeunload`.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!hasUnsavedChanges() || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return;
      const a = (e.target as HTMLElement).closest("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.origin !== location.origin) return;
      const href = a.getAttribute("href")!;
      if (href === pathname) return;
      e.preventDefault();
      e.stopPropagation();
      confirmLeave().then((ok) => { if (ok) router.push(href); });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [pathname, router]);

  // Unread client activity for the badge: checked on each page change and once a minute while the tab is visible.
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    if (isLogin || !token.get()) return;
    const check = () => { if (!document.hidden) api.get<{ unread: number }>("/api/admin/activity?limit=1").then((r) => setUnread(r.unread)).catch(() => {}); };
    check();
    const t = setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", check); };
  }, [isLogin, pathname]);

  async function logout() {
    if (!(await confirmLeave())) return;
    const ok = await confirm({ title: "Keluar?", body: "Kamu perlu kata sandi admin untuk masuk lagi. Galeri klien tetap terbuka.", action: "Keluar" });
    if (!ok) return;
    token.clear();
    router.replace("/admin/login");
  }

  if (isLogin) return <>{children}</>;
  if (!hasToken) return null;

  const current = allItems.find((it) => isActive(it, pathname));
  const navLink = (it: Item) => {
    const on = isActive(it, pathname);
    return (
      <Link key={it.href} href={it.href} onClick={() => setOpen(false)} aria-current={on ? "page" : undefined}
        className={clsx("flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-[13px] transition-colors", on ? "bg-[#eef0ff] text-accent font-semibold" : "text-[#3f3f46] font-medium hover:bg-[#f4f4f5]")}>
        <Icon name={it.icon} className={on ? "text-accent" : "text-mute"} />
        <span className="flex-1">{it.label}</span>
        {it.href === "/admin/activity" && unread > 0 && <span className="min-w-5 h-5 px-1.5 inline-flex items-center justify-center rounded-full bg-accent text-white text-[11px] font-semibold tabular-nums">{unread > 99 ? "99+" : unread}</span>}
      </Link>
    );
  };

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[240px_1fr] print:block">
      {/* Sidebar: fixed on large screens, a drawer on phones */}
      <aside className={clsx("print:hidden bg-white border-r border-line flex-col lg:flex lg:sticky lg:top-0 lg:h-dvh", open ? "fixed inset-y-0 left-0 z-40 w-[260px] flex admin-pop" : "hidden")}>
        <Link href="/admin" onClick={() => setOpen(false)} className="flex items-center gap-2.5 px-5 pt-5 pb-4">
          <span className="h-7 w-7 rounded-lg bg-[#18181b] text-white text-[11px] font-semibold inline-flex items-center justify-center">LW</span>
          <span className="flex flex-col leading-tight"><span className="text-[13px] font-semibold">Lintas Waktu</span><span className="text-[11px] text-mute">Admin</span></span>
        </Link>
        <nav className="flex-1 overflow-y-auto px-3 pb-3 flex flex-col gap-0.5">
          {groups.map((g, i) => (
            <div key={i} className="flex flex-col gap-0.5">
              {g.label && <span className="px-2.5 pt-4 pb-1.5 text-[10px] font-semibold tracking-[0.06em] uppercase text-faint">{g.label}</span>}
              {g.items.map(navLink)}
            </div>
          ))}
        </nav>
        <div className="px-3 py-3 border-t border-line flex flex-col gap-0.5">
          {navLink(settingsItem)}
          <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-[13px] font-medium text-[#3f3f46] hover:bg-[#f4f4f5]"><Icon name="external" className="text-mute" />Lihat website</a>
          <button type="button" onClick={logout} className="flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-[13px] font-medium text-[#3f3f46] hover:bg-[#f4f4f5] text-left"><Icon name="logout" className="text-mute" />Keluar</button>
        </div>
      </aside>
      {open && <button type="button" aria-label="Tutup menu" onClick={() => setOpen(false)} className="lg:hidden fixed inset-0 z-30 bg-[#18181b]/30 admin-fade" />}

      <div className="min-w-0 flex flex-col">
        <header className="print:hidden sticky top-0 z-20 h-14 bg-white/95 border-b border-line flex items-center gap-3 px-4 lg:px-8">
          <button type="button" onClick={() => setOpen(true)} className="lg:hidden -ml-1 p-1.5 rounded-lg hover:bg-[#f4f4f5]" aria-label="Buka menu"><Icon name="menu" className="h-5 w-5" /></button>
          <nav aria-label="Lokasi" className="flex items-center gap-1.5 text-[13px] min-w-0">
            <span className="text-mute">Admin</span>
            <Icon name="chevron" className="h-3.5 w-3.5 text-faint" />
            <span className="font-medium truncate">{current?.label ?? "Admin"}</span>
          </nav>
        </header>
        <main className="px-4 py-6 lg:px-8 lg:py-7 w-full max-w-[1280px] print:p-0 print:max-w-none">{children}</main>
      </div>
    </div>
  );
}
