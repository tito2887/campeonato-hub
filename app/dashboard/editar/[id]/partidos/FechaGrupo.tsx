"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import html2canvas from "html2canvas-pro";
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

// El escudo se muestra COMPLETO (object-contain), sin recortar los bordes
function EscudoMini({ equipo }: { equipo: EquipoRef }) {
  if (equipo?.escudo_url) {
    return (
      <span className="w-9 h-9 shrink-0 inline-flex items-center justify-center rounded-md bg-white border border-zinc-200 overflow-hidden">
        <img
          src={equipo.escudo_url}
          alt={equipo.nombre}
          className="w-full h-full object-contain p-0.5"
        />
      </span>
    );
  }
  return (
    <span className="w-9 h-9 shrink-0 rounded-md bg-zinc-100 border border-zinc-200 text-zinc-400 text-[9px] inline-flex items-center justify-center">
      S/E
    </span>
  );
}

function formatearFechaHora(fecha?: string | null, hora?: string | null) {
  if (!fecha && !hora) return null;
  const partes: string[] = [];
  if (fecha) {
    const d = new Date(fecha + "T00:00:00");
    partes.push(
      d.toLocaleDateString("es-EC", { weekday: "short", day: "numeric", month: "short" })
    );
  }
  if (hora) partes.push(hora.slice(0, 5));
  return partes.join(" · ");
}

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
  const refImagen = useRef<HTMLDivElement>(null);
  const [descargando, setDescargando] = useState(false);
  const [abierto, setAbierto] = useState(abiertoInicial);
  const [confirmandoEliminar, setConfirmandoEliminar] = useState(false);
  const [isPending, startTransition] = useTransition();

  // "A" si el campeonato usa letras, "1" si usa números
  const nombreGrupo = etiquetaGrupo ?? String(numeroGrupo);

  const jugados = partidos.filter((p) => p.jugado).length;

  async function descargar() {
    if (!refImagen.current) return;
    setDescargando(true);
    try {
      const canvas = await html2canvas(refImagen.current, { backgroundColor: null, scale: 2 });
      const link = document.createElement("a");
      link.download = `${nombreCampeonato}-grupo-${nombreGrupo}-fecha-${numeroJornada}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } finally {
      setDescargando(false);
    }
  }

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
            {partidos.length} partido{partidos.length !== 1 ? "s" : ""} · {jugados}/{partidos.length} jugados
          </span>
          <span className="text-lg leading-none text-emerald-700">{abierto ? "−" : "+"}</span>
        </span>
      </button>

      {abierto && (
        <div className="border-t border-emerald-100">
          <div ref={refImagen} className="bg-white">
            <div className="bg-emerald-800 text-white px-4 py-3">
              <p className="text-[10px] uppercase tracking-wider text-emerald-200">
                {nombreCampeonato} · Grupo {nombreGrupo}
              </p>
              <p className="font-bold text-base">Fecha {numeroJornada}</p>
            </div>

            {partidos.map((partido, i) => {
              const fechaHora = formatearFechaHora(partido.fecha, partido.hora);
              return (
                <div
                  key={partido.id}
                  className={"px-4 py-3 " + (i > 0 ? "border-t border-zinc-200" : "")}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 flex-1 justify-end text-right">
                      <span className="text-sm font-medium">{partido.equipo_local?.nombre}</span>
                      <EscudoMini equipo={partido.equipo_local} />
                    </div>

                    {partido.jugado ? (
                      <span className="mx-2 text-sm font-bold px-3 py-0.5 rounded bg-emerald-600 text-white whitespace-nowrap">
                        {partido.gol_local} - {partido.gol_visitante}
                      </span>
                    ) : (
                      <span className="mx-2 text-[11px] text-zinc-500 font-semibold px-2 py-0.5 rounded bg-zinc-100">
                        VS
                      </span>
                    )}

                    <div className="flex items-center gap-2 flex-1 text-left">
                      <EscudoMini equipo={partido.equipo_visitante} />
                      <span className="text-sm font-medium">{partido.equipo_visitante?.nombre}</span>
                    </div>
                  </div>

                  {fechaHora ? (
                    <p className="text-center text-[11px] text-gray-400 mt-1">{fechaHora}</p>
                  ) : (
                    <p className="text-center text-[11px] text-gray-300 mt-1">
                      Fecha y hora por confirmar
                    </p>
                  )}

                  <div className="flex items-center justify-center gap-2 mt-1">
                    {partido.vuelta && partido.vuelta !== "unico" && (
                      <span
                        className={
                          "text-[9px] font-bold uppercase px-2 py-0.5 rounded-full " +
                          (partido.vuelta === "ida"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-purple-100 text-purple-700")
                        }
                      >
                        {partido.vuelta}
                      </span>
                    )}
                    {partido.jugado && (
                      <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded-full bg-green-100 text-green-700">
                        Finalizado
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-emerald-50/50 px-4 py-2.5 flex items-center justify-between">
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

            <button
              onClick={descargar}
              disabled={descargando}
              className="text-xs bg-emerald-700 text-white px-4 py-1.5 rounded-full hover:bg-emerald-800 disabled:opacity-50"
            >
              {descargando ? "Generando..." : "Descargar imagen"}
            </button>
          </div>

          <div className="p-3 space-y-2 border-t border-emerald-100 bg-white">
            <p className="text-xs font-semibold text-gray-500 mb-1">Editar partidos de esta fecha</p>
            {partidos.map((partido) => (
              <ResultadoForm
                key={partido.id}
                partido={partido as any}
                campeonatoId={campeonatoId}
                nombreCampeonato={nombreCampeonato}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}