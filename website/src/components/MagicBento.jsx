import "./ui-effects.css";

export default function MagicBento({ children, columns = 4, rowHeight = 180, gap = 12, radius = 18, className = "" }) {
  return <section className={`magic-bento ${className}`} style={{ "--columns": columns, "--row-height": `${rowHeight}px`, "--gap": `${gap}px`, "--radius": `${radius}px` }}>{children}</section>;
}
