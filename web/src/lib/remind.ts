import type { Invoice, InvoiceBusiness } from "@/lib/admin-api";
import { money } from "@/components/invoice/InvoiceDoc";
import { fmtDate } from "@/components/admin/ui";

export const dayDiff = (iso: string) => Math.round((new Date(iso + "T00:00:00").getTime() - new Date(new Date().toDateString()).getTime()) / 86400000);

/** Open WhatsApp with a polite payment reminder in the invoice's language. */
export function remindWa(i: Invoice, biz: InvoiceBusiness) {
  const first = i.client_name.split(" ")[0], d = dayDiff(i.due_at!), bal = money(i.totals.balance, i.currency), when = fmtDate(i.due_at);
  const text = i.lang === "id"
    ? `Halo ${first}, semoga sehat selalu 🙏 Sekadar mengingatkan, sisa tagihan ${i.number} sebesar ${bal} ${d < 0 ? `jatuh tempo pada ${when}` : d === 0 ? "jatuh tempo hari ini" : `jatuh tempo ${when}`}.\nDetail & rekening: ${i.public_url}\n\nKalau sudah transfer, abaikan pesan ini ya. Terima kasih!\n${biz.name}`
    : `Hi ${first}, hope you're well 🙏 A gentle reminder that the balance on ${i.number}, ${bal}, ${d < 0 ? `was due on ${when}` : d === 0 ? "is due today" : `is due on ${when}`}.\nDetails & payment info: ${i.public_url}\n\nIf you've already paid, please ignore this. Thank you!\n${biz.name}`;
  window.open(`https://wa.me/${i.client_wa}?text=${encodeURIComponent(text)}`, "_blank", "noreferrer");
}
