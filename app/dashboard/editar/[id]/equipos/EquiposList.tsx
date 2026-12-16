"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { eliminarEquipo, actualizarEquipo } from "./actions";

type Equipo = {
  id: string;
  nombre: string;
  escudo_url: string | null;
};

// Reduce la imagen a un máximo de 512 px (sin cortarla) para que suba rápido y no pase del límite de 1 MB
async function reducirImagen(archivo: File, maximo = 512): Promise<File> {
  if (!archivo.type.startsWith("image/")) return archivo;

  try {
    const imagen = await createImageBitmap(archivo);
    const escala = Math.min(1, maximo / Math.max(imagen.width, imagen.height));

    if (escala === 1 && archivo.size <= 900 * 1024) {
      return archivo;
    }

    const ancho = Math.max(1, Math.round(imagen.width * escala));
    const alto = Math.max(1, Math.round(imagen.height * escala));

    const lienzo = document.createElement("canvas");
    lienzo.width = ancho;
    lienzo.height = alto;
    const contexto = lienzo.getContext("2d");
    if (!contexto) return archivo;
    contexto.drawImage(imagen, 0, 0, ancho, alto);

    const tipo = archivo.type === "image/jpeg" ? "image/jpeg" : "image/png";
    const blob: Blob | null = await new Promise((resolver) =>
      lienzo.toBlob(resolver, tipo, 0.9)
    );
    if (!blob) return archivo;

    const extension = tipo === "image/jpeg" ? "jpg" : "png";
    return new File([blob], `escudo.${extension}`, { type: tipo });
  } catch {
    return archivo;
  }
}

// El escudo se muestra COMPLETO (object-contain), sin recortar los bordes
function Escudo({ url, nombre, tam = 40 }: { url: string | null; nombre: string; tam?: number }) {
  const estilo = { width: tam, height: tam };
  if (url) {
    return (
      <div
        style={estilo}
        className="rounded-lg bg-white border border-gray-200 flex items-center justify-center shrink-0 overflow-hidden"
      >
        <img src={url} alt={nombre} className="w-full h-full object-contain p-0.5" />
      </div>
    );
  }
  return (
    <div
      style={estilo}
      className="rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center text-xs text-gray-500 shrink-0"
    >
      S/E
    </div>
  );
}

function FilaEdicion({
  equipo,
  campeonatoId,
  onCerrar,
}: {
  equipo: Equipo;
  campeonatoId: string;
  onCerrar: () => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [vistaPrevia, setVistaPrevia] = useState<string | null>(null);
  const [nombreArchivo, setNombreArchivo] = useState<string | null>(null);
  const [quitar, setQuitar] = useState(false);
  const entradaArchivo = useRef<HTMLInputElement>(null);

  // Libera la vista previa cuando se cambia de imagen o se cierra el formulario
  useEffect(() => {
    return () => {
      if (vistaPrevia) URL.revokeObjectURL(vistaPrevia);
    };
  }, [vistaPrevia]);

  function elegirFoto() {
    entradaArchivo.current?.click();
  }

  async function guardar(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    setError(null);

    const datos = new FormData(ev.currentTarget);
    const archivo = datos.get("escudo");
    if (archivo instanceof File && archivo.size > 0) {
      datos.set("escudo", await reducirImagen(archivo));
    }

    startTransition(async () => {
      const resultado = await actualizarEquipo(equipo.id, campeonatoId, datos);
      if (resultado?.error) {
        setError(resultado.error);
      } else {
        onCerrar();
      }
    });
  }

  const escudoMostrado = quitar ? null : vistaPrevia ?? equipo.escudo_url;

  return (
    <form onSubmit={guardar} className="border-2 border-blue-500 rounded-lg p-3 space-y-3">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={elegirFoto}
          title="Toca para elegir una foto"
          className="shrink-0 rounded-lg hover:ring-2 hover:ring-blue-400"
        >
          <Escudo url={escudoMostrado} nombre={equipo.nombre} tam={72} />
        </button>

        <div className="flex-1 min-w-0 space-y-2">
          <input
            name="nombre"
            type="text"
            defaultValue={equipo.nombre}
            required
            className="w-full border rounded px-3 py-2 text-sm"
            placeholder="Nombre del equipo"
          />

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={elegirFoto}
              className="border text-sm px-3 py-1.5 rounded hover:bg-zinc-50"
            >
              {equipo.escudo_url || vistaPrevia ? "Cambiar foto" : "Elegir foto"}
            </button>
            <span className="text-xs text-gray-500 truncate">
              {nombreArchivo ?? "Toca el escudo o el botón para buscar la imagen"}
            </span>
          </div>

          <input
            ref={entradaArchivo}
            name="escudo"
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(ev) => {
              const archivo = ev.target.files?.[0];
              setVistaPrevia(archivo ? URL.createObjectURL(archivo) : null);
              setNombreArchivo(archivo ? archivo.name : null);
              if (archivo) setQuitar(false);
            }}
          />
        </div>
      </div>

      {equipo.escudo_url && !vistaPrevia && (
        <label className="flex items-center gap-2 text-sm text-gray-600">
          <input
            type="checkbox"
            name="quitarEscudo"
            checked={quitar}
            onChange={(ev) => setQuitar(ev.target.checked)}
          />
          Quitar el escudo actual
        </label>
      )}

      {error && <p className="text-red-600 text-sm">{error}</p>}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={isPending}
          className="bg-blue-600 text-white text-sm px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
        >
          {isPending ? "Guardando..." : "Guardar"}
        </button>
        <button
          type="button"
          onClick={onCerrar}
          disabled={isPending}
          className="border text-sm px-4 py-2 rounded hover:bg-zinc-50 disabled:opacity-50"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}

export default function EquiposList({
  equipos,
  campeonatoId,
}: {
  equipos: Equipo[];
  campeonatoId: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [editandoId, setEditandoId] = useState<string | null>(null);

  function manejarEliminar(equipoId: string) {
    if (!confirm("¿Eliminar este equipo? Se borrarán también sus jugadores.")) return;
    startTransition(() => {
      eliminarEquipo(equipoId, campeonatoId);
    });
  }

  if (equipos.length === 0) {
    return <p className="text-gray-500">Todavía no hay equipos inscritos en este campeonato.</p>;
  }

  return (
    <div className="grid gap-3">
      {equipos.map((equipo) =>
        editandoId === equipo.id ? (
          <FilaEdicion
            key={equipo.id}
            equipo={equipo}
            campeonatoId={campeonatoId}
            onCerrar={() => setEditandoId(null)}
          />
        ) : (
          <div
            key={equipo.id}
            className="flex items-center justify-between gap-2 border rounded-lg p-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Escudo url={equipo.escudo_url} nombre={equipo.nombre} tam={48} />
              <span className="font-medium truncate">{equipo.nombre}</span>
            </div>

            <div className="flex gap-3 shrink-0">
              <button
                onClick={() => setEditandoId(equipo.id)}
                disabled={isPending}
                className="text-blue-600 text-sm hover:underline disabled:opacity-50"
              >
                Editar
              </button>
              <Link
                href={`/dashboard/editar/${campeonatoId}/equipos/${equipo.id}/jugadores`}
                className="text-blue-600 text-sm hover:underline"
              >
                Ver jugadores
              </Link>
              <button
                onClick={() => manejarEliminar(equipo.id)}
                disabled={isPending}
                className="text-red-600 text-sm hover:underline disabled:opacity-50"
              >
                Eliminar
              </button>
            </div>
          </div>
        )
      )}
    </div>
  );
}