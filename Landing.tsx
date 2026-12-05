import { useMemo, useState } from "react";
import { promptInstall } from "./install";

const WA = "2347038724718";
const wa = (t: string) => `https://wa.me/${WA}?text=${encodeURIComponent(t)}`;
const N = (v: number) => "₦" + v.toLocaleString("en-NG");

// Decorative sample ticket pattern (not a scannable code).
function SampleQR() {
  const cells = useMemo(() => {
    let s = 7; const out: boolean[] = [];
    for (let i = 0; i < 441; i++) { s = (s * 9301 + 49297) % 233280; out.push(s / 233280 > 0.5); }
    return out;
  }, []);
  const finder = (x: number, y: number) => (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
  return (
    <svg viewBox="0 0 21 21" className="dl-qr" role="img" aria-label="Sample QR ticket">
      <rect width="21" height="21" fill="#fff" />
      {cells.map((on, i) => { const x = i % 21, y = Math.floor(i / 21);
        return on && !finder(x, y) ? <rect key={i} x={x} y={y} width="1" height="1" fill="#0e1a1d" /> : null; })}
      {[[0, 0], [14, 0], [0, 14]].map(([x, y]) => (
        <g key={`${x}${y}`}><rect x={x} y={y} width="7" height="7" fill="#0e1a1d" /><rect x={x + 1} y={y + 1} width="5" height="5" fill="#fff" />
          <rect x={x + 2} y={y + 2} width="3" height="3" fill="#0e1a1d" /></g>))}
    </svg>
  );
}

export default function Landing({ onTheme }: { onTheme: () => void }) {
  const url = location.href.split("#")[0];
  const [msg, setMsg] = useState("");
  const [orders, setOrders] = useState(20); const [mins, setMins] = useState(3);
  const monthly = (orders * mins * 26) / 60, daily = (orders * mins) / 60;
  const copy = () => navigator.clipboard?.writeText(url).then(() => setMsg("Link copied."), () => setMsg(url));
  const share = "Try Dhenlux, a simple app for dry-cleaning shops: ";

  return (
    <div className="dl-landing">
      <section className="dl-hero">
        <div className="dl-orb" />
        <nav className="dl-nav">
          <a className="dl-brand" href="#"><img className="dl-logo-img" src="/icon-512.png" alt="" />Dhenlux</a>
          <div className="dl-nav-r">
            <button className="link" onClick={onTheme}>Alerts</button>
            <a className="link" href="#app">Scan QR</a>
            <a className="dl-pill-btn" href="#app">Open app</a>
          </div>
        </nav>
        <div className="dl-hero-grid">
          <div>
            <h1>Run your dry-cleaning shop without the notebook</h1>
            <p className="lede">Log orders, send WhatsApp ready alerts, and see exactly who still owes you.</p>
            <ul className="dl-chips">
              {["✓ Works offline", "💬 WhatsApp ready", "💰 Track who owes", "📱 QR tickets"].map((c, i) =>
                <li key={c} style={{ animationDelay: `${0.15 * i}s` }}>{c}</li>)}
            </ul>
            <div className="dl-cta">
              <span className="dl-halo"><a className="cta-white" href="#app">Start free <i className="nudge">→</i></a></span>
              <button className="install-card" onClick={promptInstall}><span className="ic">⬇</span><span><b>Install Dhenlux App ✨</b><small>Tap to download directly · iPhone &amp; Android</small></span></button>
              <a className="cta-ghost" href={wa("Hello Dhenlux")} target="_blank" rel="noopener">Chat with us on WhatsApp</a>
            </div>
            <div className="dl-share bz sm">
              <input className="ctl" readOnly value={url} aria-label="App link" />
              <div className="dl-share-btns">
                <button className="btn sm" onClick={copy}>Copy link</button>
                <a className="btn sm" target="_blank" rel="noopener" href={`https://www.google.com/search?q=${encodeURIComponent(url)}`}>Search link</a>
                <a className="btn sm pri" target="_blank" rel="noopener" href={`https://wa.me/?text=${encodeURIComponent(share + url)}`}>Send link on WhatsApp</a>
              </div>
              {msg && <small className="mut">{msg}</small>}
            </div>
          </div>
          <div className="dl-phone" aria-hidden>
            <div className="dl-screen">
              <div className="dl-notif"><span className="bell">🔔</span> Pickup time: Joy – 6 Duvet</div>
              <div className="dl-mini" style={{ animationDelay: ".3s" }}><b>#1 · Joy</b><span>6 Duvet · Ready Today</span><em className="red num">owes {N(15000)}</em></div>
              <div className="dl-mini" style={{ animationDelay: ".7s" }}><b>#2 · Ada</b><span>3 Agbada · Ready</span><em className="grn">✓✓ Customer messaged</em></div>
              <div className="dl-mini" style={{ animationDelay: "1.1s" }}><b>#3 · Tunde</b><span>2 Suits · Collected</span><em className="grn num">Paid {N(24000)}</em></div>
            </div>
          </div>
        </div>
        <div className="dl-hero-stats">
          {[["32s", "pickup ring & vibrate"], ["0 data", "needed to ring"], ["30+ hrs", "saved monthly*"]].map(([a, b]) =>
            <div className="bz md dl-hstat" key={a}><b className="num">{a}</b><small>{b}</small></div>)}
        </div>
      </section>

      <main className="dl-main">
        <h2>How it works in 4 steps</h2><p className="mut">Built for busy Nigerian dry-cleaning counters \u2014 works right in your browser, even when network drops.</p>
        <div className="dl-steps">
          {[["Set your prices and bank details", "Add your garment prices in Naira and your shop bank account once. Every new ticket calculates totals automatically."], ["Set reminders", "Dhenlux rings and vibrates right at the exact set pickup time so no customer\u2019s clothes are forgotten."], ["Message the customer", "Send a ready-for-pickup WhatsApp with the balance and your bank details in one tap."], ["Collect and get paid", "Record payments, mark orders collected and always see who still owes you."]].map(([t, d], i) =>
            <div className="bz md dl-step" key={t}><span className="dl-num">{i + 1}</span><b>{t}</b><p className="mut">{d}</p></div>)}
        </div>

        <h2>Fast QR pickup tickets</h2>
        <div className="bz dl-qr-card">
          <div>
            <ol className="dl-feat"><li>Create a ticket when the clothes come in.</li><li>Print or send the QR to the customer.</li><li>Scan at pickup to see the order and balance.</li></ol>
            <div className="dl-cta-row"><a className="btn" href="#app">Scan a QR code</a><a className="btn pri" href="#app">Create QR ticket in app</a></div>
          </div>
          <div className="dl-ticket bz md"><SampleQR /><b>#1 · Joy</b><span>6 Duvet · Pickup Today</span><em className="red num">Owes {N(15000)}</em></div>
        </div>

        <h2>Time saved calculator</h2>
        <div className="bz dl-calc">
          <label>Orders per day<input className="ctl num" type="number" min={0} value={orders} onChange={e => setOrders(Math.max(0, +e.target.value || 0))} /></label>
          <label>Minutes saved per order<input className="ctl num" type="number" min={0} value={mins} onChange={e => setMins(Math.max(0, +e.target.value || 0))} /></label>
          <p className="result"><b className="num">{monthly.toFixed(1)} hrs</b> saved each month · <span className="num">{daily.toFixed(1)} hrs</span> a day</p>
          <a className="btn pri full" href="#app">Open Dhenlux now</a>
        </div>
      </main>

      <footer className="dl-footer">
        <a className="dl-brand" href="#"><img className="dl-logo-img" src="/icon-512.png" alt="" />Dhenlux</a>
        <div><a href="#app">Open app</a><a href={wa("Hello Dhenlux")} target="_blank" rel="noopener">WhatsApp</a><a href="#privacy">Privacy</a><a href="#terms">Terms</a></div>
      </footer>
    </div>
  );
}
