"use server";

import { createClient } from "@/lib/supabase-server";
import { revalidatePath } from "next/cache";

function refrescar(campeonatoId: string) {
  revalidatePath(`/dashboard/editar/${campeonatoId}/equipos`);
  revalidatePath(`/dashboard/editar/${campeonatoId}/partidos`);
  revalidatePath(`/dashboard/editar/${campeonatoId}/resultados`);
  revalidatePath(`/dashboard/editar/${campeonatoId}`);
  revalidatePath(`/campeonatos/${campeonatoId}`);
}

export async function crearEquipo(campeonatoId: string, formData: FormData) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "No autorizado" };
  }

  const nombre = formData.get("nombre") as string;
  const archivo = formData.get("escudo") as File;

  if (!nombre || nombre.trim() === "") {
    return { error: "El nombre del equipo es obligatorio." };
  }

  let escudoUrl: string | null = null;

  if (archivo && archivo.size > 0) {
    const extension = archivo.name.split(".").pop();
    const nombreArchivo = `${campeonatoId}/${crypto.randomUUID()}.${extension}`;

    const { error: errorSubida } = await supabase.storage
      .from("escudos")
      .upload(nombreArchivo, archivo);

    if (errorSubida) {
      return { error: `No se pudo subir la imagen: ${errorSubida.message}` };
    }

    const { data: urlPublica } = supabase.storage
      .from("escudos")
      .getPublicUrl(nombreArchivo);

    escudoUrl = urlPublica.publicUrl;
  }

  const { error: errorInsercion } = await supabase.from("equipos").insert({
    campeonato_id: campeonatoId,
    nombre: nombre.trim(),
    escudo_url: escudoUrl,
  });

  if (errorInsercion) {
    return { error: `No se pudo crear el equipo: ${errorInsercion.message}` };
  }

  refrescar(campeonatoId);
  return { success: true };
}

// Cambia el nombre de un equipo y/o su escudo (subir uno nuevo o quitar el actual)
export async function actualizarEquipo(
  equipoId: string,
  campeonatoId: string,
  formData: FormData
) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "No autorizado" };
  }

  const nombre = ((formData.get("nombre") as string | null) ?? "").trim();
  if (nombre === "") {
    return { error: "El nombre del equipo es obligatorio." };
  }

  const archivo = formData.get("escudo");
  const quitarEscudo = formData.get("quitarEscudo") === "on";

  const { data: actual, error: errorActual } = await supabase
    .from("equipos")
    .select("escudo_url")
    .eq("id", equipoId)
    .eq("campeonato_id", campeonatoId)
    .single();

  if (errorActual || !actual) {
    return { error: "No se encontró el equipo." };
  }

  const escudoAnterior: string | null = actual.escudo_url ?? null;
  let escudoUrl: string | null = escudoAnterior;

  if (archivo instanceof File && archivo.size > 0) {
    const extension = archivo.name.split(".").pop() || "png";
    const nombreArchivo = `${campeonatoId}/${crypto.randomUUID()}.${extension}`;

    const { error: errorSubida } = await supabase.storage
      .from("escudos")
      .upload(nombreArchivo, archivo);

    if (errorSubida) {
      return { error: `No se pudo subir la imagen: ${errorSubida.message}` };
    }

    const { data: urlPublica } = supabase.storage
      .from("escudos")
      .getPublicUrl(nombreArchivo);

    escudoUrl = urlPublica.publicUrl;
  } else if (quitarEscudo) {
    escudoUrl = null;
  }

  const { data: filas, error: errorActualizar } = await supabase
    .from("equipos")
    .update({ nombre, escudo_url: escudoUrl })
    .eq("id", equipoId)
    .eq("campeonato_id", campeonatoId)
    .select("id");

  if (errorActualizar) {
    return { error: `No se pudo guardar el equipo: ${errorActualizar.message}` };
  }

  if (!filas || filas.length === 0) {
    return { error: "No se pudo guardar el equipo (sin permiso)." };
  }

  // Si el escudo cambió, se borra el archivo anterior del almacenamiento (si no se puede, no importa)
  if (escudoAnterior && escudoAnterior !== escudoUrl) {
    const marca = "/escudos/";
    const posicion = escudoAnterior.indexOf(marca);
    if (posicion !== -1) {
      const ruta = decodeURIComponent(escudoAnterior.slice(posicion + marca.length));
      await supabase.storage.from("escudos").remove([ruta]);
    }
  }

  refrescar(campeonatoId);
  return { success: true };
}

export async function eliminarEquipo(equipoId: string, campeonatoId: string) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "No autorizado" };
  }

  const { error } = await supabase.from("equipos").delete().eq("id", equipoId);

  if (error) {
    return { error: `No se pudo eliminar el equipo: ${error.message}` };
  }

  refrescar(campeonatoId);
  return { success: true };
}