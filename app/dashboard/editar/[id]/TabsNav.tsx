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
      label: "Datos del campeonato",
      tambien: [],
      roles: ["organizador"],
    },
  ];

  const tabs = todas.filter((t) => t.roles.includes(rol));

  return (
    <nav
      aria-label="Secciones del campeonato"
      className="flex gap-2 overflow-x-auto rounded-xl border border-emerald-100 bg-white p-2 shadow-sm"
    >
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
              "shrink-0 flex items-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition " +
              (activo
                ? "bg-emerald-600 text-white shadow"
                : "text-emerald-900 hover:bg-emerald-50")
            }
          >
            <span aria-hidden="true">{tab.icono}</span>
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}