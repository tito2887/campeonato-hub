"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { eliminarFecha, fijarDiaDeGrupo } from "./actions";
import { guardarFechaHora, guardarResultado } from "../resultados/actions";
import TarjetasFecha, { type PartidoTarjeta } from "./TarjetasFecha";
import DescargarResultado from "../resultados/DescargarResultado";

export type PartidoEditable = PartidoTarjeta & { vuelta: string | null };

export type GrupoDeFecha = {
  grupo: number;
  etiqueta: string;
  totalPartidos: number;
  fechaComun: string | null; // el día si todos los partidos del grupo ya comparten el mismo
  partidos: PartidoEditable[];
};

export type FechaCalendario = {
  jornada: number;
  completa: boolean; // todos sus partidos ya se jugaron
  grupos: GrupoDeFecha[];
};

function textoDia(fecha: string | null): string | null {
  if (!fecha) return null;
  const d = new Date(fecha + "T00:00:00");
  if (isNaN(d.getTime())) return fecha;
  return d.toLocaleDateString("es-EC", { weekday: "short", day: "numeric", month: "short" });
}

function EscudoMini({ nombre, escudo }: { nombre: string; escudo: string | null }) {
  if (escudo) {
    return (
      <span className="w-7 h-7 shrink-0 inline-flex items-center justify-center rounded bg-white border border-zinc-200 overflow-hidden">
        <img src={escudo} alt={nombre} className="w-full h-full object-contain p-0.5" />
      </span>
    );
  }
  return (
    <span className="w-7 h-7 shrink-0 inline-flex items-center justify-center rounded bg-zinc-100 border border-zinc-200 text-zinc-400 text-[8px]">
      S/E
    </span>
  );
}

