import "server-only";
import { redactLogArg } from "@/lib/logging/redactLogArg";
import { captureConsoleError } from "@/lib/ops/record";

const INSTALLED = Symbol.for("estured.opsErrorSink");

/** Envuelve `console.error` (después de la redacción) para mandar las líneas con etiqueta al registro de operación (DR83). */
export function installOpsErrorSink(target: Console = console): void {
  const marked = target as Console & { [INSTALLED]?: boolean };
  if (marked[INSTALLED]) return;
  marked[INSTALLED] = true;
  const original = target.error.bind(target);
  target.error = (...args: unknown[]) => {
    original(...args);
    captureConsoleError(args.map((arg) => redactLogArg(arg)));
  };
}
