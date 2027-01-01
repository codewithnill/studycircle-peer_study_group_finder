// "use client" must be the very first line. dragging and zooming happen in the browser.
"use client";

// borrows PointerEvent (a mouse or finger event) and KeyboardEvent types, and three hooks.
import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";
// borrows the shared button look.
import { flatButtonStyles } from "@/components/ui/button-styles";
// borrows the shape of the photo logic.
import type { usePhotoEditor } from "@/hooks/use-photo-editor";
// borrows the placing math.
import { fitCrop, getView, makeCoverFile, MAX_ZOOM, type Crop, type Size } from "@/lib/cover-crop";
// borrows the small drawings of the buttons.
import { CheckIcon, CloseIcon } from "@/components/ui/icons";

// how far one arrow key press moves, as a share of the visible part.
const KEY_STEP = 0.05;
// how much one press of "+" or "-" zooms.
const KEY_ZOOM = 0.1;

// the place to set a new cover before saving: drag to move, pinch or slide to zoom.
export function CoverCropper({ editor }: { editor: ReturnType<typeof usePhotoEditor> }) {
  // the box, the picture inside it, and the fingers or mouse now pressing on the box.
  const boxRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  // the real size of the picture. it is known only after the picture has loaded.
  const [size, setSize] = useState<Size | null>(null);
  const [crop, setCrop] = useState<Crop>({ zoom: 1, x: 0, y: 0 });
  const [problem, setProblem] = useState<string | null>(null);
  const view = size ? getView(size, crop) : null;

  // moves by screen pixels and zooms by a factor. both are turned into picture pixels here.
  function change(moveX: number, moveY: number, factor: number) {
    const box = boxRef.current;
    if (!box || !size) return;
    setCrop((old) => {
      // how many picture pixels one screen pixel stands for.
      const ratio = getView(size, old).width / box.clientWidth;
      return fitCrop(size, { zoom: old.zoom * factor, x: old.x - moveX * ratio, y: old.y - moveY * ratio });
    });
  }

  // the keyboard starts on the box, so the arrow keys work at once.
  useEffect(() => {
    boxRef.current?.focus({ preventScroll: true });
  }, []);

  // a pinch on a laptop touchpad arrives as "wheel with ctrl". it must not zoom the whole page.
  // react cannot block that itself, so the listener is added by hand.
  useEffect(() => {
    const box = boxRef.current;
    if (!box || !size) return;
    function handleWheel(event: WheelEvent) {
      // a plain wheel keeps scrolling the page.
      if (!event.ctrlKey || !size) return;
      event.preventDefault();
      const factor = Math.exp(-event.deltaY / 100);
      setCrop((old) => fitCrop(size, { ...old, zoom: old.zoom * factor }));
    }
    box.addEventListener("wheel", handleWheel, { passive: false });
    return () => box.removeEventListener("wheel", handleWheel);
  }, [size]);

  // remembers a new finger or mouse press.
  function handleDown(event: PointerEvent<HTMLDivElement>) {
    // "capture" keeps the events coming even when the pointer leaves the box.
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
  }

  // one pointer drags. two pointers drag and zoom together.
  function handleMove(event: PointerEvent<HTMLDivElement>) {
    const before = pointers.current.get(event.pointerId);
    if (!before) return;
    const now = { x: event.clientX, y: event.clientY };
    const other = [...pointers.current.entries()].find(([id]) => id !== event.pointerId)?.[1];
    pointers.current.set(event.pointerId, now);
    if (!other) {
      change(now.x - before.x, now.y - before.y, 1);
      return;
    }
    // the gap between the two fingers gives the zoom. their middle point gives the movement.
    const gapBefore = Math.hypot(before.x - other.x, before.y - other.y);
    const gapNow = Math.hypot(now.x - other.x, now.y - other.y);
    change((now.x - before.x) / 2, (now.y - before.y) / 2, gapBefore > 0 ? gapNow / gapBefore : 1);
  }

  // forgets a lifted finger or mouse button.
  function handleUp(event: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId);
  }

  // arrow keys move the picture, "+" and "-" zoom it.
  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    const box = boxRef.current;
    if (!box) return;
    const step = box.clientWidth * KEY_STEP;
    const actions: Record<string, [number, number, number]> = {
      ArrowLeft: [-step, 0, 1],
      ArrowRight: [step, 0, 1],
      ArrowUp: [0, -step, 1],
      ArrowDown: [0, step, 1],
      "+": [0, 0, 1 + KEY_ZOOM],
      "=": [0, 0, 1 + KEY_ZOOM],
      "-": [0, 0, 1 - KEY_ZOOM],
    };
    const action = actions[event.key];
    if (!action) return;
    // stops the arrow keys from also scrolling the page.
    event.preventDefault();
    change(...action);
  }

  // cuts out the chosen part and sends it.
  async function save() {
    if (!imageRef.current) return;
    setProblem(null);
    try {
      await editor.upload(await makeCoverFile(imageRef.current, crop));
    } catch {
      setProblem("This photo could not be prepared. Please try another one.");
    }
  }

  return (
    <>
      <div
        ref={boxRef}
        role="application"
        aria-label="Place your new cover photo. Drag or use the arrow keys to move it. Use plus and minus to zoom."
        tabIndex={0}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
        onKeyDown={handleKey}
        // "touch-none" stops the phone from scrolling or zooming the page while a finger is on the box.
        className="relative aspect-4/1 w-full cursor-grab touch-none overflow-hidden rounded-t-3xl bg-background select-none active:cursor-grabbing"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imageRef}
          src={editor.chosen?.preview}
          alt="Preview of your new cover photo"
          draggable={false}
          onLoad={(event) => {
            const next = { width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight };
            setSize(next);
            // starts with the middle of the picture.
            setCrop({ zoom: 1, x: next.width / 2, y: next.height / 2 });
          }}
          onError={() => setProblem("This photo could not be opened. Please choose another one.")}
          // the size and place are percents of the box, so they stay right when the window changes.
          style={
            size && view
              ? {
                  width: `${(size.width / view.width) * 100}%`,
                  left: `${(-view.left / view.width) * 100}%`,
                  top: `${(-view.top / view.height) * 100}%`,
                }
              : { visibility: "hidden" }
          }
          className="pointer-events-none absolute max-w-none"
        />
      </div>

      {/* the controls sit under the photo, so nothing hides a part of it. */}
      <div className="flex flex-wrap items-center justify-center gap-3 border-b border-line bg-background/60 px-4 py-3 sm:justify-between">
        <p className="text-sm text-muted">Drag to move. Pinch or use the slider to zoom.</p>
        <label className="flex items-center gap-2 text-sm font-medium">
          Zoom
          <input
            type="range"
            min={1}
            max={MAX_ZOOM}
            step={0.01}
            value={crop.zoom}
            disabled={!size || editor.isBusy}
            onChange={(event) => {
              const zoom = Number(event.target.value);
              if (size) setCrop((old) => fitCrop(size, { ...old, zoom }));
            }}
            className="w-36 accent-accent"
          />
        </label>
        <div className="flex gap-2">
          <button type="button" onClick={save} disabled={!size || editor.isBusy} className={flatButtonStyles({ size: "sm" })}>
            <CheckIcon className="h-4 w-4" />
            {editor.isBusy ? "Uploading..." : "Save cover photo"}
          </button>
          <button type="button" onClick={editor.cancel} disabled={editor.isBusy} className={flatButtonStyles({ variant: "outline", size: "sm" })}>
            <CloseIcon className="h-4 w-4 text-danger" />
            Cancel
          </button>
        </div>
        {problem && (
          <p role="alert" className="w-full text-sm text-danger">
            {problem}
          </p>
        )}
      </div>
    </>
  );
}
