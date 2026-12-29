"use client";

import { useRef, useState } from "react";
import CompartirImagen from "@/components/CompartirImagen";

export type EquipoTarjeta = { nombre: string; escudo: string | null };

export type PartidoTarjeta = {
  id: string;
  jugado: boolean;
  golLocal: number | null;
  golVisitante: number | null;
  fecha: string | null;
  hora: string | null;
  local: EquipoTarjeta;
  visitante: EquipoTarjeta;
};

export type GrupoTarjeta = {
  etiqueta: string;
  dia: string | null; // el día si todos los partidos del grupo ya comparten el mismo
  partidos: PartidoTarjeta[];
};

type Modelo = "clasica" | "tarjetas" | "estadio" | "minimal" | "dorada";
type Filtro = "todos" | "jugados" | "pendientes";

// Cada modelo tiene su propio diseño y su propia forma de acomodar los grupos
const MODELOS: { id: Modelo; nombre: string; lado: boolean }[] = [
  { id: "clasica", nombre: "Clásica", lado: true },
  { id: "tarjetas", nombre: "Tarjetas", lado: true },
  { id: "estadio", nombre: "Estadio", lado: true },
  { id: "minimal", nombre: "Minimal", lado: false },
  { id: "dorada", nombre: "Dorada", lado: false },
];

// ---------- utilidades ----------

function textoDia(fecha: string | null): string | null {
  if (!fecha) return null;
  const d = new Date(fecha + "T00:00:00");
  if (isNaN(d.getTime())) return fecha;
  return d.toLocaleDateString("es-EC", { weekday: "long", day: "numeric", month: "short" });
}

function marcador(p: PartidoTarjeta): string {
  return p.jugado ? `${p.golLocal ?? 0} - ${p.golVisitante ?? 0}` : "VS";
}

// Texto extra de un partido: su hora y, solo si es distinto al del grupo, su propio día
function detalle(p: PartidoTarjeta, diaGrupo: string | null): string | null {
  const partes: string[] = [];
  if (p.fecha && p.fecha !== diaGrupo) {
    const d = textoDia(p.fecha);
    if (d) partes.push(d);
  }
  if (p.hora) partes.push(p.hora.slice(0, 5));
  return partes.length > 0 ? partes.join(" · ") : null;
}

// Si el grupo no tiene día ni horas, se avisa una sola vez en el encabezado
function sinHorario(g: GrupoTarjeta): boolean {
  return !g.dia && g.partidos.every((p) => !p.fecha && !p.hora);
}

// El escudo se muestra COMPLETO (object-contain), sin recortar los bordes
function Escudo({ equipo, tam }: { equipo: EquipoTarjeta; tam: number }) {
  const estilo = { width: tam, height: tam };
  if (equipo.escudo) {
    return (
      <span
        style={estilo}
        className="inline-flex items-center justify-center rounded-md bg-white border border-zinc-200 overflow-hidden shrink-0"
      >
        <img src={equipo.escudo} alt={equipo.nombre} className="w-full h-full object-contain p-0.5" />
      </span>
    );
  }
  return (
    <span
      style={estilo}
      className="inline-flex items-center justify-center rounded-md bg-zinc-100 border border-zinc-200 text-zinc-400 text-[8px] shrink-0"
    >
      S/E
    </span>
  );
}

