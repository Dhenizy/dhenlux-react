import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import QRCode from "qrcode";
import { promptInstall } from "./install";
import Accordion from "./Accordion";
import { link, readyMsg, rescheduleMsg, balanceMsg, thanksMsg, fmtWhen, type Shop } from "./wa";

type Price = { n: string; p: number };
type Line = Price & { q: number };
type Order = { id: number; name: string; phone: string; items: Line[]; total: number; paid: number;
  due: string; time: string; notes: string; collected: boolean; messaged?: boolean; cancelled?: boolean };

const DEFAULT_PRICES: Price[] = [
  { n: "Shirt", p: 500 }, { n: "Trousers", p: 700 }, { n: "Suit (2-piece)", p: 2500 },
  { n: "Native wear", p: 1500 }, { n: "Dress", p: 1800 }, { n: "Bedsheet", p: 1200 },
  { n: "Duvet", p: 3000 }, { n: "Curtain (per panel)", p: 1500 }, { n: "Agbada", p: 3500 }, { n: "Jacket", p: 1500 },
];
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const N = (v: number) => "₦" + v.toLocaleString("en-NG");
const digits = (s: string) => parseInt(s.replace(/\D/g, ""), 10) || 0;

function usePersist<T>(key: string, init: T): [T, Dispatch<SetStateAction<T>>] {
  const [v, set] = useState<T>(() => {
    try { const r = localStorage.getItem(key); return r ? (JSON.parse(r) as T) : init; } catch { return init; }
  });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* ignore */ } }, [key, v]);
  return [v, set];
}

