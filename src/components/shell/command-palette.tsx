"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowRight, CornerDownLeft, Lock, Search } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { AgentAvatar } from "@/components/brand/agent-avatar";
import { SUGGESTED } from "@/lib/data/reishi";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { ALL_NAV } from "./nav";

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const router = useRouter();
  const { moduleAccess } = useStore();
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);

  const items = useMemo(() => {
    const t = q.toLowerCase().trim();
    const mods = ALL_NAV.filter((n) => moduleAccess(n.id) !== "none" && (!t || n.label.toLowerCase().includes(t))).map((n) => ({ kind: "nav" as const, label: n.label, href: n.href, icon: n.icon, locked: moduleAccess(n.id) === "none" }));
    const qs = SUGGESTED.filter((s) => !t || s.toLowerCase().includes(t)).map((s) => ({ kind: "ask" as const, label: s, href: `/reishi?q=${encodeURIComponent(s)}` }));
    const free = t && !qs.length ? [{ kind: "ask" as const, label: `Preguntarle a Reishi: «${q}»`, href: `/reishi?q=${encodeURIComponent(q)}` }] : [];
    return [...free, ...qs, ...mods];
  }, [q, moduleAccess]);

  const go = (href: string) => {
    onOpenChange(false);
    setQ("");
    setIdx(0);
    router.push(href);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="top-[18%] translate-y-0 gap-0 overflow-hidden border-line-strong bg-surface p-0 sm:max-w-xl">
        <DialogTitle className="sr-only">Buscar o preguntarle a Reishi</DialogTitle>
        <div className="flex items-center gap-2 border-b border-line px-4">
          <Search className="size-4 text-ink-faint" />
          <input
            autoFocus
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setIdx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setIdx((i) => Math.min(i + 1, items.length - 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setIdx((i) => Math.max(i - 1, 0)); }
              if (e.key === "Enter" && items[idx]) go(items[idx].href);
            }}
            placeholder="Pregunta algo o busca un módulo"
            className="h-12 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-faint"
            aria-label="Buscar"
          />
        </div>
        <ul className="max-h-[50vh] overflow-y-auto p-2" role="listbox">
          {items.map((it, i) => (
            <li key={it.kind + it.label}>
              <button
                role="option"
                aria-selected={i === idx}
                onMouseEnter={() => setIdx(i)}
                onClick={() => go(it.href)}
                className={cn("flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm", i === idx ? "bg-moss-wash/60 text-ink" : "text-ink-soft")}
              >
                {it.kind === "ask" ? <AgentAvatar agent="reishi" size={22} /> : <it.icon className="size-4 text-moss" />}
                <span className="flex-1 truncate">{it.label}</span>
                {it.kind === "nav" && it.locked && <Lock className="size-3 text-gold" />}
                {i === idx ? <CornerDownLeft className="size-3.5 text-ink-faint" /> : <ArrowRight className="size-3.5 text-ink-faint opacity-0" />}
              </button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
