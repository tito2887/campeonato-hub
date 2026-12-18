"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import CerrarSesionBoton from "@/components/CerrarSesionBoton";

const base = "px-3 py-2 rounded-lg text-sm font-medium transition";
const inactivo = "text-zinc-700 hover:bg-emerald-50 hover:text-emerald-800";
const activo = "bg-emerald-100 text-emerald-800";
const boton =
  "px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm";

export default function NavbarMenu({
  logueado,
  nombre,
}: {
  logueado: boolean;
  nombre: string | null;
}) {
  const [abierto, setAbierto] = useState(false);
  const pathname = usePathname() ?? "";

  const enMisCampeonatos =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/editar");
  const enCampeonatos = pathname.startsWith("/campeonatos");
  const enLogin = pathname.startsWith("/login");

  function cerrar() {
    setAbierto(false);
  }

  return (
    <div className="relative">
      {/* Botón hamburguesa, solo visible en móvil */}
      <button
        onClick={() => setAbierto(!abierto)}
        className="sm:hidden flex flex-col gap-1.5 p-2"
        aria-label="Abrir menú"
        aria-expanded={abierto}
      >
        <span className="w-6 h-0.5 bg-emerald-700"></span>
        <span className="w-6 h-0.5 bg-emerald-700"></span>
        <span className="w-6 h-0.5 bg-emerald-700"></span>
      </button>

      {/* Escritorio */}
      <div className="hidden sm:flex items-center gap-2">
        {logueado ? (
          <>
            <Link
              href="/dashboard"
              className={base + " " + (enMisCampeonatos ? activo : inactivo)}
            >
              Mis campeonatos
            </Link>
            <Link href="/dashboard/nuevo" className={boton}>
              + Crear campeonato
            </Link>
            <span className="text-sm text-zinc-500 px-2">Hola, {nombre}</span>
            <CerrarSesionBoton />
          </>
        ) : (
          <>
            <Link
              href="/campeonatos"
              className={base + " " + (enCampeonatos ? activo : inactivo)}
            >
              Campeonatos
            </Link>
            <Link
              href="/login"
              className={base + " " + (enLogin ? activo : inactivo)}
            >
              Iniciar sesión
            </Link>
            <Link href="/register" className={boton}>
              Registrarse
            </Link>
          </>
        )}
      </div>

      {/* Menú desplegable en móvil */}
      {abierto && (
        <div className="sm:hidden absolute right-0 top-full mt-2 bg-white border border-emerald-100 rounded-xl shadow-lg py-2 w-56 z-50 flex flex-col text-sm">
          {logueado ? (
            <>
              <p className="px-4 py-2 text-zinc-500">Hola, {nombre}</p>
              <Link
                href="/dashboard"
                onClick={cerrar}
                className={
                  "px-4 py-2 " +
                  (enMisCampeonatos
                    ? "bg-emerald-100 text-emerald-800 font-medium"
                    : "hover:bg-emerald-50")
                }
              >
                Mis campeonatos
              </Link>
              <Link
                href="/dashboard/nuevo"
                onClick={cerrar}
                className="mx-3 my-2 text-center px-4 py-2 rounded-lg font-semibold bg-emerald-600 text-white"
              >
                + Crear campeonato
              </Link>
              <div className="px-4 py-2">
                <CerrarSesionBoton />
              </div>
            </>
          ) : (
            <>
              <Link
                href="/campeonatos"
                onClick={cerrar}
                className={
                  "px-4 py-2 " +
                  (enCampeonatos
                    ? "bg-emerald-100 text-emerald-800 font-medium"
                    : "hover:bg-emerald-50")
                }
              >
                Campeonatos
              </Link>
              <Link
                href="/login"
                onClick={cerrar}
                className={
                  "px-4 py-2 " +
                  (enLogin
                    ? "bg-emerald-100 text-emerald-800 font-medium"
                    : "hover:bg-emerald-50")
                }
              >
                Iniciar sesión
              </Link>
              <Link
                href="/register"
                onClick={cerrar}
                className="mx-3 my-2 text-center px-4 py-2 rounded-lg font-semibold bg-emerald-600 text-white"
              >
                Registrarse
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}