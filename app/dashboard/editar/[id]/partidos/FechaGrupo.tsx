"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import ResultadoForm from "../resultados/ResultadoForm";
import { eliminarFecha } from "./actions";

type EquipoRef = { nombre: string; escudo_url?: string | null } | null;

type PartidoFecha = {
  id: string;
  grupo: number | null;
  jugado: boolean;
  gol_local: number | null;
  gol_visitante: number | null;
  equipo_local_id: string;
  equipo_visitante_id: string;
  equipo_local: EquipoRef;
  equipo_visitante: EquipoRef;
  vuelta: string | null;
  fecha: string | null;
  hora: string | null;
  jornada: number | null;
};

// Esta tarjeta ahora sirve solo para EDITAR (resultados, día y hora).
// La imagen para compartir se crea con el botón azul "Crear imagen de la Fecha".
export default function FechaGrupo({
  nombreCampeonato,
  numeroGrupo,
  numeroJornada,
  partidos,
  campeonatoId,
  abiertoInicial = false,
  etiquetaGrupo,
}: {
  nombreCampeonato: string;
  numeroGrupo: number;
  numeroJornada: number;
  partidos: PartidoFecha[];
  campeonatoId: string;
  abiertoInicial?: boolean;
  etiquetaGrupo?: string;
}) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(abiertoInicial);
  const [confirmandoEliminar, setConfirmandoEliminar] = useState(false);
  const [isPending, startTransition] = useTransition();

  // "A" si el campeonato usa letras, "1" si usa números
  const nombreGrupo = etiquetaGrupo ?? String(numeroGrupo);

  const jugados = partidos.filter((p) => p.jugado).length;

  function manejarEliminarFecha() {
    startTransition(async () => {
      const resultado = await eliminarFecha(campeonatoId, numeroGrupo, numeroJornada);
      if (resultado?.error) {
        window.alert(resultado.error);
      }
      setConfirmandoEliminar(false);
      router.refresh();
    });
  }

  return (
    <div className="border border-emerald-100 rounded-lg overflow-hidden mb-3">
      <button
        onClick={() => setAbierto((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-3 bg-emerald-50 hover:bg-emerald-100 text-left"
      >
        <span className="text-sm font-bold text-emerald-900">
          Grupo {nombreGrupo} · Fecha {numeroJornada}
        </span>
        <span className="flex items-center gap-3">
          <span className="text-xs text-emerald-800/70">
            {partidos.length} partido{partidos.length !== 1 ? "s" : ""} · {jugados}/
            {partidos.length} jugados
          </span>
          <span className="text-lg leading-none text-emerald-700">{abierto ? "−" : "+"}</span>
        </span>
      </button>

      {abierto && (
        <div className="border-t border-emerald-100">
          <div className="p-3 space-y-2 bg-white">
            <p className="text-xs font-semibold text-gray-500 mb-1">
              Editar partidos de esta fecha (resultado, día y hora)
            </p>
            {partidos.map((partido) => (
              <ResultadoForm
                key={partido.id}
                partido={partido as any}
                campeonatoId={campeonatoId}
                nombreCampeonato={nombreCampeonato}
              />
            ))}
          </div>

          <div className="bg-emerald-50/50 px-4 py-2.5 flex items-center justify-between gap-2 border-t border-emerald-100">
            {!confirmandoEliminar ? (
              <button
                onClick={() => setConfirmandoEliminar(true)}
                className="text-xs text-red-600 hover:underline"
              >
                Eliminar fecha
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-red-700">¿Eliminar esta fecha?</span>
                <button
                  onClick={manejarEliminarFecha}
                  disabled={isPending}
                  className="text-xs bg-red-600 text-white rounded-full px-3 py-1 hover:bg-red-700 disabled:opacity-50"
                >
                  {isPending ? "..." : "Sí"}
                </button>
                <button
                  onClick={() => setConfirmandoEliminar(false)}
                  className="text-xs border border-zinc-300 rounded-full px-3 py-1"
                >
                  No
                </button>
              </div>
            )}

            <span className="text-[11px] text-zinc-400">
              La imagen se crea abajo, con el botón azul 🖼️
            </span>
          </div>
        </div>
      )}
    </div>
  );
}