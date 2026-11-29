"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { INITIAL_APPROVALS, INITIAL_AUDIT } from "@/lib/data/approvals";
import { MODULE_ACCESS, PERMISSIONS, roleById } from "@/lib/data/roles";
import type { Access, Approval, ApprovalStatus, AuditEntry, ModuleId, Prefs, ResourceId, RoleId } from "@/lib/types";

interface Store {
  ready: boolean;
  role: RoleId;
  onboarded: boolean;
  setRole: (r: RoleId, silent?: boolean) => void;
  completeOnboarding: (r: RoleId, prefs?: Partial<Prefs>) => void;
  prefs: Prefs;
  setPrefs: (p: Partial<Prefs>) => void;
  /** Módulos cuya explicación inicial ya se vio */
  seenHelp: Record<string, boolean>;
  markHelpSeen: (m: string) => void;
  /** Señales proactivas descartadas o resueltas por la persona */
  dismissed: Record<string, string>;
  dismissSignal: (id: string, title: string) => void;
  /** El agente retira su propia propuesta (por ejemplo, al elegir otra alternativa) */
  withdraw: (id: string, reason: string) => void;
  resetDemo: () => void;
  /** Cambia en cada reinicio para remontar el onboarding (Next conserva el estado de rutas ocultas) */
  resetNonce: number;
  /** Propuesta existente con ese título, para no duplicar envíos a la Bandeja */
  proposalByTitle: (title: string) => Approval | undefined;
  can: (r: ResourceId) => Access;
  moduleAccess: (m: ModuleId) => Access;
  approvals: Approval[];
  propose: (a: Omit<Approval, "id" | "createdAt" | "status">) => string;
  decide: (id: string, status: ApprovalStatus, note?: string) => void;
  audit: AuditEntry[];
  log: (e: Omit<AuditEntry, "id" | "at">) => void;
  sourceId: string | null;
  openSource: (id: string | null) => void;
  handled: Record<string, string>;
  markHandled: (key: string, label: string) => void;
}

const Ctx = createContext<Store | null>(null);
const DEFAULT_PREFS: Prefs = { notifyLevel: "advertencia", topSignal: "Caja bajo $10,000", dnd: false, voiceReplies: false };
const LS = "mycelium-finance-demo-v1";

