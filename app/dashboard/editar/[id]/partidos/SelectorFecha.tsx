"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { fijarDiaDeGrupo } from "./actions";

export type GrupoDeFecha = {
  grupo: number;
  etiqueta: string;
  totalPartidos: number;
  fechaComun: string | null; // el día si todos los partidos del grupo ya comparten el mismo
  contenido: ReactNode;
};

export type FechaCalendario = {
  jornada: number;
  completa: boolean; // todos sus partidos ya se jugaron
  grupos: GrupoDeFecha[];
};

function BloqueGrupo({
  campeonatoId,
  jornada,
  grupo,
}: {
  campeonatoId: string;
  jornada: number;
  grupo: GrupoDeFecha;
}) {
  const router = useRouter();
  const [dia, setDia] = useState(grupo.fechaComun ?? "");
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function aplicar() {
    setMensaje(null);
    setError(null);
    startTransition(async () => {
      const r = await fijarDiaDeGrupo(campeonatoId, grupo.grupo, jornada, dia === "" ? null : dia);
      if (r?.error) {
        setError(r.error);
      } else {
        setMensaje(dia === "" ? "Día quitado." : "Día guardado en todos los partidos del grupo.");
        router.refresh();
      }
    });
  }

  const sinCambios = dia === (grupo.fechaComun ?? "");

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white shadow-sm overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 bg-emerald-700 text-white px-4 py-2.5">
        <span className="text-sm font-bold">Grupo {grupo.etiqueta}</span>
        <span className="text-xs text-emerald-100">
          {grupo.totalPartidos} partido{grupo.totalPartidos !== 1 ? "s" : ""}
        </span>
      </div>

      <div className="px-4 py-3 border-b border-zinc-100 bg-amber-50/60 flex flex-wrap items-center gap-2">
        <label className="text-xs font-semibold text-zinc-700">Día de este grupo:</label>
        <input
          type="date"
          value={dia}
          onChange={(ev) => setDia(ev.target.value)}
          className="border border-zinc-300 rounded-lg px-2 py-1 text-sm bg-white"
        />
        <button
          type="button"
          onClick={aplicar}
          disabled={isPending || sinCambios}
          className="bg-emerald-600 text-white text-xs font-bold rounded-full px-4 py-1.5 hover:bg-emerald-700 disabled:opacity-40"
        >
          {isPending ? "Guardando..." : "Poner este día a todos"}
        </button>
        {mensaje && <span className="text-xs text-green-700">{mensaje}</span>}
        {error && <span className="text-xs text-red-600">{error}</span>}
        {!grupo.fechaComun && grupo.totalPartidos > 0 && (
          <span className="text-[11px] text-zinc-400 w-full">
            Aún no tienen un mismo día. La hora de cada partido se edita abajo, en cada uno.
          </span>
        )}
      </div>

      <div className="p-3">{grupo.contenido}</div>
    </div>
  );
}

export default function SelectorFecha({
  campeonatoId,
  fechas,
  inicial,
}: {
  campeonatoId: string;
  fechas: FechaCalendario[];
  inicial: number;
}) {
  const [elegida, setElegida] = useState(inicial);
  const actual = fechas.find((f) => f.jornada === elegida) ?? fechas[0];

  if (fechas.length === 0 || !actual) return null;

  return (
    <section className="space-y-3">
      <div>
        <h3 className="font-semibold text-lg">Calendario por fecha</h3>
        <p className="text-sm text-gray-500">
          Elige una fecha y verás los partidos de todos los grupos juntos. Ponle un día a cada
          grupo (por ejemplo, Grupo A el viernes y Grupo B el sábado).
        </p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {fechas.map((f) => (
          <button
            key={f.jornada}
            type="button"
            onClick={() => setElegida(f.jornada)}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${
              f.jornada === actual.jornada
                ? "bg-emerald-600 text-white shadow"
                : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
            }`}
          >
            Fecha {f.jornada}
            {f.completa && <span className="ml-1">✓</span>}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {actual.grupos.map((g) => (
          <BloqueGrupo
            key={`${actual.jornada}-${g.grupo}-${g.fechaComun ?? "x"}`}
            campeonatoId={campeonatoId}
            jornada={actual.jornada}
            grupo={g}
          />
        ))}
      </div>
    </section>
  );
}