export type Partido = {
  grupo: number | null;
  jugado: boolean;
  gol_local: number | null;
  gol_visitante: number | null;
  equipo_local_id: string;
  equipo_visitante_id: string;
};

export type Equipo = {
  id: string;
  nombre: string;
  grupo: number | null;
};

export type Puntos = {
  puntos_victoria: number;
  puntos_empate: number;
  puntos_derrota: number;
};

export type Fila = {
  equipoId: string;
  nombre: string;
  jj: number;
  jg: number;
  je: number;
  jp: number;
  gf: number;
  gc: number;
  dif: number;
  pts: number;
};

// Orden de la tabla (regla general del fútbol):
//   1. Puntos
//   2. Diferencia de goles
//   3. Goles a favor
//   4. Si siguen empatados: mini tabla solo con los partidos jugados entre ellos
//      (puntos, diferencia y goles de esos partidos; cuenta ida y vuelta)
//   5. Si aun así no se separan: orden alfabético (ese empate se resuelve por sorteo en persona)

function mismoEmpate(a: Fila, b: Fila): boolean {
  return a.pts === b.pts && a.dif === b.dif && a.gf === b.gf;
}

// Ordena un bloque de equipos empatados usando solo los partidos que jugaron entre ellos
function resolverBloque(bloque: Fila[], partidos: Partido[], puntos: Puntos): Fila[] {
  const ids = new Set(bloque.map((f) => f.equipoId));
  const mini: Record<string, { pts: number; gf: number; gc: number }> = {};
  for (const f of bloque) mini[f.equipoId] = { pts: 0, gf: 0, gc: 0 };

  for (const p of partidos) {
    if (!p.jugado || p.gol_local === null || p.gol_visitante === null) continue;
    if (!ids.has(p.equipo_local_id) || !ids.has(p.equipo_visitante_id)) continue;

    const l = mini[p.equipo_local_id];
    const v = mini[p.equipo_visitante_id];
    l.gf += p.gol_local;
    l.gc += p.gol_visitante;
    v.gf += p.gol_visitante;
    v.gc += p.gol_local;

    if (p.gol_local > p.gol_visitante) {
      l.pts += puntos.puntos_victoria;
      v.pts += puntos.puntos_derrota;
    } else if (p.gol_local < p.gol_visitante) {
      v.pts += puntos.puntos_victoria;
      l.pts += puntos.puntos_derrota;
    } else {
      l.pts += puntos.puntos_empate;
      v.pts += puntos.puntos_empate;
    }
  }

  return [...bloque].sort(
    (a, b) =>
      mini[b.equipoId].pts - mini[a.equipoId].pts ||
      mini[b.equipoId].gf - mini[b.equipoId].gc - (mini[a.equipoId].gf - mini[a.equipoId].gc) ||
      mini[b.equipoId].gf - mini[a.equipoId].gf ||
      a.nombre.localeCompare(b.nombre)
  );
}

export function calcularTabla(equipos: Equipo[], partidos: Partido[], puntos: Puntos): Fila[] {
  const tabla: Record<string, Fila> = {};

  for (const equipo of equipos) {
    tabla[equipo.id] = {
      equipoId: equipo.id,
      nombre: equipo.nombre,
      jj: 0,
      jg: 0,
      je: 0,
      jp: 0,
      gf: 0,
      gc: 0,
      dif: 0,
      pts: 0,
    };
  }

  for (const partido of partidos) {
    if (!partido.jugado || partido.gol_local === null || partido.gol_visitante === null) continue;

    const local = tabla[partido.equipo_local_id];
    const visitante = tabla[partido.equipo_visitante_id];
    if (!local || !visitante) continue;

    local.jj++;
    visitante.jj++;
    local.gf += partido.gol_local;
    local.gc += partido.gol_visitante;
    visitante.gf += partido.gol_visitante;
    visitante.gc += partido.gol_local;

    if (partido.gol_local > partido.gol_visitante) {
      local.jg++;
      local.pts += puntos.puntos_victoria;
      visitante.jp++;
      visitante.pts += puntos.puntos_derrota;
    } else if (partido.gol_local < partido.gol_visitante) {
      visitante.jg++;
      visitante.pts += puntos.puntos_victoria;
      local.jp++;
      local.pts += puntos.puntos_derrota;
    } else {
      local.je++;
      visitante.je++;
      local.pts += puntos.puntos_empate;
      visitante.pts += puntos.puntos_empate;
    }
  }

  for (const fila of Object.values(tabla)) {
    fila.dif = fila.gf - fila.gc;
  }

  // Orden base: puntos -> diferencia de gol -> goles a favor
  const base = Object.values(tabla).sort(
    (a, b) => b.pts - a.pts || b.dif - a.dif || b.gf - a.gf || a.nombre.localeCompare(b.nombre)
  );

  // Los grupos de equipos que siguen empatados se separan con la mini tabla entre ellos
  const resultado: Fila[] = [];
  let i = 0;
  while (i < base.length) {
    let j = i + 1;
    while (j < base.length && mismoEmpate(base[i], base[j])) j++;

    const bloque = base.slice(i, j);
    resultado.push(...(bloque.length > 1 ? resolverBloque(bloque, partidos, puntos) : bloque));
    i = j;
  }

  return resultado;
}

export default function TablaPosiciones({
  equipos,
  partidos,
  puntos,
  numeroGrupo,
}: {
  equipos: Equipo[];
  partidos: Partido[];
  puntos: Puntos;
  numeroGrupo: number;
}) {
  const equiposDelGrupo = equipos.filter((e) => e.grupo === numeroGrupo);
  const partidosDelGrupo = partidos.filter((p) => p.grupo === numeroGrupo);
  const tabla = calcularTabla(equiposDelGrupo, partidosDelGrupo, puntos);

  return (
    <table className="w-full table-fixed text-sm border-collapse mb-6 tabular-nums">
      <thead>
        <tr className="border-b text-left text-gray-500">
          <th className="py-1 pr-2">Equipo</th>
          <th className="w-12 py-1 text-center">PJ</th>
          <th className="w-12 py-1 text-center">G</th>
          <th className="w-12 py-1 text-center">E</th>
          <th className="w-12 py-1 text-center">P</th>
          <th className="w-12 py-1 text-center">GF</th>
          <th className="w-12 py-1 text-center">GC</th>
          <th className="w-12 py-1 text-center">DIF</th>
          <th className="w-12 py-1 text-center font-bold">Pts</th>
        </tr>
      </thead>
      <tbody>
        {tabla.map((fila, indice) => (
          <tr key={fila.equipoId} className="border-b">
            <td className="py-1 pr-2 truncate">
              {indice + 1}. {fila.nombre}
            </td>
            <td className="w-12 py-1 text-center">{fila.jj}</td>
            <td className="w-12 py-1 text-center">{fila.jg}</td>
            <td className="w-12 py-1 text-center">{fila.je}</td>
            <td className="w-12 py-1 text-center">{fila.jp}</td>
            <td className="w-12 py-1 text-center">{fila.gf}</td>
            <td className="w-12 py-1 text-center">{fila.gc}</td>
            <td className="w-12 py-1 text-center">{fila.dif}</td>
            <td className="w-12 py-1 text-center font-bold">{fila.pts}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
