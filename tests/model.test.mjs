import test from 'node:test';import assert from 'node:assert/strict';import {analyse} from '../web/model.mjs';
test('blocked scans are not counted as zero-contact successes',()=>{const a=analyse([{status:'blocked',third_party_domains:['x']},{status:'ok',third_party_domains:['y'],third_party_count:1,services:[],title:'Test',analytics_requests:0}]);assert.equal(a.metrics[1].value,1);assert.equal(a.metrics[2].value,1);});
import {matching} from '../web/model.mjs';
test('search reaches new nested request paths, parameter names and cookies',()=>{
 const rows=[{status:'ok',requests:[{path:'/example/new',query_names:['regionCode']}],cookies:[{name:'new_cookie'}]}];
 for(const q of ['example','regioncode','new_cookie'])assert.deepEqual(matching(rows,{q}),rows);
 assert.equal(matching([{...rows[0],status:'unavailable'}],{q:'new_cookie'}).length,0);
});
