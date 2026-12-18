// Reparto de eventos solapados en carriles (columnas) dentro de un día.
export type Span = { id: string; start: number; end: number }; // minutos desde las 00:00

export function layoutLanes(spans: Span[]): Map<string, { lane: number; lanes: number }> {
  const out = new Map<string, { lane: number; lanes: number }>();
  const sorted = [...spans].sort((a, b) => a.start - b.start || b.end - a.end);
  let cluster: Span[] = [];
  let laneEnds: number[] = [];
  let clusterEnd = -1;
  const flush = () => cluster.forEach((s) => (out.get(s.id)!.lanes = laneEnds.length));
  for (const s of sorted) {
    if (s.start >= clusterEnd) {
      flush();
      cluster = [];
      laneEnds = [];
    }
    let lane = laneEnds.findIndex((end) => end <= s.start);
    if (lane === -1) lane = laneEnds.push(0) - 1;
    laneEnds[lane] = s.end;
    cluster.push(s);
    clusterEnd = Math.max(clusterEnd, s.end);
    out.set(s.id, { lane, lanes: 1 });
  }
  flush();
  return out;
}
