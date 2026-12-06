import {counts,sum,filterRows} from './shared.mjs';
// The archive predates municipal and territorial coverage. Derive levels
// from stable IDs and region labels without changing signed snapshots.
export function levelOf(row){
 if(row.id.startsWith('municipal-'))return 'Municipal';
 if(row.jurisdiction==='Federal')return 'Federal';
 return ['Yukon','Northwest Territories','Nunavut'].includes(row.jurisdiction)?'Territorial':'Provincial';
}
export const present=rows=>rows;

// Search names and paths in nested evidence without exposing private values.
// An unavailable scan carries no evidence of presence or absence.
export function matching(rows,state){
 return filterRows(rows.map(r=>({...r, evidence:r.status==='ok'?
   [...(r.requests||[]).flatMap(q=>[q.host,q.path,...(q.query_names||[])]),
    ...(r.cookies||[]).map(c=>c.name)].join(' '):''})),state)
   .map(({evidence,...r})=>r);
}
export function analyse(rows){
 const ok=rows.filter(r=>r.status==='ok');
 return {metrics:[
  {label:'Homepages selected',value:rows.length,note:'Public pages only'},
  {label:'Successful scans',value:ok.length,note:(rows.length-ok.length)+' unavailable'},
  {label:'Other domains requested',value:new Set(ok.flatMap(r=>r.third_party_domains)).size,note:'Distinct across successful scans'},
  {label:'Recognized analytics requests',value:sum(ok,'analytics_requests'),note:'Matching attempts across successful scans. A request alone cannot confirm tracking.'}
 ],panels:[
  {title:'Which services appeared?',field:'services',items:counts(ok,'services'),note:'Number of homepages with a matching request. Select a service to see those institutions. A tag loader can appear without an analytics request.'},
  {title:'Which other domains did each page request?',items:ok.map(r=>({label:r.title,value:r.third_party_count,record:r})).sort((a,b)=>b.value-a.value),note:'Distinct domains per successful visit. Select a homepage to inspect its requests and cookies.'}
 ]};
}
