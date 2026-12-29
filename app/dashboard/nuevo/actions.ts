"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";
import { crearSlug } from "@/lib/slug";

type ClienteSupabase = Awaited<ReturnType<typeof createClient>>;

async function slugEnUso(supabase: ClienteSupabase, slug: string) {
  const { data } = await supabase.from("campeonatos").select("id").eq("slug", slug).limit(1);
  return (data ?? []).length > 0;
}

export async function crearCampeonato(formData: FormData) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const nombre = formData.get("nombre") as string;
  const categoria = formData.get("categoria") as string;
  const descripcion = formData.get("descripcion") as string;
  const lema = ((formData.get("lema") as string) ?? "").trim();
  const socio = formData.get("socio") as string;
  const provincia = formData.get("provincia") as string;
  const canton = formData.get("canton") as string;
  const parroquia = formData.get("parroquia") as string;

  // Enlace corto armado con el nombre; si ya existe uno igual, se le agrega -2, -3...
  const baseNombre = crearSlug(nombre);
  const base =
    baseNombre.length >= 3 ? baseNombre : "campeonato" + (baseNombre ? "-" + baseNombre : "");
  let slug = base;
  let n = 2;
  while ((await slugEnUso(supabase, slug)) && n < 50) {
    slug = `${base.slice(0, 45)}-${n}`;
    n++;
  }

  const { error } = await supabase.from("campeonatos").insert({
    nombre,
    categoria,
    descripcion,
    lema: lema || null,
    slug,
    socio,
    provincia,
    canton,
    parroquia: parroquia || null,
    organizador_id: user.id,
  });

  if (error) {
    throw new Error("No se pudo crear el campeonato: " + error.message);
  }

  redirect("/dashboard");
}