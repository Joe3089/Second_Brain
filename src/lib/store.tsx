"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { INITIAL_APPROVALS, INITIAL_AUDIT } from "@/lib/data/approvals";
import { MODULE_ACCESS, PERMISSIONS, roleById } from "@/lib/data/roles";
import type { Access, Approval, ApprovalStatus, AuditEntry, ModuleId, ResourceId, RoleId } from "@/lib/types";

interface Store {
  ready: boolean;
  role: RoleId;
  onboarded: boolean;
  setRole: (r: RoleId, silent?: boolean) => void;
  completeOnboarding: (r: RoleId) => void;
  resetDemo: () => void;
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
const LS = "mycelium-finance-demo-v1";

// Semilla temporal para no repetir IDs tras recargar con estado persistido
let seq = Math.floor(Date.now() / 1000) % 90000;
const uid = (p: string) => `${p}-${++seq}`;

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [role, setRoleState] = useState<RoleId>("director");
  const [onboarded, setOnboarded] = useState(false);
  const [approvals, setApprovals] = useState<Approval[]>(INITIAL_APPROVALS);
  const [audit, setAudit] = useState<AuditEntry[]>(INITIAL_AUDIT);
  const [sourceId, setSourceId] = useState<string | null>(null);
  const [handled, setHandled] = useState<Record<string, string>>({});

  // Estado de la demo en localStorage: rol, onboarding, bandeja y auditoría (datos simulados)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS);
      if (raw) {
        const p = JSON.parse(raw) as { role?: RoleId; onboarded?: boolean; approvals?: Approval[]; audit?: AuditEntry[]; handled?: Record<string, string> };
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (p.role && PERMISSIONS[p.role]) setRoleState(p.role);
        if (p.onboarded) setOnboarded(true);
        if (Array.isArray(p.approvals)) setApprovals(p.approvals);
        if (Array.isArray(p.audit)) setAudit(p.audit);
        if (p.handled && typeof p.handled === "object") setHandled(p.handled);
      }
    } catch {
      /* preferencias corruptas: se ignoran */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(LS, JSON.stringify({ role, onboarded, approvals, audit: audit.slice(0, 300), handled }));
  }, [role, onboarded, approvals, audit, handled, ready]);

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
    (r: RoleId) => {
      setRoleState(r);
      setOnboarded(true);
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
  }, []);

  const can = useCallback((r: ResourceId) => PERMISSIONS[role][r], [role]);
  const moduleAccess = useCallback((m: ModuleId) => MODULE_ACCESS[role][m] ?? "none", [role]);

  const propose = useCallback(
    (a: Omit<Approval, "id" | "createdAt" | "status">) => {
      const id = uid("APR");
      setApprovals((list) => [{ ...a, id, createdAt: new Date().toISOString(), status: "pendiente" }, ...list]);
      log({ actor: a.agent, actorType: "agente", action: "propuesta", detail: `${a.title} (${id}). En bandeja, nada se ejecuta sin aprobación.`, resource: a.kind, result: "registrado" });
      toast("Enviado a la Bandeja", { description: `${a.title}. Espera tu sí.` });
      return id;
    },
    [log],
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

  const markHandled = useCallback((key: string, label: string) => setHandled((h) => ({ ...h, [key]: label })), []);

  const value = useMemo<Store>(
    () => ({ ready, role, onboarded, setRole, completeOnboarding, resetDemo, can, moduleAccess, approvals, propose, decide, audit, log, sourceId, openSource: setSourceId, handled, markHandled }),
    [ready, role, onboarded, setRole, completeOnboarding, resetDemo, can, moduleAccess, approvals, propose, decide, audit, log, sourceId, handled, markHandled],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore debe usarse dentro de StoreProvider");
  return s;
}
