"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { agregarMiembro, quitarMiembro } from "./actions";

type Rol = "administrador" | "anotador";

export type Miembro = {
  usuario_id: string;
  nombre: string | null;
  correo: string;
  rol: Rol;
};

const ROL_TEXTO: Record<Rol, string> = {
  administrador: "Administrador",
  anotador: "Anotador",
};

const ROL_CLASES: Record<Rol, string> = {
  administrador: "bg-blue-600 text-white",
  anotador: "bg-amber-500 text-white",
};

export default function EquipoGestion({
  campeonatoId,
  miembros,
}: {
  campeonatoId: string;
  miembros: Miembro[];
}) {
  const router = useRouter();
  const [correo, setCorreo] = useState("");
  const [rol, setRol] = useState<Rol>("anotador");
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [quitando, setQuitando] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function dar() {
    setMensaje(null);
    setError(null);

    startTransition(async () => {
      const r = await agregarMiembro(campeonatoId, correo, rol);
      if (r?.error) {
        setError(r.error);
      } else {
        setMensaje(`Listo: ${correo.trim()} ahora es ${ROL_TEXTO[rol].toLowerCase()}.`);
        setCorreo("");
        router.refresh();
      }
    });
  }

  function cambiarRol(m: Miembro, nuevo: Rol) {
    if (nuevo === m.rol) return;
    setMensaje(null);
    setError(null);

    startTransition(async () => {
      const r = await agregarMiembro(campeonatoId, m.correo, nuevo);
      if (r?.error) {
        setError(r.error);
      } else {
        setMensaje(`Ahora ${m.nombre || m.correo} es ${ROL_TEXTO[nuevo].toLowerCase()}.`);
        router.refresh();
      }
    });
  }

  function quitar(m: Miembro) {
    if (!window.confirm(`¿Quitar el acceso a ${m.nombre || m.correo}?`)) return;
    setMensaje(null);
    setError(null);
    setQuitando(m.usuario_id);

    startTransition(async () => {
      const r = await quitarMiembro(campeonatoId, m.usuario_id);
      setQuitando(null);
      if (r?.error) {
        setError(r.error);
      } else {
        setMensaje("Acceso quitado.");
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Equipo de gestión</h2>
        <p className="text-sm text-gray-500">
          Da acceso a otras personas para que gestionen este campeonato desde su propia cuenta,
          sin entrar desde la tuya.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4">
          <p className="font-bold text-blue-800">🛠️ Administrador</p>
          <p className="text-sm text-blue-900/80 mt-1">
            Gestiona equipos, jugadores, grupos, partidos, resultados, fechas y eliminatoria. No
            puede borrar el campeonato, cambiar sus datos ni dar acceso a otras personas.
          </p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="font-bold text-amber-800">📝 Anotador</p>
          <p className="text-sm text-amber-900/80 mt-1">
            Solo pone resultados y edita fechas y horas de los partidos. No crea ni borra nada.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm space-y-3">
        <p className="font-semibold">Agregar a alguien</p>
        <p className="text-xs text-gray-500">
          La persona debe tener cuenta en Campeonato Hub. Escribe el correo con el que se registró.
        </p>

        <div className="flex flex-wrap gap-2">
          <input
            type="email"
            value={correo}
            onChange={(ev) => setCorreo(ev.target.value)}
            placeholder="correo@ejemplo.com"
            className="flex-1 min-w-[220px] border border-zinc-300 rounded-lg px-3 py-2 text-sm"
          />
          <select
            value={rol}
            onChange={(ev) => setRol(ev.target.value as Rol)}
            className="border border-zinc-300 rounded-lg px-3 py-2 text-sm bg-white"
          >
            <option value="anotador">Anotador</option>
            <option value="administrador">Administrador</option>
          </select>
          <button
            type="button"
            onClick={dar}
            disabled={isPending || correo.trim() === ""}
            className="bg-emerald-600 text-white text-sm font-bold rounded-lg px-5 py-2 hover:bg-emerald-700 disabled:opacity-50"
          >
            {isPending && quitando === null ? "Guardando..." : "Dar acceso"}
          </button>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}
        {mensaje && <p className="text-sm text-green-700">{mensaje}</p>}
      </div>

      <div className="space-y-2">
        <p className="font-semibold">
          Personas con acceso <span className="text-gray-400 font-normal">({miembros.length})</span>
        </p>

        {miembros.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-emerald-200 bg-white p-6 text-center text-sm text-gray-500">
            Todavía no has dado acceso a nadie. Solo tú gestionas este campeonato.
          </div>
        ) : (
          miembros.map((m) => (
            <div
              key={m.usuario_id}
              className="rounded-2xl border border-zinc-200 bg-white p-3 shadow-sm flex flex-wrap items-center gap-3"
            >
              <div className="flex-1 min-w-[180px]">
                <p className="font-semibold text-sm">{m.nombre || "Sin nombre"}</p>
                <p className="text-xs text-gray-500 break-all">{m.correo}</p>
              </div>

              <span
                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${ROL_CLASES[m.rol]}`}
              >
                {ROL_TEXTO[m.rol]}
              </span>

              <select
                value={m.rol}
                onChange={(ev) => cambiarRol(m, ev.target.value as Rol)}
                disabled={isPending}
                className="border border-zinc-300 rounded-lg px-2 py-1 text-xs bg-white"
              >
                <option value="anotador">Anotador</option>
                <option value="administrador">Administrador</option>
              </select>

              <button
                type="button"
                onClick={() => quitar(m)}
                disabled={isPending}
                className="text-xs text-red-600 hover:underline disabled:opacity-50"
              >
                {quitando === m.usuario_id ? "Quitando..." : "Quitar acceso"}
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}