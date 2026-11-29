"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bell, Check, ChevronDown, Menu, RotateCcw, Search, ShieldCheck, X } from "lucide-react";
import { AgentAvatar } from "@/components/brand/agent-avatar";
import { MyceliumLockup } from "@/components/brand/mark";
import { SourceDrawer } from "@/components/shared/source-drawer";
import { Copilot } from "@/components/reishi/copilot";
import { CommandPalette } from "./command-palette";
import { NAV } from "./nav";
import { ROLES, roleById } from "@/lib/data/roles";
import { useStore } from "@/lib/store";
import { cn, fmtTime } from "@/lib/utils";

function useOutside<T extends HTMLElement>(open: boolean, close: () => void) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && close();
    const k = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("mousedown", h);
    document.addEventListener("keydown", k);
    return () => {
      document.removeEventListener("mousedown", h);
      document.removeEventListener("keydown", k);
    };
  }, [open, close]);
  return ref;
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { moduleAccess, approvals, audit, resetDemo } = useStore();
  const router = useRouter();
  const pending = approvals.filter((a) => a.status === "pendiente").length;
  const denied = audit.filter((a) => a.result === "denegado").length;

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-4 pt-5">
        <MyceliumLockup />
      </div>
      <nav data-tour="nav" className="flex-1 overflow-y-auto px-3 pb-4" aria-label="Módulos">
        {NAV.map((g) => ({ ...g, items: g.items.filter((i) => moduleAccess(i.id) !== "none") }))
          .filter((g) => g.items.length > 0)
          .map((g) => (
          <div key={g.group} className="mt-4 first:mt-1">
            <div className="px-2 pb-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">{g.group}</div>
            <ul className="space-y-0.5">
              {g.items.map((item) => {
                const active = pathname.startsWith(item.href);
                const access = moduleAccess(item.id);
                const Icon = item.icon;
                return (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors",
                        active ? "text-ink" : "text-ink-soft hover:bg-line/50 hover:text-ink",
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="nav-active"
                          className="absolute inset-0 rounded-lg border border-line-strong bg-moss-wash/60"
                          transition={{ type: "spring", stiffness: 420, damping: 36 }}
                        />
                      )}
                      {item.id === "reishi" ? (
                        <AgentAvatar agent="reishi" size={18} className="relative" />
                      ) : (
                        <Icon className={cn("relative size-4", active ? "text-moss" : "text-ink-faint group-hover:text-moss")} />
                      )}
                      <span className="relative flex-1 truncate">{item.label}</span>
                      {item.caseNo && <span className="relative font-mono text-[10px] text-ink-faint">C{item.caseNo}</span>}
                      {access === "summary" && <span className="relative font-mono text-[9px] uppercase text-gold" title="Ves un resumen autorizado">Resumen</span>}
                      {item.id === "aprobaciones" && pending > 0 && (
                        <span className="relative grid min-w-5 place-items-center rounded-full bg-moss px-1.5 text-[10px] font-semibold text-canvas">{pending}</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-line p-3">
        <Link href="/amanita" onClick={onNavigate} className="flex items-center gap-3 rounded-xl border border-line bg-canvas/50 p-2.5 transition-colors hover:border-line-strong">
          <AgentAvatar agent="amanita" size={34} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              Amanita activa <ShieldCheck className="size-3 text-moss" />
            </div>
            <div className="truncate text-[11px] text-ink-faint">{audit.length} eventos · {denied} accesos bloqueados</div>
          </div>
        </Link>
        <button
          onClick={() => {
            resetDemo();
            router.push("/");
          }}
          className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] text-ink-faint transition-colors hover:text-ink"
        >
          <RotateCcw className="size-3" /> Reiniciar demo y onboarding
        </button>
      </div>
    </div>
  );
}

function RoleSwitcher() {
  const { role, setRole } = useStore();
  const [open, setOpen] = useState(false);
  const ref = useOutside<HTMLDivElement>(open, () => setOpen(false));
  const r = roleById(role);
  return (
    <div ref={ref} className="relative" data-tour="role">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2 rounded-xl border border-line bg-surface py-1 pl-1 pr-2.5 transition-colors hover:border-line-strong"
      >
        <span className="grid size-7 place-items-center rounded-lg bg-moss-wash font-mono text-[11px] font-semibold text-moss">{r.initials}</span>
        <span className="hidden text-left leading-tight sm:block">
          <span className="block text-xs font-medium text-ink">{r.person}</span>
          <span className="block text-[10px] text-ink-faint">{r.label}</span>
        </span>
        <ChevronDown className="size-3.5 text-ink-faint" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 z-50 mt-2 w-80 rounded-2xl border border-line-strong bg-surface p-2 shadow-2xl shadow-black/50"
          >
            <div className="px-2 pb-2 pt-1">
              <div className="eyebrow">Cambio de rol simulado</div>
              <p className="mt-1 text-[11px] text-ink-faint">Amanita recalcula permisos y registra el cambio.</p>
            </div>
            {ROLES.map((x) => (
              <button
                key={x.id}
                role="menuitem"
                onClick={() => {
                  setRole(x.id);
                  setOpen(false);
                }}
                className={cn("flex w-full items-start gap-2.5 rounded-xl p-2 text-left transition-colors hover:bg-line/60", x.id === role && "bg-moss-wash/50")}
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-line font-mono text-[11px] text-ink-soft">{x.initials}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-ink">{x.label}</span>
                  <span className="block text-[11px] text-ink-faint">{x.person} · {x.description}</span>
                </span>
                {x.id === role && <Check className="mt-1 size-4 text-moss" />}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Notifications() {
  const { approvals, audit } = useStore();
  const [open, setOpen] = useState(false);
  const ref = useOutside<HTMLDivElement>(open, () => setOpen(false));
  const pending = approvals.filter((a) => a.status === "pendiente");
  const recent = audit.slice(0, 4);
  return (
    <div ref={ref} className="relative" data-tour="notifications">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={`Notificaciones, ${pending.length} pendientes`}
        className="relative grid size-9 place-items-center rounded-xl border border-line bg-surface transition-colors hover:border-line-strong"
      >
        <Bell className="size-4 text-ink-soft" />
        {pending.length > 0 && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-signal signal-dot" />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-line-strong bg-surface p-3 shadow-2xl shadow-black/50"
          >
            <div className="eyebrow mb-2">Esperan tu sí · {pending.length}</div>
            <ul className="space-y-1">
              {pending.slice(0, 4).map((a) => (
                <li key={a.id}>
                  <Link href={`/aprobaciones?id=${a.id}`} onClick={() => setOpen(false)} className="block rounded-lg p-2 hover:bg-line/60">
                    <div className="text-sm text-ink">{a.title}</div>
                    <div className="text-[11px] text-ink-faint">{a.agent} · {a.responsible}</div>
                  </Link>
                </li>
              ))}
              {pending.length === 0 && <li className="p-2 text-sm text-ink-faint">Nada pendiente.</li>}
            </ul>
            <Link href="/aprobaciones" onClick={() => setOpen(false)} className="mt-1 block rounded-lg px-2 py-1.5 text-xs font-medium text-moss hover:bg-line/60">Abrir la Bandeja de aprobaciones →</Link>
            <div className="eyebrow mb-2 mt-3">Actividad de Amanita</div>
            <ul className="space-y-1.5">
              {recent.map((e) => (
                <li key={e.id} className="flex gap-2 text-[12px] text-ink-soft">
                  <span className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", e.result === "denegado" ? "bg-danger" : "bg-moss")} />
                  <span className="line-clamp-2">{e.detail} <span className="text-ink-faint">· {fmtTime(e.at)}</span></span>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { ready, onboarded } = useStore();
  const [mobile, setMobile] = useState(false);
  const [palette, setPalette] = useState(false);

  useEffect(() => {
    if (ready && !onboarded) router.replace("/");
  }, [ready, onboarded, router]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((p) => !p);
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  if (!ready || !onboarded) {
    return (
      <div className="grid min-h-screen place-items-center">
        <div className="flex items-center gap-3 text-sm text-ink-faint">
          <span className="size-2 rounded-full bg-signal signal-dot" /> Cargando tu espacio de trabajo
        </div>
      </div>
    );
  }

  return (
    <div className="grain min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] border-r border-line bg-surface/80 backdrop-blur lg:block">
        <Sidebar />
      </aside>

      <AnimatePresence>
        {mobile && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-black/60 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobile(false)} />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 w-[280px] border-r border-line bg-surface lg:hidden"
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: "spring", stiffness: 380, damping: 38 }}
            >
              <button onClick={() => setMobile(false)} className="absolute right-3 top-4 grid size-8 place-items-center rounded-lg text-ink-soft hover:bg-line" aria-label="Cerrar menú">
                <X className="size-4" />
              </button>
              <Sidebar onNavigate={() => setMobile(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-20 border-b border-line bg-canvas/80 backdrop-blur">
          <div className="flex h-14 items-center gap-3 px-4 md:px-6">
            <button onClick={() => setMobile(true)} className="grid size-9 place-items-center rounded-xl border border-line lg:hidden" aria-label="Abrir menú">
              <Menu className="size-4" />
            </button>
            <button
              data-tour="search"
              onClick={() => setPalette(true)}
              className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-left text-sm text-ink-faint transition-colors hover:border-line-strong md:max-w-md"
            >
              <Search className="size-4 shrink-0" />
              <span className="truncate">Buscar o preguntarle a Reishi</span>
              <kbd className="ml-auto hidden rounded border border-line px-1.5 font-mono text-[10px] sm:block">Ctrl K</kbd>
            </button>
            <div className="ml-auto flex items-center gap-2">
              <span className="hidden items-center gap-1.5 rounded-full border border-line px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-ink-faint xl:inline-flex">
                Prototipo · datos simulados
              </span>
              <Notifications />
              <RoleSwitcher />
            </div>
          </div>
        </header>
        <main data-tour="main" className="mx-auto max-w-[1400px] px-4 pb-28 pt-6 md:px-6 md:pt-8">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          >
            {children}
          </motion.div>
        </main>
      </div>
      <SourceDrawer />
      <CommandPalette open={palette} onOpenChange={setPalette} />
      <Copilot />
    </div>
  );
}
