"use client";

import { animate, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

type Kind = "usd" | "int" | "pct";

function format(v: number, kind: Kind) {
  if (kind === "usd") return "$" + Math.round(v).toLocaleString("en-US");
  if (kind === "pct") return v.toFixed(1) + " %";
  return Math.round(v).toLocaleString("en-US");
}

export function AnimatedNumber({ value, kind = "usd", className }: { value: number; kind?: Kind; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(0);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || !inView) return;
    if (reduce) {
      el.textContent = format(value, kind);
      prev.current = value;
      return;
    }
    const ctrl = animate(prev.current, value, {
      duration: 1.1,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        el.textContent = format(v, kind);
      },
    });
    prev.current = value;
    return () => ctrl.stop();
  }, [value, kind, inView, reduce]);

  return (
    <span ref={ref} className={`num ${className ?? ""}`}>
      {format(0, kind)}
    </span>
  );
}
