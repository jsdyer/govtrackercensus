import {names,observation,compare,difference} from './model.mjs';
import {levelOf} from '../model.mjs?v=levels';
const $ = id => document.getElementById(id);
const el = (tag,text,cls) => {
  const n=document.createElement(tag);
  if(text!==undefined)n.textContent=text;
  if(cls)n.className=cls;
  return n;
};
const link = (label,href) => {const a=el('a',label);a.href=href;return a;};
const button = (label,fn) => {const b=el('button',label);b.type='button';b.onclick=fn;return b;};
const series=JSON.parse($('series').textContent);
const all=series.flatMap(c=>c.rows);
const definitions={
  service:'Yes means a request matched the selected service signature, including failed attempts.',
  provider:'Yes means at least one recognized service from this provider appeared. Several matches on one page still count once.',
  domain:'Yes means the browser attempted a request to this other registrable domain.',
  cookie:'Yes means the browser held a cookie with this exact name at the end of the visit.'
};
const choices=Object.fromEntries(Object.keys(definitions).map(k=>[k,[...new Set(all.flatMap(r=>names(r,k)))].sort()]));
const states={yes:'Yes',no:'No',unknown:'?',outside:'—'};
const stamp=date=>date.slice(0,16).replace('T',' ');
const presets=[['service','Google Analytics'],['provider','Adobe'],['provider','Google'],['provider','Cloudflare'],['cookie','_ga'],['domain','omtrdc.net']]
  .filter(([k,v])=>choices[k].includes(v));
