// The worlds over the credences' classes: shipped ready for the default classes
// (knowledge/credence_worlds.json), worked out in a worker for any others, and kept for the visit.
// They're kept by their classes alone, as only the Boolean landscape has credences.

import { useEffect, useState } from "react";

import defaultWorlds from "../knowledge/credence_worlds.json";
import { classSetKey, decodeWorlds } from "./credences";
import { useLandscape } from "./landscapes";

const cache = new Map([[classSetKey(defaultWorlds.classes), decodeWorlds(defaultWorlds)]]);

// the worlds over `classNames`, or null while they're being worked out (or without classNames)
export function useWorlds(classNames) {
  const { id } = useLandscape();
  const key = classNames && classSetKey(classNames);
  const [, setDone] = useState(null); // to show the worlds once they're in the cache
  useEffect(() => {
    if (!key || cache.has(key)) return undefined;
    const worker = new Worker(new URL("./credences.worker.js", import.meta.url));
    worker.onmessage = ({ data }) => {
      cache.set(key, decodeWorlds(data));
      setDone(key);
      worker.terminate();
    };
    worker.postMessage({ landscape: id, classNames: key.split(",") });
    return () => worker.terminate(); // the classes changed before it answered
  }, [id, key]);
  return cache.get(key) ?? null;
}
