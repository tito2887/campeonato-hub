import { createClient } from "@/lib/supabase-server";
import { etiquetaGrupo, normalizarEstilo } from "@/lib/grupos";
import GruposPanel from "./GruposPanel";
import TablaPosiciones from "../resultados/TablaPosiciones";
import DescargarTablasGrupos from "../resultados/DescargarTablasGrupos";
import FechaGrupo from "./FechaGrupo";
import AgregarFechaForm from "./AgregarFechaForm";
import EliminatoriaSeccion from "./EliminatoriaSeccion";
import SelectorFecha, { type FechaCalendario } from "./SelectorFecha";

function porHora(a: any, b: any) {
  if (!a.hora && !b.hora) return 0;
  if (!a.hora) return 1;
  if (!b.hora) return -1;
  return a.hora.localeCompare(b.hora);
}

export default async function PartidosPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: campeonatoId } = await params;
  const supabase = await createClient();

  const { data: campeonato } = await supabase
    .from("campeonatos")
    .select("nombre, puntos_victoria, puntos_empate, puntos_derrota, estilo_grupos")
    .eq("id", campeonatoId)
    .single();

  const nombreCampeonato = campeonato?.nombre ?? "Campeonato";
  const estiloGrupos = normalizarEstilo(campeonato?.estilo_grupos);

  const { data: equipos } = await supabase
    .from("equipos")
    .select("id, nombre, grupo, escudo_url")
    .eq("campeonato_id", campeonatoId)
    .order("grupo")
    .order("nombre");

  const { data: partidosGrupos } = await supabase
    .from("partidos")
    .select(
      "id, grupo, jornada, vuelta, fecha, hora, jugado, gol_local, gol_visitante, equipo_local_id, equipo_visitante_id, equipo_local:equipo_local_id(nombre, escudo_url), equipo_visitante:equipo_visitante_id(nombre, escudo_url)"
    )
    .eq("campeonato_id", campeonatoId)
    .eq("fase", "grupos")
    .order("jornada");

  const { data: partidosEliminatoria } = await supabase
    .from("partidos")
    .select(
      "id, fase, llave, vuelta, fecha, hora, jugado, gol_local, gol_visitante, equipo_local_id, equipo_visitante_id, penales_ganador_id, equipo_local:equipo_local_id(nombre), equipo_visitante:equipo_visitante_id(nombre)"
    )
    .eq("campeonato_id", campeonatoId)
    .neq("fase", "grupos");

  const puntos = {
    puntos_victoria: campeonato?.puntos_victoria ?? 3,
    puntos_empate: campeonato?.puntos_empate ?? 1,
    puntos_derrota: campeonato?.puntos_derrota ?? 0,
  };

  const grupoNumeros = Array.from(
    new Set((equipos ?? []).map((e) => e.grupo).filter((g) => g !== null))
  ).sort((a, b) => (a as number) - (b as number)) as number[];

  // ---- Calendario por fecha: cada fecha trae los partidos de todos los grupos ----
  const todosLosPartidos = (partidosGrupos ?? []) as any[];

  const jornadasTodas = Array.from(
    new Set(todosLosPartidos.map((p) => p.jornada).filter((j) => j !== null))
  ).sort((a: any, b: any) => a - b) as number[];

  const fechas: FechaCalendario[] = jornadasTodas.map((jornada) => {
    const deLaJornada = todosLosPartidos.filter((p) => p.jornada === jornada);

    const grupos = grupoNumeros
      .filter((g) => deLaJornada.some((p) => p.grupo === g))
      .map((g) => {
        const partidosDelGrupo = deLaJornada.filter((p) => p.grupo === g).sort(porHora);
        const dias = Array.from(new Set(partidosDelGrupo.map((p) => p.fecha ?? null)));
        const fechaComun = dias.length === 1 ? dias[0] : null;
        const etiqueta = etiquetaGrupo(g, estiloGrupos);

        return {
          grupo: g,
          etiqueta,
          totalPartidos: partidosDelGrupo.length,
          fechaComun,
          contenido: (
            <FechaGrupo
              nombreCampeonato={nombreCampeonato}
              numeroGrupo={g}
              numeroJornada={jornada}
              partidos={partidosDelGrupo as any}
              campeonatoId={campeonatoId}
              abiertoInicial
              etiquetaGrupo={etiqueta}
            />
          ),
          // Datos sencillos para las imágenes de la fecha
          partidos: partidosDelGrupo.map((p: any) => ({
            id: p.id as string,
            jugado: Boolean(p.jugado),
            golLocal: (p.gol_local ?? null) as number | null,
            golVisitante: (p.gol_visitante ?? null) as number | null,
            fecha: (p.fecha ?? null) as string | null,
            hora: (p.hora ?? null) as string | null,
            local: {
              nombre: (p.equipo_local?.nombre ?? "Por definir") as string,
              escudo: (p.equipo_local?.escudo_url ?? null) as string | null,
            },
            visitante: {
              nombre: (p.equipo_visitante?.nombre ?? "Por definir") as string,
              escudo: (p.equipo_visitante?.escudo_url ?? null) as string | null,
            },
          })),
        };
      });

    return {
      jornada,
      completa: deLaJornada.length > 0 && deLaJornada.every((p) => p.jugado),
      grupos,
    };
  });

  // Se abre la primera fecha que todavía tiene partidos por jugar; si todo está jugado, la última
  const primeraPendiente = fechas.find((f) => !f.completa);
  const jornadaInicial = primeraPendiente?.jornada ?? fechas[fechas.length - 1]?.jornada ?? 1;

  return (
    <div>
      <h2 className="text-lg font-semibold mb-4">Partidos</h2>

      <GruposPanel
        campeonatoId={campeonatoId}
        equipos={(equipos ?? []).map((e) => ({
          id: e.id,
          nombre: e.nombre,
          grupo: e.grupo ?? null,
        }))}
        hayPartidos={(partidosGrupos ?? []).length > 0}
        estiloGrupos={estiloGrupos}
      />

      {fechas.length > 0 && (
        <div className="mb-10">
          <SelectorFecha
            campeonatoId={campeonatoId}
            nombreCampeonato={nombreCampeonato}
            fechas={fechas}
            inicial={jornadaInicial}
          />
        </div>
      )}

      {grupoNumeros.length > 0 && (
        <div className="space-y-10 mt-6">
          <h3 className="font-semibold text-lg -mb-4">Tablas de posiciones</h3>

          {grupoNumeros.map((numeroGrupo) => {
            const equiposDelGrupo = (equipos ?? []).filter((e) => e.grupo === numeroGrupo);
            const partidosDelGrupo = todosLosPartidos.filter((p) => p.grupo === numeroGrupo);

            const jornadas = Array.from(
              new Set(partidosDelGrupo.map((p) => p.jornada).filter((j) => j !== null))
            ) as number[];

            const siguienteJornada = jornadas.length > 0 ? Math.max(...jornadas) + 1 : 1;

            return (
              <div key={numeroGrupo}>
                <h3 className="font-semibold text-lg mb-2">
                  Grupo {etiquetaGrupo(numeroGrupo, estiloGrupos)}
                </h3>

                <TablaPosiciones
                  equipos={equiposDelGrupo as any}
                  partidos={partidosDelGrupo as any}
                  puntos={puntos}
                  numeroGrupo={numeroGrupo}
                />

                <div className="mt-4 space-y-2">
                  <AgregarFechaForm
                    campeonatoId={campeonatoId}
                    numeroGrupo={numeroGrupo}
                    siguienteJornada={siguienteJornada}
                    equipos={equiposDelGrupo.map((e) => ({ id: e.id, nombre: e.nombre }))}
                  />
                </div>
              </div>
            );
          })}

          {/* Una sola descarga con todos los grupos (o uno solo, a elección) */}
          <DescargarTablasGrupos
            equipos={(equipos ?? []).map((e) => ({
              id: e.id,
              nombre: e.nombre,
              grupo: e.grupo ?? null,
              escudo_url: e.escudo_url ?? null,
            }))}
            partidos={todosLosPartidos as any}
            puntos={puntos}
            grupos={grupoNumeros.map((g) => ({
              numero: g,
              etiqueta: etiquetaGrupo(g, estiloGrupos),
            }))}
            nombreCampeonato={nombreCampeonato}
          />
        </div>
      )}

      <EliminatoriaSeccion
        campeonatoId={campeonatoId}
        nombreCampeonato={nombreCampeonato}
        partidosEliminatoria={(partidosEliminatoria ?? []) as any}
        equipos={(equipos ?? []).map((e) => ({ id: e.id, nombre: e.nombre }))}
      />
    </div>
  );
}