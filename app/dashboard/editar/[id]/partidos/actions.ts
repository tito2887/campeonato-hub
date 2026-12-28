"use server";

import { createClient } from "@/lib/supabase-server";
import { revalidatePath } from "next/cache";

const SIN_PERMISO = "No tienes permiso para hacer este cambio en este campeonato.";

export async function eliminarFecha(
  campeonatoId: string,
  numeroGrupo: number,
  numeroJornada: number
) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "No autorizado" };
  }

  const { data, error } = await supabase
    .from("partidos")
    .delete()
    .eq("campeonato_id", campeonatoId)
    .eq("grupo", numeroGrupo)
    .eq("jornada", numeroJornada)
    .eq("fase", "grupos")
    .select("id");

  if (error) {
    return { error: `No se pudo eliminar la fecha: ${error.message}` };
  }

  // Si las reglas de la base de datos no te dejan borrar, no da error: simplemente no borra nada
  if (!data || data.length === 0) {
    return { error: SIN_PERMISO };
  }

  revalidatePath(`/dashboard/editar/${campeonatoId}/partidos`);
  return { success: true };
}

export async function agregarFecha(
  campeonatoId: string,
  numeroGrupo: number,
  numeroJornada: number,
  partidos: { local: string; visitante: string }[]
) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "No autorizado" };
  }

  const validos = partidos.filter((p) => p.local && p.visitante && p.local !== p.visitante);

  if (validos.length === 0) {
    return { error: "Agrega al menos un partido con 2 equipos distintos." };
  }

  const paraInsertar = validos.map((p) => ({
    campeonato_id: campeonatoId,
    equipo_local_id: p.local,
    equipo_visitante_id: p.visitante,
    grupo: numeroGrupo,
    jornada: numeroJornada,
    fase: "grupos",
    vuelta: "unico",
  }));

  const { error } = await supabase.from("partidos").insert(paraInsertar);

  if (error) {
    return { error: `No se pudo agregar la fecha: ${error.message}` };
  }

  revalidatePath(`/dashboard/editar/${campeonatoId}/partidos`);
  return { success: true };
}

// Pone el mismo día a todos los partidos de un grupo en una fecha (la hora de cada partido no se toca)
export async function fijarDiaDeGrupo(
  campeonatoId: string,
  numeroGrupo: number,
  numeroJornada: number,
  dia: string | null
) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "No autorizado" };
  }

  if (dia !== null && !/^\d{4}-\d{2}-\d{2}$/.test(dia)) {
    return { error: "El día no es válido." };
  }

  const { data, error } = await supabase
    .from("partidos")
    .update({ fecha: dia })
    .eq("campeonato_id", campeonatoId)
    .eq("grupo", numeroGrupo)
    .eq("jornada", numeroJornada)
    .eq("fase", "grupos")
    .select("id");

  if (error) {
    return { error: `No se pudo guardar el día: ${error.message}` };
  }

  if (!data || data.length === 0) {
    return { error: SIN_PERMISO };
  }

  revalidatePath(`/dashboard/editar/${campeonatoId}/partidos`);
  return { success: true, cambiados: data.length };
}