export type Shop = { name: string; bank: string };
type O = { id: number; name: string; phone: string; total: number; paid: number; due: string; time: string };

const money = (v: number) => "₦" + v.toLocaleString("en-NG");

/** Any common Nigerian format -> international digits for wa.me */
export function waPhone(raw: string): string {
  let p = String(raw || "").replace(/\D/g, "");
  if (!p) return "";
  if (p.startsWith("00")) p = p.slice(2);
  if (p.startsWith("2340") && p.length === 14) return "234" + p.slice(4);
  if (p.startsWith("234") && p.length >= 13) return p;
  if (p[0] === "0" && p.length === 11) return "234" + p.slice(1);
  if (p.length === 10) return "234" + p;
  return p;
}

export function fmtWhen(due: string, time: string): string {
  if (!due) return "";
  const d = new Date(`${due}T${time || "00:00"}`);
  const day = d.toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long" });
  return time ? `${day} at ${d.toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit" })}` : day;
}

export function link(phone: string, text: string): string {
  const p = waPhone(phone);
  return p ? `https://wa.me/${p}?text=${encodeURIComponent(text)}` : "";
}

const sign = (s: Shop) => (s.name.trim() ? s.name.trim() : "Dhenlux");

export function readyMsg(o: O, s: Shop): string {
  const bal = o.total - o.paid;
  let m = `Hello ${o.name}, your clothes (order #${o.id}) are ready for pickup at ${sign(s)}.`;
  if (bal > 0) {
    m += ` Balance to pay: ${money(bal)}.`;
    if (s.bank.trim()) m += `\n\nPayment details:\n${s.bank.trim()}`;
  } else m += " Everything is fully paid.";
  return m + `\n\nThank you for choosing ${sign(s)}.`;
}

export function rescheduleMsg(o: O, s: Shop, oldWhen: string): string {
  const now = fmtWhen(o.due, o.time);
  return `Hello ${o.name}, we sincerely apologise: the pickup time for your order #${o.id} has changed` +
    (oldWhen ? ` from ${oldWhen}` : "") + (now ? ` to ${now}` : "") +
    `. Sorry for any inconvenience, and thank you for your patience.\n\n${sign(s)}`;
}
