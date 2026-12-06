import { useEffect, useState } from "react";
import { promptInstall } from "./install";
import Icon from "./Icon";

const WA = "2347038724718";
const wa = (t: string) => `https://wa.me/${WA}?text=${encodeURIComponent(t)}`;
const N = (v: number) => "₦" + v.toLocaleString("en-NG");

export default function Landing({ onTheme }: { onTheme: () => void }) {
  const url = location.href.split("#")[0];
  const [msg, setMsg] = useState("");
  const [orders, setOrders] = useState(20); const [mins, setMins] = useState(3);
  const monthly = (orders * mins * 26) / 60, daily = (orders * mins) / 60;
  const copy = () => navigator.clipboard?.writeText(url).then(() => setMsg("Link copied."), () => setMsg(url));
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>(".rv");
    if (!("IntersectionObserver" in window)) { els.forEach(e => e.classList.add("in")); return; }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.15 });
    els.forEach(e => io.observe(e));
    return () => io.disconnect();
  }, []);
  const share = "Try Dhenlux, a simple app for dry-cleaning shops: ";

  return (
    <div className="dl-landing">
      <section className="dl-hero">
        <div className="dl-orb" />
        <nav className="dl-nav">
          <a className="dl-brand" href="#"><img className="dl-logo-img" src="/icon-512.png" alt="" />Dhenlux</a>
          <div className="dl-nav-r">
            <button className="link" onClick={onTheme}>Alerts</button>
            <a className="dl-pill-btn" href="#app">Open app</a>
          </div>
        </nav>
        <div className="dl-hero-grid">
          <div>
            <h1>Run your dry-cleaning shop <span className="grad">without the notebook</span></h1>
            <p className="lede">Log orders, send WhatsApp ready alerts, and see exactly who still owes you.</p>
            <ul className="dl-chips">
              {["✓ Works offline", "💬 WhatsApp ready", "💰 Track who owes"].map((c, i) =>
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
            <span className="fl f1">✓✓ Message sent</span><span className="fl f2">₦15,000 owed</span>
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

      <div className="dl-marquee" aria-hidden><div>{[...Array(2)].flatMap((_, k) => ["Order tickets", "Naira prices", "WhatsApp ready alerts", "Who owes you", "Phone alarms", "Works offline", "Install like an app"].map(w => <span key={`${k}${w}`}>{w}</span>))}</div></div>

      <main className="dl-main">
        <h2 className="rv">How it works in 4 steps</h2><p className="mut rv">Works right in your browser, even when the network drops.</p>
        <div className="dl-steps">
          {[["Set your prices and bank details", "Add your garment prices in Naira and your shop bank account once. Every new ticket calculates totals automatically."], ["Set reminders", "Dhenlux rings and vibrates right at the exact set pickup time so no customer’s clothes are forgotten."], ["Message the customer", "Send a ready-for-pickup WhatsApp with the balance and your bank details in one tap."], ["Collect and get paid", "Record payments, mark orders collected and always see who still owes you."]].map(([t, d], i) =>
            <div className="bz md dl-step rv" key={t} style={{ transitionDelay: `${i * 0.12}s` }}><span className="dl-num">{i + 1}</span><b>{t}</b><p className="mut">{d}</p></div>)}
        </div>

        <h2 className="rv">Everything your counter needs</h2>
        <div className="dl-feats">
          {[["check", "Order tickets", "Items, quantities, deposits and balances in seconds."], ["cash", "Naira price list", "Set your prices once. Totals calculate themselves."],
            ["chat", "WhatsApp messages", "Ready and date-change messages with your bank details."], ["bell", "Phone alarms", "Ring at pickup time so nothing is forgotten."],
            ["wifi", "Works offline", "Keep taking orders when the network drops."], ["down", "Install like an app", "Add to your home screen. No app store needed."]].map(([ic, t, d], i) =>
            <div key={t} className="dl-feat-card rv" style={{ transitionDelay: `${i * 0.08}s` }}><span className="dl-feat-ic"><Icon n={ic} size={22} /></span><b>{t}</b><p>{d}</p></div>)}
        </div>

        <h2 className="rv">Time saved calculator</h2>
        <div className="bz dl-calc rv">
          <label>Orders per day<input className="ctl num" type="number" min={0} value={orders} onChange={e => setOrders(Math.max(0, +e.target.value || 0))} /></label>
          <label>Minutes saved per order<input className="ctl num" type="number" min={0} value={mins} onChange={e => setMins(Math.max(0, +e.target.value || 0))} /></label>
          <p className="result" key={monthly + "-" + daily}><b className="num">{monthly.toFixed(1)} hrs</b> saved each month · <span className="num">{daily.toFixed(1)} hrs</span> a day</p>
          <a className="btn pri full" href="#app">Open Dhenlux now</a>
        </div>
        <div className="dl-final rv">
          <h2>Ready to ditch the notebook?</h2>
          <p>Set up in a minute. Free to start. Works on any phone.</p>
          <a className="cta-white" href="#app">Start free <i className="nudge">→</i></a>
        </div>
      </main>

      <a className="dl-sticky" href="#app">Start free <i className="nudge">→</i></a>
      <footer className="dl-footer">
        <a className="dl-brand" href="#"><img className="dl-logo-img" src="/icon-512.png" alt="" />Dhenlux</a>
        <div><a href="#app">Open app</a><a href={wa("Hello Dhenlux")} target="_blank" rel="noopener">WhatsApp</a><a href="#privacy">Privacy</a><a href="#terms">Terms</a></div>
      </footer>
    </div>
  );
}
