import Link from "next/link";
import { createClient } from "@/lib/supabase-server";
import { calcularTabla, type Partido, type Puntos } from "./resultados/TablaPosiciones";
import CompartirEnlace from "./CompartirEnlace";

function nombreGrupo(numero: number, estilo: string | null | undefined) {
  if (estilo === "numeros") return String(numero);
  if (numero >= 1 && numero <= 26) return String.fromCharCode(64 + numero);
  return String(numero);
}

function Escudo({
  escudoUrl,
  nombre,
  tam = 20,
}: {
  escudoUrl?: string | null;
  nombre: string;
  tam?: number;
}) {
  const estilo = { width: tam, height: tam };
  if (escudoUrl) {
    return (
      <span
        style={estilo}
        className="inline-flex items-center justify-center rounded bg-white border border-zinc-200 overflow-hidden shrink-0 align-middle"
      >
        <img src={escudoUrl} alt={nombre} className="w-full h-full object-contain" />
      </span>
    );
  }
  return (
    <span
      style={estilo}
      className="inline-flex items-center justify-center rounded bg-zinc-100 border border-zinc-200 text-zinc-400 text-[8px] shrink-0 align-middle"
    >
      S/E
    </span>
  );
}

type EstadoPaso = "hecho" | "siguiente" | "pendiente";

type Paso = {
  numero: number;
  titulo: string;
  texto: string;
  detalle?: string;
  href: string;
  boton: string;
  estado: EstadoPaso;
};

function TarjetaPaso({ paso }: { paso: Paso }) {
  const estilos = {
    hecho: {
      caja: "border-emerald-200 bg-emerald-50",
      circulo: "bg-emerald-500 text-white",
      boton: "border border-emerald-300 text-emerald-700 hover:bg-emerald-100",
    },
    siguiente: {
      caja: "border-amber-400 bg-amber-50 ring-2 ring-amber-300",
      circulo: "bg-amber-400 text-black",
      boton: "bg-amber-500 text-black font-bold hover:bg-amber-400 shadow",
    },
    pendiente: {
      caja: "border-zinc-200 bg-white",
      circulo: "bg-zinc-200 text-zinc-600",
      boton: "bg-zinc-100 text-zinc-700 hover:bg-zinc-200",
    },
  }[paso.estado];

  return (
    <div className={"rounded-xl border p-4 flex flex-col gap-3 " + estilos.caja}>
      <div className="flex items-start gap-3">
        <span
          className={
            "w-9 h-9 rounded-full flex items-center justify-center font-bold shrink-0 " +
            estilos.circulo
          }
        >
          {paso.estado === "hecho" ? "✓" : paso.numero}
        </span>
        <div className="min-w-0">
          <p className="font-semibold leading-tight">{paso.titulo}</p>
          <p className="text-xs text-zinc-600 mt-0.5">{paso.texto}</p>
          {paso.detalle && (
            <p className="text-xs font-medium text-zinc-800 mt-1">{paso.detalle}</p>
          )}
        </div>
      </div>

      {paso.estado === "siguiente" && (
        <span className="self-start text-[11px] font-bold uppercase tracking-wide bg-amber-400 text-black px-2 py-0.5 rounded-full">
          Sigue este paso
        </span>
      )}

      <Link
        href={paso.href}
        className={"text-center text-sm rounded-lg px-3 py-2 " + estilos.boton}
      >
        {paso.boton}
      </Link>
    </div>
  );
}

function Dato({
  valor,
  etiqueta,
  color,
}: {
  valor: string | number;
  etiqueta: string;
  color: string;
}) {
  return (
    <div className={"rounded-xl p-4 text-white shadow-sm " + color}>
      <p className="text-3xl font-extrabold leading-none">{valor}</p>
      <p className="text-xs mt-1 opacity-90">{etiqueta}</p>
    </div>
  );
}

