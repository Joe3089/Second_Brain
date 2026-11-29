"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

const SRC = {
  reishi: "/brand/mycelium-reishi.jpg",
  amanita: "/brand/mycelium-amanita.jpg",
  celia: "/brand/mycelium-celia.jpg",
  truffle: "/brand/mycelium-truffle.jpg",
  bolete: "/brand/mycelium-bolete.jpg",
  myko: "/brand/mycelium-myko.jpg",
} as const;

export type AgentKey = keyof typeof SRC;

export function AgentAvatar({
  agent,
  size = 40,
  state = "idle",
  className,
}: {
  agent: AgentKey;
  size?: number;
  state?: "idle" | "thinking" | "ready" | "offline";
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <div className={cn("relative shrink-0", className)} style={{ width: size, height: size }}>
      {state === "thinking" && !reduce && (
        <motion.span
          aria-hidden
          className="absolute -inset-1 rounded-full border border-signal/60"
          animate={{ scale: [1, 1.15, 1], opacity: [0.8, 0.2, 0.8] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
        />
      )}
      <Image
        src={SRC[agent]}
        alt={agent.charAt(0).toUpperCase() + agent.slice(1)}
        width={size * 2}
        height={size * 2}
        className="size-full rounded-full object-cover object-[50%_22%] ring-1 ring-line-strong"
      />
      <span
        aria-hidden
        className={cn(
          "absolute bottom-0 right-0 block rounded-full ring-2 ring-surface",
          size > 48 ? "size-3.5" : "size-2.5",
          state === "thinking" ? "bg-signal signal-dot" : state === "offline" ? "bg-ink-faint" : "bg-moss",
        )}
      />
    </div>
  );
}
