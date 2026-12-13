import {test} from 'node:test';
import assert from 'node:assert/strict';
import {phoneData,linkVisits,contrast} from '../web/performance/model.mjs';
const field=['2026-11-01','2026-11-28',1000];
const next=['2026-11-08','2026-12-05',1200];
const table={note:'Phone visits, 75th percentile',title:'site.test',headers:['From','Through','Largest Contentful Paint (ms)'],rows:[next,field,['2026-11-01','2026-11-28',null]]};
const series=phoneData({tables:[table,{...table,note:'Desktop',title:'other.test'}]});
const scan=(date,overrides={})=>({date,rows:[{url:'https://homepage.test/',id:'new',title:'Added',final_url:'https://site.test/home',status:'ok',checked_at:date,...overrides}]});
test('new site uses exact origin, covered days and first ending window only',()=>{
 const data=[scan('2026-11-28'),scan('2026-12-05'),scan('2026-12-06'),scan('2026-12-07',{status:'blocked'}),scan('2026-12-08',{final_url:'https://www.site.test/'})];
 const [s]=linkVisits(data,series);
 assert.ok(s.matched);assert.deepEqual(s.visits.map(v=>v.field),[field,next,undefined]);
 assert.equal(series.size,1);
 assert.deepEqual(contrast(...s.choices),{change:200,overlap:21});
 assert.ok(contrast(s.visits[0],s.visits[2]).reason);
 assert.ok(contrast(s.visits[0],s.visits[0]).reason);
});
test('navigation changes and insecure origins do not yield comparable visits',()=>{
 for(const change of [{url:'https://new.test/'},{final_url:'http://site.test'},{final_url:'https://site.test:8080'}])
   assert.deepEqual(linkVisits([scan('2026-11-23'),scan('2026-12-05',change)],series),[]);
});