export default async function ResumenCampeonatoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: campeonatoId } = await params;
  const supabase = await createClient();

  const { data: campeonato } = await supabase
    .from("campeonatos")
    .select("puntos_victoria, puntos_empate, puntos_derrota, estilo_grupos")
    .eq("id", campeonatoId)
    .single();

  const { data: equipos } = await supabase
    .from("equipos")
    .select("id, nombre, grupo, escudo_url")
    .eq("campeonato_id", campeonatoId);

  const { data: partidos } = await supabase
    .from("partidos")
    .select(
      "id, grupo, jugado, gol_local, gol_visitante, equipo_local_id, equipo_visitante_id, equipo_local:equipo_local_id(nombre), equipo_visitante:equipo_visitante_id(nombre)"
    )
    .eq("campeonato_id", campeonatoId)
    .eq("fase", "grupos")
    .order("grupo");

  const puntos: Puntos = {
    puntos_victoria: campeonato?.puntos_victoria ?? 3,
    puntos_empate: campeonato?.puntos_empate ?? 1,
    puntos_derrota: campeonato?.puntos_derrota ?? 0,
  };
  const estilo = campeonato?.estilo_grupos ?? "letras";

  const listaEquipos = equipos ?? [];
  const todosPartidos = (partidos ?? []) as any[];
  const escudoPorId = new Map(listaEquipos.map((e) => [e.id, e.escudo_url as string | null]));

  const total = todosPartidos.length;
  const jugados = todosPartidos.filter((p) => p.jugado).length;
  const goles = todosPartidos
    .filter((p) => p.jugado)
    .reduce((suma, p) => suma + (p.gol_local ?? 0) + (p.gol_visitante ?? 0), 0);
  const promedio = jugados > 0 ? (goles / jugados).toFixed(1) : "-";

  const grupoNumeros = Array.from(
    new Set(listaEquipos.map((e) => e.grupo).filter((g) => g !== null))
  ).sort((a, b) => (a as number) - (b as number)) as number[];

  // ---- Recorrido por pasos ----
  const hechos = [
    true, // 1. Datos: el campeonato ya existe
    listaEquipos.length >= 2, // 2. Equipos
    total > 0, // 3. Grupos y calendario
    total > 0 && jugados === total, // 4. Resultados
  ];
  const primerPendiente = hechos.findIndex((h) => !h);

  function estadoDe(indice: number): EstadoPaso {
    if (hechos[indice]) return "hecho";
    return indice === primerPendiente ? "siguiente" : "pendiente";
  }

  const base = `/dashboard/editar/${campeonatoId}`;
  const pasos: Paso[] = [
    {
      numero: 1,
      titulo: "Datos del campeonato",
      texto: "Nombre, fechas, puntos por victoria y demás.",
      href: `${base}/datos`,
      boton: "Revisar datos",
      estado: estadoDe(0),
    },
    {
      numero: 2,
      titulo: "Equipos",
      texto: "Agrega los equipos y ponles su escudo.",
      detalle: `${listaEquipos.length} equipos inscritos`,
      href: `${base}/equipos`,
      boton: listaEquipos.length >= 2 ? "Ver equipos" : "Agregar equipos",
      estado: estadoDe(1),
    },
    {
      numero: 3,
      titulo: "Grupos y calendario",
      texto: "Arma los grupos, haz el sorteo y crea las jornadas.",
      detalle: total > 0 ? `${total} partidos creados` : undefined,
      href: `${base}/partidos`,
      boton: total > 0 ? "Ver calendario" : "Armar grupos",
      estado: estadoDe(2),
    },
    {
      numero: 4,
      titulo: "Resultados",
      texto: "Anota el marcador de cada partido jugado.",
      detalle: total > 0 ? `${jugados} de ${total} partidos jugados` : undefined,
      href: `${base}/partidos`,
      boton: "Cargar resultados",
      estado: estadoDe(3),
    },
    {
      numero: 5,
      titulo: "Eliminatoria",
      texto: "Cuando terminen los grupos, arma los cruces finales.",
      href: `${base}/eliminatoria`,
      boton: "Ir a la eliminatoria",
      estado: primerPendiente === -1 ? "siguiente" : "pendiente",
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      {/* Recorrido */}
      <section>
        <h2 className="text-lg font-bold mb-1">Tu recorrido</h2>
        <p className="text-sm text-zinc-500 mb-3">
          Sigue los pasos en orden. El que está en amarillo es el que toca ahora.
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {pasos.map((paso) => (
            <TarjetaPaso key={paso.numero} paso={paso} />
          ))}
        </div>
      </section>

      {/* Compartir */}
      <section className="rounded-xl bg-linear-to-r from-emerald-700 to-emerald-500 text-white p-5 shadow">
        <h2 className="text-lg font-bold">Comparte el campeonato</h2>
        <p className="text-sm text-emerald-50 mt-1 mb-4">
          Este link muestra la tabla, los resultados y los próximos partidos. No hace falta
          registrarse para verlo: ideal para los grupos de WhatsApp.
        </p>
        <CompartirEnlace campeonatoId={campeonatoId} />
      </section>

      {/* Datos rápidos */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Dato valor={listaEquipos.length} etiqueta="Equipos" color="bg-blue-600" />
        <Dato valor={`${jugados}/${total}`} etiqueta="Partidos jugados" color="bg-emerald-600" />
        <Dato valor={goles} etiqueta="Goles marcados" color="bg-orange-500" />
        <Dato valor={promedio} etiqueta="Goles por partido" color="bg-purple-600" />
      </section>

      {grupoNumeros.length === 0 ? (
        <p className="text-sm text-zinc-500">
          Cuando armes los grupos, aquí aparecerán las tablas de posiciones y los partidos.
        </p>
      ) : (
        <>
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold">Tabla de posiciones</h2>
              <Link href={`${base}/partidos`} className="text-sm text-blue-600 hover:underline">
                Ver completa y descargar →
              </Link>
            </div>

            <div className="flex flex-col gap-5">
              {grupoNumeros.map((numeroGrupo) => {
                const equiposDelGrupo = listaEquipos.filter((e) => e.grupo === numeroGrupo);
                const partidosDelGrupo = todosPartidos.filter(
                  (p) => p.grupo === numeroGrupo
                ) as Partido[];
                const tabla = calcularTabla(equiposDelGrupo as any, partidosDelGrupo, puntos);

                return (
                  <div
                    key={numeroGrupo}
                    className="border border-emerald-100 rounded-xl overflow-hidden shadow-sm"
                  >
                    <div className="bg-linear-to-r from-emerald-700 to-emerald-500 text-white px-4 py-2.5 flex items-center justify-between">
                      <p className="font-bold text-sm">Grupo {nombreGrupo(numeroGrupo, estilo)}</p>
                      <p className="text-[11px] text-emerald-100">{tabla.length} equipos</p>
                    </div>

                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-emerald-50 text-emerald-800 text-[10px] uppercase">
                          <th className="py-2 px-2 text-left w-8">Pos</th>
                          <th className="py-2 px-2 text-left">Equipo</th>
                          <th className="py-2 px-1">PJ</th>
                          <th className="py-2 px-1">G</th>
                          <th className="py-2 px-1">E</th>
                          <th className="py-2 px-1">P</th>
                          <th className="py-2 px-1">DIF</th>
                          <th className="py-2 px-2">Pts</th>
                        </tr>
                      </thead>
                      <tbody>
                        {tabla.map((fila: any, i: number) => {
                          const equipo = equiposDelGrupo.find((e) => e.id === fila.equipoId);
                          return (
                            <tr
                              key={fila.equipoId}
                              className={i % 2 === 1 ? "bg-zinc-50" : "bg-white"}
                            >
                              <td className="py-2 px-2">
                                <span
                                  className={
                                    "inline-flex items-center justify-center w-5 h-5 rounded text-[10px] font-bold " +
                                    (i === 0 ? "bg-yellow-400 text-black" : "bg-zinc-800 text-white")
                                  }
                                >
                                  {i + 1}
                                </span>
                              </td>
                              <td className="py-2 px-2 font-medium">
                                <span className="mr-2">
                                  <Escudo escudoUrl={equipo?.escudo_url} nombre={fila.nombre} />
                                </span>
                                {fila.nombre}
                              </td>
                              <td className="py-2 px-1 text-center">{fila.jj}</td>
                              <td className="py-2 px-1 text-center text-green-600 font-medium">
                                {fila.jg}
                              </td>
                              <td className="py-2 px-1 text-center text-gray-500">{fila.je}</td>
                              <td className="py-2 px-1 text-center text-red-500 font-medium">
                                {fila.jp}
                              </td>
                              <td
                                className={
                                  "py-2 px-1 text-center " +
                                  (fila.dif > 0
                                    ? "text-green-600"
                                    : fila.dif < 0
                                    ? "text-red-500"
                                    : "text-gray-500")
                                }
                              >
                                {fila.dif > 0 ? "+" + fila.dif : fila.dif}
                              </td>
                              <td className="py-2 px-2 text-center font-bold text-blue-700 bg-blue-50">
                                {fila.pts}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="grid gap-8 lg:grid-cols-2">
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-bold">Próximos partidos</h2>
                <Link href={`${base}/partidos`} className="text-sm text-blue-600 hover:underline">
                  Ver todos →
                </Link>
              </div>

              {grupoNumeros.map((numeroGrupo) => {
                const proximosDelGrupo = todosPartidos
                  .filter((p) => p.grupo === numeroGrupo && !p.jugado)
                  .slice(0, 5);

                if (proximosDelGrupo.length === 0) return null;

                return (
                  <div key={numeroGrupo} className="mb-4">
                    <p className="inline-block text-[11px] font-bold bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full mb-2">
                      Grupo {nombreGrupo(numeroGrupo, estilo)}
                    </p>
                    <ul className="flex flex-col gap-2">
                      {proximosDelGrupo.map((p) => (
                        <li
                          key={p.id}
                          className="border border-blue-100 bg-blue-50/40 rounded-lg px-3 py-2 text-sm flex items-center gap-2"
                        >
                          <span className="flex-1 flex items-center justify-end gap-2 text-right min-w-0">
                            <span className="truncate">{p.equipo_local?.nombre}</span>
                            <Escudo
                              escudoUrl={escudoPorId.get(p.equipo_local_id)}
                              nombre={p.equipo_local?.nombre ?? ""}
                              tam={24}
                            />
                          </span>
                          <span className="text-[11px] font-bold bg-zinc-200 text-zinc-600 rounded px-2 py-0.5">
                            VS
                          </span>
                          <span className="flex-1 flex items-center gap-2 min-w-0">
                            <Escudo
                              escudoUrl={escudoPorId.get(p.equipo_visitante_id)}
                              nombre={p.equipo_visitante?.nombre ?? ""}
                              tam={24}
                            />
                            <span className="truncate">{p.equipo_visitante?.nombre}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}

              {todosPartidos.filter((p) => !p.jugado).length === 0 && (
                <p className="text-sm text-gray-500">No hay partidos pendientes.</p>
              )}
            </section>

            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-bold">Últimos resultados</h2>
                <Link href={`${base}/partidos`} className="text-sm text-blue-600 hover:underline">
                  Cargar / ver todos →
                </Link>
              </div>

              {grupoNumeros.map((numeroGrupo) => {
                const jugadosDelGrupo = todosPartidos
                  .filter((p) => p.grupo === numeroGrupo && p.jugado)
                  .slice(-5)
                  .reverse();

                if (jugadosDelGrupo.length === 0) return null;

                return (
                  <div key={numeroGrupo} className="mb-4">
                    <p className="inline-block text-[11px] font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full mb-2">
                      Grupo {nombreGrupo(numeroGrupo, estilo)}
                    </p>
                    <ul className="flex flex-col gap-2">
                      {jugadosDelGrupo.map((p) => (
                        <li
                          key={p.id}
                          className="border border-emerald-100 bg-emerald-50/40 rounded-lg px-3 py-2 text-sm flex items-center gap-2"
                        >
                          <span className="flex-1 flex items-center justify-end gap-2 text-right min-w-0">
                            <span className="truncate">{p.equipo_local?.nombre}</span>
                            <Escudo
                              escudoUrl={escudoPorId.get(p.equipo_local_id)}
                              nombre={p.equipo_local?.nombre ?? ""}
                              tam={24}
                            />
                          </span>
                          <span className="text-sm font-extrabold bg-emerald-600 text-white rounded px-2.5 py-0.5 tabular-nums">
                            {p.gol_local} - {p.gol_visitante}
                          </span>
                          <span className="flex-1 flex items-center gap-2 min-w-0">
                            <Escudo
                              escudoUrl={escudoPorId.get(p.equipo_visitante_id)}
                              nombre={p.equipo_visitante?.nombre ?? ""}
                              tam={24}
                            />
                            <span className="truncate">{p.equipo_visitante?.nombre}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}

              {todosPartidos.filter((p) => p.jugado).length === 0 && (
                <p className="text-sm text-gray-500">Todavía no se ha jugado ningún partido.</p>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}