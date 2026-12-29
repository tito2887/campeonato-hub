"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import html2canvas from "html2canvas-pro";

type Imagen = { blob: Blob; url: string };

// Si no se indica un enlace, se arma el de la página pública del campeonato
// a partir de la dirección actual (/dashboard/editar/ID/...)
function enlacePublico(enlace?: string): string {
  if (enlace) return enlace;
  const m = window.location.pathname.match(/\/dashboard\/editar\/([^/]+)/);
  return m ? `${window.location.origin}/campeonatos/${m[1]}` : window.location.href;
}

export default function CompartirImagen({
  titulo,
  nombreArchivo,
  textoCompartir,
  getElemento,
  enlace,
  etiquetaBoton = "📲 Compartir o copiar imagen",
  compacto = false,
}: {
  titulo: string;
  nombreArchivo: string;
  textoCompartir: string;
  getElemento: () => HTMLElement | null;
  enlace?: string;
  etiquetaBoton?: string;
  compacto?: boolean;
}) {
  const [abierto, setAbierto] = useState(false);
  const [generando, setGenerando] = useState(false);
  const [imagen, setImagen] = useState<Imagen | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [puedeCompartir, setPuedeCompartir] = useState(false);
  const [puedeCopiar, setPuedeCopiar] = useState(false);

  // Mientras la ventana está abierta: no se mueve el fondo y Esc la cierra
  useEffect(() => {
    if (!abierto) return;
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const alTeclear = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") cerrar();
    };
    window.addEventListener("keydown", alTeclear);
    return () => {
      document.body.style.overflow = anterior;
      window.removeEventListener("keydown", alTeclear);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto]);

  function cerrar() {
    setAbierto(false);
    setImagen((actual) => {
      if (actual) URL.revokeObjectURL(actual.url);
      return null;
    });
    setError(null);
    setAviso(null);
  }

  // La imagen se genera al abrir, así "Copiar" y "Compartir" responden al instante
  async function abrir() {
    setAbierto(true);
    setGenerando(true);
    setError(null);
    setAviso(null);
    setImagen(null);

    try {
      await new Promise((r) => setTimeout(r, 60));
      const elemento = getElemento();
      if (!elemento) throw new Error("No se encontró la tarjeta.");

      // Triple de tamaño para que el texto y los escudos se vean nítidos
      const canvas = await html2canvas(elemento, { backgroundColor: null, scale: 3 });
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/png"));
      if (!blob) throw new Error("No se pudo crear la imagen.");

      const archivo = new File([blob], nombreArchivo + ".png", { type: "image/png" });
      setPuedeCompartir(
        typeof navigator.canShare === "function" && navigator.canShare({ files: [archivo] })
      );
      setPuedeCopiar(
        typeof ClipboardItem !== "undefined" &&
          !!navigator.clipboard &&
          typeof navigator.clipboard.write === "function"
      );
      setImagen({ blob, url: URL.createObjectURL(blob) });
    } catch {
      setError("No se pudo preparar la imagen. Cierra esta ventana e inténtalo de nuevo.");
    } finally {
      setGenerando(false);
    }
  }

  async function copiar() {
    if (!imagen) return;
    setError(null);
    setAviso(null);
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": imagen.blob })]);
      setAviso(
        "✅ Imagen copiada. Ahora pégala en WhatsApp: en el chat toca la caja de texto, mantén presionado y elige Pegar (en computadora, Ctrl+V)."
      );
    } catch {
      setError(
        "Tu navegador no dejó copiar con el botón. Mantén presionada la imagen (o clic derecho) y elige Copiar."
      );
    }
  }

  async function compartir() {
    if (!imagen) return;
    setError(null);
    setAviso(null);
    const archivo = new File([imagen.blob], nombreArchivo + ".png", { type: "image/png" });
    try {
      await navigator.share({
        files: [archivo],
        title: titulo,
        text: textoCompartir + "\n" + enlacePublico(enlace),
      });
    } catch (e: any) {
      // Si la persona cierra la hoja de compartir no es un error
      if (e?.name !== "AbortError") {
        setError("No se pudo compartir. Prueba con Copiar o mantén presionada la imagen.");
      }
    }
  }

  function descargar() {
    if (!imagen) return;
    const enlaceDescarga = document.createElement("a");
    enlaceDescarga.href = imagen.url;
    enlaceDescarga.download = nombreArchivo + ".png";
    enlaceDescarga.click();
  }

  const kb = imagen ? Math.max(1, Math.round(imagen.blob.size / 1024)) : 0;

  return (
    <>
      <button
        type="button"
        onClick={abrir}
        className={
          compacto
            ? "bg-emerald-700 text-white text-xs font-semibold rounded-full px-4 py-1.5 hover:bg-emerald-800"
            : "bg-emerald-700 text-white text-sm font-semibold rounded-full px-5 py-2 hover:bg-emerald-800"
        }
      >
        {etiquetaBoton}
      </button>

      {abierto &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/60 sm:p-4"
            onClick={cerrar}
          >
            <div
              className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto shadow-2xl"
              onClick={(ev) => ev.stopPropagation()}
            >
              <div className="flex items-center justify-between bg-emerald-700 text-white px-5 py-4 rounded-t-3xl">
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-emerald-100">
                    Lista para enviar
                  </p>
                  <p className="font-bold">{titulo}</p>
                </div>
                <button
                  type="button"
                  onClick={cerrar}
                  aria-label="Cerrar"
                  className="w-9 h-9 rounded-full bg-emerald-800 hover:bg-emerald-900 text-lg leading-none"
                >
                  ✕
                </button>
              </div>

              <div className="p-4 space-y-3">
                {generando && (
                  <div className="flex flex-col items-center gap-3 py-10 text-sm text-zinc-500">
                    <div className="w-9 h-9 rounded-full border-4 border-emerald-200 border-t-emerald-600 animate-spin" />
                    Preparando tu imagen...
                  </div>
                )}

                {imagen && (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imagen.url}
                      alt={titulo}
                      className="w-full rounded-xl border border-zinc-200"
                    />
                    <p className="text-center text-xs text-zinc-500">
                      Pesa {kb} KB: liviana para enviar por WhatsApp.
                    </p>

                    <div className="space-y-2">
                      {puedeCompartir && (
                        <button
                          type="button"
                          onClick={compartir}
                          className="w-full bg-emerald-600 text-white font-bold rounded-xl py-3 hover:bg-emerald-700"
                        >
                          📲 Compartir (WhatsApp y más)
                        </button>
                      )}
                      {puedeCopiar && (
                        <button
                          type="button"
                          onClick={copiar}
                          className="w-full bg-blue-600 text-white font-bold rounded-xl py-3 hover:bg-blue-700"
                        >
                          📋 Copiar imagen
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={descargar}
                        className="w-full border border-zinc-300 text-zinc-700 font-semibold rounded-xl py-2.5 hover:bg-zinc-50"
                      >
                        ⬇️ Descargar
                      </button>
                    </div>

                    <p className="text-[11px] text-zinc-400 text-center">
                      También puedes mantener presionada la imagen (celular) o hacer clic derecho
                      (computadora) y elegir Copiar o Compartir.
                    </p>
                  </>
                )}

                {aviso && (
                  <p className="text-sm text-green-800 bg-green-50 border border-green-200 rounded-xl p-3">
                    {aviso}
                  </p>
                )}
                {error && (
                  <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
                    {error}
                  </p>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}