"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";
import { crearSlug, slugValido } from "@/lib/slug";

type ClienteSupabase = Awaited<ReturnType<typeof createClient>>;

// ¿Otro campeonato ya usa este nombre de enlace?
async function slugEnUso(supabase: ClienteSupabase, slug: string, propioId: string) {
  const { data } = await supabase
    .from("campeonatos")
    .select("id")
    .eq("slug", slug)
    .neq("id", propioId)
    .limit(1);
  return (data ?? []).length > 0;
}

export async function editarCampeonato(formData: FormData) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const campeonatoId = formData.get("campeonato_id") as string;
  const nombre = formData.get("nombre") as string;
  const categoria = formData.get("categoria") as string;
  const descripcion = formData.get("descripcion") as string;
  const lema = ((formData.get("lema") as string) ?? "").trim();
  const socio = formData.get("socio") as string;
  const provincia = formData.get("provincia") as string;
  const canton = formData.get("canton") as string;
  const parroquia = formData.get("parroquia") as string;

  // Nombre corto del enlace: lo que escribió el organizador (limpio) o uno armado con el nombre
  const slugEscrito = crearSlug(((formData.get("slug") as string) ?? "").trim());
  let slug: string;

  if (slugEscrito) {
    if (!slugValido(slugEscrito)) {
      throw new Error(
        "El nombre del enlace debe tener entre 3 y 50 caracteres, con letras, números y guiones."
      );
    }
    if (await slugEnUso(supabase, slugEscrito, campeonatoId)) {
      throw new Error("Ese nombre de enlace ya lo usa otro campeonato. Prueba con otro.");
    }
    slug = slugEscrito;
  } else {
    const baseNombre = crearSlug(nombre);
    const base =
      baseNombre.length >= 3 ? baseNombre : "campeonato" + (baseNombre ? "-" + baseNombre : "");
    slug = base;
    let n = 2;
    while ((await slugEnUso(supabase, slug, campeonatoId)) && n < 50) {
      slug = `${base.slice(0, 45)}-${n}`;
      n++;
    }
  }

  const { error } = await supabase
    .from("campeonatos")
    .update({
      nombre,
      categoria,
      descripcion,
      lema: lema || null,
      slug,
      socio,
      provincia,
      canton,
      parroquia: parroquia || null,
    })
    .eq("id", campeonatoId)
    .eq("organizador_id", user.id);

  if (error) {
    if (error.code === "23505") {
      throw new Error("Ese nombre de enlace ya lo usa otro campeonato. Prueba con otro.");
    }
    throw new Error("No se pudo actualizar el campeonato: " + error.message);
  }

  redirect("/dashboard");
}