// ---------- Un partido en una sola fila ----------
function PartidoCompacto({
  partido,
  campeonatoId,
  onImagen,
}: {
  partido: PartidoEditable;
  campeonatoId: string;
  onImagen: (p: PartidoEditable) => void;
}) {
  const router = useRouter();
  const origL = partido.golLocal === null ? "" : String(partido.golLocal);
  const origV = partido.golVisitante === null ? "" : String(partido.golVisitante);

  const [gl, setGl] = useState(origL);
  const [gv, setGv] = useState(origV);
  const [editandoHora, setEditandoHora] = useState(false);
  const [dia, setDia] = useState(partido.fecha ?? "");
  const [hora, setHora] = useState(partido.hora ? partido.hora.slice(0, 5) : "");
  const [error, setError] = useState<string | null>(null);
  const [pendRes, startRes] = useTransition();
  const [pendHora, startHora] = useTransition();

  const cambio = gl !== origL || gv !== origV;
  const completo = gl !== "" && gv !== "";

  function soloNumeros(valor: string) {
    return valor.replace(/\D/g, "").slice(0, 2);
  }

  function guardarMarcador() {
    setError(null);
    const fd = new FormData();
    fd.set("gol_local", gl);
    fd.set("gol_visitante", gv);
    startRes(async () => {
      const r = await guardarResultado(partido.id, campeonatoId, fd);
      if (r?.error) setError(r.error);
      else router.refresh();
    });
  }

  function guardarHorario() {
    setError(null);
    const fd = new FormData();
    fd.set("fecha", dia);
    fd.set("hora", hora);
    startHora(async () => {
      const r = await guardarFechaHora(partido.id, campeonatoId, fd);
      if (r?.error) setError(r.error);
      else {
        setEditandoHora(false);
        router.refresh();
      }
    });
  }

  const textoHorario = [textoDia(partido.fecha), partido.hora ? partido.hora.slice(0, 5) : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="rounded-xl border border-zinc-200 bg-white px-2.5 py-2">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <div className="flex items-center justify-end gap-1.5 text-right min-w-0">
          <span className="text-xs font-semibold leading-tight break-words min-w-0">
            {partido.local.nombre}
          </span>
          <EscudoMini nombre={partido.local.nombre} escudo={partido.local.escudo} />
        </div>

        <div className="flex items-center gap-1">
          <input
            inputMode="numeric"
            value={gl}
            onChange={(e) => setGl(soloNumeros(e.target.value))}
            placeholder="-"
            aria-label={"Goles de " + partido.local.nombre}
            className="w-9 h-9 text-center text-sm font-bold border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400"
          />
          <span className="text-zinc-400 font-bold">:</span>
          <input
            inputMode="numeric"
            value={gv}
            onChange={(e) => setGv(soloNumeros(e.target.value))}
            placeholder="-"
            aria-label={"Goles de " + partido.visitante.nombre}
            className="w-9 h-9 text-center text-sm font-bold border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400"
          />
        </div>

        <div className="flex items-center gap-1.5 min-w-0">
          <EscudoMini nombre={partido.visitante.nombre} escudo={partido.visitante.escudo} />
          <span className="text-xs font-semibold leading-tight break-words min-w-0">
            {partido.visitante.nombre}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 mt-1.5 min-h-6">
        <button
          type="button"
          onClick={() => setEditandoHora((v) => !v)}
          className="text-[11px] text-zinc-500 hover:text-emerald-700 text-left"
        >
          🕐 {textoHorario || "Día y hora por confirmar"} ✏️
        </button>

        <span className="flex items-center gap-2 shrink-0">
          {partido.jugado && !cambio && (
            <>
              <span className="text-[10px] font-bold uppercase bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                Final
              </span>
              <button
                type="button"
                onClick={() => onImagen(partido)}
                title="Crear imagen de este resultado"
                className="text-sm hover:scale-110"
              >
                📸
              </button>
            </>
          )}
          {cambio && (
            <button
              type="button"
              onClick={guardarMarcador}
              disabled={!completo || pendRes}
              className="bg-emerald-600 text-white text-xs font-bold rounded-full px-3 py-1 hover:bg-emerald-700 disabled:opacity-40"
            >
              {pendRes ? "..." : "Guardar"}
            </button>
          )}
        </span>
      </div>

      {editandoHora && (
        <div className="flex flex-wrap items-center gap-2 mt-2 pt-2 border-t border-zinc-100">
          <input
            type="date"
            value={dia}
            onChange={(e) => setDia(e.target.value)}
            className="border border-zinc-300 rounded-lg px-2 py-1 text-xs"
          />
          <input
            type="time"
            value={hora}
            onChange={(e) => setHora(e.target.value)}
            className="border border-zinc-300 rounded-lg px-2 py-1 text-xs"
          />
          <button
            type="button"
            onClick={guardarHorario}
            disabled={pendHora}
            className="bg-zinc-700 text-white text-xs font-bold rounded-full px-3 py-1 hover:bg-zinc-800 disabled:opacity-40 ml-auto"
          >
            {pendHora ? "..." : "Guardar día y hora"}
          </button>
        </div>
      )}

      {error && <p className="text-[11px] text-red-600 mt-1">{error}</p>}
    </div>
  );
}