export default function TarjetasFecha({
  nombreCampeonato,
  jornada,
  grupos,
}: {
  nombreCampeonato: string;
  jornada: number;
  grupos: GrupoTarjeta[];
}) {
  const [modeloActivo, setModeloActivo] = useState<Modelo>("clasica");
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [seleccion, setSeleccion] = useState<"todos" | string>("todos");
  const refImagen = useRef<HTMLDivElement>(null);

  const modelo = MODELOS.find((m) => m.id === modeloActivo) ?? MODELOS[0];

  // Se aplican el filtro (resultados / próximos) y la selección de grupo
  const visibles: GrupoTarjeta[] = grupos
    .filter((g) => seleccion === "todos" || g.etiqueta === seleccion)
    .map((g) => ({
      ...g,
      partidos: g.partidos.filter((p) =>
        filtro === "jugados" ? p.jugado : filtro === "pendientes" ? !p.jugado : true
      ),
    }))
    .filter((g) => g.partidos.length > 0);

  const lado = modelo.lado && visibles.length > 1;
  const variosGrupos = visibles.length > 1;

  const sufijo =
    filtro === "jugados" ? " · Resultados" : filtro === "pendientes" ? " · Próximos partidos" : "";
  const tituloFecha = `Fecha ${jornada}${sufijo}`;
  const tituloGrupo = (g: GrupoTarjeta) => {
    const dia = textoDia(g.dia);
    return dia ? `Grupo ${g.etiqueta} · ${dia}` : `Grupo ${g.etiqueta}`;
  };

  const claseChip = (activo: boolean, color: "azul" | "verde") =>
    "text-xs px-3 py-1.5 rounded-full border font-medium " +
    (activo
      ? color === "azul"
        ? "bg-blue-600 text-white border-blue-600"
        : "bg-emerald-700 text-white border-emerald-700"
      : "bg-white text-zinc-600 border-zinc-300 hover:bg-emerald-50");

  const pastilla = (p: PartidoTarjeta, jugadoClase: string, vsClase: string) => (
    <span className={p.jugado ? jugadoClase : vsClase}>{marcador(p)}</span>
  );

  // ---------------- MODELO 1: Clásica (lado a lado) ----------------
  function modeloClasica() {
    return (
      <div className="bg-white text-zinc-900">
        <div className="bg-emerald-700 text-white text-center py-3 px-4">
          <p className="font-bold text-base">{nombreCampeonato}</p>
          <p className="text-[10px] uppercase tracking-wider text-emerald-100 mt-0.5">
            {tituloFecha}
          </p>
        </div>

        <div className={lado ? "grid grid-cols-2 gap-px bg-zinc-300" : ""}>
          {visibles.map((g) => (
            <div key={g.etiqueta} className="bg-white">
              <div className="bg-emerald-100 text-emerald-900 font-bold text-xs px-3 py-1.5">
                <span className="uppercase">{tituloGrupo(g)}</span>
                {sinHorario(g) && (
                  <span className="block font-normal text-[10px] text-emerald-700">
                    Día y hora por confirmar
                  </span>
                )}
              </div>
              {g.partidos.map((p, i) => {
                const extra = detalle(p, g.dia);
                return (
                  <div
                    key={p.id}
                    className={"px-3 py-2 " + (i > 0 ? "border-t border-zinc-200" : "")}
                  >
                    <div className="flex items-center gap-1.5">
                      <div className="flex-1 flex items-center justify-end gap-1.5 text-right">
                        <span className="text-[11px] font-medium leading-tight">
                          {p.local.nombre}
                        </span>
                        <Escudo equipo={p.local} tam={28} />
                      </div>
                      {pastilla(
                        p,
                        "bg-emerald-600 text-white font-bold text-xs rounded px-2 py-0.5 whitespace-nowrap",
                        "bg-zinc-100 text-zinc-500 font-semibold text-[10px] rounded px-2 py-0.5"
                      )}
                      <div className="flex-1 flex items-center gap-1.5">
                        <Escudo equipo={p.visitante} tam={28} />
                        <span className="text-[11px] font-medium leading-tight">
                          {p.visitante.nombre}
                        </span>
                      </div>
                    </div>
                    {extra && (
                      <p className="text-center text-[10px] text-zinc-400 mt-1 capitalize">
                        {extra}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ---------------- MODELO 2: Tarjetas (lado a lado) ----------------
  function modeloTarjetas() {
    return (
      <div className="bg-blue-50 text-zinc-900 p-4">
        <div className="text-center mb-4">
          <p className="inline-block bg-blue-800 text-white font-bold text-base rounded-2xl px-5 py-2">
            {nombreCampeonato}
          </p>
          <p className="text-[10px] uppercase tracking-widest text-blue-700 mt-2">{tituloFecha}</p>
        </div>

        <div className={lado ? "grid grid-cols-2 gap-4" : "space-y-4"}>
          {visibles.map((g) => (
            <div key={g.etiqueta}>
              <p className="inline-block bg-blue-600 text-white text-xs font-bold rounded-full px-4 py-1 mb-1">
                {tituloGrupo(g)}
              </p>
              {sinHorario(g) && (
                <p className="text-[10px] text-blue-700 mb-1">Día y hora por confirmar</p>
              )}
              <div className="space-y-1.5 mt-1">
                {g.partidos.map((p) => {
                  const extra = detalle(p, g.dia);
                  return (
                    <div
                      key={p.id}
                      className="bg-white rounded-xl border border-blue-100 px-2 py-2"
                    >
                      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1">
                        <div className="flex flex-col items-center text-center gap-1">
                          <Escudo equipo={p.local} tam={40} />
                          <span className="text-[11px] font-semibold leading-tight">
                            {p.local.nombre}
                          </span>
                        </div>
                        {pastilla(
                          p,
                          "bg-blue-800 text-white text-sm font-bold rounded-lg px-2.5 py-1 whitespace-nowrap",
                          "bg-blue-100 text-blue-700 text-xs font-bold rounded-lg px-2.5 py-1"
                        )}
                        <div className="flex flex-col items-center text-center gap-1">
                          <Escudo equipo={p.visitante} tam={40} />
                          <span className="text-[11px] font-semibold leading-tight">
                            {p.visitante.nombre}
                          </span>
                        </div>
                      </div>
                      {extra && (
                        <p className="text-center text-[10px] text-blue-700 mt-1.5 capitalize">
                          {extra}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ---------------- MODELO 3: Estadio (lado a lado) ----------------
  function modeloEstadio() {
    return (
      <div className="bg-green-800 text-white p-5">
        <div className="text-center border-b-2 border-yellow-300 pb-3 mb-4">
          <p className="text-yellow-300 font-extrabold uppercase tracking-widest text-lg">
            {nombreCampeonato}
          </p>
          <p className="text-[10px] uppercase tracking-widest text-green-200 mt-1">
            {tituloFecha}
          </p>
        </div>

        <div className={lado ? "grid grid-cols-2 gap-5" : "space-y-5"}>
          {visibles.map((g) => (
            <div key={g.etiqueta}>
              <p className="inline-block bg-yellow-400 text-green-900 font-extrabold uppercase text-xs px-3 py-1 rounded-sm mb-1">
                {tituloGrupo(g)}
              </p>
              {sinHorario(g) && (
                <p className="text-[10px] text-green-200 mb-1">Día y hora por confirmar</p>
              )}
              <div className="mt-1">
                {g.partidos.map((p) => {
                  const extra = detalle(p, g.dia);
                  return (
                    <div key={p.id} className="border-b border-green-600 py-2">
                      <div className="flex items-center gap-1.5">
                        <span className="flex-1 text-right text-[11px] font-semibold leading-tight">
                          {p.local.nombre}
                        </span>
                        <Escudo equipo={p.local} tam={24} />
                        <span className="w-14 text-center text-yellow-300 font-extrabold text-sm whitespace-nowrap">
                          {marcador(p)}
                        </span>
                        <Escudo equipo={p.visitante} tam={24} />
                        <span className="flex-1 text-[11px] font-semibold leading-tight">
                          {p.visitante.nombre}
                        </span>
                      </div>
                      {extra && (
                        <p className="text-center text-[10px] text-green-200 mt-1 capitalize">
                          {extra}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ---------------- MODELO 4: Minimal (uno arriba y otro abajo) ----------------
  function modeloMinimal() {
    return (
      <div className="bg-white text-zinc-900 p-6">
        <div className="border-b-2 border-zinc-900 pb-3 mb-5">
          <p className="text-xl font-bold tracking-tight">{nombreCampeonato}</p>
          <p className="text-[10px] uppercase tracking-widest text-zinc-400 mt-1">{tituloFecha}</p>
        </div>

        <div className="space-y-8">
          {visibles.map((g) => (
            <div key={g.etiqueta}>
              <p className="text-4xl font-black text-zinc-900 leading-none">Grupo {g.etiqueta}</p>
              <p className="text-xs text-zinc-400 mt-1 mb-3 capitalize">
                {textoDia(g.dia) ?? (sinHorario(g) ? "Día y hora por confirmar" : "")}
              </p>
              <div className="border-t border-zinc-300">
                {g.partidos.map((p) => {
                  const extra = detalle(p, g.dia);
                  return (
                    <div key={p.id} className="border-b border-zinc-200 py-2">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="flex-1 flex items-center justify-end gap-2 text-right font-medium">
                          {p.local.nombre}
                          <Escudo equipo={p.local} tam={22} />
                        </span>
                        <span className="w-16 text-center font-black text-zinc-900 whitespace-nowrap">
                          {marcador(p)}
                        </span>
                        <span className="flex-1 flex items-center gap-2 font-medium">
                          <Escudo equipo={p.visitante} tam={22} />
                          {p.visitante.nombre}
                        </span>
                      </div>
                      {extra && (
                        <p className="text-center text-[10px] text-zinc-400 mt-1 capitalize">
                          {extra}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ---------------- MODELO 5: Dorada (uno arriba y otro abajo) ----------------
  function modeloDorada() {
    return (
      <div className="bg-yellow-50 text-zinc-900 p-5">
        <div className="text-center border-y-2 border-yellow-500 py-3 mb-5">
          <p className="text-yellow-800 font-bold uppercase tracking-widest text-base">
            {nombreCampeonato}
          </p>
          <p className="text-[10px] uppercase tracking-widest text-yellow-700 mt-1">
            {tituloFecha}
          </p>
        </div>

        <div className="space-y-6">
          {visibles.map((g) => (
            <div key={g.etiqueta}>
              <p className="bg-yellow-500 text-white text-center font-bold uppercase tracking-widest text-xs py-1.5 mb-1">
                {tituloGrupo(g)}
              </p>
              {sinHorario(g) && (
                <p className="text-center text-[10px] text-yellow-700 mb-1">
                  Día y hora por confirmar
                </p>
              )}
              <div className="space-y-2 mt-2">
                {g.partidos.map((p) => {
                  const extra = detalle(p, g.dia);
                  return (
                    <div
                      key={p.id}
                      className="bg-yellow-100 border border-yellow-300 rounded-lg px-3 py-2"
                    >
                      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                        <div className="flex flex-col items-center text-center gap-1">
                          <Escudo equipo={p.local} tam={36} />
                          <span className="text-[11px] font-bold leading-tight">
                            {p.local.nombre}
                          </span>
                        </div>
                        {p.jugado ? (
                          <span className="text-xl font-black text-yellow-800 whitespace-nowrap">
                            {marcador(p)}
                          </span>
                        ) : (
                          <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-yellow-500 text-white text-[10px] font-bold">
                            VS
                          </span>
                        )}
                        <div className="flex flex-col items-center text-center gap-1">
                          <Escudo equipo={p.visitante} tam={36} />
                          <span className="text-[11px] font-bold leading-tight">
                            {p.visitante.nombre}
                          </span>
                        </div>
                      </div>
                      {extra && (
                        <p className="text-center text-[10px] text-yellow-800 mt-1.5 capitalize">
                          {extra}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  function contenidoModelo() {
    switch (modeloActivo) {
      case "tarjetas":
        return modeloTarjetas();
      case "estadio":
        return modeloEstadio();
      case "minimal":
        return modeloMinimal();
      case "dorada":
        return modeloDorada();
      default:
        return modeloClasica();
    }
  }

  const textoDisposicion = !variosGrupos
    ? "Un solo grupo en la imagen."
    : modelo.lado
      ? `Lado a lado: Grupo ${visibles[0].etiqueta} a la izquierda y Grupo ${visibles[1].etiqueta} a la derecha.`
      : `Uno arriba y otro abajo: Grupo ${visibles[0].etiqueta} primero y Grupo ${visibles[1].etiqueta} después.`;

  const parteNombre =
    (seleccion === "todos" ? "todos-los-grupos" : "grupo-" + seleccion) +
    (filtro === "jugados" ? "-resultados" : filtro === "pendientes" ? "-proximos" : "");

  return (
    <div className="border border-emerald-100 rounded-xl p-4 bg-white">
      <p className="text-sm font-semibold text-emerald-900">Imagen de la Fecha {jornada}</p>
      <p className="text-xs text-gray-500 mb-3">
        Cada modelo tiene su propio diseño. Elige qué partidos y qué grupos entran, y luego
        compártela directo a WhatsApp o cópiala.
      </p>

      <div className="mb-3">
        <p className="text-[11px] font-semibold text-zinc-500 mb-1">Qué partidos</p>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setFiltro("todos")} className={claseChip(filtro === "todos", "azul")}>
            Todos los partidos
          </button>
          <button
            onClick={() => setFiltro("jugados")}
            className={claseChip(filtro === "jugados", "azul")}
          >
            Solo resultados
          </button>
          <button
            onClick={() => setFiltro("pendientes")}
            className={claseChip(filtro === "pendientes", "azul")}
          >
            Solo próximos
          </button>
        </div>
      </div>

      {grupos.length > 1 && (
        <div className="mb-3">
          <p className="text-[11px] font-semibold text-zinc-500 mb-1">Grupos</p>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setSeleccion("todos")}
              className={claseChip(seleccion === "todos", "azul")}
            >
              Todos los grupos
            </button>
            {grupos.map((g) => (
              <button
                key={g.etiqueta}
                onClick={() => setSeleccion(g.etiqueta)}
                className={claseChip(seleccion === g.etiqueta, "azul")}
              >
                Solo Grupo {g.etiqueta}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mb-1">
        <p className="text-[11px] font-semibold text-zinc-500 mb-1">Modelo</p>
        <div className="flex flex-wrap gap-2">
          {MODELOS.map((m) => (
            <button
              key={m.id}
              onClick={() => setModeloActivo(m.id)}
              className={claseChip(modeloActivo === m.id, "verde")}
            >
              {m.lado ? "↔️" : "⬇️"} {m.nombre}
            </button>
          ))}
        </div>
      </div>
      <p className="text-[11px] text-zinc-500 mb-4">{textoDisposicion}</p>

      {visibles.length === 0 ? (
        <p className="text-sm text-zinc-500 bg-zinc-50 border border-dashed border-zinc-300 rounded-xl p-4 text-center">
          No hay partidos con ese filtro en esta fecha.
        </p>
      ) : (
        <>
          <div className={"overflow-x-auto " + (lado ? "max-w-3xl" : "max-w-md")}>
            <div
              ref={refImagen}
              className={"rounded-lg w-full overflow-hidden" + (lado ? " min-w-[680px]" : "")}
            >
              {contenidoModelo()}
            </div>
          </div>

          <div className="mt-4">
            <CompartirImagen
              titulo={`Fecha ${jornada}`}
              nombreArchivo={nombreCampeonato + "-fecha-" + jornada + "-" + parteNombre + "-" + modeloActivo}
              textoCompartir={nombreCampeonato + ": " + tituloFecha}
              getElemento={() => refImagen.current}
            />
          </div>
        </>
      )}
    </div>
  );
}