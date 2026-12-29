// Convierte un texto en un nombre corto apto para enlaces:
// "Copa Sudamericana Quinindé" -> "copa-sudamericana-quininde"
export function crearSlug(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50)
    .replace(/-+$/g, "");
}

// Un nombre de enlace es válido si tiene entre 3 y 50 caracteres: letras, números y guiones
export function slugValido(slug: string): boolean {
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) && slug.length >= 3 && slug.length <= 50;
}