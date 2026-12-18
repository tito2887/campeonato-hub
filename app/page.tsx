import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";
import CampeonatoCercano from "@/components/CampeonatoCercano";

const WHATSAPP_NUMERO = "593968199644";

const pasos = [
  {
    numero: 1,
    titulo: "Crea tu campeonato",
    texto: "Ponle nombre y elige cuántos puntos da cada resultado.",
    color: "bg-emerald-600",
  },
  {
    numero: 2,
    titulo: "Agrega los equipos",
    texto: "Con su escudo y sus jugadores, desde el celular.",
    color: "bg-blue-600",
  },
  {
    numero: 3,
    titulo: "Sortea y arma el calendario",
    texto: "Anota el sorteo de grupos y la app genera todas las jornadas.",
    color: "bg-orange-500",
  },
  {
    numero: 4,
    titulo: "Comparte el enlace",
    texto: "Todos ven la tabla y los resultados, sin crear cuenta.",
    color: "bg-purple-600",
  },
];

const funciones = [
  {
    icono: "📅",
    titulo: "Calendario automático",
    texto: "Jornadas de ida o de ida y vuelta, con descanso cuando los grupos son impares.",
  },
  {
    icono: "📊",
    titulo: "Tabla de posiciones",
    texto: "Se actualiza con cada resultado y aplica los criterios de desempate.",
  },
  {
    icono: "🏆",
    titulo: "Eliminatoria con penales",
    texto: "Cruces que avanzan solos y definición por penales cuando hay empate.",
  },
  {
    icono: "🔗",
    titulo: "Enlace para compartir",
    texto: "Lo mandas por WhatsApp y se abre sin registrarse.",
  },
  {
    icono: "🖼️",
    titulo: "Tarjetas para descargar",
    texto: "Resultados y tablas en imagen, listas para publicar.",
  },
  {
    icono: "📱",
    titulo: "Hecha para el celular",
    texto: "Se usa y se instala desde el teléfono, sin complicaciones.",
  },
];

