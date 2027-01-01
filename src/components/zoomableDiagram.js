import React, { useEffect, useRef, useState } from "react";

import { clamp } from "../utils";

const MIN_SCALE = 0.2;
const MAX_SCALE = 3;
const STEP = 1.25; // per click of − or +
const WHEEL_RATE = 0.002; // per pixel of a ctrl+wheel or pinch

const clampScale = (scale) => clamp(scale, MIN_SCALE, MAX_SCALE);

// an element's layout size (which transforms don't change), kept up to date
function useSize(ref) {
  const [size, setSize] = useState(null);
  useEffect(() => {
    const element = ref.current;
    const observer = new ResizeObserver(() => setSize({ width: element.offsetWidth, height: element.offsetHeight }));
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return size;
}

// ctrl/⌘+wheel, or a pinch (which browsers send as a wheel with ctrlKey), zooms; a plain wheel still scrolls.
// Listens natively, as React's wheel listeners are passive and can't stop the page zooming.
function useWheelZoom(ref, fit, setZoom) {
  useEffect(() => {
    const zoom = (event) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      setZoom((scale) => clampScale((scale ?? fit) * Math.exp(-event.deltaY * WHEEL_RATE)));
    };
    const element = ref.current;
    element.addEventListener("wheel", zoom, { passive: false });
    return () => element.removeEventListener("wheel", zoom);
  }, [ref, fit, setZoom]);
}

const ZoomControls = ({ scale, setZoom }) => (
  <div className="zoom-controls">
    <button aria-label="Zoom out" title="Zoom out (or ctrl+wheel)" disabled={scale <= MIN_SCALE} onClick={() => setZoom(clampScale(scale / STEP))}>−</button>
    <button title="Fit to width" onClick={() => setZoom(null)}>{Math.round(scale * 100)}%</button>
    <button aria-label="Zoom in" title="Zoom in (or ctrl+wheel)" disabled={scale >= MAX_SCALE} onClick={() => setZoom(clampScale(scale * STEP))}>+</button>
  </div>
);

// Children laid out in the width they're given (or wider, if they can't fit) and scaled down to fit it, never up,
// until zoomed by hand. The scaled content sits in a box of its scaled size, so whatever scrolls it scrolls just that far.
export const ZoomableDiagram = ({ children }) => {
  const viewRef = useRef(null);
  const contentRef = useRef(null);
  const view = useSize(viewRef);
  const content = useSize(contentRef);
  const [zoom, setZoom] = useState(null); // null until zoomed by hand: fit to width
  const fit = view && content ? Math.min(1, view.width / content.width) : 1;
  const scale = zoom ?? fit;
  useWheelZoom(viewRef, fit, setZoom);

  return (
    <div className="zoom-view" ref={viewRef}>
      <ZoomControls scale={scale} setZoom={setZoom} />
      <div className="zoom-scaled" style={content && { width: content.width * scale, height: content.height * scale }}>
        <div className="zoom-content" ref={contentRef} style={{ width: view?.width, transform: `scale(${scale})` }}>
          {children}
        </div>
      </div>
    </div>
  );
};