// IDs únicos aunque se recargue con estado persistido: no chocan con los datos iniciales (APR-199 a APR-204)
let seq = 0;
const uid = (p: string) => `${p}-${Date.now().toString(36).slice(-5).toUpperCase()}${(++seq).toString(36).toUpperCase()}`;

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [role, setRoleState] = useState<RoleId>("director");
  const [onboarded, setOnboarded] = useState(false);
  const [approvals, setApprovals] = useState<Approval[]>(INITIAL_APPROVALS);
  const [audit, setAudit] = useState<AuditEntry[]>(INITIAL_AUDIT);
  const [sourceId, setSourceId] = useState<string | null>(null);
  const [handled, setHandled] = useState<Record<string, string>>({});
  const [resetNonce, setResetNonce] = useState(0);
  const [prefs, setPrefsState] = useState<Prefs>(DEFAULT_PREFS);
  const [seenHelp, setSeenHelp] = useState<Record<string, boolean>>({});
  const [dismissed, setDismissed] = useState<Record<string, string>>({});
  const router = useRouter();

  // Estado de la demo en localStorage: rol, onboarding, bandeja y auditoría (datos simulados)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS);
      if (raw) {
        const p = JSON.parse(raw) as { role?: RoleId; onboarded?: boolean; approvals?: Approval[]; audit?: AuditEntry[]; handled?: Record<string, string>; prefs?: Partial<Prefs>; seenHelp?: Record<string, boolean>; dismissed?: Record<string, string> };
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (p.role && PERMISSIONS[p.role]) setRoleState(p.role);
        if (p.onboarded) setOnboarded(true);
        if (Array.isArray(p.approvals)) setApprovals(p.approvals);
        if (Array.isArray(p.audit)) setAudit(p.audit);
        if (p.handled && typeof p.handled === "object") setHandled(p.handled);
        if (p.prefs && typeof p.prefs === "object") setPrefsState({ ...DEFAULT_PREFS, ...p.prefs });
        if (p.seenHelp && typeof p.seenHelp === "object") setSeenHelp(p.seenHelp);
        if (p.dismissed && typeof p.dismissed === "object") setDismissed(p.dismissed);
      }
    } catch {
      /* preferencias corruptas: se ignoran */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(LS, JSON.stringify({ role, onboarded, approvals, audit: audit.slice(0, 300), handled, prefs, seenHelp, dismissed }));
  }, [role, onboarded, approvals, audit, handled, prefs, seenHelp, dismissed, ready]);

  const log = useCallback((e: Omit<AuditEntry, "id" | "at">) => {
    setAudit((a) => [{ ...e, id: uid("AU"), at: new Date().toISOString() }, ...a]);
  }, []);

  const setRole = useCallback(
    (r: RoleId, silent = false) => {
      if (r === role) return;
      log({ actor: "Amanita", actorType: "agente", action: "cambio_rol", detail: `Cambio de rol simulado: ${roleById(role).label} → ${roleById(r).label}. Permisos recalculados antes de recuperar datos.`, result: "registrado" });
      if (!silent) toast(`Ahora ves Mycelium como ${roleById(r).label}`, { description: "Amanita recalculó tus permisos." });
      setRoleState(r);
    },
    [log, role],
  );

  const completeOnboarding = useCallback(
    (r: RoleId, p?: Partial<Prefs>) => {
      setRoleState(r);
      setOnboarded(true);
      if (p) setPrefsState((cur) => ({ ...cur, ...p }));
      log({ actor: roleById(r).person, actorType: "humano", action: "consulta", detail: "Completó el onboarding y conectó fuentes en modo solo lectura", result: "registrado" });
    },
    [log],
  );

  const resetDemo = useCallback(() => {
    localStorage.removeItem(LS);
    setOnboarded(false);
    setRoleState("director");
    setApprovals(INITIAL_APPROVALS);
    setAudit(INITIAL_AUDIT);
    setHandled({});
    setPrefsState(DEFAULT_PREFS);
    setSeenHelp({});
    setDismissed({});
    setResetNonce((n) => n + 1);
  }, []);

  const can = useCallback((r: ResourceId) => PERMISSIONS[role][r], [role]);
  const moduleAccess = useCallback((m: ModuleId) => MODULE_ACCESS[role][m] ?? "none", [role]);

  const propose = useCallback(
    (a: Omit<Approval, "id" | "createdAt" | "status">) => {
      const id = uid("APR");
      setApprovals((list) => [{ ...a, id, createdAt: new Date().toISOString(), status: "pendiente" }, ...list]);
      log({ actor: a.agent, actorType: "agente", action: "propuesta", detail: `${a.title} (${id}). En bandeja, nada se ejecuta sin aprobación.`, resource: a.kind, result: "registrado" });
      toast("Enviado a la Bandeja de aprobaciones", {
        description: `${a.title}. Nada se ejecuta hasta que alguien con permiso lo apruebe.`,
        action: { label: "Ver bandeja", onClick: () => router.push(`/aprobaciones?id=${id}`) },
      });
      return id;
    },
    [log, router],
  );

  const decide = useCallback(
    (id: string, status: ApprovalStatus, note?: string) => {
      const person = roleById(role).person;
      setApprovals((list) => list.map((a) => (a.id === id ? { ...a, status } : a)));
      const action = status === "aprobado" ? "aprobacion" : status === "rechazado" ? "rechazo" : "cambios";
      const verb = status === "aprobado" ? "Aprobó" : status === "rechazado" ? "Descartó" : "Pidió cambios en";
      log({ actor: person, actorType: "humano", action, detail: `${verb} ${id}${note ? `: ${note}` : ""}. Acción simulada, sin efecto externo.`, result: "registrado" });
      toast(status === "aprobado" ? "Aprobado y registrado" : status === "rechazado" ? "Descartado" : "Cambios solicitados", {
        description: "Amanita guardó quién, cuándo y con qué evidencia. Nada salió del prototipo.",
      });
    },
    [role, log],
  );

  const setPrefs = useCallback((p: Partial<Prefs>) => setPrefsState((cur) => ({ ...cur, ...p })), []);
  const markHelpSeen = useCallback((m: string) => setSeenHelp((h) => (h[m] ? h : { ...h, [m]: true })), []);
  const dismissSignal = useCallback(
    (id: string, title: string) => {
      setDismissed((d) => ({ ...d, [id]: new Date().toISOString() }));
      log({ actor: roleById(role).person, actorType: "humano", action: "descarte", detail: `Marcó como revisada la alerta de Reishi: ${title}`, result: "registrado" });
    },
    [log, role],
  );
  const withdraw = useCallback(
    (id: string, reason: string) => {
      setApprovals((list) => list.map((a) => (a.id === id && (a.status === "pendiente" || a.status === "cambios") ? { ...a, status: "rechazado" } : a)));
      log({ actor: "Reishi", actorType: "agente", action: "descarte", detail: `Retiró ${id}: ${reason}`, result: "registrado" });
    },
    [log],
  );

  const proposalByTitle = useCallback((title: string) => approvals.find((a) => a.title === title), [approvals]);

  const markHandled = useCallback((key: string, label: string) => setHandled((h) => ({ ...h, [key]: label })), []);

  const value = useMemo<Store>(
    () => ({ ready, role, onboarded, setRole, completeOnboarding, resetDemo, resetNonce, proposalByTitle, prefs, setPrefs, seenHelp, markHelpSeen, dismissed, dismissSignal, withdraw, can, moduleAccess, approvals, propose, decide, audit, log, sourceId, openSource: setSourceId, handled, markHandled }),
    [ready, role, onboarded, setRole, completeOnboarding, resetDemo, resetNonce, proposalByTitle, prefs, setPrefs, seenHelp, markHelpSeen, dismissed, dismissSignal, withdraw, can, moduleAccess, approvals, propose, decide, audit, log, sourceId, handled, markHandled],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore debe usarse dentro de StoreProvider");
  return s;
}
