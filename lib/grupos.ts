export type EstiloGrupos = "letras" | "numeros";

// Cualquier valor raro o vacío se trata como "letras" (A, B, C...)
export function normalizarEstilo(valor: unknown): EstiloGrupos {
  return valor === "numeros" ? "numeros" : "letras";
}

// El grupo se guarda siempre como número (1, 2, 3...). Esto solo decide cómo se muestra.
export function etiquetaGrupo(numero: number, estilo: EstiloGrupos): string {
  if (estilo === "letras" && numero >= 1 && numero <= 26) {
    return String.fromCharCode(64 + numero);
  }
  return String(numero);
}