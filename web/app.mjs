import config from './config.mjs?v=levels';
import {provider} from './history/model.mjs';
import {csv,textValue,format} from './shared.mjs';
import {analyse,present,matching,levelOf} from './model.mjs?v=levels';
const $=id=>document.getElementById(id),el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const link=(label,url)=>{const a=el('a',label);if(/^https:\/\//.test(url)||/^\.\//.test(url))a.href=url;return a;};
let current,data,history=[],visible=[],page=0,loadVersion=0;const size=40;const state={q:'',facets:{},min:'',max:'',days:'30'};
document.documentElement.style.setProperty('--accent',config.accent);document.documentElement.style.setProperty('--tint',config.tint);
for(const k of ['eyebrow','intro','explorer-title','method-title','cadence'])if(config[k])$(k).textContent=config[k];
for(const p of config.method)$('explanation').append(el('p',p));
for(const r of config.related)$('related').append(link(r.label,r.url));
function setOptions(select,values,first){select.replaceChildren();if(first)select.append(new Option(first,''));for(const v of values)select.append(new Option(textValue(v),textValue(v)));}
function makeControls(){
 $('facets').replaceChildren();for(const f of config.facets){const label=el('label',f.label),select=el('select');select.id='filter-'+f.key;setOptions(select,[...new Set(data.records.flatMap(r=>Array.isArray(r[f.key])?r[f.key]:[r[f.key]??'']))].filter(v=>v!=='').sort((a,b)=>String(a).localeCompare(String(b))),'All '+f.label.toLowerCase());select.value=state.facets[f.key]||'';select.addEventListener('change',()=>{state.facets[f.key]=select.value;page=0;render();});label.append(select);$('facets').append(label);}
}
for(const x of config.controls||[]){const label=el('label',x.label),input=el(x.options?'select':'input');input.id='control-'+x.key;if(x.options){for(const o of x.options)input.append(new Option(o.label,o.value));}else{input.type=x.type||'number';input.min='0';input.placeholder=x.placeholder||'No limit';}input.value=x.default??'';state[x.key]=input.value;input.addEventListener('input',async()=>{state[x.key]=input.value;page=0;if(x.key==='province'||x.key==='version'){state.facets={...(config.defaults||{})};await reloadSelection();}else render();});label.append(input);$('extra-controls').append(label);}
function focusHere(node){
 node.tabIndex=-1;
 node.focus();
 node.scrollIntoView({block:'start'});
}
function action(label,run){
 const b=el('button',label);
 b.type='button';
 b.onclick=run;
 return b;
}
function choose(q='',facets={}){
 if(location.hash.startsWith('#visit='))window.history.replaceState(null,'',location.pathname+location.search);
 $('query').value=state.q=q;
 state.facets=facets;
 page=0;
 makeControls();
 render();
 focusHere($('results'));
}
function examples(){
 const rows=data.records;
 const levels=$('levels');
 levels.replaceChildren();
 for(const level of ['Federal','Provincial','Territorial','Municipal']){
  const scoped=rows.filter(r=>r.level===level);
  if(scoped.length)levels.append(action(level+' · '+scoped.length,()=>choose('',{level})));
 }
 const box=$('examples');
 box.replaceChildren();
 for(const q of config.examples){
  const exact=rows.some(r=>r.services.includes(q));
  const facets=exact?{services:q}:{};
  const query=exact?'':q;
  const n=matching(rows,{q:query,facets}).length;
  if(n)box.append(action(q+' · '+n,()=>choose(query,facets)));
 }
 box.append(action('Show all · '+rows.length,()=>choose()));
}
function panel(spec){
 const section=el('section',undefined,'panel');
 section.append(el('h3',spec.title),el('p',spec.note));
 const max=Math.max(1,...spec.items.map(i=>i.value));
 const extra=el('details');
 extra.append(el('summary','Show '+(spec.items.length-12)+' more homepages'));
 for(const [i,item] of spec.items.entries()){
  const b=action('',()=>{
   if(item.record){detail(item.record);return;}
   state.facets[spec.field]=item.label;
   page=0;makeControls();render();focusHere($('results'));
  });
  b.className='bar';
  const track=el('span',undefined,'bar-track'),fill=el('span',undefined,'bar-fill');
  fill.style.width=(100*item.value/max)+'%';track.append(fill);
  b.append(el('span',item.label,'bar-label'),track,el('span',String(item.value),'bar-value'));
  (item.record && i>=12 ? extra : section).append(b);
 }
 if(extra.children.length>1)section.append(extra);
 if(!spec.items.length)section.append(el('p','No matching observations in this selection.'));
 return section;
}
function detail(r,match=null){
 const historyURL='./history/#'+new URLSearchParams({kind:match?.kind||'service',value:match?.value||r.services?.[0]||'',to:data.captured_at,site:r.id});

 const box=$('detail');
 box.hidden=false;
 box.replaceChildren(el('h3',r.title+' · '+r.jurisdiction),el('p','Checked '+r.checked_at+' · '+r.status),
   link('Open the public homepage',r.url),' · ',action('Back to institutions',()=>focusHere($('table-caption'))));
 const comparison=el('p');comparison.append(link('Compare this homepage over time',historyURL));box.append(comparison);
 if(r.status!=='ok'){
  box.append(el('p','The scan could not establish which requests or cookies were present. A missing measurement cannot be read as zero.'),el('p',r.error||r.reason||r.robots_status));
 }else{
  if(match){
   const {kind,value}=match;
   const requests=r.requests.filter(q=>kind==='service'?q.service===value:
     kind==='provider'?q.service&&provider(q.service)===value:
     kind==='domain'&&q.third_party&&q.domain===value);
   const hits=kind==='cookie'?r.cookies.filter(c=>c.name===value).map(c=>c.name+' · '+c.domain+' · '+c.path):
     requests.map(q=>[q.host,q.path,q.type,q.failed?'failed':q.status?'HTTP '+q.status:'response unknown',q.service].filter(Boolean).join(' · '));
   const evidence=el('section',undefined,'evidence');
   evidence.append(el('h4',value+' · '+hits.length+(kind==='cookie'?' matching cookie':' matching request')+(hits.length===1?'':'s')));
   if(!hits.length)evidence.append(el('p','No match appeared on this successful visit.'));
   const list=el('ul');
   for(const hit of hits)list.append(el('li',hit));
   evidence.append(list);box.append(evidence);
  }
  box.append(el('p',r.request_count+' requests, including '+r.third_party_request_count+' to other domains. The browser held '+r.cookie_count+' cookies at the end of this visit.'),
    el('h4','Other domains requested'),el('p','Choose a destination to find every homepage that requested it in this snapshot. This resets other filters. Counts include failed attempts and unusual host names recorded by the browser.'));
  const domains=el('div',undefined,'choices');
  for(const name of r.third_party_domains){
   const requests=r.requests.filter(q=>q.domain===name);
   const failed=requests.length&&requests.every(q=>q.failed);
   domains.append(action(name+(failed?' · all attempts failed':''),()=>choose('',{third_party_domains:name})));
  }
  if(!domains.children.length)domains.append(el('p','No other domains observed.'));
  box.append(domains,el('h4','Requests by destination'),el('p','Expand a host to inspect request paths, HTTP responses and any recognized services. A failed request shows an attempt. Query values are omitted.'));
  const groups=new Map();
  for(const request of r.requests){
   if(!groups.has(request.host))groups.set(request.host,[]);
   groups.get(request.host).push(request);
  }
  for(const [host,requests] of [...groups].sort((a,b)=>Number(b[1][0].third_party)-Number(a[1][0].third_party)||a[0].localeCompare(b[0]))){
   const d=el('details');
   const tags=[...new Set(requests.map(q=>q.service).filter(Boolean))];
   d.append(el('summary',[host,requests[0].third_party?'other domain':'same domain',requests.length+' request(s)',...tags].join(' · ')));
   const list=el('ul');
   for(const q of requests){
    const li=el('li',[q.method,q.path,q.type,q.failed?'failed':q.status?'HTTP '+q.status:'no response recorded'].join(' · '));
    if(q.query_names?.length)li.append(el('p','Parameter names · '+q.query_names.join(', ')));
    if(q.service_documentation)li.append(' ',link('Service documentation',q.service_documentation));
    list.append(li);
   }
   d.append(list);box.append(d);
  }
  const cookies=el('details');
  cookies.append(el('summary','Cookie names and domains ('+r.cookies.length+')'));
  for(const c of r.cookies)cookies.append(el('p',c.name+' · '+c.domain+' · '+c.path));
  box.append(cookies);
 }
 const raw=el('details');
 raw.append(el('summary','Full saved observation'),el('pre',JSON.stringify(r,null,2)));
 box.append(el('p',r.method),raw);
 focusHere(box);
}
function render(){
 $('detail').hidden=true;
 const level=state.facets.level;
 if(!location.hash || location.hash.startsWith('#level=')){
  const hash=level && !state.q && !Object.entries(state.facets).some(([k,v])=>k!=='level' && v) ? '#level='+level : '';
  if(location.hash!==hash)window.history.replaceState(null,'',location.pathname+location.search+hash);
 }
 const filtered=matching(data.records,state);visible=present?present(filtered,state,data):filtered;const output=analyse(filtered,state,data);$('metrics').replaceChildren(...output.metrics.map(m=>{const a=el('article',undefined,'metric');a.append(el('span',m.label),el('strong',format(m.value)),el('small',m.note||''));return a;}));$('analysis').replaceChildren(...output.panels.map(panel));
 $('results').textContent=`${visible.length} of ${data.records.length} homepages · ${data.captured_at.slice(0,10)} UTC. Select an institution to inspect the visit.`;$('head').replaceChildren();const tr=el('tr');for(const c of config.columns)tr.append(el('th',c.label));$('head').append(tr);$('rows').replaceChildren();page=Math.max(0,Math.min(page,Math.ceil(visible.length/size)-1));for(const r of visible.slice(page*size,(page+1)*size)){const row=el('tr');config.columns.forEach((c,i)=>{const td=el('td');if(i===0){const b=el('button',textValue(r[c.key]));b.addEventListener('click',()=>detail(r));td.append(b);}else if(c.key==='services'&&!r.services?.length)td.textContent=r.status==='ok'?'None recognized':'Unavailable';
 else td.textContent=c.money&&Number.isFinite(r[c.key])?'$'+format(r[c.key],2):c.percent&&Number.isFinite(r[c.key])?format(r[c.key],2)+'%':textValue(r[c.key]);row.append(td);});$('rows').append(row);}
 $('empty').hidden=Boolean(visible.length);$('previous').disabled=page===0;$('next').disabled=(page+1)*size>=visible.length;$('page').textContent=`Page ${page+1} of ${Math.max(1,Math.ceil(visible.length/size))}`;$('export').disabled=!visible.length;
}
async function loadJSON(path){const response=await fetch(path);if(!response.ok)throw new Error('Saved data unavailable');if(path.endsWith('.gz')){const stream=response.body.pipeThrough(new DecompressionStream('gzip'));return JSON.parse(await new Response(stream).text());}return response.json();}
async function expand(raw){
 const result={...raw,records:[...raw.records]};
 if(raw.source_shards){const shard=raw.source_shards.find(s=>s.province===state.province&&s.version===state.version);if(!shard)throw new Error('Province/version shard unavailable');result.records=await loadJSON('./'+shard.file);result.loaded_shard=shard;}
 if(raw.baseline_file){const baseline=await loadJSON(raw.baseline_file);result.records=[...baseline.records,...result.records];result.baseline=baseline;if(raw.observations_file){const observations=await loadJSON(raw.observations_file);result.records.push(...observations.filter(r=>(r.first_seen||r.reported_at)<=raw.captured_at).map(r=>({...r,series:'Collected reports'})));}}
 result.records=result.records.map(r=>({...r,level:levelOf(r)}));
 return result;
}
async function reloadSelection(){const version=++loadVersion;$('export').disabled=true;$('status').textContent='Loading selected saved dataset…';try{const raw=$('snapshot').value==='current'?current:await loadJSON('./'+$('snapshot').value);const expanded=await expand(raw);if(version!==loadVersion)return;data=expanded;makeControls();metadata();render();return true;}catch(e){if(version===loadVersion)$('status').textContent='That saved selection could not be loaded. Try a different snapshot or province.';}}
function metadata(){
 examples();
 $('status').textContent=`Sources checked ${data.checked_at?.replace('T',' ').slice(0,16)||data.captured_at?.slice(0,10)} UTC · snapshot ${data.captured_at?.slice(0,10)}`;$('coverage').textContent=data.coverage;$('notices').replaceChildren(...(data.warnings||[]).map(w=>el('p',w)));$('sources').replaceChildren(...data.sources.map(s=>{const li=el('li');li.append(link(s.label||new URL(s.url).hostname,s.url));if(s.updated)li.append(el('small',' · source dated '+s.updated));return li;}));$('changes').replaceChildren();const c=data.changes;if(c){$('changes').append(el('h3',c.initial?'Baseline established':`${c.added} added · ${c.changed} changed · ${c.removed} absent from this capture`));if(!c.initial&&c.examples.length){const list=el('ul',undefined,'changes-list');for(const e of c.examples){const r=e.after||e.before;list.append(el('li',`${e.kind}: ${r.name||r.title||r.domain||r.institution||r.id}`));}$('changes').append(list);}}
}
async function openVisit(){
 const p=new URLSearchParams(location.hash.slice(1));
 if(!p.has('visit')){
  const level=p.get('level');
  if(level && data.records.some(r=>r.level===level))choose('',{level});
  return;
 }
 const capture=history.find(h=>h.captured_at===p.get('visit'));
 if(capture){
  $('snapshot').value=capture.file;
  state.facets={};
  state.q=$('query').value='';
  page=0;
  if(!await reloadSelection())return;
  const row=data.records.find(r=>r.id===p.get('id'));
  if(row){
   const kind=p.get('kind'),value=p.get('value');
   detail(row,value&&['service','provider','domain','cookie'].includes(kind)?{kind,value}:null);
   return;
  }
 }
 $('notices').replaceChildren(el('p','This saved visit could not be found. Choose another date in the comparison.'));
 focusHere($('notices'));
}
$('clear').onclick=()=>choose();
$('query').addEventListener('input',()=>{state.q=$('query').value;page=0;render();});$('previous').addEventListener('click',()=>{page--;render();});$('next').addEventListener('click',()=>{page++;render();});$('snapshot').addEventListener('change',async()=>{if(location.hash.startsWith('#visit='))window.history.replaceState(null,'',location.pathname);state.facets={...(config.defaults||{})};page=0;await reloadSelection();});
$('export').addEventListener('click',()=>{const u=URL.createObjectURL(new Blob([csv(visible,config.columns)],{type:'text/csv;charset=utf-8'}));const a=link('CSV',u);a.href=u;a.download=config.id+'-filtered.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);});
try{[current,history]=await Promise.all([loadJSON('./data/current.json'),loadJSON('./data/history.json')]);data=await expand(current);$('archive-count').textContent=history.length+' capture'+(history.length===1?'':'s');$('archive-date').textContent='Archive began '+history[0].captured_at.slice(0,10);for(const h of [...history].reverse()){const o=el('option',`${h.captured_at.replace('T',' ').slice(0,16)} UTC · ${h.count.toLocaleString()} records`);o.value=h.file;$('snapshot').append(o);}for(const h of [...history].reverse().slice(0,16)){const li=el('li');li.append(el('strong',h.captured_at.slice(0,10)),el('span',h.initial?'First captured baseline':`${h.added} added · ${h.changed} changed · ${h.removed} removed`),el('small',`${h.count.toLocaleString()} records`),link('Download capture','./'+h.file));$('history').append(li);}state.facets={...(config.defaults||{})};const level=new URLSearchParams(location.hash.slice(1)).get('level');if(data.records.some(r=>r.level===level))state.facets.level=level;makeControls();metadata();render();window.addEventListener('hashchange',openVisit);await openVisit();}catch(e){$('status').textContent='The saved dataset could not be loaded. Try reloading or open the repository archive.';console.error(e);}
