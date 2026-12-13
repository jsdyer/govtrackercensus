import {difference} from '../history/model.mjs';
import {phoneData,linkVisits,contrast} from './model.mjs';
const $=id=>document.getElementById(id);
const val=id=>$(id).value;
const element=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
const label=v=>v.date.slice(0,16).replace('T',' ');
const count=v=>v.row[val('signal')].length;
const format=n=>n.toLocaleString('en-CA')+' ms';
const mark=n=>(n>0?'+':'')+n;
const path=o=>'#'+new URLSearchParams(o);
const fetchJSON=async url=>{
  const r=await fetch(url);
  if(!r.ok) throw Error();
  return r.json();
};
let sites,s;
function side(v,other,title) {
  const panel=element('article');
  panel.append(element('h3',title+' · '+label(v)+' UTC'));
  const bar=(amount,max,caption)=>{
    const line=element('div'),fill=element('span');
    line.className='barline';line.setAttribute('aria-hidden','true');
    fill.style.width=(100*amount/Math.max(1,max,amount))+'%';line.append(fill);
    panel.append(element('strong',caption),line);
  };
  bar(count(v),count(other),count(v)+' '+$('signal').selectedOptions[0].textContent.toLowerCase());
  if(v.field){
    bar(v.field[2],other.field?.[2]||0,format(v.field[2])+' phone LCP');
    panel.append(element('p',v.field[0]+' to '+v.field[1]));
  }else panel.append(element('p','No matching phone period'));
  const link=element('a','Inspect this visit');
  link.href='../'+path({visit:v.date,id:s.id});
  panel.append(link);
  return panel;
}
function changes(title,values){
  const block=element('section');
  block.append(element('h3',title+' · '+values.length));
  if(!values.length) block.append(element('p','None'));
  else{
    const list=element('ul');
    for(const name of values) list.append(element('li',name));
    block.append(list);
  }
  return block;
}
function refresh(){
  const a=s.visits[+val('before')],b=s.visits[+val('after')];
  const c=contrast(a,b),diff=difference(a.row,b.row,val('signal'));
  const measurement=$('signal').selectedOptions[0].textContent;
  $('title').textContent=s.title;
  $('sides').replaceChildren(side(a,b,'Earlier'),side(b,a,'Later'));
  const note=c.reason||(c.change===0?'Phone LCP was unchanged.':
    'Phone LCP was '+format(Math.abs(c.change))+(c.change<0?' faster.':' slower.'));
  $('takeaway').textContent=measurement+' · '+count(a)+' → '+count(b)+' ('+mark(count(b)-count(a))+'). '+note;
  const coverage=c.reason?'':c.overlap?'The phone windows share '+c.overlap+' days. ':'The phone windows do not overlap. ';
  const method=a.method!==b.method||a.signatures!==b.signatures?'Scan rules or signatures changed between visits. ':'';
  $('detail').textContent=method+coverage+'Phone data covers https://'+s.host+' as a whole. '+(s.table?.checked?'GovGrade checked '+s.table.checked.slice(0,10)+'. ':'')+'Compare the two bars for each measure separately.';
  $('names').replaceChildren(changes('Only on earlier visit',diff.earlier),changes('Only on later visit',diff.later));
  const hash=path({site:s.id,host:s.host,from:a.date,to:b.date,signal:val('signal')});
  history.replaceState(null,'',hash);
  $('share').href=hash;
  $('grade').hidden=!s.table;
  $('grade').href='/govgrade/performance/?'+new URLSearchParams({site:s.host});
  $('evidence').href='../history/'+path({site:s.id,from:a.date,to:b.date,kind:val('signal'),value:diff.later[0]||diff.earlier[0]||diff.both[0]||''});
  $('count').textContent=measurement;
  $('list').replaceChildren(...s.visits.map((v,i)=>{
    const tr=element('tr'),td=element('td');
    for(const [id,name,allowed] of [['before','Earlier',i<+val('after')],['after','Later',i>+val('before')]]){
      const btn=element('button',name);
      btn.disabled=!allowed||+val(id)===i;
      btn.onclick=()=>{choose(id,i);$('title').scrollIntoView();};
      td.append(btn,' ');
    }
    tr.append(element('td',label(v)),element('td',count(v)),element('td',v.field?format(v.field[2]):'—'),element('td',v.field?.[1]||'—'),td);
    return tr;
  }));
  for(const el of $('shortcuts').children) el.setAttribute('aria-pressed',String(el.value===val('site')));
}
function choose(id,i) {
  $(id).value=i;
  for(const node of $('before').options) node.disabled=+node.value>=+val('after');
  for(const node of $('after').options) node.disabled=+node.value<=+val('before');
  refresh();
}
function select(index,p=new URLSearchParams()){
  s=sites[index];$('site').value=index;
  for(const id of ['before','after']){
    $(id).replaceChildren(...s.visits.map((v,i)=>new Option(label(v)+(v.field?'':' *'),i)));
  }
  let a=s.visits.findIndex(v=>v.date===p.get('from')), b=s.visits.findIndex(v=>v.date===p.get('to'));
  if(a<0||a>=b){
    a=s.visits.indexOf(s.choices[0]); b=s.visits.indexOf(s.choices.at(-1));
  }
  $('before').value=a;choose('after',b);
}
function restore(){
  const p=new URLSearchParams(location.hash.slice(1));
  $('signal').value=['service','cookie'].includes(p.get('signal'))?p.get('signal'):'domain';
  const i=sites.findIndex(v=>v.id===p.get('site')&&(!p.has('host')||p.get('host')===v.host));
  const example=sites.findIndex(v=>v.matched&&v.id==='information-commissioner');
  select(i>=0?i:Math.max(0,example),p);
}
async function start(){
  const [captures,records]=await Promise.all([fetchJSON('../history/visits.json'),fetchJSON('/govgrade/performance/captures/crux.json').catch(()=>null)]);
  sites=linkVisits(captures,phoneData(records));
  if(!sites.length)throw Error();
  const paired=sites.filter(x=>x.matched);
  $('status').textContent=(records?paired.length+' of '+sites.length+' repeat homepages have visits in distinct phone windows.':'Phone records are unavailable. Compare the saved homepage visits or reload to retry.')+' * No phone data covering that visit.';
  for(const [i,v] of sites.entries()) $('site').add(new Option(v.title+' · '+v.host+(v.matched?' ✓':''),i));
  for(const id of ['information-commissioner','statistics-canada','healthlink-bc','bank-of-canada']){
    const i=sites.findIndex(v=>v.matched&&v.id===id);
    if(i<0)continue;
    const btn=element('button',sites[i].title);
    btn.value=i;btn.onclick=()=>select(i);$('shortcuts').append(btn);
  }
  $('site').onchange=()=>select(+val('site'));
  for(const id of ['before','after'])$(id).onchange=()=>choose(id,val(id));
  $('signal').onchange=refresh;
  window.addEventListener('hashchange',restore);
  restore();$('compare').hidden=false;
}
start().catch(()=>{$('status').textContent='Could not load two comparable visits. Reload this page or try Compare dates.';});
