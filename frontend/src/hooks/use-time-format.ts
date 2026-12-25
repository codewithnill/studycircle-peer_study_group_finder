"use client";

// borrows the react tool for reading a value that lives outside react, here the browser's storage.
import { useSyncExternalStore } from "react";
// borrows the two clock style words.
import type { TimeFormat } from "@/lib/session-time";

// the name under which the choice is saved in this browser.
const STORAGE_KEY = "studycircle-time-format";
// the name of the message that tells this tab the choice changed.
const CHANGE_EVENT = "studycircle-time-format-change";

// a copy in memory, so the switch still works when storage is blocked.
let memory: TimeFormat = "12";

// reads the saved choice. anything unknown means the 12 hour style.
function read(): TimeFormat {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === "24" || saved === "12" ? saved : memory;
  } catch {
    // some browser settings block storage.
    return memory;
  }
}

// tells react when to read again: after a change in this tab or in another tab.
function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  // the returned function removes both listeners.
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

// saves a new choice and tells every reader.
function save(format: TimeFormat) {
  memory = format;
  try {
    window.localStorage.setItem(STORAGE_KEY, format);
  } catch {
    // blocked storage only means the choice is forgotten after a reload.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** gives the chosen clock style and a function to change it. */
export function useTimeFormat() {
  // the third function is the value used while the page is built on the server, which has no storage.
  const format = useSyncExternalStore(subscribe, read, (): TimeFormat => "12");
  return [format, save] as const;
}
