import "./ui-effects.css";

export default function Dock({ items, activeLabel }) {
  return <nav className="icon-dock" aria-label="Project navigation">{items.map((item, index) => item.separator ? <span className="dock-separator" key={`s-${index}`}/> : <button key={item.label} className={activeLabel === item.label ? "dock-active" : ""} onClick={item.onClick} title={item.label} aria-label={item.label}><span>{item.icon}</span>{item.badge ? <em>{item.badge}</em> : null}</button>)}</nav>;
}
