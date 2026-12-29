import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase-server";
import VistaPublica, { type EquipoPublico, type PartidoPublico } from "./VistaPublica";

// Lo que se ve cuando se pega el enlace en WhatsApp (título y frase del torneo)
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();

  const { data } = await supabase
    .from("campeonatos")
    .select("nombre, lema, descripcion")
    .eq("id", id)
    .single();

  if (!data) return { title: "Campeonato" };

  const descripcion =
    (data.lema as string | null) ||
    (data.descripcion as string | null) ||
    "Mira la tabla, los resultados y los próximos partidos.";

  return {
    title: `${data.nombre} | Campeonato Hub`,
    description: descripcion,
    openGraph: {
      title: data.nombre as string,
      description: descripcion,
    },
  };
}

// Página pública de un campeonato: se abre con el enlace, sin iniciar sesión.
export default async function CampeonatoPublicoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: campeonato } = await supabase
    .from("campeonatos")
    .select(
      "id, nombre, descripcion, lema, slug, socio, organizador_id, estilo_grupos, puntos_victoria, puntos_empate, puntos_derrota"
    )
    .eq("id", id)
    .single();

  if (!campeonato) {
    notFound();
  }

  // Solo el organizador de este campeonato ve la franja para volver a gestionar
  const esOrganizador = !!user && campeonato.organizador_id === user.id;
  let esMiembro = false;
  if (user && !esOrganizador) {
    // Administradores y anotadores también ven la franja (si la tabla aún no existe, simplemente no aparece)
    const { data: miembro } = await supabase
      .from("campeonato_miembros")
      .select("rol")
      .eq("campeonato_id", id)
      .eq("usuario_id", user.id)
      .maybeSingle();
    esMiembro = !!miembro;
  }
  const puedeGestionar = esOrganizador || esMiembro;

  const { data: equiposDb } = await supabase
    .from("equipos")
    .select("id, nombre, grupo, escudo_url")
    .eq("campeonato_id", id)
    .order("grupo")
    .order("nombre");

  const { data: partidosDb } = await supabase
    .from("partidos")
    .select(
      "id, fase, grupo, jornada, vuelta, llave, fecha, hora, jugado, gol_local, gol_visitante, equipo_local_id, equipo_visitante_id, penales_ganador_id"
    )
    .eq("campeonato_id", id);

  const equipos: EquipoPublico[] = (equiposDb ?? []).map((e: any) => ({
    id: e.id as string,
    nombre: e.nombre as string,
    grupo: (e.grupo ?? null) as number | null,
    escudo: (e.escudo_url ?? null) as string | null,
  }));

  const partidos: PartidoPublico[] = (partidosDb ?? []).map((p: any) => ({
    id: p.id as string,
    fase: (p.fase ?? "grupos") as string,
    grupo: (p.grupo ?? null) as number | null,
    jornada: (p.jornada ?? null) as number | null,
    llave: (p.llave ?? null) as string | null,
    fecha: (p.fecha ?? null) as string | null,
    hora: (p.hora ?? null) as string | null,
    jugado: Boolean(p.jugado),
    golLocal: (p.gol_local ?? null) as number | null,
    golVisitante: (p.gol_visitante ?? null) as number | null,
    localId: p.equipo_local_id as string,
    visitanteId: p.equipo_visitante_id as string,
    penalesGanadorId: (p.penales_ganador_id ?? null) as string | null,
  }));

  const base = `/dashboard/editar/${id}`;

  return (
    <>
      {puedeGestionar && (
        <div className="bg-emerald-700 text-white">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="text-sm font-medium flex-1 min-w-50">Así lo ven los hinchas.</p>
            <div className="flex flex-wrap gap-2">
              <Link
                href={base}
                className="bg-white text-emerald-800 text-sm font-bold px-4 py-1.5 rounded-full hover:bg-emerald-50"
              >
                ← Volver a gestionar
              </Link>
              <Link
                href={`${base}/equipos`}
                className="border border-white/60 text-sm px-3 py-1.5 rounded-full hover:bg-white/10"
              >
                Equipos
              </Link>
              <Link
                href={`${base}/partidos`}
                className="border border-white/60 text-sm px-3 py-1.5 rounded-full hover:bg-white/10"
              >
                Partidos
              </Link>
            </div>
          </div>
        </div>
      )}

      <VistaPublica
        campeonato={{
          nombre: campeonato.nombre as string,
          descripcion: (campeonato.descripcion ?? null) as string | null,
          lema: ((campeonato as any).lema ?? null) as string | null,
          slug: ((campeonato as any).slug ?? null) as string | null,
          socio: (campeonato.socio ?? null) as string | null,
        }}
        puntos={{
          puntos_victoria: campeonato.puntos_victoria ?? 3,
          puntos_empate: campeonato.puntos_empate ?? 1,
          puntos_derrota: campeonato.puntos_derrota ?? 0,
        }}
        equipos={equipos}
        partidos={partidos}
        estiloGrupos={(campeonato.estilo_grupos ?? null) as string | null}
      />
    </>
  );
}