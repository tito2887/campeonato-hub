"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function TabsNav({ campeonatoId }: { campeonatoId: string }) {
  const pathname = usePathname() ?? "";
  const base = `/dashboard/editar/${campeonatoId}`;

  const tabs = [
    { href: base, icono: "🏠", label: "Resumen", exacto: true, tambien: [] as string[] },
    { href: `${base}/equipos`, icono: "👥", label: "Equipos y jugadores", tambien: [] as string[] },
    {
      href: `${base}/partidos`,
      icono: "📅",
      label: "Partidos",
      tambien: [`${base}/sorteo`, `${base}/resultados`],
    },
    { href: `${base}/eliminatoria`, icono: "🏆", label: "Eliminatoria", tambien: [] as string[] },
    { href: `${base}/datos`, icono: "⚙️", label: "Datos del campeonato", tambien: [] as string[] },
  ];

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