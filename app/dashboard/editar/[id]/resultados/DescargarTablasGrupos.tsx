"use client";

import { useRef, useState } from "react";
import CompartirImagen from "@/components/CompartirImagen";
import { calcularTabla, type Fila, type Partido, type Puntos } from "./TablaPosiciones";

type Equipo = {
  id: string;
  nombre: string;
  grupo: number | null;
  escudo_url?: string | null;
};

type GrupoInfo = { numero: number; etiqueta: string };

type Modelo = "clasica" | "tarjetas" | "estadio" | "minimal" | "dorada";

// Cada modelo tiene su propio diseño y su propia forma de acomodar los grupos
const MODELOS: { id: Modelo; nombre: string; lado: boolean }[] = [
  { id: "clasica", nombre: "Clásica", lado: true },
  { id: "tarjetas", nombre: "Tarjetas", lado: true },
  { id: "estadio", nombre: "Estadio", lado: true },
  { id: "minimal", nombre: "Minimal", lado: false },
  { id: "dorada", nombre: "Dorada", lado: false },
];

// Columnas de datos (sin contar los puntos, que cada modelo destaca a su manera)
type Col = { titulo: string; valor: (f: Fila) => number };

const COL_RESUMIDO: Col[] = [
  { titulo: "PJ", valor: (f) => f.jj },
  { titulo: "DIF", valor: (f) => f.dif },
];

const COL_COMPLETO: Col[] = [
  { titulo: "PJ", valor: (f) => f.jj },
  { titulo: "G", valor: (f) => f.jg },
  { titulo: "E", valor: (f) => f.je },
  { titulo: "P", valor: (f) => f.jp },
  { titulo: "GF", valor: (f) => f.gf },
  { titulo: "GC", valor: (f) => f.gc },
  { titulo: "DIF", valor: (f) => f.dif },
];

type Tam = "xs" | "sm" | "md" | "lg";

const TAMANOS: Record<Tam, string> = {
  xs: "w-5 h-5",
  sm: "w-7 h-7",
  md: "w-9 h-9",
  lg: "w-12 h-12",
};

// El escudo se muestra COMPLETO (object-contain), sin recortar los bordes
function Escudo({
  equipo,
  tam = "sm",
  margen = true,
}: {
  equipo: Equipo | undefined;
  tam?: Tam;
  margen?: boolean;
}) {
  const medida = TAMANOS[tam] + (margen ? (tam === "xs" ? " mr-1" : " mr-2") : "");
  if (equipo?.escudo_url) {
    return (
      <span
        className={
          medida +
          " inline-flex items-center justify-center rounded bg-white border border-zinc-200 overflow-hidden align-middle shrink-0"
        }
      >
        <img
          src={equipo.escudo_url}
          alt={equipo.nombre}
          className="w-full h-full object-contain p-0.5"
        />
      </span>
    );
  }
  return (
    <span
      className={
        medida +
        " rounded bg-zinc-200 border border-zinc-300 text-zinc-500 text-[8px] inline-flex items-center justify-center align-middle shrink-0"
      }
    >
      S/E
    </span>
  );
}

