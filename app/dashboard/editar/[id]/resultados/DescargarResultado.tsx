"use client";

import { useRef, useState } from "react";
import CompartirImagen from "@/components/CompartirImagen";

type EquipoRef = { nombre: string; escudo_url?: string | null } | null;

type Modelo = "clasica" | "marcador" | "estadio" | "minimal" | "dorada";

const MODELOS: { id: Modelo; nombre: string }[] = [
  { id: "clasica", nombre: "Clásica" },
  { id: "marcador", nombre: "Marcador" },
  { id: "estadio", nombre: "Estadio" },
  { id: "minimal", nombre: "Minimal" },
  { id: "dorada", nombre: "Dorada" },
];

// El escudo se muestra COMPLETO (object-contain), sin recortar los bordes
function Escudo({ equipo, tam }: { equipo: EquipoRef; tam: number }) {
  const estilo = { width: tam, height: tam };
  if (equipo?.escudo_url) {
    return (
      <span
        style={estilo}
        className="inline-flex items-center justify-center rounded-lg bg-white border border-zinc-200 overflow-hidden shrink-0"
      >
        <img
          src={equipo.escudo_url}
          alt={equipo.nombre}
          className="w-full h-full object-contain p-1"
        />
      </span>
    );
  }
  return (
    <span
      style={estilo}
      className="inline-flex items-center justify-center rounded-lg bg-zinc-100 border border-zinc-200 text-zinc-400 text-[9px] shrink-0"
    >
      S/E
    </span>
  );
}

