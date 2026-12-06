import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./animated-select.css";

export default function AnimatedSelect({ value, options = [], onChange, ariaLabel = "Choose an option", disabled = false }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const menuRef = useRef(null);
  const [menuStyle, setMenuStyle] = useState({});
  const selected = options.find(option => String(option.value) === String(value)) || options[0];

  useEffect(() => {
    const close = event => {
      if (!rootRef.current?.contains(event.target) && !menuRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  useLayoutEffect(() => {
    if (!open || !rootRef.current) return;
    const updatePosition = () => {
      const rect = rootRef.current.getBoundingClientRect();
      setMenuStyle({ left: rect.left, top: rect.bottom + 7, width: rect.width });
    };
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open]);

  const choose = option => {
    onChange(option.value);
    setOpen(false);
  };

  return (
    <div className={`animated-select ${open ? "is-open" : ""}`} ref={rootRef}>
      <button type="button" className="animated-select-trigger" aria-label={ariaLabel} aria-haspopup="listbox" aria-expanded={open} disabled={disabled} onClick={() => setOpen(!open)}>
        <span>{selected?.label ?? "Choose an option"}</span><i aria-hidden="true">⌄</i>
      </button>
      {open && createPortal(<div ref={menuRef} className="animated-select-menu" style={menuStyle} role="listbox" aria-label={ariaLabel}>
        {options.map((option, index) => <button type="button" role="option" aria-selected={String(option.value) === String(value)} key={String(option.value)} className="animated-select-option" style={{ animationDelay: `${index * 28}ms` }} onClick={() => choose(option)}>{option.label}</button>)}
      </div>, document.body)}
    </div>
  );
}