export default function DescargarTablasGrupos({
  equipos,
  partidos,
  puntos,
  grupos,
  nombreCampeonato,
}: {
  equipos: Equipo[];
  partidos: Partido[];
  puntos: Puntos;
  grupos: GrupoInfo[];
  nombreCampeonato: string;
}) {
  const [modeloActivo, setModeloActivo] = useState<Modelo>("clasica");
  const [seleccion, setSeleccion] = useState<"todos" | number>("todos");
  const [completo, setCompleto] = useState(true);
  const refImagen = useRef<HTMLDivElement>(null);

  const modelo = MODELOS.find((m) => m.id === modeloActivo) ?? MODELOS[0];
  const cols = completo ? COL_COMPLETO : COL_RESUMIDO;

  const visibles =
    seleccion === "todos" ? grupos : grupos.filter((g) => g.numero === seleccion);

  // Lado a lado solo se aplica si el modelo lo pide y hay 2 grupos o más en la imagen
  const lado = modelo.lado && visibles.length > 1;
  const variosGrupos = visibles.length > 1;

  const datos = visibles.map((g) => {
    const equiposDelGrupo = equipos.filter((e) => e.grupo === g.numero);
    const partidosDelGrupo = partidos.filter((p) => p.grupo === g.numero);
    return {
      numero: g.numero,
      etiqueta: g.etiqueta,
      equiposDelGrupo,
      filas: calcularTabla(equiposDelGrupo as any, partidosDelGrupo, puntos),
    };
  });

  type DatosGrupo = (typeof datos)[number];

  function buscar(d: DatosGrupo, id: string) {
    return d.equiposDelGrupo.find((e) => e.id === id);
  }

  if (grupos.length === 0) return null;

  const parteNombre =
    seleccion === "todos"
      ? "todos-los-grupos"
      : "grupo-" + (grupos.find((g) => g.numero === seleccion)?.etiqueta ?? seleccion);

  const subtitulo =
    visibles.length === 1 ? "Clasificación - Grupo " + visibles[0].etiqueta : "Clasificación";

  const claseChip = (activo: boolean, color: "azul" | "verde") =>
    "text-xs px-3 py-1.5 rounded-full border font-medium " +
    (activo
      ? color === "azul"
        ? "bg-blue-600 text-white border-blue-600"
        : "bg-emerald-700 text-white border-emerald-700"
      : "bg-white text-zinc-600 border-zinc-300 hover:bg-emerald-50");

  // Texto pequeño de tamaño según cuántas columnas hay y si van lado a lado
  const textoTabla = lado || completo ? "text-[11px]" : "text-xs";
  const anchoColClasica = completo ? "w-6" : "w-8";
  const celdaNum = completo
    ? "w-6 py-2 px-0.5 text-center tabular-nums"
    : "w-8 py-2 px-1 text-center tabular-nums";

  // ---------------- MODELO 1: Clásica (lado a lado) ----------------
  function modeloClasica() {
    return (
      <div className="bg-white text-zinc-900">
        <div className="bg-emerald-700 text-white text-center py-3 px-4">
          <p className="font-bold text-base">{nombreCampeonato}</p>
          <p className="text-[10px] uppercase tracking-wider text-emerald-100 mt-0.5">
            {subtitulo}
          </p>
        </div>

        <div className={lado ? "grid grid-cols-2 gap-px bg-zinc-300" : ""}>
          {datos.map((d) => (
            <div key={d.numero} className="bg-white">
              {variosGrupos && (
                <div className="bg-emerald-100 text-emerald-900 font-bold text-xs uppercase px-3 py-1.5">
                  Grupo {d.etiqueta}
                </div>
              )}
              <table className={"w-full table-fixed tabular-nums " + textoTabla}>
                <thead>
                  <tr className="bg-emerald-50 text-emerald-800 text-[10px] uppercase">
                    <th className="w-7 py-2 px-1 text-left">Pos</th>
                    <th className="py-2 px-1 text-left">Equipo</th>
                    <th className="w-7 py-2 px-0.5 text-center">Pts</th>
                    {cols.map((c) => (
                      <th key={c.titulo} className={anchoColClasica + " py-2 px-0.5 text-center"}>
                        {c.titulo}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {d.filas.map((fila, i) => (
                    <tr key={fila.equipoId} className={i % 2 === 1 ? "bg-zinc-50" : "bg-white"}>
                      <td className="w-7 py-2 px-1">
                        <span className="inline-flex items-center justify-center w-5 h-5 rounded bg-emerald-700 text-white text-[10px] font-bold">
                          {i + 1}
                        </span>
                      </td>
                      <td className="py-2 px-1 font-medium truncate">
                        <Escudo
                          equipo={buscar(d, fila.equipoId)}
                          tam={lado || completo ? "xs" : "sm"}
                        />
                        {fila.nombre}
                      </td>
                      <td className="w-7 py-2 px-0.5 text-center font-bold text-emerald-700 tabular-nums">
                        {fila.pts}
                      </td>
                      {cols.map((c) => (
                        <td key={c.titulo} className={celdaNum}>
                          {c.valor(fila)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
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
          <p className="text-[10px] uppercase tracking-widest text-blue-700 mt-2">{subtitulo}</p>
        </div>

        <div className={lado ? "grid grid-cols-2 gap-4" : "space-y-4"}>
          {datos.map((d) => (
            <div key={d.numero}>
              {variosGrupos && (
                <p className="inline-block bg-blue-600 text-white text-xs font-bold rounded-full px-4 py-1 mb-2">
                  Grupo {d.etiqueta}
                </p>
              )}
              <div className="space-y-1.5">
                {d.filas.map((fila, i) => (
                  <div
                    key={fila.equipoId}
                    className="flex items-center gap-2 bg-white rounded-xl border border-blue-100 px-2 py-1.5"
                  >
                    <span
                      className={
                        "inline-flex items-center justify-center w-6 h-6 rounded-full text-white text-[11px] font-bold shrink-0 " +
                        (i === 0 ? "bg-emerald-600" : "bg-blue-600")
                      }
                    >
                      {i + 1}
                    </span>
                    <Escudo equipo={buscar(d, fila.equipoId)} tam="md" margen={false} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold leading-tight truncate">{fila.nombre}</p>
                      <p className="text-[10px] text-zinc-500 leading-snug tabular-nums">
                        {cols.map((c) => c.titulo + " " + c.valor(fila)).join(" · ")}
                      </p>
                    </div>
                    <span className="bg-blue-800 text-white text-sm font-bold rounded-lg px-2.5 py-1 shrink-0 tabular-nums">
                      {fila.pts}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ---------------- MODELO 3: Estadio (lado a lado) ----------------
  function modeloEstadio() {
    const ancho = completo ? "w-6" : "w-8";
    return (
      <div className="bg-green-800 text-white p-5">
        <div className="text-center border-b-2 border-yellow-300 pb-3 mb-4">
          <p className="text-yellow-300 font-extrabold uppercase tracking-widest text-lg">
            {nombreCampeonato}
          </p>
          <p className="text-[10px] uppercase tracking-widest text-green-200 mt-1">{subtitulo}</p>
        </div>

        <div className={lado ? "grid grid-cols-2 gap-5" : "space-y-5"}>
          {datos.map((d) => (
            <div key={d.numero}>
              {variosGrupos && (
                <p className="inline-block bg-yellow-400 text-green-900 font-extrabold uppercase text-xs px-3 py-1 rounded-sm mb-2">
                  Grupo {d.etiqueta}
                </p>
              )}
              <div className="tabular-nums">
                <div className="flex items-center text-[10px] uppercase text-green-200 border-b border-green-600 pb-1 px-1">
                  <span className="w-5"></span>
                  <span className="flex-1">Equipo</span>
                  {cols.map((c) => (
                    <span key={c.titulo} className={ancho + " text-center"}>
                      {c.titulo}
                    </span>
                  ))}
                  <span className="w-9 text-center text-yellow-300">Pts</span>
                </div>
                {d.filas.map((fila, i) => (
                  <div
                    key={fila.equipoId}
                    className={
                      "flex items-center border-b border-green-600 border-l-4 px-1 py-1.5 " +
                      (i === 0 ? "bg-green-700 border-l-yellow-300" : "border-l-green-800")
                    }
                  >
                    <span className="w-5 text-yellow-300 font-extrabold text-sm">{i + 1}</span>
                    <span className="flex-1 flex items-center min-w-0 text-xs font-semibold truncate">
                      <Escudo equipo={buscar(d, fila.equipoId)} tam="xs" />
                      {fila.nombre}
                    </span>
                    {cols.map((c) => (
                      <span key={c.titulo} className={ancho + " text-center text-[11px]"}>
                        {c.valor(fila)}
                      </span>
                    ))}
                    <span className="w-9 text-center text-yellow-300 font-extrabold text-base">
                      {fila.pts}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ---------------- MODELO 4: Minimal (uno arriba y otro abajo) ----------------
  function modeloMinimal() {
    const anchoColMin = completo ? "w-7" : "w-9";
    return (
      <div className="bg-white text-zinc-900 p-6">
        <div className="border-b-2 border-zinc-900 pb-3 mb-5">
          <p className="text-xl font-bold tracking-tight">{nombreCampeonato}</p>
          <p className="text-[10px] uppercase tracking-widest text-zinc-400 mt-1">{subtitulo}</p>
        </div>

        <div className="space-y-8">
          {datos.map((d) => (
            <div key={d.numero}>
              {variosGrupos && (
                <p className="text-4xl font-black text-zinc-900 leading-none mb-3">
                  Grupo {d.etiqueta}
                </p>
              )}
              <table className={"w-full table-fixed tabular-nums " + (completo ? "text-[11px]" : "text-xs")}>
                <thead>
                  <tr className="text-[10px] uppercase text-zinc-400 border-b border-zinc-300">
                    <th className="text-left py-1 w-6"></th>
                    <th className="text-left py-1">Equipo</th>
                    {cols.map((c) => (
                      <th key={c.titulo} className={anchoColMin + " py-1 px-0.5 text-center"}>
                        {c.titulo}
                      </th>
                    ))}
                    <th className="w-9 py-1 px-0.5 text-center text-zinc-900">Pts</th>
                  </tr>
                </thead>
                <tbody>
                  {d.filas.map((fila, i) => (
                    <tr key={fila.equipoId} className="border-b border-zinc-200">
                      <td className="w-6 py-2 text-zinc-400">{i + 1}</td>
                      <td className="py-2 font-medium truncate">
                        <Escudo equipo={buscar(d, fila.equipoId)} tam={completo ? "xs" : "sm"} />
                        {fila.nombre}
                      </td>
                      {cols.map((c) => (
                        <td key={c.titulo} className={anchoColMin + " py-2 px-0.5 text-center text-zinc-600"}>
                          {c.valor(fila)}
                        </td>
                      ))}
                      <td className="w-9 py-2 px-0.5 text-center font-black text-zinc-900">
                        {fila.pts}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ---------------- MODELO 5: Dorada (uno arriba y otro abajo) ----------------
  function modeloDorada() {
    const ancho = completo ? "w-7" : "w-9";
    return (
      <div className="bg-yellow-50 text-zinc-900 p-5">
        <div className="text-center border-y-2 border-yellow-500 py-3 mb-5">
          <p className="text-yellow-800 font-bold uppercase tracking-widest text-base">
            {nombreCampeonato}
          </p>
          <p className="text-[10px] uppercase tracking-widest text-yellow-700 mt-1">{subtitulo}</p>
        </div>

        <div className="space-y-6">
          {datos.map((d) => {
            const lider = d.filas[0];
            const resto = d.filas.slice(1);
            return (
              <div key={d.numero}>
                {variosGrupos && (
                  <p className="bg-yellow-500 text-white text-center font-bold uppercase tracking-widest text-xs py-1.5 mb-3">
                    Grupo {d.etiqueta}
                  </p>
                )}

                {lider && (
                  <div className="flex items-center bg-yellow-200 border-2 border-yellow-500 rounded-lg px-3 py-3 mb-2">
                    <span className="text-3xl font-black text-yellow-700 w-10">1°</span>
                    <Escudo equipo={buscar(d, lider.equipoId)} tam="lg" />
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-sm leading-tight truncate">{lider.nombre}</p>
                      <p className="text-[10px] uppercase tracking-wider text-yellow-800 leading-snug tabular-nums">
                        Líder · {cols.map((c) => c.titulo + " " + c.valor(lider)).join(" · ")}
                      </p>
                    </div>
                    <div className="text-center shrink-0 ml-2 tabular-nums">
                      <p className="text-2xl font-black text-yellow-800 leading-none">{lider.pts}</p>
                      <p className="text-[9px] uppercase text-yellow-700">pts</p>
                    </div>
                  </div>
                )}

                {resto.length > 0 && (
                  <div className="flex items-center text-[10px] uppercase text-yellow-700 px-2 pb-1 tabular-nums">
                    <span className="w-8"></span>
                    <span className="flex-1">Equipo</span>
                    {cols.map((c) => (
                      <span key={c.titulo} className={ancho + " text-center"}>
                        {c.titulo}
                      </span>
                    ))}
                    <span className="w-9 text-center">Pts</span>
                  </div>
                )}

                {resto.map((fila, i) => (
                  <div
                    key={fila.equipoId}
                    className="flex items-center border-b border-yellow-200 px-2 py-1.5 text-xs tabular-nums"
                  >
                    <span className="w-8 font-bold text-yellow-700">{i + 2}°</span>
                    <span className="flex-1 flex items-center min-w-0 font-medium truncate">
                      <Escudo equipo={buscar(d, fila.equipoId)} tam="sm" />
                      {fila.nombre}
                    </span>
                    {cols.map((c) => (
                      <span key={c.titulo} className={ancho + " text-center text-zinc-600"}>
                        {c.valor(fila)}
                      </span>
                    ))}
                    <span className="w-9 text-center font-bold text-yellow-800">{fila.pts}</span>
                  </div>
                ))}
              </div>
            );
          })}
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

  const anchoVista = lado ? (completo ? "max-w-4xl" : "max-w-3xl") : completo ? "max-w-xl" : "max-w-lg";
  const anchoMinimo = lado ? (completo ? " min-w-[820px]" : " min-w-[680px]") : "";

  return (
    <div className="border border-emerald-100 rounded-xl p-4 mt-8 bg-white">
      <p className="text-sm font-semibold text-emerald-900">Compartir tabla de posiciones</p>
      <p className="text-xs text-gray-500 mb-3">
        Cada modelo tiene su propio diseño. Elige qué grupos van en la imagen, qué datos y el
        modelo, y luego compártela directo a WhatsApp o cópiala.
      </p>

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
                key={g.numero}
                onClick={() => setSeleccion(g.numero)}
                className={claseChip(seleccion === g.numero, "azul")}
              >
                Solo Grupo {g.etiqueta}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mb-3">
        <p className="text-[11px] font-semibold text-zinc-500 mb-1">Datos</p>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setCompleto(true)} className={claseChip(completo, "azul")}>
            Completo (PJ, G, E, P, GF, GC, DIF)
          </button>
          <button onClick={() => setCompleto(false)} className={claseChip(!completo, "azul")}>
            Resumido (PJ, DIF)
          </button>
        </div>
      </div>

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

      <div className={"overflow-x-auto " + anchoVista}>
        <div ref={refImagen} className={"rounded-lg w-full overflow-hidden" + anchoMinimo}>
          {contenidoModelo()}
        </div>
      </div>

      <div className="mt-4">
        <CompartirImagen
          titulo="Tabla de posiciones"
          nombreArchivo={nombreCampeonato + "-" + parteNombre + "-" + modeloActivo}
          textoCompartir={nombreCampeonato + ": tabla de posiciones"}
          getElemento={() => refImagen.current}
        />
      </div>
    </div>
  );
}
