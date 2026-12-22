import test from 'node:test'
import assert from 'node:assert/strict'
import { wrap, position, canRotate, swipe } from './carousel.mjs'
test('wraps in both directions',()=>{
 assert.equal(wrap(-1,4),3)
 assert.equal(wrap(4,4),0)
 assert.equal(wrap(0,0),0)
})
test('one featured review and distinct neighbours',()=>{
 for(let n=3;n<=30;n++) for(let a=0;a<n;a++){
 const p=Array.from({length:n},(_,i)=>position(i,a,n))
 assert.deepEqual(p.filter(d=>d!==2).sort(),[-1,0,1])
 assert.equal(p[a],0)
 assert.equal(p[wrap(a-1,n)],-1)
 }
})
test('one or two records never duplicate',()=>{
 assert.equal(position(0,0,1),0)
 assert.equal(position(0,1,2),2)
 assert.equal(position(1,1,2),0)
})
test('stops while paused, hidden, hovered, touched, disabled or too few records',()=>{
 const base={count:4,enabled:true,visible:true}
 assert.ok(canRotate(base))
 for(const prop of [{paused:true},{visible:false},{hovered:true},{touching:true},{enabled:false},{count:1},{count:0}]) assert.ok(!canRotate({...base,...prop}))
})
test('ignores scroll and small gestures',()=>{
 assert.equal(swipe(20,2),0)
 assert.equal(swipe(47,83),0)
 assert.equal(swipe(-60,5),1)
 assert.equal(swipe(60,5),-1)
})
