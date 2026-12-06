import test from 'node:test';import assert from 'node:assert/strict';import {analyse} from '../web/model.mjs';
test('blocked scans are not counted as zero-contact successes',()=>{const a=analyse([{status:'blocked',third_party_domains:['x']},{status:'ok',third_party_domains:['y'],third_party_count:1,services:[],title:'Test',analytics_requests:0}]);assert.equal(a.metrics[1].value,1);assert.equal(a.metrics[2].value,1);});
import {matching} from '../web/model.mjs';
test('search reaches new nested request paths, parameter names and cookies',()=>{
 const rows=[{status:'ok',requests:[{path:'/example/new',query_names:['regionCode']}],cookies:[{name:'new_cookie'}]}];
 for(const q of ['example','regioncode','new_cookie'])assert.deepEqual(matching(rows,{q}),rows);
 assert.equal(matching([{...rows[0],status:'unavailable'}],{q:'new_cookie'}).length,0);
});
import {levelOf} from '../web/model.mjs';
test('municipal selection separates local and provincial sites in the same region',()=>{
 const rows=[{id:'municipal-halifax',jurisdiction:'Nova Scotia'},{id:'ns-government',jurisdiction:'Nova Scotia'},{id:'yt-government',jurisdiction:'Yukon'},{id:'canada',jurisdiction:'Federal'}].map(r=>({...r,level:levelOf(r)}));
 assert.deepEqual(rows.map(r=>r.level),['Municipal','Provincial','Territorial','Federal']);
 assert.deepEqual(matching(rows,{facets:{level:'Municipal',jurisdiction:'Nova Scotia'}}),[rows[0]]);
});
