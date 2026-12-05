import { useEffect, useState } from "react";
import Landing from "./Landing";
import AppView from "./AppView";

export default function App() {
  const [view, setView] = useState(location.hash === "#app" ? "app" : "home");
  useEffect(() => {
    const f = () => { setView(location.hash === "#app" ? "app" : "home"); window.scrollTo(0, 0); };
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  const toggleTheme = () => {
    const h = document.documentElement;
    h.dataset.theme = h.dataset.theme === "light" ? "dark" : "light";
  };
  return view === "app" ? <AppView onTheme={toggleTheme} /> : <Landing onTheme={toggleTheme} />;
}