function PricesPanel({ prices, setPrices }: { prices: Price[]; setPrices: Dispatch<SetStateAction<Price[]>> }) {
  const [open, setOpen] = useState(false);
  const [nn, setNn] = useState(""); const [np, setNp] = useState("");
  const edit = (i: number, patch: Partial<Price>) => setPrices(p => p.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const add = () => {
    const price = digits(np);
    if (!nn.trim() || price <= 0) return;
    setPrices(p => [...p, { n: nn.trim(), p: price }]); setNn(""); setNp("");
  };
  return (
    <section className="dl-panel-card bz">
      <h2>Prices</h2>
      <Accordion icon="🏷️" title="Price list (₦)" open={open} onToggle={() => setOpen(o => !o)}
        subtitle={open ? "Saved automatically as you type" : `${prices.length} garments · Tap to open & edit prices`}>
        {prices.map((p, i) => (
          <div className="dl-price-row" key={i}>
            <input className="ctl" value={p.n} aria-label="Garment name" onChange={e => edit(i, { n: e.target.value })} />
            <input className="ctl num" inputMode="numeric" value={p.p.toLocaleString("en-NG")} aria-label={`Price for ${p.n}`}
              onChange={e => edit(i, { p: digits(e.target.value) })} />
            <button type="button" className="icon-btn danger" aria-label={`Delete ${p.n}`}
              onClick={() => setPrices(list => list.filter((_, j) => j !== i))}>🗑</button>
          </div>
        ))}
        <div className="dl-add-row">
          <input className="ctl" placeholder="New garment" value={nn} onChange={e => setNn(e.target.value)} />
          <input className="ctl num" inputMode="numeric" placeholder="Price ₦" value={np}
            onChange={e => setNp(e.target.value.replace(/\D/g, ""))} />
          <button type="button" className="btn pri" onClick={add}>+ Add</button>
        </div>
        <button type="button" className="btn full" onClick={() => setOpen(false)}>Done · Close list</button>
      </Accordion>
    </section>
  );
}

function NewOrder({ prices, days, onSave }: { prices: Price[]; days: number; onSave: (o: Omit<Order, "id">) => void }) {
  const [name, setName] = useState(""); const [phone, setPhone] = useState("");
  const [deposit, setDeposit] = useState(""); const [due, setDue] = useState(() => ymd(new Date(Date.now() + days * 864e5))); const [time, setTime] = useState("17:00");
  const [notes, setNotes] = useState("");
  const [qty, setQty] = useState<Record<string, number>>({});
  const [extras, setExtras] = useState<Price[]>([]);
  const [focus, setFocus] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [on, setOn] = useState(""); const [op, setOp] = useState("");
  const [err, setErr] = useState("");

  const list = [...prices, ...extras];
  const picked: Line[] = list.filter(x => (qty[x.n] || 0) > 0).map(x => ({ ...x, q: qty[x.n] }));
  const total = picked.reduce((a, c) => a + c.p * c.q, 0);
  const summary = picked.length ? picked.map(c => `${c.q} ${c.n}`).join(" · ") : `Tap to open list (${list.length} items)`;
  const setQ = (n: string, q: number) => setQty(m => ({ ...m, [n]: Math.max(0, Math.min(999, q)) }));

  const addExtra = () => {
    const price = digits(op);
    if (!on.trim() || price <= 0) return;
    setExtras(e => [...e, { n: on.trim(), p: price }]); setQ(on.trim(), 1); setOn(""); setOp("");
  };
  const submit = () => {
    if (!name.trim()) { setErr("Enter the customer’s name."); return; }
    if (!picked.length) { setErr("Add at least one item."); setOpen(true); return; }
    onSave({ name: name.trim(), phone: phone.trim(), items: picked, total, paid: Math.min(total, digits(deposit)),
      due, time, notes: notes.trim(), collected: false });
    setName(""); setPhone(""); setDeposit(""); setDue(""); setNotes(""); setQty({}); setExtras([]); setErr("");
  };

  return (
    <section className="dl-panel-card bz">
      <h2>New order</h2>
      <h3>Customer details</h3>
      <label>Name<input className="ctl" value={name} onChange={e => setName(e.target.value)} /></label>
      <label>Phone<input className="ctl num" type="tel" inputMode="tel" value={phone} onChange={e => setPhone(e.target.value)} /></label>

      <Accordion icon="👕" title="Items & quantities" open={open} onToggle={() => setOpen(o => !o)} subtitle={summary}
        right={<b className="dl-acc-total num">{N(total)}</b>}>
        <div className="dl-stepper-grid">
          {list.map(x => {
            const q = qty[x.n] || 0;
            return (
              <div key={x.n} className={q > 0 ? "dl-stepper bz sm is-on" : "dl-stepper bz sm"}>
                <span className="dl-st-name"><b>{x.n}</b><small className="num">{N(x.p)}</small></span>
                <span className="dl-st-ctl">
                  <button type="button" className="icon-btn" aria-label={`Less ${x.n}`} onClick={() => setQ(x.n, q - 1)}>−</button>
                  <input className="ctl num qty" inputMode="numeric" aria-label={`Quantity of ${x.n}`}
                    value={focus === x.n && q === 0 ? "" : String(q)}
                    onFocus={() => setFocus(x.n)} onBlur={() => setFocus(null)}
                    onChange={e => setQ(x.n, digits(e.target.value))} />
                  <button type="button" className="icon-btn pri" aria-label={`More ${x.n}`} onClick={() => setQ(x.n, q + 1)}>+</button>
                </span>
              </div>
            );
          })}
        </div>
        <div className="dl-add-row">
          <input className="ctl" placeholder="Other item (e.g. Wedding Gown)" value={on} onChange={e => setOn(e.target.value)} />
          <input className="ctl num" inputMode="numeric" placeholder="Price ₦" value={op} onChange={e => setOp(e.target.value.replace(/\D/g, ""))} />
          <button type="button" className="btn pri" onClick={addExtra}>Add</button>
        </div>
        <button type="button" className="btn full" onClick={() => setOpen(false)}>Done · Close list</button>
      </Accordion>

      <h3>Payment & pickup</h3>
      <div className="dl-summary bz sm"><span>Total</span><b className="num">{N(total)}</b></div>
      <label>Deposit paid (₦)<input className="ctl num" inputMode="numeric" value={deposit}
        onChange={e => setDeposit(e.target.value.replace(/\D/g, ""))} /></label>
      <div className="dl-two">
        <label>Pickup date<input className="ctl" type="date" value={due} onChange={e => setDue(e.target.value)} /></label>
        <label>Pickup time<input className="ctl" type="time" value={time} onChange={e => setTime(e.target.value)} /></label>
      </div>
      <label>Notes<input className="ctl" value={notes} onChange={e => setNotes(e.target.value)} /></label>
      {err && <div className="dl-banner bz sm is-warn" role="alert">{err}</div>}
      <button type="button" className="btn pri full" onClick={submit}>Save order</button>
    </section>
  );
}

const DEF_SHOP: Shop = { name: "Dhenlux Dry Cleaners", days: 3, bankName: "", acct: "", acctName: "" };
type St = "progress" | "ready" | "collected" | "cancelled";
const LABEL: Record<St, string> = { progress: "In progress", ready: "Ready", collected: "Collected", cancelled: "Cancelled" };
const timeOf = (o: Order) => (o.due ? new Date(`${o.due}T${o.time || "00:00"}`).getTime() : 0);
const stOf = (o: Order, now: number): St => o.cancelled ? "cancelled" : o.collected ? "collected" : timeOf(o) && timeOf(o) <= now ? "ready" : "progress";
const FEEDBACK_WA = "2347038724718";

function ShopPanel({ shop, set }: { shop: Shop; set: (p: Partial<Shop>) => void }) {
  return (
    <section className="dl-panel-card bz">
      <h2>Bank details & pickup defaults</h2>
      <p className="mut">Included automatically alongside pickup WhatsApp messages so customers always have your transfer details.</p>
      <label>Shop name<input className="ctl" value={shop.name} onChange={e => set({ name: e.target.value })} /></label>
      <label>Default days to pickup<input className="ctl num" inputMode="numeric" value={shop.days} onChange={e => set({ days: digits(e.target.value) })} /></label>
      <label>Bank name<input className="ctl" value={shop.bankName} onChange={e => set({ bankName: e.target.value })} /></label>
      <label>Account number<input className="ctl num" inputMode="numeric" value={shop.acct} onChange={e => set({ acct: e.target.value })} /></label>
      <label>Account name<input className="ctl" value={shop.acctName} onChange={e => set({ acctName: e.target.value })} /></label>
    </section>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="dl-modal" onClick={onClose}>
      <div className="bz dl-modal-card" onClick={e => e.stopPropagation()}>
        <div className="dl-row"><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Close">✕</button></div>
        {children}
      </div>
    </div>
  );
}

function Scanner({ onCode }: { onCode: (v: string) => void }) {
  const vid = useRef<HTMLVideoElement>(null); const cb = useRef(onCode); cb.current = onCode;
  const [err, setErr] = useState("");
  useEffect(() => {
    let stop = false; let stream: MediaStream | undefined;
    (async () => {
      try {
        const BD = (window as any).BarcodeDetector;
        if (!BD) { setErr("This browser can't scan QR codes. Use Chrome, or search by order number."); return; }
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (vid.current) { vid.current.srcObject = stream; await vid.current.play(); }
        const det = new BD({ formats: ["qr_code"] });
        const tick = async () => {
          if (stop || !vid.current) return;
          try { const r = await det.detect(vid.current); if (r[0]) { cb.current(r[0].rawValue); return; } } catch { /* retry */ }
          setTimeout(tick, 250);
        };
        tick();
      } catch { setErr("Camera permission is needed to scan."); }
    })();
    return () => { stop = true; stream?.getTracks().forEach(t => t.stop()); };
  }, []);
  return err ? <p className="mut">{err}</p> : <video ref={vid} className="dl-video" playsInline muted />;
}

function QrTicket({ o }: { o: Order }) {
  const [src, setSrc] = useState("");
  useEffect(() => { QRCode.toDataURL(`DLX#${o.id}`, { margin: 1, width: 240 }).then(setSrc); }, [o.id]);
  return (
    <div className="dl-ticket">
      {src && <img src={src} width={220} height={220} alt={`QR ticket for order ${o.id}`} className="dl-qrimg" />}
      <b>#{o.id} · {o.name}</b><span className="mut">{o.items.map(c => `${c.q} ${c.n}`).join(", ")}</span>
      <span className="num">{N(o.total)}</span>
    </div>
  );
}

function icsFile(o: Order) {
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const st = new Date(`${o.due}T${o.time || "09:00"}`); const en = new Date(st.getTime() + 30 * 6e4);
  const txt = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Dhenlux//EN", "BEGIN:VEVENT", `UID:dlx-${o.id}@dhenlux`, `DTSTAMP:${f(new Date())}`,
    `DTSTART:${f(st)}`, `DTEND:${f(en)}`, `SUMMARY:Pickup #${o.id} ${o.name}`, "BEGIN:VALARM", "TRIGGER:-PT15M", "ACTION:DISPLAY", "DESCRIPTION:Pickup time", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([txt], { type: "text/calendar" })); a.download = `dhenlux-${o.id}.ics`; a.click();
}

