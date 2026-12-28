import { createClient } from "@/lib/supabase-server";
import { etiquetaGrupo, normalizarEstilo } from "@/lib/grupos";
import SorteoForm from "./SorteoForm";
import DescargarFecha from "./DescargarFecha";
import Link from "next/link";

export default async function SorteoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: campeonatoId } = await params;
  const supabase = await createClient();

  const { data: campeonato } = await supabase
    .from("campeonatos")
    .select("nombre, estilo_grupos")
    .eq("id", campeonatoId)
    .single();

  const estiloGrupos = normalizarEstilo(campeonato?.estilo_grupos);

  const { data: equipos } = await supabase
    .from("equipos")
    .select("id, nombre, grupo, escudo_url")
    .eq("campeonato_id", campeonatoId)
    .order("grupo")
    .order("nombre");

  const { data: partidos } = await supabase
    .from("partidos")
    .select(
      "id, grupo, jornada, vuelta, fecha, hora, jugado, gol_local, gol_visitante, equipo_local:equipo_local_id(nombre, escudo_url), equipo_visitante:equipo_visitante_id(nombre, escudo_url)"
    )
    .eq("campeonato_id", campeonatoId)
    .order("grupo")
    .order("jornada");

  const hayPartidos = (partidos ?? []).length > 0;

  const grupoNumeros = Array.from(
    new Set((equipos ?? []).map((e) => e.grupo).filter((g) => g !== null))
  ).sort((a, b) => (a as number) - (b as number));

  return (
    <div className="max-w-3xl mx-auto p-6">
      <Link
        href={`/dashboard/editar/${campeonatoId}/partidos`}
        className="text-sm font-semibold text-emerald-700 hover:underline"
      >
        ← Volver a partidos
      </Link>

      <h1 className="text-2xl font-bold mt-2 mb-1">Sorteo y grupos</h1>
      <p className="text-gray-600 mb-6">{campeonato?.nombre}</p>

      {hayPartidos ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 mb-8">
          <p className="font-bold text-emerald-800">✅ El sorteo ya está hecho</p>
          <p className="text-sm text-emerald-700 mt-1">
            Para no cometer errores, el sorteo queda cerrado mientras haya partidos generados. Si
            de verdad necesitas reiniciarlo, se hace desde la pestaña Partidos.
          </p>
          <Link
            href={`/dashboard/editar/${campeonatoId}/partidos`}
            className="inline-block mt-3 bg-emerald-600 text-white text-sm font-bold rounded-full px-4 py-2 hover:bg-emerald-700"
          >
            Ir a Partidos
          </Link>
        </div>
      ) : (
        <SorteoForm campeonatoId={campeonatoId} totalEquipos={equipos?.length ?? 0} />
      )}

      {grupoNumeros.length > 0 && (
        <div className="space-y-10">
          {grupoNumeros.map((numeroGrupo) => {
            const equiposDelGrupo = equipos?.filter((e) => e.grupo === numeroGrupo) ?? [];
            const partidosDelGrupo = (partidos ?? []).filter((p: any) => p.grupo === numeroGrupo);

            const jornadas = Array.from(
              new Set(partidosDelGrupo.map((p: any) => p.jornada).filter((j) => j !== null))
            ).sort((a: any, b: any) => a - b) as number[];

            return (
              <div key={numeroGrupo}>
                <h3 className="font-semibold text-lg mb-3">
                  Grupo {etiquetaGrupo(numeroGrupo as number, estiloGrupos)}
                </h3>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-6">
                  {equiposDelGrupo.map((equipo) => (
                    <div
                      key={equipo.id}
                      className="border rounded-lg px-3 py-2 text-sm flex items-center gap-2 bg-white"
                    >
                      {equipo.escudo_url && (
                        <img
                          src={equipo.escudo_url}
                          alt=""
                          className="w-8 h-8 rounded-md object-contain bg-white border border-zinc-200 p-0.5 shrink-0"
                        />
                      )}
                      <span className="truncate">{equipo.nombre}</span>
                    </div>
                  ))}
                </div>

                <div className="space-y-4">
                  {jornadas.map((numeroJornada) => {
                    const partidosDeEstaFecha = partidosDelGrupo
                      .filter((p: any) => p.jornada === numeroJornada)
                      // Ordenar por hora (los que aún no tienen hora quedan al final)
                      .sort((a: any, b: any) => {
                        if (!a.hora && !b.hora) return 0;
                        if (!a.hora) return 1;
                        if (!b.hora) return -1;
                        return a.hora.localeCompare(b.hora);
                      });

                    return (
                      <DescargarFecha
                        key={numeroJornada}
                        nombreCampeonato={campeonato?.nombre ?? "Campeonato"}
                        numeroGrupo={numeroGrupo as number}
                        numeroJornada={numeroJornada}
                        partidos={partidosDeEstaFecha as any}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}