// ---------- Un grupo dentro de la fecha ----------
function BloqueGrupo({
  campeonatoId,
  jornada,
  grupo,
  onImagen,
}: {
  campeonatoId: string;
  jornada: number;
  grupo: GrupoDeFecha;
  onImagen: (p: PartidoEditable) => void;
}) {
  const router = useRouter();
  const [dia, setDia] = useState(grupo.fechaComun ?? "");
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [eliminando, startEliminar] = useTransition();

  function aplicarDia() {
    setMensaje(null);
    setError(null);
    startTransition(async () => {
      const r = await fijarDiaDeGrupo(campeonatoId, grupo.grupo, jornada, dia === "" ? null : dia);
      if (r?.error) setError(r.error);
      else {
        setMensaje(dia === "" ? "Día quitado." : "Día guardado en todos los partidos.");
        router.refresh();
      }
    });
  }

  function borrarFecha() {
    startEliminar(async () => {
      const r = await eliminarFecha(campeonatoId, grupo.grupo, jornada);
      if (r?.error) window.alert(r.error);
      setConfirmando(false);
      router.refresh();
    });
  }

  const sinCambios = dia === (grupo.fechaComun ?? "");

  return (
    <div className="rounded-xl border border-emerald-200 overflow-hidden bg-emerald-50/40">
      <div className="flex flex-wrap items-center gap-2 bg-emerald-700 text-white px-3 py-2">
        <span className="text-xs font-bold tracking-wider">GRUPO {grupo.etiqueta}</span>
        <span className="ml-auto flex items-center gap-1.5">
          <input
            type="date"
            value={dia}
            onChange={(e) => setDia(e.target.value)}
            aria-label="Día de este grupo"
            className="text-xs text-zinc-900 bg-white rounded-md px-1.5 py-0.5"
          />
          {!sinCambios && (
            <button
              type="button"
              onClick={aplicarDia}
              disabled={isPending}
              className="bg-white text-emerald-800 text-[11px] font-bold rounded-full px-2.5 py-1 hover:bg-emerald-50 disabled:opacity-50"
            >
              {isPending ? "..." : "Poner a todos"}
            </button>
          )}
        </span>
      </div>

      {(mensaje || error) && (
        <p className={"px-3 pt-2 text-[11px] " + (error ? "text-red-600" : "text-green-700")}>
          {error ?? mensaje}
        </p>
      )}

      <div className="p-2 space-y-2">
        {grupo.partidos.map((p) => (
          <PartidoCompacto
            key={`${p.id}-${p.golLocal}-${p.golVisitante}-${p.fecha}-${p.hora}`}
            partido={p}
            campeonatoId={campeonatoId}
            onImagen={onImagen}
          />
        ))}

        <div className="flex justify-end pt-1">
          {!confirmando ? (
            <button
              type="button"
              onClick={() => setConfirmando(true)}
              className="text-[11px] text-red-600 hover:underline"
            >
              Eliminar esta fecha del grupo
            </button>
          ) : (
            <span className="flex items-center gap-2">
              <span className="text-[11px] text-red-700">¿Eliminar?</span>
              <button
                type="button"
                onClick={borrarFecha}
                disabled={eliminando}
                className="text-[11px] bg-red-600 text-white rounded-full px-3 py-0.5 hover:bg-red-700 disabled:opacity-50"
              >
                {eliminando ? "..." : "Sí"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmando(false)}
                className="text-[11px] border border-zinc-300 rounded-full px-3 py-0.5"
              >
                No
              </button>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------- Panel "Juegos" con selector de fecha ----------
export default function SelectorFecha({
  campeonatoId,
  nombreCampeonato,
  fechas,
  inicial,
}: {
  campeonatoId: string;
  nombreCampeonato: string;
  fechas: FechaCalendario[];
  inicial: number;
}) {
  const [elegida, setElegida] = useState(inicial);
  const [imagenFecha, setImagenFecha] = useState(false);
  const [imagenResultado, setImagenResultado] = useState<PartidoEditable | null>(null);

  if (fechas.length === 0) return null;

  const indice = Math.max(
    0,
    fechas.findIndex((f) => f.jornada === elegida)
  );
  const actual = fechas[indice];

  const total = actual.grupos.reduce((s, g) => s + g.partidos.length, 0);
  const jugados = actual.grupos.reduce(
    (s, g) => s + g.partidos.filter((p) => p.jugado).length,
    0
  );

  const botonFlecha =
    "w-8 h-8 rounded-full bg-white/20 text-white text-lg leading-none hover:bg-white/30 disabled:opacity-30";

  return (
    <section className="rounded-2xl border border-emerald-200 overflow-hidden bg-white shadow-sm">
      <div className="bg-emerald-800 text-white px-4 py-3 flex items-center justify-between gap-3">
        <h3 className="font-bold text-lg">Juegos</h3>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Fecha anterior"
            disabled={indice === 0}
            onClick={() => setElegida(fechas[indice - 1].jornada)}
            className={botonFlecha}
          >
            ‹
          </button>
          <select
            value={actual.jornada}
            onChange={(e) => setElegida(Number(e.target.value))}
            aria-label="Elegir fecha"
            className="text-sm font-semibold text-emerald-900 bg-white rounded-full px-3 py-1.5 cursor-pointer"
          >
            {fechas.map((f) => (
              <option key={f.jornada} value={f.jornada}>
                Fecha {f.jornada}
                {f.completa ? " ✓" : ""}
              </option>
            ))}
          </select>
          <button
            type="button"
            aria-label="Fecha siguiente"
            disabled={indice === fechas.length - 1}
            onClick={() => setElegida(fechas[indice + 1].jornada)}
            className={botonFlecha}
          >
            ›
          </button>
        </div>
      </div>

      <p className="px-4 py-2 text-xs text-emerald-900 bg-emerald-50 border-b border-emerald-100">
        Fecha {actual.jornada}: {jugados}/{total} partidos jugados
      </p>

      <div className="p-3 space-y-3">
        {actual.grupos.map((g) => (
          <BloqueGrupo
            key={`${actual.jornada}-${g.grupo}-${g.fechaComun ?? "x"}`}
            campeonatoId={campeonatoId}
            jornada={actual.jornada}
            grupo={g}
            onImagen={setImagenResultado}
          />
        ))}

        <button
          type="button"
          onClick={() => setImagenFecha(true)}
          className="w-full bg-blue-600 text-white text-sm font-bold rounded-full px-5 py-2 hover:bg-blue-700"
        >
          🖼️ Crear imagen de la Fecha {actual.jornada}
        </button>
      </div>

      {/* Ventana grande: imagen de la fecha */}
      {imagenFecha && (
        <div
          className="fixed inset-0 z-[90] bg-black/60 flex items-start justify-center overflow-y-auto p-3 sm:p-6"
          onClick={() => setImagenFecha(false)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-4xl shadow-xl"
            onClick={(ev) => ev.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-200">
              <p className="font-bold text-emerald-900">Imagen de la Fecha {actual.jornada}</p>
              <button
                type="button"
                onClick={() => setImagenFecha(false)}
                className="text-xs border border-zinc-300 rounded-full px-3 py-1 text-zinc-600 hover:bg-zinc-50"
              >
                ✕ Cerrar
              </button>
            </div>
            <div className="p-4">
              <TarjetasFecha
                key={actual.jornada}
                nombreCampeonato={nombreCampeonato}
                jornada={actual.jornada}
                grupos={actual.grupos.map((g) => ({
                  etiqueta: g.etiqueta,
                  dia: g.fechaComun,
                  partidos: g.partidos,
                }))}
              />
            </div>
          </div>
        </div>
      )}

      {/* Ventana: imagen de un resultado */}
      {imagenResultado && (
        <div
          className="fixed inset-0 z-[90] bg-black/60 flex items-start justify-center overflow-y-auto p-3 sm:p-6"
          onClick={() => setImagenResultado(null)}
        >
          <div className="w-full max-w-md my-auto" onClick={(ev) => ev.stopPropagation()}>
            <DescargarResultado
              nombreCampeonato={nombreCampeonato}
              equipoLocal={{
                nombre: imagenResultado.local.nombre,
                escudo_url: imagenResultado.local.escudo,
              }}
              equipoVisitante={{
                nombre: imagenResultado.visitante.nombre,
                escudo_url: imagenResultado.visitante.escudo,
              }}
              golLocal={imagenResultado.golLocal}
              golVisitante={imagenResultado.golVisitante}
              vuelta={imagenResultado.vuelta}
              onCerrar={() => setImagenResultado(null)}
            />
          </div>
        </div>
      )}
    </section>
  );
}