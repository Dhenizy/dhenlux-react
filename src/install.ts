type BIP = Event & { prompt: () => Promise<void> };
let ev: BIP | null = null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); ev = e as BIP; });
export async function promptInstall() {
  if (ev) { await ev.prompt(); ev = null; }
  else alert("Open this page in Chrome (Android), or in Safari on iPhone use Share → Add to Home Screen, then try again.");
}
