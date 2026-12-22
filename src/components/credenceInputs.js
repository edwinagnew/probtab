// Inputs for a credence {lower, upper} in percent: a slider over its bar (two handles for a range)
// and boxes to type it in. Each reports a bound moved to a probability; the caller decides where it stops.

import React, { useRef, useState } from "react";

import { nearestPercent } from "../speculate";
import { clamp } from "../utils";

const toPercent = (p) => Math.round(p * 1000) / 10;

// the bounds a credence has handles for: one for an exact credence, the lower and upper for a range
const handlesOf = ({ lower, upper }) => (lower === upper ? [["lower", "Credence"]] : [["lower", "Lower bound"], ["upper", "Upper bound"]]);

// the probability at a pointer event's place along `bar`
const pointerProbability = (event, bar) => {
  const { left, width } = bar.getBoundingClientRect();
  return clamp(nearestPercent((event.clientX - left) / width));
};

// Pointer handlers for a range's bar, between its handles' native inputs, which take only their thumbs:
// pressing it moves the nearer handle there, and dragging moves it on. onMove(handle, p) as it moves.
function useRangeDrag(credence, onMove) {
  const dragged = useRef(null);
  return {
    onPointerDown: (event) => {
      if (event.target.tagName === "INPUT") return; // a thumb, dragged natively
      const p = pointerProbability(event, event.currentTarget.firstElementChild);
      dragged.current = Math.abs(p - credence.lower) <= Math.abs(p - credence.upper) ? "lower" : "upper";
      event.currentTarget.setPointerCapture(event.pointerId);
      onMove(dragged.current, p);
    },
    onPointerMove: (event) => dragged.current && onMove(dragged.current, pointerProbability(event, event.currentTarget.firstElementChild)),
    onPointerUp: () => { dragged.current = null; },
  };
}

// Native range inputs, overlaid for a range, over `children` (the bar, its first child), so they work with the keyboard
// and screen readers; clicking or dragging anywhere on the bar moves a handle there. onMove(handle, p) as
// one moves. `isUnset`: the credence shown is only a suggestion, with a faint handle, set once it's moved
// or clicked.
export function CredenceSlider({ credence, label, isUnset, onMove, children }) {
  const handles = handlesOf(credence);
  const rangeDrag = useRangeDrag(credence, onMove);
  // where both handles meet at the top, the lower one goes in front so it can still be dragged down
  const lowerInFront = credence.lower === credence.upper || credence.lower > 0.5;
  return (
    <div className={"credence-slider" + (handles.length > 1 ? " is-range" : "") + (isUnset ? " is-unset" : "")} {...(handles.length > 1 ? rangeDrag : {})}>
      {children}
      {handles.map(([handle, name]) => (
        <input
          key={handle}
          type="range"
          min={0}
          max={100}
          step={1}
          value={Math.round(credence[handle] * 100)}
          aria-label={`${name} for ${label}`}
          aria-valuetext={toPercent(credence[handle]) + "%"}
          style={{ zIndex: handle === "lower" && lowerInFront ? 2 : 1 }}
          onChange={(event) => onMove(handle, event.target.value / 100)}
          onClick={(event) => onMove(handle, event.target.value / 100)} // as a click where the handle is moves nothing
        />
      ))}
    </div>
  );
}

// a number of percent typed in, as a probability, or null unless it's one
function parsePercent(text) {
  const value = text.trim() === "" ? NaN : Number(text);
  return value >= 0 && value <= 100 ? value / 100 : null;
}

// A box to type a bound in, in percent: each probability typed is reported by onMove(p) as it's typed,
// and the box shows the credence's value again once it loses focus.
function PercentInput({ value, label, onMove }) {
  const [text, setText] = useState(null); // what's typed, while it's being typed
  return (
    <input
      type="number"
      className="credence-input"
      min={0}
      max={100}
      step="any"
      value={text ?? toPercent(value)}
      aria-label={label + " (%)"}
      onChange={(event) => {
        setText(event.target.value);
        const p = parsePercent(event.target.value);
        if (p !== null) onMove(p);
      }}
      onBlur={() => setText(null)}
    />
  );
}

// boxes for a credence's bounds: one for an exact credence, "lower–upper" for a range
export const CredenceBoxes = ({ credence, label, onMove }) => (
  <span className="credence-boxes">
    {handlesOf(credence).map(([handle, name], i) => (
      <React.Fragment key={handle}>
        {i > 0 && "–"}
        <PercentInput value={credence[handle]} label={`${name} for ${label}`} onMove={(p) => onMove(handle, p)} />
      </React.Fragment>
    ))}
    %
  </span>
);
