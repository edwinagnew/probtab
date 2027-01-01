// Small pieces of UI shared by Inspect's modes: a graph's caption, a warning banner, a segmented control,
// and the panel a mode slides in with.

import React, { useState } from "react";

import ToggleButton from "react-bootstrap/ToggleButton";
import ToggleButtonGroup from "react-bootstrap/ToggleButtonGroup";

import "../styles/panel_styles.css";
import "../styles/world_styles.css";

// what a graph shows, at its top
export const GraphCaption = ({ title, subtitle }) => (
  <div className="graph-caption">
    <div className="graph-caption-title">{title}</div>
    {subtitle && <div className="graph-caption-subtitle">{subtitle}</div>}
  </div>
);

// a compact warning, "⚠ " and its `title`, which opens to `children`
export const WarningBanner = ({ title, children }) => {
  const [isOpen, setOpen] = useState(false);
  return (
    <div className="contradictions" role="alert">
      <button className="contradictions-toggle" aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>
        ⚠ {title} <span className="contradictions-caret">{isOpen ? "▴" : "▾"}</span>
      </button>
      {isOpen && <div className="contradictions-list">{children}</div>}
    </div>
  );
};

// Options side by side, the one whose value is `value` filled: onChange(value). Each option is
// {id, value (its id if not given), label, title, className}, its button's id `name`-id.
export const SegmentedControl = ({ name, options, value, onChange, className }) => (
  <ToggleButtonGroup type="radio" name={name} size="sm" className={"segmented " + className} value={value} onChange={onChange}>
    {options.map(({ id, value: option = id, label, title, className: optionClass }) => (
      <ToggleButton key={id} id={name + "-" + id} value={option} variant="outline-secondary" className={optionClass} title={title}>
        {label}
      </ToggleButton>
    ))}
  </ToggleButtonGroup>
);

// A mode's panel, sliding in at the left of Inspect while `isOpen` (world_styles.css): a header with `tools`
// at its left, its caption (`title`, `subtitle`) and a close button, then `children`. `label` names it,
// `closeLabel` its close button; `className` is added to its own.
export const ModePanel = ({ label, className, isOpen, onClose, closeLabel, tools, title, subtitle, children }) => (
  <aside className={["world-panel", className, isOpen && "is-open"].filter(Boolean).join(" ")} aria-label={label}>
    <header className="world-header">
      {tools && <div className="world-tools">{tools}</div>}
      <GraphCaption title={title} subtitle={subtitle} />
      <button className="world-close" title="Back to the known classes" aria-label={closeLabel} onClick={onClose}>×</button>
    </header>
    {children}
  </aside>
);
