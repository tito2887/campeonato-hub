"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { calcularTabla } from "../../dashboard/editar/[id]/resultados/TablaPosiciones";

export type EquipoPublico = {
  id: string;
  nombre: string;
  grupo: number | null;
  escudo: string | null;
};

export type PartidoPublico = {
  id: string;
  fase: string;
  grupo: number | null;
  jornada: number | null;
  llave: string | null;
  fecha: string | null;
  hora: string | null;
  jugado: boolean;
  golLocal: number | null;
  golVisitante: number | null;
  localId: string;
  visitanteId: string;
  penalesGanadorId: string | null;
};

type Pestana = "tabla" | "resultados" | "proximos" | "eliminatoria" | "equipos";

const PESTANAS: { id: Pestana; texto: string }[] = [
  { id: "tabla", texto: "Tabla" },
  { id: "resultados", texto: "Resultados" },
  { id: "proximos", texto: "Próximos" },
  { id: "eliminatoria", texto: "Eliminatoria" },
  { id: "equipos", texto: "Equipos" },
];

const SEGUNDOS_ACTUALIZACION = 60;

// ---------- utilidades ----------

function formatoDia(fecha: string | null): string | null {
  if (!fecha) return null;
  const d = new Date(`${fecha}T00:00:00`);
  if (isNaN(d.getTime())) return fecha;
  return d.toLocaleDateString("es", { weekday: "short", day: "numeric", month: "short" });
}

function formatoHora(hora: string | null): string | null {
  return hora ? hora.slice(0, 5) : null;
}

