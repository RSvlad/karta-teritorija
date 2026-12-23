import type { ComponentChildren } from 'preact';
import { useRef } from 'preact/hooks';

/** A drag closes the sheet if it went this share of the sheet's height down, or ended in a quick downward flick. */
const CLOSE_SHARE = 0.25;
const FLICK_PX_PER_MS = 0.5;

/**
 * The card of the map selection. On a phone it is a bottom sheet that can be dragged down by its handle to close.
 * The handle is for touch and mouse only: the "Затвори" button is the keyboard and screen reader way.
 */
export function MapSheet({ onClose, children }: { onClose: () => void; children: ComponentChildren }) {
  const ref = useRef<HTMLElement>(null);
  const drag = useRef<{ id: number; start: number; y: number; time: number; speed: number } | null>(null);

  const move = (offset: number) => {
    const sheet = ref.current!;
    sheet.style.transform = offset ? `translateY(${offset}px)` : '';
    sheet.classList.toggle('dragging', offset > 0);
  };

  const onPointerDown = (e: PointerEvent) => {
    if (drag.current || e.button !== 0) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, start: e.clientY, y: e.clientY, time: e.timeStamp, speed: 0 };
  };

  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    d.speed = (e.clientY - d.y) / Math.max(1, e.timeStamp - d.time);
    d.y = e.clientY;
    d.time = e.timeStamp;
    move(Math.max(0, e.clientY - d.start));
  };

  const onPointerEnd = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const offset = e.clientY - d.start;
    // A finger that stopped before lifting is not a flick.
    const flicked = d.speed > FLICK_PX_PER_MS && e.timeStamp - d.time < 100;
    if (e.type === 'pointerup' && offset > 0 && (flicked || offset > ref.current!.offsetHeight * CLOSE_SHARE)) onClose();
    else move(0);
  };

  return (
    <aside class="map-sheet" aria-label="Детаљи изабраног на мапи" ref={ref}>
      <div class="sheet-handle" aria-hidden="true" onPointerDown={onPointerDown} onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd} />
      <button type="button" class="button secondary close" onClick={onClose}>Затвори</button>
      {children}
    </aside>
  );
}
