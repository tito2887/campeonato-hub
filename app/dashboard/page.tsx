import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";
import EliminarCampeonatoBoton from "./EliminarCampeonatoBoton";

const ESTADOS = {
  sin_sorteo: { texto: "Sin sorteo", clases: "bg-zinc-100 text-zinc-600" },
  grupos: { texto: "Fase de grupos", clases: "bg-blue-100 text-blue-700" },
  eliminatoria: { texto: "Fase eliminatoria", clases: "bg-purple-100 text-purple-700" },
  finalizado: { texto: "Finalizado", clases: "bg-green-100 text-green-700" },
} as const;

const ROLES = {
  organizador: { texto: "Organizador", clases: "bg-emerald-600 text-white" },
  administrador: { texto: "Administrador", clases: "bg-blue-600 text-white" },
  anotador: { texto: "Anotador", clases: "bg-amber-500 text-white" },
} as const;

type Rol = keyof typeof ROLES;

function calcularEstado(lista: any[]) {
  const total = lista.length;
  const jugados = lista.filter((p) => p.jugado).length;
  const finales = lista.filter((p) => p.fase === "final");
  const hayEliminatoria = lista.some((p) => p.fase && p.fase !== "grupos");

  let estado: keyof typeof ESTADOS = "grupos";
  if (total === 0) {
    estado = "sin_sorteo";
  } else if (finales.length > 0 && finales.every((p) => p.jugado)) {
    estado = "finalizado";
  } else if (hayEliminatoria) {
    estado = "eliminatoria";
  }

  const porcentaje = total > 0 ? Math.round((jugados / total) * 100) : 0;
  return { total, jugados, estado, porcentaje };
}

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Campeonatos que creé yo
  const { data: propios } = await supabase
    .from("campeonatos")
    .select("id, nombre, categoria, canton, provincia, equipos(count)")
    .eq("organizador_id", user.id)
    .order("created_at", { ascending: true });

  // Campeonatos donde me dieron acceso (administrador o anotador)
  const { data: compartidos } = await supabase
    .from("campeonato_miembros")
    .select("rol, campeonatos(id, nombre, categoria, canton, provincia, equipos(count))")
    .eq("usuario_id", user.id);

  const { data: misInscripciones } = await supabase
    .from("inscripciones")
    .select("nombre_equipo, campeonato_id, campeonatos(id, nombre, categoria)")
    .eq("usuario_id", user.id);

  // Lista única con el rol de cada uno
  const lista: { camp: any; rol: Rol }[] = [
    ...(propios ?? []).map((c: any) => ({ camp: c, rol: "organizador" as Rol })),
    ...(compartidos ?? [])
      .map((m: any) => {
        const camp = Array.isArray(m.campeonatos) ? m.campeonatos[0] : m.campeonatos;
        return { camp, rol: m.rol as Rol };
      })
      .filter((x) => x.camp && (x.rol === "administrador" || x.rol === "anotador")),
  ];

  const idsCampeonatos = lista.map((x) => x.camp.id);

  let partidosTodos: any[] = [];
  if (idsCampeonatos.length > 0) {
    const { data } = await supabase
      .from("partidos")
      .select("campeonato_id, jugado, fase")
      .in("campeonato_id", idsCampeonatos);
    partidosTodos = data ?? [];
  }

  const totalEquipos = lista.reduce(
    (acc, x) => acc + (x.camp.equipos?.[0]?.count ?? 0),
    0
  );

  return (
    <div className="min-h-full bg-emerald-50/40">
      <div className="bg-linear-to-br from-emerald-800 via-emerald-600 to-green-500 text-white">
        <div className="max-w-4xl mx-auto px-6 py-6 flex flex-wrap gap-x-10 gap-y-4 text-sm">
          <div>
            <p className="text-3xl font-bold">{lista.length}</p>
            <p className="text-emerald-100">Campeonatos</p>
          </div>
          <div>
            <p className="text-3xl font-bold">{totalEquipos}</p>
            <p className="text-emerald-100">Equipos registrados</p>
          </div>
          <div>
            <p className="text-3xl font-bold">{misInscripciones?.length ?? 0}</p>
            <p className="text-emerald-100">Inscripciones activas</p>
          </div>
        </div>
      </div>

      <main className="max-w-4xl mx-auto px-6 py-8 flex flex-col gap-10">
        <section>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-xl font-bold text-zinc-900">Mis campeonatos</h2>
              <p className="text-sm text-zinc-500">
                Los que creaste y los que te dieron para gestionar
              </p>
            </div>
            <Link
              href="/dashboard/nuevo"
              className="inline-flex items-center gap-2 bg-emerald-600 text-white rounded-full px-5 py-2.5 text-sm font-bold hover:bg-emerald-700 transition-colors"
            >
              + Crear campeonato
            </Link>
          </div>

          {lista.length === 0 ? (
            <div className="border-2 border-dashed border-emerald-300 bg-white rounded-2xl p-10 text-center">
              <p className="text-3xl mb-2">⚽</p>
              <p className="text-zinc-500 mb-4">Aún no tienes ningún campeonato.</p>
              <Link
                href="/dashboard/nuevo"
                className="inline-block bg-emerald-600 text-white rounded-full px-5 py-2.5 text-sm font-bold hover:bg-emerald-700"
              >
                Crear el primero
              </Link>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {lista.map(({ camp, rol }) => {
                const partidos = partidosTodos.filter((p) => p.campeonato_id === camp.id);
                const { total, jugados, estado, porcentaje } = calcularEstado(partidos);
                const base = "/dashboard/editar/" + camp.id;
                const esOrganizador = rol === "organizador";
                const esAnotador = rol === "anotador";

                return (
                  <div
                    key={camp.id + rol}
                    className="bg-white border border-zinc-200 rounded-2xl p-5 flex flex-col gap-4 shadow-sm hover:shadow-md transition-shadow"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold text-zinc-900">{camp.nombre}</h3>
                        <span
                          className={
                            "text-[10px] font-bold uppercase px-2 py-0.5 rounded-full whitespace-nowrap " +
                            ESTADOS[estado].clases
                          }
                        >
                          {ESTADOS[estado].texto}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <span
                          className={
                            "text-[10px] font-bold uppercase px-2 py-0.5 rounded-full " +
                            ROLES[rol].clases
                          }
                        >
                          {ROLES[rol].texto}
                        </span>
                        <span className="text-xs uppercase text-zinc-400">{camp.categoria}</span>
                      </div>
                      {(camp.canton || camp.provincia) && (
                        <p className="text-xs text-zinc-500 mt-1">
                          {[camp.canton, camp.provincia].filter(Boolean).join(", ")}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-xs text-zinc-500">
                        <span>{camp.equipos?.[0]?.count ?? 0} equipos</span>
                        <span>
                          {total > 0 ? jugados + "/" + total + " partidos jugados" : "Sin partidos"}
                        </span>
                      </div>
                      {total > 0 && (
                        <div className="h-2 bg-zinc-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 rounded-full"
                            style={{ width: porcentaje + "%" }}
                          />
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-3 pt-3 border-t">
                      <div className="flex gap-2">
                        <Link
                          href={esAnotador ? base + "/partidos" : base}
                          className="flex-1 text-center bg-emerald-600 text-white rounded-full py-2 text-sm font-bold hover:bg-emerald-700 transition-colors"
                        >
                          {esAnotador ? "Poner resultados" : "Gestionar"}
                        </Link>
                        <Link
                          href={"/campeonatos/" + camp.id}
                          className="flex-1 text-center border border-emerald-300 text-emerald-800 rounded-full py-2 text-sm font-medium hover:bg-emerald-50 transition-colors"
                        >
                          Ver página pública
                        </Link>
                      </div>

                      {!esAnotador && (
                        <div className="flex flex-wrap gap-4 text-xs text-zinc-500">
                          <Link href={base + "/equipos"} className="hover:text-zinc-900 hover:underline">
                            Equipos
                          </Link>
                          <Link href={base + "/partidos"} className="hover:text-zinc-900 hover:underline">
                            Partidos
                          </Link>
                          {esOrganizador && (
                            <>
                              <Link href={base + "/datos"} className="hover:text-zinc-900 hover:underline">
                                Datos
                              </Link>
                              <Link href={base + "/equipo"} className="hover:text-zinc-900 hover:underline">
                                Equipo de gestión
                              </Link>
                            </>
                          )}
                        </div>
                      )}

                      {esOrganizador && (
                        <div className="flex justify-end">
                          <EliminarCampeonatoBoton campeonatoId={camp.id} nombre={camp.nombre} />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-xl font-bold text-zinc-900">Mis inscripciones</h2>
              <p className="text-sm text-zinc-500">
                {misInscripciones?.length ?? 0} inscripción(es)
              </p>
            </div>
            <Link
              href="/campeonatos"
              className="inline-flex items-center gap-2 border border-zinc-300 bg-white rounded-full px-5 py-2.5 text-sm font-medium hover:bg-zinc-100 transition-colors"
            >
              Explorar campeonatos
            </Link>
          </div>

          {!misInscripciones || misInscripciones.length === 0 ? (
            <div className="border-2 border-dashed border-zinc-300 bg-white rounded-2xl p-10 text-center">
              <p className="text-zinc-500 mb-4">Todavía no te has inscrito a ningún campeonato.</p>
              <Link
                href="/campeonatos"
                className="inline-block bg-emerald-600 text-white rounded-full px-5 py-2.5 text-sm font-bold hover:bg-emerald-700"
              >
                Ver campeonatos disponibles
              </Link>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {misInscripciones.map((insc: any) => (
                <div
                  key={insc.campeonato_id}
                  className="bg-white border border-zinc-200 rounded-2xl p-5 flex flex-col gap-3 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div>
                    <h3 className="font-semibold text-zinc-900">{insc.campeonatos?.nombre}</h3>
                    <p className="text-xs text-zinc-500 mt-1">Equipo: {insc.nombre_equipo}</p>
                  </div>
                  <Link
                    href={"/campeonatos/" + insc.campeonato_id}
                    className="text-sm font-medium text-emerald-700 hover:underline pt-2 border-t"
                  >
                    Ver campeonato
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}