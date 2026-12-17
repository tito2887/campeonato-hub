import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";
import TabsNav from "./TabsNav";

export default async function EditarCampeonatoLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: campeonato } = await supabase
    .from("campeonatos")
    .select("id, nombre, organizador_id")
    .eq("id", id)
    .single();

  if (!campeonato || campeonato.organizador_id !== user.id) {
    return (
      <main className="max-w-lg mx-auto px-6 py-10">
        <div className="rounded-xl border border-red-200 bg-red-50 p-5">
          <p className="text-red-700 mb-4">
            No tienes permiso para editar este campeonato.
          </p>
          <Link
            href="/dashboard"
            className="inline-block bg-emerald-600 text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-emerald-700"
          >
            ← Volver al panel
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
      <section className="rounded-2xl bg-linear-to-br from-emerald-800 via-emerald-600 to-green-500 text-white p-5 sm:p-7 shadow-lg">
        <Link
          href="/dashboard"
          className="inline-block text-sm text-emerald-100 hover:text-white mb-4"
        >
          ← Volver al panel
        </Link>

        <p className="text-xs uppercase tracking-widest text-emerald-100">
          Panel del organizador
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold mt-1 flex items-center gap-2">
          <span aria-hidden="true">⚽</span>
          <span>{campeonato.nombre}</span>
        </h1>

        <div className="flex flex-wrap gap-2 mt-5">
          <Link
            href={`/campeonatos/${campeonato.id}`}
            target="_blank"
            className="bg-white text-emerald-700 text-sm font-bold px-4 py-2 rounded-lg hover:bg-emerald-50 shadow"
          >
            Ver como lo ven los hinchas
          </Link>
        </div>
      </section>

      <div className="mt-4">
        <TabsNav campeonatoId={campeonato.id} />
      </div>

      <div className="mt-6">{children}</div>
    </main>
  );
}