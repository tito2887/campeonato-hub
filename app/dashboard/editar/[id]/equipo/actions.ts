"use server";

import { createClient } from "@/lib/supabase-server";
import { revalidatePath } from "next/cache";

const MENSAJES: Record<string, string> = {
  sin_sesion: "Tu sesión se cerró. Entra de nuevo.",
  sin_permiso: "Solo el organizador del campeonato puede dar acceso.",
  rol_invalido: "Elige un nivel de acceso válido.",
  no_registrado:
    "Esa persona todavía no tiene cuenta en la app. Pídele que se registre con ese correo y vuelve a intentarlo.",
  es_organizador: "Ese correo es el tuyo: ya eres el organizador.",
};

// Da acceso (o cambia el nivel) a alguien que ya se registró en la app, buscándolo por su correo
export async function agregarMiembro(
  campeonatoId: string,
  correo: string,
  rol: "administrador" | "anotador"
) {
  const limpio = correo.trim().toLowerCase();

  if (!limpio || !limpio.includes("@")) {
    return { error: "Escribe un correo válido." };
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: MENSAJES.sin_sesion };
  }

  const { data, error } = await supabase.rpc("agregar_miembro", {
    p_campeonato: campeonatoId,
    p_correo: limpio,
    p_rol: rol,
  });

  if (error) {
    return { error: `No se pudo dar el acceso: ${error.message}` };
  }

  if (data !== "ok") {
    return { error: MENSAJES[data as string] ?? "No se pudo dar el acceso." };
  }

  revalidatePath(`/dashboard/editar/${campeonatoId}/equipo`);
  return { success: true };
}

// Quita el acceso a una persona
export async function quitarMiembro(campeonatoId: string, usuarioId: string) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: MENSAJES.sin_sesion };
  }

  const { data, error } = await supabase
    .from("campeonato_miembros")
    .delete()
    .eq("campeonato_id", campeonatoId)
    .eq("usuario_id", usuarioId)
    .select("usuario_id");

  if (error) {
    return { error: `No se pudo quitar el acceso: ${error.message}` };
  }

  if (!data || data.length === 0) {
    return { error: MENSAJES.sin_permiso };
  }

  revalidatePath(`/dashboard/editar/${campeonatoId}/equipo`);
  return { success: true };
}