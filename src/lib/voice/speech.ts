/**
 * Capa de voz desacoplada. Hoy usa las APIs del navegador (Web Speech) solo si existen.
 * Un proveedor real (STT/TTS) puede implementar estas mismas interfaces desde el servidor,
 * con credenciales en variables de entorno seguras. Nunca se ponen claves en el cliente.
 */

export type SttError = "no-soportado" | "permiso-denegado" | "sin-audio" | "red" | "otro";

export interface SpeechToText {
  readonly provider: string;
  supported(): boolean;
  /** Empieza a escuchar una sola frase (pulsar para hablar) */
  start(handlers: { onPartial?: (t: string) => void; onFinal: (t: string) => void; onEnd: () => void; onError: (e: SttError) => void }): void;
  stop(): void;
}

export interface TextToSpeech {
  readonly provider: string;
  supported(): boolean;
  speak(text: string, opts: { rate: number; volume: number; onStart?: () => void; onEnd?: () => void }): void;
  pause(): void;
  resume(): void;
  cancel(): void;
}

/* Tipos mínimos de Web Speech (no están en lib.dom de TypeScript) */
interface SRResult { isFinal: boolean; 0: { transcript: string } }
interface SREvent { resultIndex: number; results: ArrayLike<SRResult> }
interface SRInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: SREvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type SRCtor = new () => SRInstance;

function srCtor(): SRCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export class BrowserSpeechToText implements SpeechToText {
  readonly provider = "Navegador (Web Speech API)";
  private rec: SRInstance | null = null;

  supported() {
    return !!srCtor();
  }

  start(h: Parameters<SpeechToText["start"]>[0]) {
    const C = srCtor();
    if (!C) return h.onError("no-soportado");
    this.stop();
    const rec = new C();
    rec.lang = "es-CO";
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) h.onFinal(r[0].transcript.trim());
        else interim += r[0].transcript;
      }
      if (interim) h.onPartial?.(interim);
    };
    rec.onerror = (e) =>
      h.onError(e.error === "not-allowed" || e.error === "service-not-allowed" ? "permiso-denegado" : e.error === "no-speech" || e.error === "audio-capture" ? "sin-audio" : e.error === "network" ? "red" : e.error === "aborted" ? "otro" : "otro");
    rec.onend = () => {
      this.rec = null;
      h.onEnd();
    };
    this.rec = rec;
    try {
      rec.start();
    } catch {
      h.onError("otro");
    }
  }

  stop() {
    this.rec?.stop();
  }
}

export class BrowserTextToSpeech implements TextToSpeech {
  readonly provider = "Navegador (speechSynthesis)";

  supported() {
    return typeof window !== "undefined" && "speechSynthesis" in window;
  }

  speak(text: string, o: { rate: number; volume: number; onStart?: () => void; onEnd?: () => void }) {
    if (!this.supported()) return;
    const s = window.speechSynthesis;
    s.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "es-CO";
    const voice = s.getVoices().find((v) => v.lang.toLowerCase().startsWith("es"));
    if (voice) u.voice = voice;
    u.rate = o.rate;
    u.volume = o.volume;
    u.onstart = () => o.onStart?.();
    u.onend = () => o.onEnd?.();
    u.onerror = () => o.onEnd?.();
    s.speak(u);
  }

  pause() {
    if (this.supported()) window.speechSynthesis.pause();
  }

  resume() {
    if (this.supported()) window.speechSynthesis.resume();
  }

  cancel() {
    if (this.supported()) window.speechSynthesis.cancel();
  }
}

export const STT_ERROR_TEXT: Record<SttError, string> = {
  "no-soportado": "Este navegador no permite dictado por voz. El chat de texto sigue funcionando. Prueba con Chrome o Edge.",
  "permiso-denegado": "El permiso del micrófono está denegado. Puedes habilitarlo en la configuración del sitio o seguir por texto.",
  "sin-audio": "No escuché nada. Pulsa el micrófono e inténtalo de nuevo.",
  red: "El servicio de dictado del navegador no respondió. Sigue por texto o inténtalo más tarde.",
  otro: "No se pudo usar el micrófono. Sigue por texto.",
};
