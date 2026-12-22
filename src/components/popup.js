import React, { useState, useRef, useMemo } from "react";

import "../styles/panel_styles.css";
import "../styles/popup_styles.css";

const SIZE = { width: 560, height: 520 };
const GAP = 24; // between a popup and the point it opened from

// the navbar's height (--navbar-height, panel_styles.css): popups stay below it, clear of Close all
const navbarHeight = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--navbar-height"));

// top-left corner for a popup opening beside `anchor` (a point on screen), kept on screen below the navbar
function besideAnchor(anchor) {
  const fits = (x) => x >= 0 && x + SIZE.width <= window.innerWidth;
  const right = anchor.x + GAP;
  const left = anchor.x - GAP - SIZE.width;
  const x = fits(right) || !fits(left) ? right : left;
  return {
    x: Math.max(0, Math.min(x, window.innerWidth - SIZE.width)),
    y: Math.max(navbarHeight(), Math.min(anchor.y - SIZE.height / 3, window.innerHeight - SIZE.height)),
  };
}

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

// A floating window with tabs, like gwern.net's popups: drag it by its title bar (kept on screen, below the navbar),
// resize it from its corner, close a tab or the whole window with ×.
// tabs: [{id, title}]; children: the active tab's contents.
export const Popup = ({ tabs, active, anchor, zIndex, onSelectTab, onCloseTab, onClose, onFocus, children }) => {
  const [position, setPosition] = useState(() => besideAnchor(anchor));
  const dragOffset = useRef(null);

  const startDrag = (event) => {
    if (event.target.closest("button")) return;
    dragOffset.current = { x: event.clientX - position.x, y: event.clientY - position.y };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const drag = (event) => {
    if (!dragOffset.current) return;
    const title = event.currentTarget;
    setPosition({
      x: clamp(event.clientX - dragOffset.current.x, 0, window.innerWidth - title.parentElement.offsetWidth),
      y: clamp(event.clientY - dragOffset.current.y, navbarHeight(), window.innerHeight - title.offsetHeight),
    });
  };

  return (
    <div className="popup" style={{ left: position.x, top: position.y, zIndex, ...SIZE }} onPointerDown={onFocus}>
      <div className="popup-title" onPointerDown={startDrag} onPointerMove={drag} onPointerUp={() => (dragOffset.current = null)}>
        <div className="popup-tabs">
          {tabs.map((tab) => (
            <div key={tab.id} className={"popup-tab" + (tab.id === active ? " active" : "")}>
              <button className="popup-tab-title" onClick={() => onSelectTab(tab.id)}>{tab.title}</button>
              {tabs.length > 1 && <button className="popup-tab-close" onClick={() => onCloseTab(tab.id)} aria-label="Close tab">×</button>}
            </div>
          ))}
        </div>
        <button className="popup-close" onClick={onClose} aria-label="Close">×</button>
      </div>
      <div className="popup-body">{children}</div>
    </div>
  );
};

// The open popup windows, each {id, tabs: [{id, kind, key}], active: tab id, anchor},
// in the order they were last focused (the last is in front).
// Something opens in a new tab of the front window, or in a new window if anchor.separate (a shift-click);
// opening something already open brings it to the front.
export function usePopups() {
  const [windows, setWindows] = useState([]);
  const nextId = useRef(0);

  // only use setWindows, so they never change (and can be effect dependencies)
  const actions = useMemo(() => {
    const toFront = (list, win) => [...list.filter((other) => other.id !== win.id), win];
    const withoutTab = (win, tabId) => {
      const tabs = win.tabs.filter((tab) => tab.id !== tabId);
      const index = win.tabs.findIndex((tab) => tab.id === tabId);
      const active = win.active === tabId ? tabs[Math.min(index, tabs.length - 1)]?.id : win.active;
      return { ...win, tabs, active };
    };
    const nonEmpty = (list) => list.filter((win) => win.tabs.length > 0);

    const open = (kind, key, anchor) =>
      setWindows((list) => {
        const id = kind + ":" + key;
        const holder = list.find((win) => win.tabs.some((tab) => tab.id === id));
        if (holder) return toFront(list, { ...holder, active: id });
        const tab = { id, kind, key };
        const front = list[list.length - 1];
        if (front && !anchor.separate) return toFront(list, { ...front, tabs: [...front.tabs, tab], active: id });
        return [...list, { id: nextId.current++, tabs: [tab], active: id, anchor }];
      });
    const close = (winId) => setWindows((list) => list.filter((win) => win.id !== winId));
    const closeAll = () => setWindows([]);
    const closeTab = (winId, tabId) => setWindows((list) => nonEmpty(list.map((win) => (win.id === winId ? withoutTab(win, tabId) : win))));
    const selectTab = (winId, tabId) => setWindows((list) => list.map((win) => (win.id === winId ? { ...win, active: tabId } : win)));
    const focus = (winId) => setWindows((list) => (list[list.length - 1]?.id === winId ? list : toFront(list, list.find((win) => win.id === winId))));
    const closeTabsWhere = (predicate) =>
      setWindows((list) => {
        const doomed = list.flatMap((win) => win.tabs.filter(predicate).map((tab) => [win.id, tab.id]));
        if (doomed.length === 0) return list;
        return nonEmpty(list.map((win) => doomed.filter(([winId]) => winId === win.id).reduce((w, [, tabId]) => withoutTab(w, tabId), win)));
      });
    // closes the front window's active tab (the whole window, if it's the only one)
    const closeFront = () =>
      setWindows((list) => {
        const front = list[list.length - 1];
        return front ? nonEmpty([...list.slice(0, -1), withoutTab(front, front.active)]) : list;
      });

    return { open, close, closeAll, closeTab, selectTab, focus, closeTabsWhere, closeFront };
  }, []);

  return { windows, ...actions };
}
