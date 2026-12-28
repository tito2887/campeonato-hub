import Link from "next/link";
import { createClient } from "@/lib/supabase-server";
import EquipoGestion, { type Miembro } from "./EquipoGestion";

export default async function EquipoGestionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: campeonatoId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: campeonato } = await supabase
    .from("campeonatos")
    .select("organizador_id")
    .eq("id", campeonatoId)
    .single();

  // Solo el organizador (dueño) administra quién tiene acceso
  if (!user || !campeonato || campeonato.organizador_id !== user.id) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
        <p className="text-amber-800 mb-3">
          Solo el organizador del campeonato puede dar o quitar acceso.
        </p>
        <Link
          href={`/dashboard/editar/${campeonatoId}`}
          className="text-sm font-semibold text-emerald-700 hover:underline"
        >
          ← Volver al resumen
        </Link>
      </div>
    );
  }

  const { data } = await supabase.rpc("listar_miembros", { p_campeonato: campeonatoId });

  const miembros: Miembro[] = ((data ?? []) as any[]).map((m) => ({
    usuario_id: m.usuario_id as string,
    nombre: (m.nombre ?? null) as string | null,
    correo: m.correo as string,
    rol: m.rol as "administrador" | "anotador",
  }));

  return <EquipoGestion campeonatoId={campeonatoId} miembros={miembros} />;
}