async function setAlarm(o: Order) {
  const ms = timeOf(o) - Date.now();
  if (!o.due || ms <= 0) { alert("Set a future pickup date and time first."); return; }
  if (!("Notification" in window) || (await Notification.requestPermission()) !== "granted") { alert("Allow notifications so the alarm can ring."); return; }
  setTimeout(() => { navigator.vibrate?.([500, 250, 500, 250, 900]); new Notification(`Pickup time: ${o.name}`, { body: o.items.map(c => `${c.q} ${c.n}`).join(", ") }); }, ms);
  alert("Alarm set. Keep Dhenlux open and “Alarms · Awake” on so your phone rings at pickup time.");
}

function Orders({ orders, shop, onChange, onDelete }: { orders: Order[]; shop: Shop; onChange: (id: number, p: Partial<Order>) => void; onDelete: (id: number) => void }) {
  const [q, setQ] = useState(""); const [flt, setFlt] = useState<"active" | St>("active");
  const [scan, setScan] = useState(false); const [guide, setGuide] = useState(false); const [qr, setQr] = useState<Order | null>(null);
  const [quick, setQuick] = useState<number | null>(null); const [ext, setExt] = useState<number | null>(null);
  const [d, setD] = useState(""); const [t, setT] = useState("");
  const now = Date.now(); const day0 = new Date().setHours(0, 0, 0, 0);
  const sts = orders.map(o => stOf(o, now));
  const live = (s: St) => s === "progress" || s === "ready";
  const count = (f: "active" | St) => sts.filter(s => (f === "active" ? live(s) : s === f)).length;
  const k = q.trim().toLowerCase();
  const shown = orders.filter((o, i) => (flt === "active" ? live(sts[i]) : sts[i] === flt) && (!k || `#${o.id} ${o.name} ${o.phone}`.toLowerCase().includes(k)));
  const send = (o: Order, text: string) => {
    const u = link(o.phone, text);
    if (!u) { alert("Add a phone number for this customer first."); return false; }
    window.open(u, "_blank", "noopener"); onChange(o.id, { messaged: true }); return true;
  };
  const onScan = useCallback((v: string) => { const m = /DLX#(\d+)/.exec(v); setQ(m ? `#${m[1]}` : v); setFlt("active"); setScan(false); }, []);
  const filters: ("active" | St)[] = ["active", "progress", "ready", "collected", "cancelled"];
  return (
    <>
      <section className="dl-panel-card bz">
        <input className="ctl" placeholder="Search name, phone or ticket" value={q} onChange={e => setQ(e.target.value)} aria-label="Search orders" />
        <div className="dl-actions"><button className="btn pri" onClick={() => setScan(true)}>▦ Scan QR code</button><button className="btn" onClick={() => setGuide(true)}>? QR guide</button></div>
        <div className="dl-filters">
          {filters.map(f => <button key={f} className={flt === f ? "dl-filter on" : "dl-filter"} onClick={() => setFlt(f)}>{f === "active" ? "All active" : LABEL[f]}<i>{count(f)}</i></button>)}
        </div>
      </section>
      {!shown.length && <section className="dl-panel-card bz"><p className="mut">{orders.length ? "No orders match." : "No orders yet. Tap “+ New order” to add your first one."}</p></section>}
      {shown.map(o => {
        const s = stOf(o, now); const bal = o.total - o.paid; const late = s === "ready" && timeOf(o) < day0;
        const cls = s === "collected" ? "is-collected" : s === "cancelled" ? "is-cancel" : late ? "is-overdue" : s === "ready" ? "is-ready" : "";
        return (
          <article key={o.id} className={`dl-order bz md ${cls}`}>
            <div className="dl-row top"><div><b><span className="dl-id">#{o.id}</span> {o.name}</b><small className="mut num">{o.phone}</small></div>
              <div className="dl-stack"><span className="dl-pill">{late ? "Overdue · Ready" : LABEL[s]}</span>{o.messaged && <span className="dl-pill ok">✓✓ Message went</span>}</div></div>
            <p className="mut">{o.items.map(c => `${c.q} ${c.n}`).join(", ")}</p>
            <div className="dl-money"><div><small>Total</small><b className="num">{N(o.total)}</b></div><div><small>Paid</small><b className="num">{N(o.paid)}</b></div><div><small>Owed</small><b className={bal > 0 ? "num owes" : "num"}>{N(bal)}</b></div></div>
            {o.due && <p className="dl-when">🕒 Pickup: <b>{fmtWhen(o.due, o.time)}</b>{live(s) && timeOf(o) < now ? " (Past due)" : ""}</p>}
            {live(s) && (
              <div className="dl-actions">
                <button className="btn pri" onClick={() => onChange(o.id, { collected: true, paid: o.total })}>✓ Collected & paid</button>
                {bal > 0 && <button className="btn" onClick={() => { const v = digits(prompt(`Amount paid (owed ${N(bal)})`) || ""); if (v > 0) onChange(o.id, { paid: Math.min(o.total, o.paid + v) }); }}>💵 Record payment</button>}
                <button className="btn" onClick={() => setQuick(quick === o.id ? null : o.id)}>⚡ Quick message</button>
                <button className="btn wa" onClick={() => send(o, readyMsg(o, shop))}>{o.messaged ? "✓✓ WhatsApp again" : "💬 Message ready"}</button>
                <button className="btn" onClick={() => { setExt(o.id); setD(o.due); setT(o.time); }}>⏳ Extend date</button>
                <button className="btn" onClick={() => setAlarm(o)}>⏰ Phone alarm</button>
                <button className="btn" onClick={() => (o.due ? icsFile(o) : alert("Set a pickup date first."))}>📅 Add to calendar</button>
              </div>)}
            {quick === o.id && <div className="dl-resched dl-actions">
              <button className="btn sm" onClick={() => send(o, readyMsg(o, shop))}>Ready for pickup</button>
              {bal > 0 && <button className="btn sm" onClick={() => send(o, balanceMsg(o, shop))}>Balance reminder</button>}
              <button className="btn sm" onClick={() => send(o, thanksMsg(o, shop))}>Thank you</button></div>}
            {ext === o.id && <div className="dl-resched">
              <div className="dl-two"><label>New date<input className="ctl" type="date" value={d} onChange={e => setD(e.target.value)} /></label>
                <label>New time<input className="ctl" type="time" value={t} onChange={e => setT(e.target.value)} /></label></div>
              <div className="dl-actions"><button className="btn pri sm" disabled={!d} onClick={() => {
                const old = fmtWhen(o.due, o.time); onChange(o.id, { due: d, time: t, messaged: false }); setExt(null);
                if (o.phone) send(o, rescheduleMsg({ ...o, due: d, time: t }, shop, old));
              }}>Save & message customer</button><button className="btn sm" onClick={() => setExt(null)}>Cancel</button></div></div>}
            <div className="dl-actions">
              <button className="btn" onClick={() => setQr(o)}>▦ QR ticket</button>
              {live(s) && <button className="btn" onClick={() => confirm(`Cancel order #${o.id}?`) && onChange(o.id, { cancelled: true })}>⊘ Cancel order</button>}
              <button className="btn danger" onClick={() => confirm(`Delete order #${o.id}? Its number will not be reused.`) && onDelete(o.id)}>🗑 Delete</button>
            </div>
          </article>
        );
      })}
      {scan && <Modal title="Scan QR ticket" onClose={() => setScan(false)}><Scanner onCode={onScan} /></Modal>}
      {qr && <Modal title="QR ticket" onClose={() => setQr(null)}><QrTicket o={qr} /></Modal>}
      {guide && <Modal title="QR guide" onClose={() => setGuide(false)}><ol className="dl-feat"><li>Open an order and tap “QR ticket”.</li><li>Show or send the code to the customer.</li><li>At pickup, tap “Scan QR code” and point the camera at it.</li><li>The order opens straight away so you can tap “Collected & paid”.</li></ol></Modal>}
    </>
  );
}

function Feedback() {
  const [m, setM] = useState("");
  return (
    <section className="dl-panel-card bz">
      <h2>Feedback</h2><p className="mut">Tell us what to improve. It opens WhatsApp with your message ready to send.</p>
      <textarea className="ctl area" rows={5} value={m} onChange={e => setM(e.target.value)} placeholder="Your feedback…" />
      <a className={m.trim() ? "btn wa full" : "btn full disabled"} target="_blank" rel="noopener"
        href={m.trim() ? `https://wa.me/${FEEDBACK_WA}?text=${encodeURIComponent("Dhenlux feedback: " + m.trim())}` : undefined}>💬 Send on WhatsApp</a>
    </section>
  );
}

export default function AppView({ onTheme }: { onTheme: () => void }) {
  const [tab, setTab] = useState<"orders" | "new" | "prices" | "feedback">("orders");
  const [prices, setPrices] = usePersist<Price[]>("dl-prices", DEFAULT_PRICES);
  const [orders, setOrders] = usePersist<Order[]>("dl-orders", []);
  const [shopRaw, setShop] = usePersist<Shop>("dl-shop", DEF_SHOP);
  const shop: Shop = { ...DEF_SHOP, ...shopRaw, name: shopRaw.name || DEF_SHOP.name };
  const [next, setNext] = usePersist<number>("dl-next", 1); // ticket numbers only go up
  const [online, setOnline] = useState(navigator.onLine); const [awake, setAwake] = useState(false); const lock = useRef<any>(null);
  useEffect(() => {
    const a = () => setOnline(true), b = () => setOnline(false);
    addEventListener("online", a); addEventListener("offline", b);
    return () => { removeEventListener("online", a); removeEventListener("offline", b); };
  }, []);
  const toggleAwake = async () => {
    try {
      if (awake) { await lock.current?.release(); lock.current = null; setAwake(false); }
      else { lock.current = await (navigator as any).wakeLock.request("screen"); setAwake(true); }
    } catch { alert("Keep-awake isn't supported on this browser."); }
  };
  const save = (o: Omit<Order, "id">) => {
    const id = Math.max(next, ...orders.map(x => x.id + 1));
    setOrders(l => [{ ...o, id }, ...l]); setNext(id + 1); setTab("orders");
  };
  const now = Date.now(); const act = orders.filter(o => !o.collected && !o.cancelled);
  const ready = act.filter(o => stOf(o, now) === "ready").length;
  const owed = act.reduce((a, o) => a + o.total - o.paid, 0);
  const tabs = [["orders", "Orders"], ["new", "+ New order"], ["prices", "Prices"], ["feedback", "Feedback"]] as const;
  return (
    <div className="dl-app">
      <section className="bz dl-head">
        <div className="dl-head-top"><img src="/icon-512.png" alt="Dhenlux" className="dl-logo-img" /><div><h1>{shop.name}</h1>
          <small className="mut">{new Date().toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</small></div></div>
        <div className="dl-chips2">
          <span className={online ? "chip ok" : "chip bad"}>{online ? "● Online" : "● Offline"}</span>
          <button className="chip" onClick={toggleAwake}>🔔 Alarms · {awake ? "Awake" : "Sleep"}</button>
          <button className="chip" onClick={onTheme}>◐ Theme</button>
          <button className="chip pri" onClick={promptInstall}>⬇ Install app</button>
          <a className="chip" href="#">← Home</a>
        </div>
      </section>
      <div className="dl-stats3">
        <div className="bz md"><small>In progress</small><b className="num">{act.length - ready}</b></div>
        <div className="bz md is-warn"><small>Ready to collect</small><b className="num">{ready}</b></div>
        <div className="bz md is-overdue wide"><b className="num owes">{N(owed)}</b><small>Owed by customers</small></div>
      </div>
      <nav className="dl-seg bz sm">
        {tabs.map(([t, l]) => <button key={t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>{l}</button>)}
      </nav>
      {tab === "orders" && <Orders orders={orders} shop={shop} onChange={(id, p) => setOrders(l => l.map(o => (o.id === id ? { ...o, ...p } : o)))} onDelete={id => setOrders(l => l.filter(o => o.id !== id))} />}
      {tab === "new" && <NewOrder prices={prices} days={shop.days} onSave={save} />}
      {tab === "prices" && <><PricesPanel prices={prices} setPrices={setPrices} /><ShopPanel shop={shop} set={p => setShop({ ...shop, ...p })} /></>}
      {tab === "feedback" && <Feedback />}
    </div>
  );
}
