"use client";

import { useState } from "react";

export default function CompartirEnlace({ campeonatoId }: { campeonatoId: string }) {
  const [copiado, setCopiado] = useState(false);

  function enlace() {
    return `${window.location.origin}/campeonatos/${campeonatoId}`;
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(enlace());
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      window.prompt("Copia este enlace:", enlace());
    }
  }

  function enviarPorWhatsApp() {
    const mensaje = `Sigue el campeonato aquí (tabla, resultados y próximos partidos): ${enlace()}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(mensaje)}`, "_blank");
  }

  function abrir() {
    window.open(enlace(), "_blank");
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button
        onClick={copiar}
        className="bg-white text-emerald-700 font-bold text-sm px-4 py-2 rounded-lg hover:bg-emerald-50 shadow"
      >
        {copiado ? "¡Link copiado!" : "Copiar link"}
      </button>
      <button
        onClick={enviarPorWhatsApp}
        className="bg-green-900/40 border border-white/40 text-white font-bold text-sm px-4 py-2 rounded-lg hover:bg-green-900/60"
      >
        Enviar por WhatsApp
      </button>
      <button
        onClick={abrir}
        className="border border-white/40 text-white text-sm px-4 py-2 rounded-lg hover:bg-white/10"
      >
        Ver como lo ven los hinchas
      </button>
    </div>
  );
}