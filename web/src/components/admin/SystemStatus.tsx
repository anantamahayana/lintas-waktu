"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/admin-api";

type Sys = {
  database: string; last_backup: string | null; backup_age_days: number | null; offsite_at: string | null; offsite_age_days: number | null;
  disk_free_mb: number | null; disk_total_mb: number | null; warnings: string[];
};

const ago = (d: number | null) => (d === null ? "belum pernah" : d < 1 / 24 ? "baru saja" : d < 1 ? `${Math.round(d * 24)} jam lalu` : `${Math.round(d)} hari lalu`);
const gb = (mb: number) => `${(mb / 1000).toFixed(mb < 10000 ? 1 : 0)} GB`;

/** Server card on the Beranda; turns red only when backups are stale or the disk is filling up. */
export function SystemStatus() {
  const [s, setS] = useState<Sys | null>(null);
  useEffect(() => { api.get<Sys>("/api/admin/system").then(setS).catch(() => setS(null)); }, []);
  if (!s) return null;
  const bad = s.warnings.length > 0;
  return (
    <section className={`rounded-xl border bg-white overflow-hidden ${bad ? "border-[#fecdca]" : "border-line"}`} role={bad ? "alert" : "status"}>
      <div className={`flex items-center gap-2 px-5 py-3.5 border-b ${bad ? "border-[#fecdca] bg-[#fef3f2] text-error" : "border-line"}`}>
        <span className={`h-2 w-2 rounded-full ${bad ? "bg-error" : "bg-[#17b26a]"}`} />
        <h2 className="text-[14px] font-semibold">{bad ? "Server perlu dicek" : "Server normal"}</h2>
      </div>
      <dl className="text-[12px]">
        {[["Backup di server", ago(s.backup_age_days)], ["Backup di luar server", ago(s.offsite_age_days)], ...(s.disk_free_mb !== null && s.disk_total_mb !== null ? [["Disk sisa", `${gb(s.disk_free_mb)} dari ${gb(s.disk_total_mb)}`]] : [])].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 px-5 py-2.5 border-b border-line last:border-0"><dt className="text-mute">{k}</dt><dd className="font-medium">{v}</dd></div>
        ))}
      </dl>
      {bad && <p className="px-5 py-3 border-t border-[#fecdca] text-[12px] text-error">{s.warnings.join(" · ")} — lihat docs/DEPLOYMENT.md → Backup API (VPS).</p>}
    </section>
  );
}
