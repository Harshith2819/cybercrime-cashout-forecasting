import React, { useState } from "react";
import "./ui-effects.css";

export default function AnimatedList({
  items = [],
  onItemSelect,
  animation = "pop",
  theme = "dark",
  className = ""
}) {
  const [selectedIndex, setSelectedIndex] = useState(null);

  const handleClick = (item, index) => {
    setSelectedIndex(index);
    if (onItemSelect) {
      onItemSelect(item, index);
    }
  };

  return (
    <div className={`animated-list-container theme-${theme} anim-${animation} ${className}`}>
      <ul className="animated-list">
        {items.map((item, index) => {
          const isSelected = selectedIndex === index;
          return (
            <li
              key={index}
              className={`animated-list-item ${isSelected ? "selected" : ""}`}
              style={{
                "--item-index": index,
                animationDelay: `${index * 0.08}s`
              }}
              onClick={() => handleClick(item, index)}
            >
              <div className="item-icon-box">
                <span className="item-icon-indicator" />
              </div>
              <div className="item-content">
                <h4 className="item-title">{item.title}</h4>
                <p className="item-description">{item.description}</p>
              </div>
              {item.meta && (
                <span className="item-meta">{item.meta}</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
