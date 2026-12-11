import React, { useState, useRef } from "react";

import "../styles/popup_styles.css";

export const DEFAULT_SIZE = { width: 440, height: 460 };
const GAP = 24; // between a popup and the point it opened from

// top-left corner for a popup of `size` opening beside `anchor` (a point on screen), kept on screen
function besideAnchor(anchor, size) {
  const fits = (x) => x >= 0 && x + size.width <= window.innerWidth;
  const right = anchor.x + GAP;
  const left = anchor.x - GAP - size.width;
  const x = fits(right) || !fits(left) ? right : left;
  return {
    x: Math.max(0, Math.min(x, window.innerWidth - size.width)),
    y: Math.max(0, Math.min(anchor.y - size.height / 3, window.innerHeight - size.height)),
  };
}

// A floating window, like gwern.net's popups: drag it by its title bar,
// resize it from its corner, close it with ×.
export const Popup = ({ title, anchor, size = DEFAULT_SIZE, zIndex, onClose, onFocus, children }) => {
  const [position, setPosition] = useState(() => besideAnchor(anchor, size));
  const dragOffset = useRef(null);

  const startDrag = (event) => {
    if (event.target.closest("button")) return;
    dragOffset.current = { x: event.clientX - position.x, y: event.clientY - position.y };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const drag = (event) => {
    if (dragOffset.current) setPosition({ x: event.clientX - dragOffset.current.x, y: event.clientY - dragOffset.current.y });
  };

  return (
    <div className="popup" style={{ left: position.x, top: position.y, zIndex, ...size }} onPointerDown={onFocus}>
      <div className="popup-title" onPointerDown={startDrag} onPointerMove={drag} onPointerUp={() => (dragOffset.current = null)}>
        <div className="popup-title-text">{title}</div>
        <button className="popup-close" onClick={onClose} aria-label="Close">×</button>
      </div>
      <div className="popup-body">{children}</div>
    </div>
  );
};

// The open popups ({id, kind, key, anchor}), in the order they were last focused.
// Opening one that's already open brings it to the front.
export function usePopups() {
  const [popups, setPopups] = useState([]);
  const toFront = (list, popup) => [...list.filter((other) => other.id !== popup.id), popup];

  const open = (kind, key, anchor) =>
    setPopups((list) => toFront(list, list.find((popup) => popup.id === kind + ":" + key) ?? { id: kind + ":" + key, kind, key, anchor }));
  const close = (id) => setPopups((list) => list.filter((popup) => popup.id !== id));
  const focus = (id) => setPopups((list) => (list[list.length - 1]?.id === id ? list : toFront(list, list.find((popup) => popup.id === id))));
  const closeWhere = (predicate) => setPopups((list) => (list.some(predicate) ? list.filter((popup) => !predicate(popup)) : list));

  return { popups, open, close, focus, closeWhere };
}