export default async function Home() {
  const supabase = await createClient();

  // Quien ya inició sesión va directo a sus campeonatos
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }

  const [{ count: totalCampeonatos }, { count: totalEquipos }, { count: totalJugadores }] =
    await Promise.all([
      supabase.from("campeonatos").select("*", { count: "exact", head: true }),
      supabase.from("equipos").select("*", { count: "exact", head: true }),
      supabase.from("jugadores").select("*", { count: "exact", head: true }),
    ]);

  return (
    <div className="flex flex-col flex-1">
      {/* Portada */}
      <section className="relative overflow-hidden bg-linear-to-br from-emerald-900 via-emerald-700 to-green-500 text-white">
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-yellow-300/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-orange-400/20 blur-3xl" />

        <div className="relative max-w-5xl mx-auto px-6 py-16 sm:py-20 text-center flex flex-col items-center gap-6">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-sm font-medium">
            <span aria-hidden="true">⚽</span> Gratis por ahora
          </span>

          <h1 className="text-4xl sm:text-5xl font-extrabold leading-tight tracking-tight max-w-2xl">
            Organiza tu campeonato sin complicarte
          </h1>
          <p className="max-w-xl text-lg text-emerald-50">
            Equipos, sorteo de grupos, calendario y tabla de posiciones en un solo lugar. Compartes un
            enlace y todos lo ven desde el celular.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 mt-2">
            <Link
              href="/register"
              className="h-12 flex items-center justify-center rounded-full bg-yellow-400 text-black px-8 font-bold shadow-lg hover:bg-yellow-300 transition-colors"
            >
              Crear mi campeonato
            </Link>
            <Link
              href="/login"
              className="h-12 flex items-center justify-center rounded-full border-2 border-white px-8 font-semibold hover:bg-white hover:text-emerald-800 transition-colors"
            >
              Ya tengo cuenta
            </Link>
          </div>

          <div className="w-full mt-6">
            <CampeonatoCercano />
          </div>
        </div>
      </section>

      {/* Números */}
      <section className="bg-white border-b">
        <div className="max-w-5xl mx-auto px-6 py-8 grid grid-cols-3 gap-3 sm:gap-6 text-center">
          <div className="rounded-xl bg-blue-50 py-4">
            <p className="text-3xl font-extrabold text-blue-700">{totalCampeonatos ?? 0}</p>
            <p className="text-xs sm:text-sm text-blue-900/70 mt-1">Campeonatos</p>
          </div>
          <div className="rounded-xl bg-emerald-50 py-4">
            <p className="text-3xl font-extrabold text-emerald-700">{totalEquipos ?? 0}</p>
            <p className="text-xs sm:text-sm text-emerald-900/70 mt-1">Equipos inscritos</p>
          </div>
          <div className="rounded-xl bg-orange-50 py-4">
            <p className="text-3xl font-extrabold text-orange-600">{totalJugadores ?? 0}</p>
            <p className="text-xs sm:text-sm text-orange-900/70 mt-1">Jugadores registrados</p>
          </div>
        </div>
      </section>

      {/* Cómo funciona */}
      <section className="bg-zinc-50 py-16">
        <div className="max-w-5xl mx-auto px-6">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-center mb-2">
            Así de fácil
          </h2>
          <p className="text-center text-zinc-600 mb-10">
            Cuatro pasos y tu campeonato está en marcha.
          </p>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {pasos.map((paso) => (
              <div
                key={paso.numero}
                className="rounded-2xl bg-white border border-zinc-200 p-5 shadow-sm"
              >
                <span
                  className={
                    "flex h-10 w-10 items-center justify-center rounded-full text-white font-bold " +
                    paso.color
                  }
                >
                  {paso.numero}
                </span>
                <h3 className="mt-3 font-bold">{paso.titulo}</h3>
                <p className="mt-1 text-sm text-zinc-600">{paso.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Funciones */}
      <section className="bg-white py-16">
        <div className="max-w-5xl mx-auto px-6">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-center mb-10">
            Todo lo que necesita tu torneo
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {funciones.map((f) => (
              <div
                key={f.titulo}
                className="rounded-2xl border border-emerald-100 bg-emerald-50/40 p-5"
              >
                <span className="text-3xl" aria-hidden="true">
                  {f.icono}
                </span>
                <h3 className="mt-2 font-bold text-emerald-900">{f.titulo}</h3>
                <p className="mt-1 text-sm text-zinc-600">{f.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Llamado final */}
      <section className="bg-linear-to-r from-orange-500 to-yellow-400">
        <div className="max-w-3xl mx-auto px-6 py-14 text-center flex flex-col items-center gap-4">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-black">
            ¿Organizas torneos de fútbol?
          </h2>
          <p className="text-black/80 max-w-md">
            Deja las hojas de cálculo. Crea tu campeonato gratis y gestiona todo desde el celular.
          </p>
          <Link
            href="/register"
            className="h-12 flex items-center justify-center rounded-full bg-black text-white px-8 font-bold hover:bg-zinc-800 transition-colors mt-2"
          >
            Empezar ahora
          </Link>
        </div>
      </section>

      {/* Contacto */}
      <section className="bg-emerald-950 text-white py-14">
        <div className="max-w-2xl mx-auto px-6 text-center flex flex-col items-center gap-3">
          <h2 className="text-2xl font-bold">¿Tienes alguna pregunta?</h2>
          <p className="text-emerald-100">Escríbenos y te respondemos lo antes posible.</p>
          <a
            href={"https://wa.me/" + WHATSAPP_NUMERO}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-green-500 text-white rounded-full px-6 py-3 font-semibold hover:bg-green-600 transition-colors mt-2"
          >
            Chat en WhatsApp
          </a>
        </div>
      </section>

      <footer className="bg-zinc-100 py-8 border-t">
        <div className="max-w-5xl mx-auto px-6 flex flex-col sm:flex-row justify-between items-center gap-4 text-sm text-zinc-500">
          <p className="font-semibold text-zinc-800">⚽ Campeonato Hub</p>
          <div className="flex gap-6">
            <Link href="/login" className="hover:underline">
              Iniciar sesión
            </Link>
            <Link href="/register" className="hover:underline">
              Registrarse
            </Link>
          </div>
          <p>2026 Campeonato Hub</p>
        </div>
      </footer>
    </div>
  );
}