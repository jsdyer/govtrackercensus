// Only the saved phone LCP series for the exact final secure origin is eligible.
export function phoneData(report) {
  const result=new Map();
  for (const t of report?.tables||[]) {
    if (!/^Phone visits, 75th percentile/.test(t.note) || t.headers?.[2]!=='Largest Contentful Paint (ms)') continue;
    const rows=t.rows.filter(([start,end,ms])=>
      /^\d{4}-\d\d-\d\d$/.test(start)&&/^\d{4}-\d\d-\d\d$/.test(end)&&
      Date.parse(end)-Date.parse(start)===27*86400000 && Number.isFinite(ms)&&ms>0);
    rows.sort((a,b)=>a[1].localeCompare(b[1]));
    if (rows.length) result.set(t.title,{rows,checked:t.checked||report.checked});
  }
  return result;
}

export function linkVisits(captures,tables) {
  const sites=new Map();
  for(const {date,rows,method,signatures} of captures) for(const row of rows){
    if(row.status!=='ok'||!row.final_url||!row.checked_at) continue;
    const url=new URL(row.final_url);
    if(url.protocol!=='https:'||url.port) continue;
    const key=JSON.stringify([row.id,row.url,url.origin]);
    const day=row.checked_at.slice(0,10);
    const table=tables.get(url.hostname);
    const field=table?.rows.find(([start,end])=>start<=day&&day<=end);
    let site=sites.get(key);
    if(!site) sites.set(key,site={id:row.id,url:row.url,title:row.title,host:url.hostname,table,visits:[]});
    site.visits.push({date,day,method,signatures,field,row});
  }
  return [...sites.values()].filter(s=>s.visits.length>1).map(s=>{
    const hits=s.visits.filter(v=>v.field);
    const matched=hits.length>1 && hits[0].field[1]!==hits.at(-1).field[1];
    return {...s,matched,choices:matched?hits:s.visits};
  }).sort((a,b)=>Number(b.matched)-Number(a.matched)||a.title.localeCompare(b.title));
}

export function contrast(earlier,later) {
  if(!earlier?.field||!later?.field) return {reason:'One or both visits fall outside the available phone records.'};
  const [from,to,a]=earlier.field,[start,end,b]=later.field;
  if(from===start&&to===end) return {reason:'Both visits share one phone reporting window. There is no separate reading to compare.'};
  return {change:b-a,overlap:Math.max(0,1+(Date.parse(to)-Date.parse(start))/86400000)};
}
