"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import SorteoAnimado from "../sorteo/SorteoAnimado";
import {
  guardarGrupos,
  sortearGrupos,
  generarPartidosGrupos,
  guardarEstiloGrupos,
} from "./gruposActions";
import { etiquetaGrupo, type EstiloGrupos } from "@/lib/grupos";

type EquipoGrupo = { id: string; nombre: string; grupo: number | null };
type EquipoAsignado = { id: string; nombre: string; grupo: number };

function mapearAsignaciones(equipos: EquipoGrupo[]) {
  const resultado: Record<string, number | null> = {};
  equipos.forEach((e) => {
    resultado[e.id] = e.grupo ?? null;
  });
  return resultado;
}

export default function GruposPanel({
  campeonatoId,
  equipos,
  hayPartidos,
  estiloGrupos,
  lema,
}: {
  campeonatoId: string;
  equipos: EquipoGrupo[];
  hayPartidos: boolean;
  estiloGrupos: EstiloGrupos;
  lema?: string | null;
}) {
  const router = useRouter();

  const sugerido = equipos.length <= 10 ? 1 : equipos.length <= 28 ? 2 : 4;
  const maxGuardado = Math.max(0, ...equipos.map((e) => e.grupo ?? 0));

  const [numeroGrupos, setNumeroGrupos] = useState(maxGuardado > 0 ? maxGuardado : sugerido);
  const [asignaciones, setAsignaciones] = useState<Record<string, number | null>>(() =>
    mapearAsignaciones(equipos)
  );
  const [estilo, setEstilo] = useState<EstiloGrupos>(estiloGrupos);
  const [formato, setFormato] = useState("unico");
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [animacion, setAnimacion] = useState<{
    equipos: EquipoAsignado[];
    numeroGrupos: number;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  // Candado: con partidos ya generados, el sorteo queda escondido hasta escribir REINICIAR
  const [mostrarCandado, setMostrarCandado] = useState(false);
  const [palabra, setPalabra] = useState("");
  const [desbloqueado, setDesbloqueado] = useState(false);

  // Cuando la página se actualiza desde el servidor, se vuelve a sincronizar con lo guardado
  useEffect(() => {
    setAsignaciones(mapearAsignaciones(equipos));
  }, [equipos]);

  useEffect(() => {
    setEstilo(estiloGrupos);
  }, [estiloGrupos]);

  // Si se borran los partidos, el candado vuelve a su estado normal
  useEffect(() => {
    if (!hayPartidos) {
      setDesbloqueado(false);
      setMostrarCandado(false);
      setPalabra("");
    }
  }, [hayPartidos]);

  function nombreGrupo(numero: number): string {
    return `Grupo ${etiquetaGrupo(numero, estilo)}`;
  }

  // Si se reduce la cantidad de grupos, los equipos que quedaban en un grupo inexistente pasan a "Sin grupo"
  function grupoDe(equipoId: string): number | null {
    const g = asignaciones[equipoId] ?? null;
    return g !== null && g <= numeroGrupos ? g : null;
  }

  const hayCambios = equipos.some((e) => (e.grupo ?? null) !== grupoDe(e.id));
  const nadaGuardado = equipos.every((e) => e.grupo === null);
  const equiposOrdenados = [...equipos].sort((a, b) => a.nombre.localeCompare(b.nombre));
  const listaGrupos = Array.from({ length: numeroGrupos }, (_, i) => i + 1);

  // Cupos: los equipos se reparten entre los grupos y los primeros grupos reciben el equipo extra.
  // Ejemplos: 24 equipos en 2 grupos = 12 y 12; 26 equipos en 2 grupos = 13 y 13; 25 equipos en 2 grupos = 13 y 12.
  const cupoBase = Math.floor(equipos.length / numeroGrupos);
  const cupoExtra = equipos.length % numeroGrupos;

  function cupoDe(grupo: number): number {
    return grupo <= cupoExtra ? cupoBase + 1 : cupoBase;
  }

  function ocupadosEn(grupo: number): number {
    return equipos.filter((e) => grupoDe(e.id) === grupo).length;
  }

  // Lo que está guardado en la base de datos (lo que usa "Generar partidos")
  function guardadosEn(grupo: number): number {
    return equipos.filter((e) => e.grupo === grupo).length;
  }

  const sinGrupoAhora = equipos.filter((e) => grupoDe(e.id) === null).length;
  const sinGrupoGuardado = equipos.filter((e) => e.grupo === null).length;
  const cuposCompletos = listaGrupos.every((g) => ocupadosEn(g) === cupoDe(g));
  const resumenCupos = listaGrupos.map((g) => `${nombreGrupo(g)}: ${cupoDe(g)}`).join(" · ");

  function claseChip(grupo: number): string {
    const ocupados = ocupadosEn(grupo);
    const cupo = cupoDe(grupo);
    if (ocupados === cupo) return "bg-green-100 text-green-700";
    if (ocupados > cupo) return "bg-red-100 text-red-700";
    return "bg-zinc-100 text-gray-500";
  }

  function cambiarEstilo(nuevo: EstiloGrupos) {
    if (nuevo === estilo) return;
    setError(null);
    setMensaje(null);
    setEstilo(nuevo);

    startTransition(async () => {
      const resultado = await guardarEstiloGrupos(campeonatoId, nuevo);
      if (resultado?.error) {
        setError(resultado.error);
        setEstilo(estiloGrupos);
      } else {
        setMensaje("Nombre de los grupos guardado.");
      }
    });
  }

  function guardar() {
    setError(null);
    setMensaje(null);

    if (
      hayPartidos &&
      hayCambios &&
      !window.confirm(
        "Ya hay partidos de grupos generados. Cambiar los grupos los borrará y tendrás que volver a generarlos. ¿Continuar?"
      )
    ) {
      return;
    }

    startTransition(async () => {
      const payload = equipos.map((e) => ({ equipoId: e.id, grupo: grupoDe(e.id) }));
      const resultado = await guardarGrupos(campeonatoId, payload);
      if (resultado?.error) {
        setError(resultado.error);
      } else {
        setMensaje(resultado?.cambios ? "Grupos guardados." : "No hay cambios para guardar.");
      }
    });
  }

  function sortear() {
    setError(null);
    setMensaje(null);

    if (equipos.length < 2) {
      setError("Necesitas al menos 2 equipos para sortear.");
      return;
    }

    if (
      hayPartidos &&
      !window.confirm(
        "Ya hay partidos de grupos generados. El sorteo cambiará los grupos y los borrará. ¿Continuar?"
      )
    ) {
      return;
    }

    startTransition(async () => {
      const resultado = await sortearGrupos(campeonatoId, numeroGrupos);
      if (resultado?.error) {
        setError(resultado.error);
      } else if (resultado?.equiposAnimacion) {
        setAnimacion({
          equipos: resultado.equiposAnimacion,
          numeroGrupos: resultado.numeroGrupos ?? numeroGrupos,
        });
      }
    });
  }

  function generar() {
    setError(null);
    setMensaje(null);

    // Avisar si algún grupo no coincide con su cupo o si hay equipos sin grupo
    const problemas = listaGrupos
      .filter((g) => guardadosEn(g) !== cupoDe(g))
      .map((g) => `${nombreGrupo(g)}: ${guardadosEn(g)} de ${cupoDe(g)}`);

    if (sinGrupoGuardado > 0) {
      problemas.push(`${sinGrupoGuardado} equipo(s) sin grupo`);
    }

    if (
      problemas.length > 0 &&
      !window.confirm(
        `Los grupos no coinciden con sus cupos (${problemas.join("; ")}). ¿Generar los partidos de todos modos?`
      )
    ) {
      return;
    }

    if (
      hayPartidos &&
      !window.confirm(
        "Ya hay partidos generados. Se borrarán los partidos de la fase de grupos y se crearán de nuevo. ¿Continuar?"
      )
    ) {
      return;
    }

    startTransition(async () => {
      const resultado = await generarPartidosGrupos(campeonatoId, formato);
      if (resultado?.error) {
        setError(resultado.error);
      } else {
        const aviso = resultado?.sinGrupo
          ? ` ${resultado.sinGrupo} equipo(s) sin grupo no se incluyeron.`
          : "";
        setMensaje(`Partidos generados: ${resultado?.totalPartidos ?? 0}.${aviso}`);
      }
    });
  }

  function terminarAnimacion() {
    setAnimacion(null);
    router.refresh();
  }

  // Fila de un equipo con su selector para moverlo de grupo
  function filaEquipo(e: EquipoGrupo) {
    return (
      <div
        key={e.id}
        className="flex items-center justify-between gap-2 border rounded px-3 py-2 bg-white"
      >
        <span className="text-sm font-medium truncate">{e.nombre}</span>
        <select
          value={grupoDe(e.id) ?? ""}
          onChange={(ev) => {
            const valor = ev.target.value;
            setAsignaciones((prev) => ({
              ...prev,
              [e.id]: valor === "" ? null : parseInt(valor, 10),
            }));
          }}
          className="border rounded px-2 py-1 text-sm"
        >
          <option value="">Sin grupo</option>
          {listaGrupos.map((g) => (
            <option key={g} value={g}>
              {nombreGrupo(g)} ({ocupadosEn(g)}/{cupoDe(g)})
            </option>
          ))}
        </select>
      </div>
    );
  }

  // ---------- Vista minimizada: ya hay partidos y el candado sigue cerrado ----------
  if (hayPartidos && !desbloqueado) {
    const gruposGuardados = Array.from(
      new Set(equipos.map((e) => e.grupo).filter((g): g is number => g !== null))
    ).sort((a, b) => a - b);

    return (
      <div className="mb-6 space-y-2">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
          <p className="font-bold text-emerald-800">✅ Grupos y partidos listos</p>
          {lema && lema.trim() !== "" && (
            <p className="text-sm italic text-emerald-700 mt-1">
              &ldquo;{lema.trim()}&rdquo;
            </p>
          )}
          <div className="flex flex-wrap gap-2 mt-3">
            {gruposGuardados.map((g) => (
              <span
                key={g}
                className="text-xs font-semibold bg-white text-emerald-800 border border-emerald-200 rounded-full px-3 py-1"
              >
                {nombreGrupo(g)}: {guardadosEn(g)} equipos
              </span>
            ))}
          </div>
        </div>

        {!mostrarCandado ? (
          <button
            type="button"
            onClick={() => setMostrarCandado(true)}
            className="text-xs text-zinc-400 hover:text-zinc-600 underline"
          >
            Reiniciar sorteo y grupos
          </button>
        ) : (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 space-y-2">
            <p className="text-sm text-red-700">
              Esto permite volver a sortear y generar los partidos de grupos, y puede borrar
              resultados ya puestos. Si estás seguro, escribe <strong>REINICIAR</strong>.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={palabra}
                onChange={(ev) => setPalabra(ev.target.value)}
                placeholder="REINICIAR"
                className="border border-red-300 rounded px-3 py-1.5 text-sm bg-white"
              />
              <button
                type="button"
                disabled={palabra.trim().toUpperCase() !== "REINICIAR"}
                onClick={() => setDesbloqueado(true)}
                className="bg-red-600 text-white text-sm px-4 py-1.5 rounded disabled:opacity-40"
              >
                Mostrar el sorteo
              </button>
              <button
                type="button"
                onClick={() => {
                  setMostrarCandado(false);
                  setPalabra("");
                }}
                className="text-sm text-zinc-600 underline"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ---------- Vista completa: sin partidos, o con el candado abierto ----------
  return (
    <>
      <div className="space-y-4 mb-6">
        {hayPartidos && desbloqueado && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-red-700">
              Modo reinicio abierto: cualquier cambio aquí puede borrar los partidos de grupos.
            </p>
            <button
              type="button"
              onClick={() => {
                setDesbloqueado(false);
                setMostrarCandado(false);
                setPalabra("");
              }}
              className="text-sm font-semibold text-red-700 underline"
            >
              Volver a esconderlo
            </button>
          </div>
        )}

        <div className="border rounded-lg p-4 space-y-3">
          <div>
            <h3 className="font-semibold text-lg">1. Grupos</h3>
            <p className="text-sm text-gray-500">
              Asigna cada equipo a su grupo según tu sorteo, o deja que la app lo sortee al azar.
            </p>
          </div>

          {equipos.length === 0 ? (
            <p className="text-sm text-gray-500">
              Primero registra equipos en la pestaña &quot;Equipos y jugadores&quot;.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                <div className="flex items-center gap-2">
                  <label className="text-sm font-medium">Cantidad de grupos</label>
                  <input
                    type="number"
                    min={1}
                    max={equipos.length}
                    value={numeroGrupos}
                    onChange={(ev) => {
                      const n = parseInt(ev.target.value, 10);
                      if (!isNaN(n)) {
                        setNumeroGrupos(Math.min(Math.max(n, 1), equipos.length));
                      }
                    }}
                    className="w-20 border rounded px-2 py-1 text-sm"
                  />
                  <span className="text-xs text-gray-400">Sugerencia: {sugerido}</span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">Nombrar grupos con</span>
                  <div className="inline-flex rounded border overflow-hidden text-sm">
                    <button
                      type="button"
                      onClick={() => cambiarEstilo("letras")}
                      disabled={isPending}
                      className={`px-3 py-1 ${
                        estilo === "letras" ? "bg-black text-white" : "bg-white hover:bg-zinc-50"
                      }`}
                    >
                      Letras (A, B)
                    </button>
                    <button
                      type="button"
                      onClick={() => cambiarEstilo("numeros")}
                      disabled={isPending}
                      className={`px-3 py-1 border-l ${
                        estilo === "numeros" ? "bg-black text-white" : "bg-white hover:bg-zinc-50"
                      }`}
                    >
                      Números (1, 2)
                    </button>
                  </div>
                </div>
              </div>

              <p className="text-xs text-gray-500">
                Cupos con {equipos.length} equipos en {numeroGrupos} grupo(s): {resumenCupos}.
              </p>

              {/* Equipos que todavía no tienen grupo */}
              {sinGrupoAhora > 0 && (
                <div className="border rounded-lg p-3 bg-zinc-50 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">Sin grupo</span>
                    <span className="text-xs bg-zinc-200 text-gray-600 rounded-full px-2.5 py-1">
                      {sinGrupoAhora}
                    </span>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {equiposOrdenados.filter((e) => grupoDe(e.id) === null).map(filaEquipo)}
                  </div>
                </div>
              )}

              {/* Un grupo por columna: A a la izquierda, B a la derecha */}
              <div className="grid sm:grid-cols-2 gap-3">
                {listaGrupos.map((g) => (
                  <div key={g} className="border rounded-lg p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold">{nombreGrupo(g)}</span>
                      <span className={`text-xs rounded-full px-2.5 py-1 ${claseChip(g)}`}>
                        {ocupadosEn(g)}/{cupoDe(g)}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {equiposOrdenados.filter((e) => grupoDe(e.id) === g).map(filaEquipo)}
                      {ocupadosEn(g) === 0 && (
                        <p className="text-xs text-gray-400">Todavía no hay equipos en este grupo.</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {!cuposCompletos && (
                <p className="text-xs text-amber-600">
                  Hay grupos que todavía no coinciden con su cupo (verde = completo, rojo = se pasa
                  del cupo).
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  onClick={guardar}
                  disabled={isPending || !hayCambios}
                  className="bg-blue-600 text-white text-sm px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
                >
                  {isPending ? "Guardando..." : "Guardar grupos"}
                </button>
                <button
                  onClick={sortear}
                  disabled={isPending}
                  className="border border-zinc-300 text-sm px-4 py-2 rounded hover:bg-zinc-50 disabled:opacity-50"
                >
                  🎲 Sorteo al azar (con animación)
                </button>
                {hayCambios && (
                  <span className="text-xs text-amber-600">Hay cambios sin guardar</span>
                )}
              </div>
            </>
          )}
        </div>

        <div className="border rounded-lg p-4 space-y-3">
          <div>
            <h3 className="font-semibold text-lg">2. Generar partidos</h3>
            <p className="text-sm text-gray-500">
              Crea las jornadas de cada grupo con los equipos ya asignados.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Formato de partidos</label>
            <select
              value={formato}
              onChange={(ev) => setFormato(ev.target.value)}
              className="w-full border rounded px-3 py-2 text-sm"
            >
              <option value="unico">Solo ida (todos contra todos, una vez)</option>
              <option value="ida_vuelta">Ida y vuelta (todos contra todos, dos veces)</option>
            </select>
          </div>

          <button
            onClick={generar}
            disabled={isPending || hayCambios || nadaGuardado}
            className="bg-black text-white text-sm px-4 py-2 rounded hover:bg-zinc-800 disabled:opacity-50"
          >
            {isPending ? "Generando..." : "⚽ Generar partidos"}
          </button>

          {nadaGuardado && equipos.length > 0 && (
            <p className="text-xs text-gray-400">Primero guarda los grupos para poder generar partidos.</p>
          )}
          {hayCambios && !nadaGuardado && (
            <p className="text-xs text-amber-600">Guarda los cambios de grupos antes de generar partidos.</p>
          )}
          <p className="text-xs text-gray-400">
            Repetir esto borra y vuelve a crear los partidos de la fase de grupos (no afecta la fase
            eliminatoria).
          </p>
        </div>

        {error && <p className="text-red-600 text-sm">{error}</p>}
        {mensaje && <p className="text-green-600 text-sm">{mensaje}</p>}
      </div>

      {animacion && (
        <SorteoAnimado
          equipos={animacion.equipos}
          numeroGrupos={animacion.numeroGrupos}
          onTerminado={terminarAnimacion}
        />
      )}
    </>
  );
}
