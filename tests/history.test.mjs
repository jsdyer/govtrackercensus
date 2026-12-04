import test from 'node:test';
import assert from 'node:assert/strict';
import {compare,difference,names,observation} from '../web/history/model.mjs';

const row=(id,...service)=>({id,url:id,status:'ok',service});
const a=row('a','Google Analytics','Google Tag Manager');
const b=row('b');
const failed={id:'a',status:'navigation_failed',url:'a'};

test('providers count once while exact services stay distinct',()=>{
  assert.deepEqual(names(a,'provider'),['Google']);
  assert.equal(observation(a,'service','Google'),'no');
  assert.equal(observation(a,'provider','Google'),'yes');
  assert.equal(observation(failed,'provider','Google'),'unknown');
  assert.equal(observation(undefined,'service','Google'),'outside');
});
test('exclude missing, failed and replaced targets from both denominators',()=>{
  const x=compare({rows:[a,b,row('c'),row('d','Google Analytics')]},
                  {rows:[failed,row('b','Google Analytics'),{...row('c'),url:'other'}]},'provider','Google');
  assert.deepEqual([x.first,x.last,x.pairs.length,x.missing.length],[0,1,1,3]);
  assert.deepEqual(x.appeared.map(r=>r.id),['b']);
  assert.deepEqual(x.absent,[]);
  assert.equal(difference(a,failed,'service'),null);
});
test('show changes in both directions even when totals stay flat',()=>{
  const later=row('a','Google Tag Manager','Adobe Analytics');
  assert.deepEqual(difference(a,later,'service'),{
    earlier:['Google Analytics'],later:['Adobe Analytics'],both:['Google Tag Manager']});
  const x=compare({rows:[a,b]},{rows:[later,row('b','Google Analytics')]},'service','Google Analytics');
  assert.deepEqual([x.first,x.last,x.appeared[0].id,x.absent[0].id],[1,1,'b','a']);
});
