import Link from "next/link";
import { createClient } from "@/lib/supabase-server";
import NavbarMenu from "@/components/NavbarMenu";

export default async function Navbar() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let nombre: string | null = null;

  if (user) {
    const { data: perfil } = await supabase
      .from("perfiles")
      .select("nombre")
      .eq("id", user.id)
      .single();

    nombre = perfil?.nombre ?? user.email ?? "Usuario";
  }

  return (
    <header className="sticky top-0 z-50 bg-white shadow-sm">
      <div className="h-1 bg-linear-to-r from-emerald-600 via-yellow-400 to-orange-500" />

      <nav className="border-b border-emerald-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <Link
            href={user ? "/dashboard" : "/"}
            className="flex items-center gap-2 font-extrabold text-lg whitespace-nowrap text-emerald-800"
          >
            <span aria-hidden="true">⚽</span>
            <span>Campeonato Hub</span>
          </Link>

          <NavbarMenu logueado={!!user} nombre={nombre} />
        </div>
      </nav>
    </header>
  );
}