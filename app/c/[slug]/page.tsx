import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase-server";
import CampeonatoPublicoPage, {
  generateMetadata as metadataPublica,
} from "@/app/campeonatos/[id]/page";

// Busca el campeonato por su nombre corto de enlace
async function idDeSlug(slug: string): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("campeonatos")
    .select("id")
    .eq("slug", slug.toLowerCase())
    .maybeSingle();
  return (data?.id ?? null) as string | null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const id = await idDeSlug(slug);
  if (!id) return { title: "Campeonato" };
  return metadataPublica({ params: Promise.resolve({ id }) });
}

// La misma página pública, pero con el enlace corto: /c/copa-sudamericana-quininde
export default async function CampeonatoPorSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const id = await idDeSlug(slug);
  if (!id) notFound();
  return CampeonatoPublicoPage({ params: Promise.resolve({ id }) });
}