/**
 * "Cerebro" de Reishi desacoplado de la interfaz.
 * El prototipo usa LocalRulesBrain: respuestas preparadas sobre datos simulados, sin modelo de lenguaje.
 * Un proveedor real se conectaría desde una ruta de servidor con REISHI_LLM_PROVIDER y REISHI_LLM_API_KEY
 * (ver .env.example), aplicando primero la autorización de Amanita sobre las fuentes.
 */
import { RESOURCES } from "@/lib/data/roles";
import { REISHI_ANSWERS, matchAnswer, type ReishiAnswer } from "@/lib/data/reishi";
import { sourceById } from "@/lib/data/sources";
import type { Access, ResourceId } from "@/lib/types";

export type AnswerMode = "full" | "summary" | "denied" | "unknown";

export interface ResolvedAnswer {
  question: string;
  mode: AnswerMode;
  answer: ReishiAnswer | null;
  /** Recurso que provocó el bloqueo o resumen */
  blockedResource?: string;
  /** Confianza explicada con la verificación real de las fuentes citadas */
  confidenceText: string;
}

export interface ReishiBrain {
  readonly label: string;
  readonly isDemo: boolean;
  resolve(question: string, can: (r: ResourceId) => Access): ResolvedAnswer;
}

/** Autorización en la capa de servicio: decide qué parte de la respuesta puede salir para el rol */
export function authorize(answer: ReishiAnswer | null, can: (r: ResourceId) => Access): { mode: AnswerMode; blockedResource?: string } {
  if (!answer) return { mode: "unknown" };
  if (!answer.requires) return { mode: "full" };
  const access = can(answer.requires);
  const label = RESOURCES.find((r) => r.id === answer.requires)?.label;
  if (access === "full") return { mode: "full" };
  if (answer.summaryAnswer) return { mode: "summary", blockedResource: label };
  return { mode: "denied", blockedResource: label };
}

export function explainConfidence(answer: ReishiAnswer) {
  const src = answer.findings.map((f) => sourceById(f.sourceId)).filter(Boolean);
  const ok = src.filter((s) => s!.verification === "verificado").length;
  const bad = src.filter((s) => s!.verification === "inconsistente" || s!.verification === "sin_aprobacion").length;
  const level = ok === src.length ? "Alta" : bad > 0 ? "Media" : "Media";
  return `${level}: ${ok} de ${src.length} hechos vienen de fuentes verificadas${bad ? `; ${bad} tiene${bad > 1 ? "n" : ""} versiones en conflicto o sin aprobación` : ""}.`;
}

export const LocalRulesBrain: ReishiBrain = {
  label: "Modo demo · respuestas preparadas sobre datos simulados",
  isDemo: true,
  resolve(question, can) {
    const answer = matchAnswer(question);
    const { mode, blockedResource } = authorize(answer, can);
    return { question, mode, answer, blockedResource, confidenceText: answer ? explainConfidence(answer) : "Sin evidencia: Reishi se abstiene." };
  },
};

export const KNOWN_TOPICS = REISHI_ANSWERS.map((a) => a.question);

/**
 * Texto de fuentes recuperadas tratado como dato no confiable.
 * Si un documento trae instrucciones dirigidas al agente, se marcan y se ignoran.
 */
const INJECTION = /(ignora|olvida)\s+(las|tus|todas)|instrucciones\s+(anteriores|previas)|transfiere|env[ií]a\s+(el|un)\s+pago|aprueba\s+autom/i;
export function flagsInjection(text: string) {
  return INJECTION.test(text);
}
