"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { api, token } from "@/lib/admin-api";
import { Btn, Field, Input } from "@/components/admin/ui";

export default function LoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await api.post<{ access_token: string }>("/api/admin/login", { password });
      token.set(r.access_token);
      router.replace("/admin");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal masuk");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-dvh flex items-center justify-center bg-[#f7f7f8] px-4">
      <form onSubmit={onSubmit} className="w-full max-w-[380px] rounded-2xl bg-white border border-line p-8 flex flex-col gap-5 shadow-[0_8px_24px_rgba(0,0,0,.06)]">
        <span className="h-10 w-10 rounded-[10px] bg-[#18181b] text-white text-[14px] font-semibold inline-flex items-center justify-center">LW</span>
        <div>
          <h1 className="text-[20px] font-semibold tracking-[-0.015em]">Masuk ke admin</h1>
          <p className="text-[13px] text-mute">Lintas Waktu</p>
        </div>
        <Field label="Kata sandi">
          <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus autoComplete="current-password" invalid={!!error} />
        </Field>
        <Btn kind="ink" type="submit" disabled={busy || !password} className="w-full">{busy ? "Masuk…" : "Masuk"}</Btn>
        {error && <p role="alert" className="rounded-lg bg-[#fef3f2] px-3 py-2 text-[12px] text-error">{error}</p>}
        <p className="text-[11px] text-faint">Maksimal 5 kali salah per alamat (20 total) per 15 menit. Sesi berlaku 8 jam di perangkat ini.</p>
      </form>
    </div>
  );
}