export default function DescargarResultado({
  nombreCampeonato,
  equipoLocal,
  equipoVisitante,
  golLocal,
  golVisitante,
  vuelta,
  onCerrar,
}: {
  nombreCampeonato: string;
  equipoLocal: EquipoRef;
  equipoVisitante: EquipoRef;
  golLocal: number | null;
  golVisitante: number | null;
  vuelta?: string | null;
  onCerrar?: () => void;
}) {
  const refImagen = useRef<HTMLDivElement>(null);
  const [modelo, setModelo] = useState<Modelo>("clasica");

  const gl = golLocal ?? 0;
  const gv = golVisitante ?? 0;
  const nombreLocal = equipoLocal?.nombre ?? "Local";
  const nombreVisitante = equipoVisitante?.nombre ?? "Visitante";
  const etiquetaVuelta = vuelta && vuelta !== "unico" ? vuelta : null;

  // ---------- MODELO 1: Clásica ----------
  function clasica() {
    return (
      <div className="bg-white text-zinc-900">
        <div className="bg-zinc-900 text-white text-center py-3 px-3">
          <p className="text-[10px] uppercase tracking-wider text-zinc-300">{nombreCampeonato}</p>
          <p className="text-[11px] font-semibold text-green-400">
            Finalizado{etiquetaVuelta ? " · " + etiquetaVuelta : ""}
          </p>
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-6">
          <div className="flex flex-col items-center text-center gap-2">
            <Escudo equipo={equipoLocal} tam={56} />
            <p className="text-sm font-semibold leading-tight">{nombreLocal}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-4xl font-black">{gl}</span>
            <span className="text-zinc-400 text-2xl">-</span>
            <span className="text-4xl font-black">{gv}</span>
          </div>
          <div className="flex flex-col items-center text-center gap-2">
            <Escudo equipo={equipoVisitante} tam={56} />
            <p className="text-sm font-semibold leading-tight">{nombreVisitante}</p>
          </div>
        </div>
      </div>
    );
  }

  // ---------- MODELO 2: Marcador ----------
  function marcador() {
    return (
      <div className="bg-blue-50 text-zinc-900 p-4">
        <p className="text-center">
          <span className="inline-block bg-blue-800 text-white text-xs font-bold rounded-full px-4 py-1.5">
            {nombreCampeonato}
          </span>
        </p>
        <div className="bg-white rounded-2xl border border-blue-100 mt-3 px-3 py-5">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <div className="flex flex-col items-center text-center gap-2">
              <Escudo equipo={equipoLocal} tam={52} />
              <p className="text-xs font-bold leading-tight">{nombreLocal}</p>
            </div>
            <div className="bg-blue-800 text-white rounded-xl px-4 py-2 text-3xl font-black whitespace-nowrap">
              {gl} - {gv}
            </div>
            <div className="flex flex-col items-center text-center gap-2">
              <Escudo equipo={equipoVisitante} tam={52} />
              <p className="text-xs font-bold leading-tight">{nombreVisitante}</p>
            </div>
          </div>
        </div>
        <p className="text-center text-[10px] uppercase tracking-widest text-blue-700 mt-3">
          Resultado final{etiquetaVuelta ? " · " + etiquetaVuelta : ""}
        </p>
      </div>
    );
  }

  // ---------- MODELO 3: Estadio ----------
  function estadio() {
    return (
      <div className="bg-green-800 text-white p-5">
        <div className="text-center border-b-2 border-yellow-300 pb-2 mb-5">
          <p className="text-yellow-300 font-extrabold uppercase tracking-widest text-sm">
            {nombreCampeonato}
          </p>
          <p className="text-[10px] uppercase tracking-widest text-green-200 mt-0.5">
            Final del partido{etiquetaVuelta ? " · " + etiquetaVuelta : ""}
          </p>
        </div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex-1 flex flex-col items-center text-center gap-2">
            <Escudo equipo={equipoLocal} tam={50} />
            <p className="text-[11px] font-bold uppercase leading-tight">{nombreLocal}</p>
          </div>
          <div className="text-center">
            <p className="text-yellow-300 font-black text-4xl whitespace-nowrap">
              {gl} - {gv}
            </p>
          </div>
          <div className="flex-1 flex flex-col items-center text-center gap-2">
            <Escudo equipo={equipoVisitante} tam={50} />
            <p className="text-[11px] font-bold uppercase leading-tight">{nombreVisitante}</p>
          </div>
        </div>
      </div>
    );
  }

  // ---------- MODELO 4: Minimal ----------
  function minimal() {
    return (
      <div className="bg-white text-zinc-900 p-5">
        <div className="border-b-2 border-zinc-900 pb-2 mb-4">
          <p className="text-sm font-bold tracking-tight">{nombreCampeonato}</p>
          <p className="text-[10px] uppercase tracking-widest text-zinc-400">
            Resultado{etiquetaVuelta ? " · " + etiquetaVuelta : ""}
          </p>
        </div>
        <div className="flex items-center gap-3 py-1">
          <Escudo equipo={equipoLocal} tam={32} />
          <span className="flex-1 text-sm font-medium">{nombreLocal}</span>
          <span className="text-3xl font-black w-10 text-right">{gl}</span>
        </div>
        <div className="flex items-center gap-3 py-1 border-t border-zinc-200">
          <Escudo equipo={equipoVisitante} tam={32} />
          <span className="flex-1 text-sm font-medium">{nombreVisitante}</span>
          <span className="text-3xl font-black w-10 text-right">{gv}</span>
        </div>
      </div>
    );
  }

  // ---------- MODELO 5: Dorada ----------
  function dorada() {
    return (
      <div className="bg-yellow-50 text-zinc-900 p-5">
        <div className="text-center border-y-2 border-yellow-500 py-2 mb-4">
          <p className="text-yellow-800 font-bold uppercase tracking-widest text-sm">
            {nombreCampeonato}
          </p>
        </div>
        <div className="bg-yellow-100 border border-yellow-300 rounded-lg px-3 py-4">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <div className="flex flex-col items-center text-center gap-2">
              <Escudo equipo={equipoLocal} tam={48} />
              <p className="text-[11px] font-bold leading-tight">{nombreLocal}</p>
            </div>
            <p className="text-3xl font-black text-yellow-800 whitespace-nowrap">
              {gl} - {gv}
            </p>
            <div className="flex flex-col items-center text-center gap-2">
              <Escudo equipo={equipoVisitante} tam={48} />
              <p className="text-[11px] font-bold leading-tight">{nombreVisitante}</p>
            </div>
          </div>
        </div>
        <p className="text-center text-[10px] uppercase tracking-widest text-yellow-700 mt-3">
          Resultado final{etiquetaVuelta ? " · " + etiquetaVuelta : ""}
        </p>
      </div>
    );
  }

  function contenido() {
    switch (modelo) {
      case "marcador":
        return marcador();
      case "estadio":
        return estadio();
      case "minimal":
        return minimal();
      case "dorada":
        return dorada();
      default:
        return clasica();
    }
  }

  return (
    <div className="border border-emerald-100 rounded-xl p-3 bg-white">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-semibold text-emerald-900">Imagen de este resultado</p>
        {onCerrar && (
          <button
            type="button"
            onClick={onCerrar}
            className="text-xs border border-zinc-300 rounded-full px-3 py-1 text-zinc-600 hover:bg-zinc-50"
          >
            ✕ Cerrar
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2 mb-3">
        {MODELOS.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setModelo(m.id)}
            className={
              "text-xs px-3 py-1.5 rounded-full border font-medium " +
              (modelo === m.id
                ? "bg-emerald-700 text-white border-emerald-700"
                : "bg-white text-zinc-600 border-zinc-300 hover:bg-emerald-50")
            }
          >
            {m.nombre}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto">
        <div ref={refImagen} className="w-80 max-w-full rounded-lg overflow-hidden border border-zinc-200">
          {contenido()}
        </div>
      </div>

      <div className="mt-3">
        <CompartirImagen
          titulo={nombreLocal + " " + gl + " - " + gv + " " + nombreVisitante}
          nombreArchivo={nombreCampeonato + "-" + nombreLocal + "-vs-" + nombreVisitante + "-" + modelo}
          textoCompartir={
            nombreCampeonato + ": " + nombreLocal + " " + gl + " - " + gv + " " + nombreVisitante
          }
          getElemento={() => refImagen.current}
        />
      </div>
    </div>
  );
}