let selected='';
const find=(capture,id)=>capture.rows.find(r=>r.id===id);
const evidence=(capture,id)=>'../#'+new URLSearchParams({visit:capture.date,id,kind:$('kind').value,value:$('value').value});
const totals=(capture,k,v)=>[capture.rows.filter(r=>observation(r,k,v)==='yes').length,capture.rows.filter(r=>r.status==='ok').length];
const list=rows=>rows.map(r=>r.title).join(', ');
function setMatch(kind,value){
  $('kind').value=kind;
  $('value').replaceChildren(...choices[kind].map(v=>new Option(v,v)));
  if(choices[kind].includes(value))$('value').value=value;
}
function describe(a,b,k,v,s){
  const one=a===b;
  const [x,n]=totals(a,k,v),[y,m]=totals(b,k,v);
  $('headline').textContent=one ? `${v} appeared on ${x} of ${n} successful visits.` :
    `${v} appeared on ${x} of ${n} successful visits, then ${y} of ${m}.`;
  const notes=[];
  if(!one){
    if(!s.pairs.length)notes.push('No homepage had a comparable visit on both dates.');
    else {
      if(s.appeared.length||s.absent.length)notes.push(`Among the ${s.pairs.length} homepages checked successfully at the same URL both times, matches went from ${s.first} to ${s.last}.`);
      if(!s.appeared.length&&!s.absent.length)notes.push(`Of the ${s.pairs.length} homepages checked successfully at the same URL both times, ${s.first} matched both times and ${s.pairs.length-s.first} matched neither time.`);
      if(s.appeared.length)notes.push('Seen only on the later visit at '+list(s.appeared)+'.');
      if(s.absent.length)notes.push('Seen only on the earlier visit at '+list(s.absent)+'.');
    }
    if(a.method!==b.method || a.signatures!==b.signatures)notes.push('Collection or signature rules changed between these captures.');
  }
  $('explain').textContent=notes.join(' ');
  const excluded=s.missing.filter(r=>r.before==='yes'||r.after==='yes');
  $('missing').textContent=excluded.map(r=>r.title+' was excluded because '+(r.before==='unknown'?'the earlier visit was unavailable':r.after==='unknown'?'the later visit was unavailable':r.before==='outside'||r.after==='outside'?'it was outside one sample':'its homepage URL changed')+'.').join(' ');
}
function matrix(captures,k,v) {
  const table=$('matrix'), head=el('tr');
  const sites=new Map();
  for(const c of captures)for(const r of c.rows)sites.set(r.id,r);
  const ranked=[...sites.values()].map(r=>({...r,values:captures.map(c=>observation(find(c,r.id),k,v))}))
    .sort((a,b)=>b.values.includes('yes')-a.values.includes('yes')||a.title.localeCompare(b.title));
  if(!sites.has(selected))selected=ranked[0]?.id||'';
  $('caption').textContent=v+' · Matches out of successful visits · Newest first · UTC';
  head.append(el('th','Homepage'));
  for(const c of captures){
    const [x,n]=totals(c,k,v);
    const th=el('th',c.date.slice(0,10));th.scope='col';
    th.append(el('small',c.date.slice(11,16)),el('strong',x+' of '+n));
    head.append(th);
  }
  table.tHead.replaceChildren(head);
  const rows=ranked.map(r=>{
    const tr=el('tr'),th=el('th');th.scope='row';
    const b=button(r.title,()=>{selected=r.id;render();$('compare').focus();$('compare').scrollIntoView();});
    b.setAttribute('aria-pressed',String(selected===r.id));th.append(b,el('small',r.jurisdiction));tr.append(th);
    captures.forEach((c,i)=>{
      const state=r.values[i],td=el('td',undefined,state);
      if(state==='outside')td.textContent=states[state];
      else {
        const a=link(states[state],evidence(c,r.id));
        a.setAttribute('aria-label',r.title+' · '+stamp(c.date)+' UTC · '+(state==='unknown'?'unavailable':states[state])+' · open visit');
        td.append(a);
      }
      tr.append(td);
    });
    return tr;
  });
  table.tBodies[0].replaceChildren(...rows);
}
function differences(a,b){
  const x=find(a,selected),y=find(b,selected);
  $('site').textContent=(y||x)?.title||'No homepage in this selection. Try later dates or another level.';
  const pair=$('pair');pair.replaceChildren();
  for(const c of new Set([a,b])){
    const r=find(c,selected),p=el('span');
    if(!r)p.textContent=stamp(c.date)+' · outside sample';
    else p.append(link(stamp(c.date)+' UTC · '+(r.status==='ok'?'open visit':r.status),evidence(c,selected)));
    pair.append(p,el('br'));
  }
  const box=$('differences');box.replaceChildren();
  if(!difference(x,y,'service')){
    pair.append('Two successful visits to the same homepage URL are needed to compare evidence.');
    return;
  }
  for(const [k,label] of [['service','Recognized services'],['domain','Other domains'],['cookie','Cookie names']]){
    const d=difference(x,y,k),section=el('div');section.append(el('h3',label));
    for(const [key,title] of [['earlier','Earlier only'],['later','Later only'],['both',a===b?'This visit':'Both visits']]){
      if(!d[key].length)continue;
      const block=el('details');block.open=key!=='both'||d[key].length<=5;
      block.append(el('summary',title+' · '+d[key].length));
      const ul=el('ul');
      for(const name of d[key]){
        const li=el('li');
        li.append(button(name,()=>{setMatch(k,name);render();$('subject').scrollIntoView();}));
        ul.append(li);
      }
      block.append(ul);section.append(block);
    }
    if(!section.querySelector('details'))section.append(el('p','None observed.'));
    box.append(section);
  }
}
function render(){
  const level=$('level').value;
  const scope=level ? series.map(c=>({...c,rows:c.rows.filter(r=>levelOf(r)===level)})) : series;
  const a=scope[$('from').selectedIndex],b=scope[$('to').selectedIndex],k=$('kind').value,v=$('value').value;
  $('definition').textContent=definitions[k];
  $('subject').textContent=v+' by homepage';
  for(const p of $('presets').children)p.setAttribute('aria-pressed',String(p.dataset.kind===k&&p.dataset.value===v));
  const s=compare(a,b,k,v);
  if(!selected)selected=(s.appeared[0]||s.absent[0]||s.missing.find(r=>r.before==='yes'||r.after==='yes'))?.id||'';
  describe(a,b,k,v,s);
  matrix(scope.slice($('from').selectedIndex,$('to').selectedIndex+1).reverse(),k,v);
  differences(a,b);
  const hash='#'+new URLSearchParams({kind:k,value:v,from:a.date,to:b.date,site:selected,...(level?{level}:{})});
  $('share').href=hash;
  $('copy').textContent='Copy link';
  if(location.hash!==hash)window.history.replaceState(null,'',hash);
}
function restore(){
  const params=new URLSearchParams(location.hash.slice(1));
  const [k,v]=presets[0]||[Object.keys(choices).find(key=>choices[key].length),''];
  const kind=Object.hasOwn(choices,params.get('kind'))&&choices[params.get('kind')].length?params.get('kind'):k;
  setMatch(kind,params.get('value')||v);
  $('level').value=params.get('level')||'';
  selected=params.get('site')||'';
  $('from').value=params.get('from')||series[0].date;
  $('to').value=params.get('to')||series.at(-1).date;
  if($('from').selectedIndex<0)$('from').selectedIndex=0;
  if($('to').selectedIndex<$('from').selectedIndex)$('to').selectedIndex=series.length-1;
  render();
}
for(const key of ['from','to']){
  $(key).replaceChildren(...series.map(c=>new Option(stamp(c.date),c.date)));
  $(key).onchange=()=>{
    if($('from').selectedIndex>$('to').selectedIndex){
      const other=key==='from'?'to':'from';
      $(other).value=$(key).value;
    }
    selected='';render();
  };
}
for(const o of $('kind').options)o.disabled=!choices[o.value].length;
for(const [k,v] of presets){
  const b=button(v,()=>{selected='';setMatch(k,v);render();});
  b.dataset.kind=k;b.dataset.value=v;$('presets').append(b);
}
$('level').onchange=()=>{selected='';render();};
$('kind').onchange=()=>{selected='';setMatch($('kind').value);render();};
$('value').onchange=()=>{selected='';render();};
$('copy').onclick=async()=>{
  const url=$('share').href;
  try {await navigator.clipboard.writeText(url);$('copy').textContent='Copied';}
  catch {window.prompt('Copy this comparison link',url);}
};
if(Object.values(choices).some(values=>values.length)){
  $('interactive').hidden=false;restore();
  addEventListener('hashchange',()=>{
    if(location.hash.startsWith('#kind=')){restore();$('interactive').scrollIntoView();}
  });
  addEventListener('pageshow',e=>{if(e.persisted)restore();});
}
