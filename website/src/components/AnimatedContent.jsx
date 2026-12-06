import { useEffect, useRef, useState } from "react";
import "./ui-effects.css";

const EASINGS = {
  "power3.out": "cubic-bezier(0.215, 0.61, 0.355, 1)",
  "power2.out": "cubic-bezier(0.25, 0.46, 0.45, 0.94)",
  "power4.out": "cubic-bezier(0.165, 0.84, 0.44, 1)",
  "back.out": "cubic-bezier(0.34, 1.56, 0.64, 1)",
  "ease-out": "cubic-bezier(0, 0, 0.2, 1)",
};

export default function AnimatedContent({
  children,
  distance = 32,
  direction = "vertical",
  duration = 0.55,
  ease = "power3.out",
  blur = 0,
  stagger = 0.07,
  threshold = 0.1,
  className = ""
}) {
  const element = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry && entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { threshold });

    if (element.current) observer.observe(element.current);
    
    // Safety fallback: ensure children are revealed even if observer is slow
    const timer = setTimeout(() => setVisible(true), 350);

    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [threshold]);

  const cssEase = EASINGS[ease] || ease || "cubic-bezier(0.215, 0.61, 0.355, 1)";

  return (
    <div
      ref={element}
      className={`animated-content ${direction} ${visible ? "visible" : ""} ${className}`}
      style={{
        "--distance": `${distance}px`,
        "--duration": `${duration}s`,
        "--stagger": `${stagger}s`,
        "--ease": cssEase,
        "--blur": `${blur}px`,
      }}
    >
      {children}
    </div>
  );
}
