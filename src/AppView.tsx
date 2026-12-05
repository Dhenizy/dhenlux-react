import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import Accordion from "./Accordion";
import { link, readyMsg, rescheduleMsg, fmtWhen, type Shop } from "./wa";

type Price = { n: string; p: number };
type Line = Price & { q: number };
type Order = { id: number; name: string; phone: string; items: Line[]; total: number; paid: number;
  due: string; time: string; notes: string; collected: boolean; messaged?: boolean };

const DEFAULT_PRICES: Price[] = [
  { n: "Shirt", p: 500 }, { n: "Trousers", p: 700 }, { n: "Suit (2-piece)", p: 2500 },
  { n: "Native wear", p: 1500 }, { n: "Dress", p: 1800 }, { n: "Bedsheet", p: 1200 },
  { n: "Duvet", p: 3000 }, { n: "Curtain (per panel)", p: 1500 }, { n: "Agbada", p: 3500 }, { n: "Jacket", p: 1500 },
];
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

function NewOrder({ prices, onSave }: { prices: Price[]; onSave: (o: Omit<Order, "id">) => void }) {
  const [name, setName] = useState(""); const [phone, setPhone] = useState("");
  const [deposit, setDeposit] = useState(""); const [due, setDue] = useState(""); const [time, setTime] = useState("17:00");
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

function ShopPanel({ shop, setShop }: { shop: Shop; setShop: Dispatch<SetStateAction<Shop>> }) {
  return (
    <section className="dl-panel-card bz">
      <h2>Shop details</h2>
      <p className="mut">Used in the WhatsApp messages you send to customers.</p>
      <label>Shop name<input className="ctl" value={shop.name} onChange={e => setShop({ ...shop, name: e.target.value })} /></label>
      <label>Bank details (shown when a balance is owed)
        <textarea className="ctl area" rows={3} placeholder="Bank, account number, account name" value={shop.bank}
          onChange={e => setShop({ ...shop, bank: e.target.value })} /></label>
    </section>
  );
}

function Orders({ orders, shop, onChange }: { orders: Order[]; shop: Shop; onChange: (id: number, patch: Partial<Order>) => void }) {
  const [edit, setEdit] = useState<number | null>(null);
  const [d, setD] = useState(""); const [t, setT] = useState("");
  if (!orders.length) return <section className="dl-panel-card bz"><h2>Orders</h2><p className="mut">No orders yet. Tap “New order” to add your first one.</p></section>;
  const now = Date.now();
  const send = (o: Order, text: string) => {
    const u = link(o.phone, text);
    if (!u) { alert("Add a phone number for this customer first."); return false; }
    window.open(u, "_blank", "noopener"); return true;
  };
  return (
    <>
      {orders.map(o => {
        const dueMs = o.due ? new Date(`${o.due}T${o.time || "00:00"}`).getTime() : 0;
        const ready = !o.collected && dueMs > 0 && dueMs <= now;
        const bal = o.total - o.paid;
        const cls = o.collected ? "is-collected" : ready ? "is-ready" : bal > 0 && dueMs && dueMs < now ? "is-overdue" : "";
        return (
          <article key={o.id} className={`dl-order bz md ${cls}`}>
            <div className="dl-row"><b>#{o.id} · {o.name}</b><span className="dl-pill">{o.collected ? "Collected" : ready ? "Ready" : "In progress"}</span></div>
            <p className="mut">{o.items.map(c => `${c.q} ${c.n}`).join(", ")}</p>
            {o.due && <p className="dl-when">📅 {fmtWhen(o.due, o.time)}</p>}
            <div className="dl-row"><span className="num dl-amt">{N(o.total)}{bal > 0 && !o.collected && <em className="owes"> · owes {N(bal)}</em>}</span>
              {o.messaged && !o.collected && <small className="grn">✓✓ Customer messaged</small>}</div>
            {!o.collected && (
              <div className="dl-actions">
                <button className="btn sm wa" onClick={() => { if (send(o, readyMsg(o, shop))) onChange(o.id, { messaged: true }); }}>💬 Message ready</button>
                <button className="btn sm" onClick={() => { setEdit(o.id); setD(o.due); setT(o.time); }}>📅 Change date</button>
                <button className="btn pri sm" onClick={() => onChange(o.id, { collected: true, paid: o.total })}>Collected{bal > 0 ? " & paid" : ""}</button>
              </div>)}
            {edit === o.id && (
              <div className="dl-resched">
                <div className="dl-two">
                  <label>New date<input className="ctl" type="date" value={d} onChange={e => setD(e.target.value)} /></label>
                  <label>New time<input className="ctl" type="time" value={t} onChange={e => setT(e.target.value)} /></label>
                </div>
                <div className="dl-actions">
                  <button className="btn pri sm" disabled={!d} onClick={() => {
                    const old = fmtWhen(o.due, o.time);
                    onChange(o.id, { due: d, time: t, messaged: false });
                    setEdit(null);
                    if (o.phone) send(o, rescheduleMsg({ ...o, due: d, time: t }, shop, old));
                  }}>Save & message customer</button>
                  <button className="btn sm" onClick={() => setEdit(null)}>Cancel</button>
                </div>
              </div>)}
          </article>
        );
      })}
    </>
  );
}

export default function AppView({ onTheme }: { onTheme: () => void }) {
  const [tab, setTab] = useState<"orders" | "new" | "prices">("orders");
  const [prices, setPrices] = usePersist<Price[]>("dl-prices", DEFAULT_PRICES);
  const [orders, setOrders] = usePersist<Order[]>("dl-orders", []);
  const [shop, setShop] = usePersist<Shop>("dl-shop", { name: "", bank: "" });
  const [next, setNext] = usePersist<number>("dl-next", 1); // ticket numbers only go up
  const save = (o: Omit<Order, "id">) => {
    const id = Math.max(next, ...orders.map(x => x.id + 1));
    setOrders(l => [{ ...o, id }, ...l]); setNext(id + 1); setTab("orders");
  };
  const owed = orders.reduce((a, o) => a + (o.collected ? 0 : o.total - o.paid), 0);
  return (
    <div className="dl-app">
      <header className="dl-appbar">
        <a href="#" className="dl-brand"><span className="dl-logo">DL</span>Dhenlux</a>
        <button className="icon-btn" onClick={onTheme} aria-label="Toggle theme">◐</button>
      </header>
      <div className="dl-stats">
        <div className="bz md"><b className="num">{orders.filter(o => !o.collected).length}</b><small>Open orders</small></div>
        <div className="bz md is-overdue"><b className="num">{N(owed)}</b><small>Owed to you</small></div>
      </div>
      <nav className="dl-tabs">
        {(["orders", "new", "prices"] as const).map(t => (
          <button key={t} className={tab === t ? "btn pri" : "btn"} onClick={() => setTab(t)}>
            <span className="tab-ic">{t === "orders" ? "📋" : t === "new" ? "➕" : "🏷️"}</span>{t === "orders" ? "Orders" : t === "new" ? "New order" : "Prices"}</button>))}
      </nav>
      {tab === "orders" && <Orders orders={orders} shop={shop} onChange={(id, patch) => setOrders(l => l.map(o => (o.id === id ? { ...o, ...patch } : o)))} />}
      {tab === "new" && <NewOrder prices={prices} onSave={save} />}
      {tab === "prices" && <><PricesPanel prices={prices} setPrices={setPrices} /><ShopPanel shop={shop} setShop={setShop} /></>}
    </div>
  );
}
