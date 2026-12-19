import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import { AdminShell } from "@/components/admin/AdminShell";
import { ConfirmHost, Toaster } from "@/components/admin/ui";
import { BrandSprite } from "@/components/brand/Logo";
import "../globals.css";

const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500"], style: ["normal", "italic"], variable: "--font-cormorant", display: "swap" });
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Admin — Lintas Waktu", template: "%s — Admin" },
  robots: { index: false, follow: false },
};

/** /admin lives outside the locale tree: Indonesian only, no site nav/footer, its own neutral look (.admin-ui). */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${cormorant.variable} ${inter.variable}`}>
      <body className="admin-ui min-h-dvh bg-[#f7f7f8] text-ink">
        <BrandSprite />
        <AdminShell>{children}</AdminShell>
        <Toaster />
        <ConfirmHost />
      </body>
    </html>
  );
}
