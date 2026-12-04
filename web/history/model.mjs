// Compare only successful visits to the same configured homepage URL.
export const provider = service => service.split(' ')[0];
export const names = (row, kind) => row?.status !== 'ok' ? [] :
  kind === 'provider' ? [...new Set(row.service.map(provider))] : row[kind];
export function observation(row, kind, value) {
  if (!row) return 'outside';
  if (row.status !== 'ok') return 'unknown';
  return names(row, kind).includes(value) ? 'yes' : 'no';
}
export function compare(a, b, kind, value) {
  const left = new Map(a.rows.map(r=>[r.id,r])), right = new Map(b.rows.map(r=>[r.id,r]));
  const pairs = [], missing = [], appeared = [], absent = [];
  for (const id of new Set([...left.keys(), ...right.keys()])) {
    const x = left.get(id), y = right.get(id);
    const before = observation(x,kind,value), after = observation(y,kind,value);
    const item = {id,title:(y||x).title,before,after};
    if (x?.status !== 'ok' || y?.status !== 'ok' || x.url !== y.url) {
      missing.push(item);
      continue;
    }
    pairs.push(item);
    if (before !== after) (after==='yes'?appeared:absent).push(item);
  }
  const count = (rows, key) => rows.filter(r=>r[key]==='yes').length;
  return {pairs,missing,appeared,absent,first:count(pairs,'before'),last:count(pairs,'after')};
}
export function difference(a,b,kind) {
  if (a?.status !== 'ok' || b?.status !== 'ok' || a.url !== b.url) return null;
  const x = new Set(names(a,kind)), y = new Set(names(b,kind));
  return {earlier:[...x].filter(v=>!y.has(v)), later:[...y].filter(v=>!x.has(v)),
    both:[...x].filter(v=>y.has(v))};
}