function claveFase(fase: string): string {
  return fase
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

const ORDEN_FASES = ["32avos", "16avos", "octavos", "cuartos", "semifinal", "tercer", "final"];

function ordenFase(fase: string): number {
  const clave = claveFase(fase);
  const indice = ORDEN_FASES.findIndex((f) => clave.includes(f));
  return indice === -1 ? 50 : indice;
}

function tituloFase(fase: string): string {
  const texto = fase.replace(/_/g, " ").trim();
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function compararPorDiaYHora(a: PartidoPublico, b: PartidoPublico): number {
  if (a.fecha !== b.fecha) {
    if (!a.fecha) return 1;
    if (!b.fecha) return -1;
    return a.fecha.localeCompare(b.fecha);
  }
  if (!a.hora && !b.hora) return 0;
  if (!a.hora) return 1;
  if (!b.hora) return -1;
  return a.hora.localeCompare(b.hora);
}

// ---------- piezas pequeñas ----------

function Escudo({ equipo, tam = 28 }: { equipo?: EquipoPublico; tam?: number }) {
  const estilo = { width: tam, height: tam };
  if (equipo?.escudo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={equipo.escudo}
        alt=""
        style={estilo}
        className="rounded-full object-cover shrink-0 bg-zinc-100"
      />
    );
  }
  return (
    <span
      style={estilo}
      className="rounded-full bg-zinc-200 text-zinc-500 text-[10px] font-semibold flex items-center justify-center shrink-0"
    >
      {(equipo?.nombre ?? "?").slice(0, 2).toUpperCase()}
    </span>
  );
}

function Vacio({ texto }: { texto: string }) {
  return (
    <div className="bg-white border border-dashed border-zinc-300 rounded-xl p-8 text-center text-sm text-zinc-500">
      {texto}
    </div>
  );
}

function TarjetaPartido({
  partido,
  mapa,
  mostrarGrupo,
}: {
  partido: PartidoPublico;
  mapa: Map<string, EquipoPublico>;
  mostrarGrupo: boolean;
}) {
  const local = mapa.get(partido.localId);
  const visitante = mapa.get(partido.visitanteId);

  let ganadorId: string | null = null;
  if (partido.jugado && partido.golLocal !== null && partido.golVisitante !== null) {
    if (partido.golLocal > partido.golVisitante) ganadorId = partido.localId;
    else if (partido.golVisitante > partido.golLocal) ganadorId = partido.visitanteId;
    else ganadorId = partido.penalesGanadorId;
  }
  const definioPorPenales =
    partido.jugado &&
    partido.golLocal !== null &&
    partido.golLocal === partido.golVisitante &&
    partido.penalesGanadorId !== null;

  const dia = formatoDia(partido.fecha);
  const hora = formatoHora(partido.hora);

  return (
    <div className="bg-white border border-zinc-200 rounded-xl px-3 py-3">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <div
          className={`flex items-center justify-end gap-2 text-sm text-right ${
            ganadorId === partido.localId ? "font-bold" : ""
          }`}
        >
          <span className="truncate">{local?.nombre ?? "Por definir"}</span>
          <Escudo equipo={local} />
        </div>

        <div className="min-w-[64px] text-center">
          {partido.jugado ? (
            <span className="inline-block bg-zinc-900 text-white text-base font-bold rounded-lg px-3 py-1 tabular-nums">
              {partido.golLocal ?? 0} - {partido.golVisitante ?? 0}
            </span>
          ) : (
            <span className="inline-block text-xs text-zinc-500 font-medium">vs</span>
          )}
        </div>

        <div
          className={`flex items-center gap-2 text-sm ${
            ganadorId === partido.visitanteId ? "font-bold" : ""
          }`}
        >
          <Escudo equipo={visitante} />
          <span className="truncate">{visitante?.nombre ?? "Por definir"}</span>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-zinc-500">
        {mostrarGrupo && partido.grupo !== null && <span>Grupo {partido.grupo}</span>}
        {partido.llave && <span>{partido.llave}</span>}
        {!partido.jugado && (
          <span className="capitalize">
            {dia ? `${dia}${hora ? ` · ${hora}` : ""}` : "Día y hora por definir"}
          </span>
        )}
        {partido.jugado && dia && <span className="capitalize">{dia}</span>}
        {definioPorPenales && ganadorId && (
          <span>Definió por penales: {mapa.get(ganadorId)?.nombre}</span>
        )}
      </div>
    </div>
  );
}

function TablaDelGrupo({
  titulo,
  filas,
  mapa,
}: {
  titulo: string;
  filas: ReturnType<typeof calcularTabla>;
  mapa: Map<string, EquipoPublico>;
}) {
  return (
    <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
      <div className="px-4 py-2 bg-zinc-50 border-b border-zinc-200 text-sm font-semibold">
        {titulo}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-zinc-500 border-b border-zinc-100">
              <th className="py-2 pl-3 pr-1 text-left w-8">#</th>
              <th className="py-2 text-left">Equipo</th>
              <th className="py-2 px-1 text-center">PJ</th>
              <th className="py-2 px-1 text-center">G</th>
              <th className="py-2 px-1 text-center">E</th>
              <th className="py-2 px-1 text-center">P</th>
              <th className="py-2 px-1 text-center hidden sm:table-cell">GF</th>
              <th className="py-2 px-1 text-center hidden sm:table-cell">GC</th>
              <th className="py-2 px-1 text-center">DIF</th>
              <th className="py-2 pl-1 pr-3 text-center font-bold text-zinc-800">Pts</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((fila, indice) => (
              <tr
                key={fila.equipoId}
                className={`border-b border-zinc-100 last:border-0 ${
                  indice === 0 ? "bg-green-50" : ""
                }`}
              >
                <td className="py-2 pl-3 pr-1 text-zinc-500 tabular-nums">{indice + 1}</td>
                <td className="py-2">
                  <div className="flex items-center gap-2">
                    <Escudo equipo={mapa.get(fila.equipoId)} tam={24} />
                    <span className="font-medium truncate max-w-[140px] sm:max-w-none">
                      {fila.nombre}
                    </span>
                  </div>
                </td>
                <td className="py-2 px-1 text-center tabular-nums">{fila.jj}</td>
                <td className="py-2 px-1 text-center tabular-nums">{fila.jg}</td>
                <td className="py-2 px-1 text-center tabular-nums">{fila.je}</td>
                <td className="py-2 px-1 text-center tabular-nums">{fila.jp}</td>
                <td className="py-2 px-1 text-center tabular-nums hidden sm:table-cell">{fila.gf}</td>
                <td className="py-2 px-1 text-center tabular-nums hidden sm:table-cell">{fila.gc}</td>
                <td className="py-2 px-1 text-center tabular-nums">{fila.dif}</td>
                <td className="py-2 pl-1 pr-3 text-center font-bold tabular-nums">{fila.pts}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------- vista principal ----------

export default function VistaPublica({
  campeonato,
  puntos,
  equipos,
  partidos,
}: {
  campeonato: { nombre: string; descripcion: string | null; socio: string | null };
  puntos: { puntos_victoria: number; puntos_empate: number; puntos_derrota: number };
  equipos: EquipoPublico[];
  partidos: PartidoPublico[];
}) {
  const router = useRouter();
  const [pestana, setPestana] = useState<Pestana>("tabla");
  const [grupoFiltro, setGrupoFiltro] = useState<number | null>(null);
  const [equipoFiltro, setEquipoFiltro] = useState<string>("");
  const [verTodosProximos, setVerTodosProximos] = useState(false);
  const [copiado, setCopiado] = useState(false);

  // Se actualiza solo: vuelve a pedir los datos al servidor cada minuto si la pestaña está abierta
  useEffect(() => {
    const intervalo = setInterval(() => {
      if (document.visibilityState === "visible") {
        router.refresh();
      }
    }, SEGUNDOS_ACTUALIZACION * 1000);
    return () => clearInterval(intervalo);
  }, [router]);

  const mapa = useMemo(() => new Map(equipos.map((e) => [e.id, e])), [equipos]);

  const gruposNumeros = useMemo(
    () =>
      Array.from(
        new Set(equipos.map((e) => e.grupo).filter((g): g is number => g !== null))
      ).sort((a, b) => a - b),
    [equipos]
  );

  const partidosGrupos = useMemo(() => partidos.filter((p) => p.fase === "grupos"), [partidos]);
  const partidosEliminatoria = useMemo(() => partidos.filter((p) => p.fase !== "grupos"), [partidos]);

  const jugados = partidos.filter((p) => p.jugado).length;
  const equiposOrdenados = useMemo(
    () => [...equipos].sort((a, b) => a.nombre.localeCompare(b.nombre)),
    [equipos]
  );

  function filtrar(lista: PartidoPublico[]): PartidoPublico[] {
    return lista.filter((p) => {
      if (grupoFiltro !== null && p.grupo !== grupoFiltro) return false;
      if (equipoFiltro && p.localId !== equipoFiltro && p.visitanteId !== equipoFiltro) return false;
      return true;
    });
  }

  function agruparPorJornada(lista: PartidoPublico[], descendente: boolean) {
    const mapaJornadas = new Map<number, PartidoPublico[]>();
    for (const p of lista) {
      const j = p.jornada ?? 0;
      mapaJornadas.set(j, [...(mapaJornadas.get(j) ?? []), p]);
    }
    const numeros = Array.from(mapaJornadas.keys()).sort((a, b) => (descendente ? b - a : a - b));
    return numeros.map((j) => ({
      jornada: j,
      partidos: (mapaJornadas.get(j) ?? []).sort(compararPorDiaYHora),
    }));
  }

  async function copiarEnlace() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      window.prompt("Copia este enlace:", window.location.href);
    }
  }

  function compartirWhatsApp() {
    const texto = `${campeonato.nombre}: sigue la tabla y los partidos aquí ${window.location.href}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, "_blank", "noopener");
  }

  const mostrarFiltroGrupo =
    gruposNumeros.length > 1 && (pestana === "tabla" || pestana === "resultados" || pestana === "proximos");
  const mostrarFiltroEquipo = pestana === "resultados" || pestana === "proximos";

  // Contenido de cada pestaña
  const resultados = agruparPorJornada(
    filtrar(partidosGrupos.filter((p) => p.jugado)),
    true
  );
  const proximos = agruparPorJornada(
    filtrar(partidosGrupos.filter((p) => !p.jugado)),
    false
  );
  const proximosVisibles = verTodosProximos ? proximos : proximos.slice(0, 2);

  const fasesEliminatoria = Array.from(new Set(partidosEliminatoria.map((p) => p.fase))).sort(
    (a, b) => ordenFase(a) - ordenFase(b)
  );

  const gruposVisibles = grupoFiltro === null ? gruposNumeros : [grupoFiltro];

  return (
    <main className="min-h-screen bg-zinc-50 pb-16">
      {/* Encabezado */}
      <header className="bg-gradient-to-br from-zinc-900 to-zinc-700 text-white">
        <div className="max-w-3xl mx-auto px-4 pt-8 pb-6">
          <h1 className="text-2xl sm:text-3xl font-bold leading-tight">{campeonato.nombre}</h1>
          {campeonato.descripcion && (
            <p className="text-sm text-zinc-300 mt-1">{campeonato.descripcion}</p>
          )}
          <div className="flex flex-wrap gap-2 mt-4 text-xs">
            <span className="bg-white/10 rounded-full px-3 py-1">{equipos.length} equipos</span>
            <span className="bg-white/10 rounded-full px-3 py-1">
              {jugados} de {partidos.length} partidos jugados
            </span>
            <span className="bg-white/10 rounded-full px-3 py-1">Se actualiza solo</span>
          </div>
          <div className="flex flex-wrap gap-2 mt-4">
            <button
              onClick={copiarEnlace}
              className="bg-white text-zinc-900 text-sm font-medium rounded-full px-4 py-2 hover:bg-zinc-100"
            >
              {copiado ? "¡Enlace copiado!" : "Copiar enlace"}
            </button>
            <button
              onClick={compartirWhatsApp}
              className="bg-green-500 text-white text-sm font-medium rounded-full px-4 py-2 hover:bg-green-600"
            >
              Compartir por WhatsApp
            </button>
          </div>
        </div>
      </header>

      {/* Pestañas */}
      <nav className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-zinc-200">
        <div className="max-w-3xl mx-auto px-2 flex gap-1 overflow-x-auto">
          {PESTANAS.map((p) => (
            <button
              key={p.id}
              onClick={() => setPestana(p.id)}
              className={`whitespace-nowrap px-4 py-3 text-sm font-medium border-b-2 ${
                pestana === p.id
                  ? "border-zinc-900 text-zinc-900"
                  : "border-transparent text-zinc-500 hover:text-zinc-800"
              }`}
            >
              {p.texto}
            </button>
          ))}
        </div>
      </nav>

      <div className="max-w-3xl mx-auto px-4 pt-4 space-y-4">
        {/* Filtros */}
        {(mostrarFiltroGrupo || mostrarFiltroEquipo) && (
          <div className="flex flex-wrap items-center gap-2">
            {mostrarFiltroGrupo && (
              <div className="flex flex-wrap gap-1">
                <button
                  onClick={() => setGrupoFiltro(null)}
                  className={`text-xs rounded-full px-3 py-1.5 border ${
                    grupoFiltro === null
                      ? "bg-zinc-900 text-white border-zinc-900"
                      : "bg-white text-zinc-600 border-zinc-300"
                  }`}
                >
                  Todos los grupos
                </button>
                {gruposNumeros.map((g) => (
                  <button
                    key={g}
                    onClick={() => setGrupoFiltro(g)}
                    className={`text-xs rounded-full px-3 py-1.5 border ${
                      grupoFiltro === g
                        ? "bg-zinc-900 text-white border-zinc-900"
                        : "bg-white text-zinc-600 border-zinc-300"
                    }`}
                  >
                    Grupo {g}
                  </button>
                ))}
              </div>
            )}
            {mostrarFiltroEquipo && (
              <select
                value={equipoFiltro}
                onChange={(ev) => setEquipoFiltro(ev.target.value)}
                className="text-xs border border-zinc-300 rounded-full px-3 py-1.5 bg-white"
              >
                <option value="">Todos los equipos</option>
                {equiposOrdenados.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nombre}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        {/* Tabla */}
        {pestana === "tabla" &&
          (gruposNumeros.length === 0 ? (
            <Vacio texto="Todavía no se armaron los grupos de este campeonato." />
          ) : (
            <div className="space-y-4">
              {gruposVisibles.map((g) => {
                const filas = calcularTabla(
                  equipos
                    .filter((e) => e.grupo === g)
                    .map((e) => ({ id: e.id, nombre: e.nombre, grupo: e.grupo })),
                  partidosGrupos
                    .filter((p) => p.grupo === g)
                    .map((p) => ({
                      grupo: p.grupo,
                      jugado: p.jugado,
                      gol_local: p.golLocal,
                      gol_visitante: p.golVisitante,
                      equipo_local_id: p.localId,
                      equipo_visitante_id: p.visitanteId,
                    })),
                  puntos
                );
                return <TablaDelGrupo key={g} titulo={`Grupo ${g}`} filas={filas} mapa={mapa} />;
              })}
              <p className="text-xs text-zinc-500">
                PJ: partidos jugados · G: ganados · E: empatados · P: perdidos · GF: goles a favor ·
                GC: goles en contra · DIF: diferencia de gol · Pts: puntos
              </p>
            </div>
          ))}

        {/* Resultados */}
        {pestana === "resultados" &&
          (resultados.length === 0 ? (
            <Vacio texto="Todavía no hay resultados con estos filtros." />
          ) : (
            <div className="space-y-5">
              {resultados.map((bloque) => (
                <section key={bloque.jornada}>
                  <h2 className="text-sm font-semibold text-zinc-700 mb-2">
                    {bloque.jornada > 0 ? `Jornada ${bloque.jornada}` : "Partidos"}
                  </h2>
                  <div className="space-y-2">
                    {bloque.partidos.map((p) => (
                      <TarjetaPartido
                        key={p.id}
                        partido={p}
                        mapa={mapa}
                        mostrarGrupo={gruposNumeros.length > 1}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ))}

        {/* Próximos encuentros */}
        {pestana === "proximos" &&
          (proximos.length === 0 ? (
            <Vacio texto="No hay próximos encuentros con estos filtros." />
          ) : (
            <div className="space-y-5">
              {proximosVisibles.map((bloque) => (
                <section key={bloque.jornada}>
                  <h2 className="text-sm font-semibold text-zinc-700 mb-2">
                    {bloque.jornada > 0 ? `Jornada ${bloque.jornada}` : "Partidos"}
                  </h2>
                  <div className="space-y-2">
                    {bloque.partidos.map((p) => (
                      <TarjetaPartido
                        key={p.id}
                        partido={p}
                        mapa={mapa}
                        mostrarGrupo={gruposNumeros.length > 1}
                      />
                    ))}
                  </div>
                </section>
              ))}
              {!verTodosProximos && proximos.length > 2 && (
                <button
                  onClick={() => setVerTodosProximos(true)}
                  className="w-full text-sm border border-zinc-300 bg-white rounded-xl py-2 hover:bg-zinc-50"
                >
                  Ver todas las jornadas pendientes
                </button>
              )}
            </div>
          ))}

        {/* Eliminatoria */}
        {pestana === "eliminatoria" &&
          (fasesEliminatoria.length === 0 ? (
            <Vacio texto="La fase eliminatoria todavía no está armada." />
          ) : (
            <div className="space-y-5">
              {fasesEliminatoria.map((fase) => (
                <section key={fase}>
                  <h2 className="text-sm font-semibold text-zinc-700 mb-2">{tituloFase(fase)}</h2>
                  <div className="space-y-2">
                    {partidosEliminatoria
                      .filter((p) => p.fase === fase)
                      .sort(compararPorDiaYHora)
                      .map((p) => (
                        <TarjetaPartido key={p.id} partido={p} mapa={mapa} mostrarGrupo={false} />
                      ))}
                  </div>
                </section>
              ))}
            </div>
          ))}

        {/* Equipos */}
        {pestana === "equipos" &&
          (equipos.length === 0 ? (
            <Vacio texto="Todavía no hay equipos inscritos en este campeonato." />
          ) : (
            <div>
              <p className="text-xs text-zinc-500 mb-3">
                Toca un equipo para ver sus resultados.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {equiposOrdenados.map((e) => (
                  <button
                    key={e.id}
                    onClick={() => {
                      setEquipoFiltro(e.id);
                      setGrupoFiltro(null);
                      setPestana("resultados");
                    }}
                    className="bg-white border border-zinc-200 rounded-xl p-3 flex flex-col items-center gap-2 text-center hover:border-zinc-400"
                  >
                    <Escudo equipo={e} tam={56} />
                    <span className="text-sm font-medium leading-tight">{e.nombre}</span>
                    {e.grupo !== null && (
                      <span className="text-xs text-zinc-500">Grupo {e.grupo}</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          ))}

        <p className="text-center text-xs text-zinc-400 pt-4">Hecho con Campeonato Hub</p>
      </div>
    </main>
  );
}