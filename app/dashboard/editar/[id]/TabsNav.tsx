"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type RolGestion = "organizador" | "administrador" | "anotador";

type Pestana = {
  href: string;
  icono: string;
  label: string;
  exacto?: boolean;
  tambien: string[];
  roles: RolGestion[];
};

// En el celular es una barra horizontal; en pantallas grandes es un menú vertical a la izquierda
export default function TabsNav({
  campeonatoId,
  rol = "organizador",
}: {
  campeonatoId: string;
  rol?: RolGestion;
}) {
  const pathname = usePathname() ?? "";
  const base = `/dashboard/editar/${campeonatoId}`;

  const todas: Pestana[] = [
    {
      href: base,
      icono: "🏠",
      label: "Resumen",
      exacto: true,
      tambien: [],
      roles: ["organizador", "administrador", "anotador"],
    },
    {
      href: `${base}/equipos`,
      icono: "👥",
      label: "Equipos y jugadores",
      tambien: [],
      roles: ["organizador", "administrador"],
    },
    {
      href: `${base}/partidos`,
      icono: "📅",
      label: "Partidos",
      tambien: [`${base}/sorteo`, `${base}/resultados`],
      roles: ["organizador", "administrador", "anotador"],
    },
    {
      href: `${base}/eliminatoria`,
      icono: "🏆",
      label: "Eliminatoria",
      tambien: [],
      roles: ["organizador", "administrador"],
    },
    {
      href: `${base}/equipo`,
      icono: "🤝",
      label: "Equipo de gestión",
      tambien: [],
      roles: ["organizador"],
    },
    {
      href: `${base}/datos`,
      icono: "⚙️",
      label: "Configuración",
      tambien: [],
      roles: ["organizador"],
    },
  ];

  const tabs = todas.filter((t) => t.roles.includes(rol));

  return (
    <nav
      aria-label="Secciones del campeonato"
      className="flex gap-2 overflow-x-auto rounded-xl border border-emerald-100 bg-white p-2 shadow-sm lg:flex-col lg:gap-1 lg:overflow-visible lg:p-3"
    >
      <p className="hidden lg:block text-[10px] font-bold uppercase tracking-widest text-emerald-700/70 px-3 pt-1 pb-2">
        Menú
      </p>

      {tabs.map((tab) => {
        const activo = tab.exacto
          ? pathname === tab.href
          : [tab.href, ...tab.tambien].some((ruta) => pathname.startsWith(ruta));

        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={activo ? "page" : undefined}
            className={
              "shrink-0 flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition lg:px-3 lg:py-2.5 " +
              (activo
                ? "bg-emerald-600 text-white shadow"
                : "text-emerald-900 hover:bg-emerald-50")
            }
          >
            <span aria-hidden="true" className="w-5 text-center">
              {tab.icono}
            </span>
            <span>{tab.label}</span>
          </Link>
        );
      })}

      <div className="hidden lg:block border-t border-emerald-100 my-1" />

      <Link
        href={`/campeonatos/${campeonatoId}`}
        target="_blank"
        className="shrink-0 flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50 transition lg:px-3 lg:py-2.5"
      >
        <span aria-hidden="true" className="w-5 text-center">
          🌐
        </span>
        <span>Ver página pública</span>
      </Link>
    </nav>
  );
}