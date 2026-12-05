import type { ReactNode } from "react";

type Props = {
  icon: string; title: string; subtitle: string; right?: ReactNode;
  open: boolean; onToggle: () => void; children: ReactNode;
};

export default function Accordion({ icon, title, subtitle, right, open, onToggle, children }: Props) {
  return (
    <div className="dl-acc">
      <button type="button" className="dl-items-accordion-trigger bz sm" aria-expanded={open} onClick={onToggle}>
        <span className="dl-icon-box">{icon}</span>
        <span className="dl-acc-text"><b>{title}</b><small>{subtitle}</small></span>
        {right}
        <span className="dl-pill">{open ? "Close" : "Open"}<i className={open ? "chev up" : "chev"} aria-hidden /></span>
      </button>
      <div className={open ? "dl-drawer open" : "dl-drawer"}>
        <div className="dl-drawer-inner">{children}</div>
      </div>
    </div>
  );
}
