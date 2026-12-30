"use client";
import { useEffect, useRef } from "react";

/**
 * Shared modal shell: backdrop tap, Escape, swipe-down-to-dismiss on
 * phones, focus moves into the dialog on open and returns to the
 * element that opened it on close.
 */
export function ModalShell({
  onClose, label, children, maxWidth,
}: {
  onClose: () => void;
  label: string;
  children: React.ReactNode;
  maxWidth?: number;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const touchY = useRef<number | null>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const card = cardRef.current;
    const focusTarget =
      card?.querySelector<HTMLElement>(".modal-close") ||
      card?.querySelector<HTMLElement>("button, a[href], input, select, [tabindex]");
    focusTarget?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (opener && document.contains(opener)) opener.focus();
    };
  }, []);

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={label}
    >
      <div
        ref={cardRef}
        className="modal-card"
        style={maxWidth ? { maxWidth } : undefined}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={(e) => { touchY.current = e.touches[0].clientY; }}
        onTouchMove={(e) => {
          if (touchY.current === null) return;
          const dy = e.touches[0].clientY - touchY.current;
          const card = cardRef.current;
          // Swipe down from the top of the sheet dismisses it.
          if (dy > 90 && card && card.scrollTop <= 0) {
            touchY.current = null;
            onClose();
          }
        }}
        onTouchEnd={() => { touchY.current = null; }}
      >
        {children}
      </div>
    </div>
  );
}
