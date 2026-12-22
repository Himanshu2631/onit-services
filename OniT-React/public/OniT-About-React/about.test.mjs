import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {roles,services,stages,progress,images,cycle,cases} from './src/OniTAbout/content.mjs'
const read = s=>readFileSync(new URL(s,import.meta.url))
test('preserves company history, metrics and all links',()=>{
 const story=read('src/OniTAbout/Story.jsx').toString()
 for (const value of ['2022','Indirapuram, Ghaziabad','ADA Enterprises','10,000+ customers','4.8/5 rating','https://www.onit.services/about-us','https://in.linkedin.com/company/onitservices','com.onit.partners']) assert.ok(story.includes(value))
})
test('four WebP assets correspond to four services',()=>{
 assert.equal(images.length,4)
 assert.equal(images.length,services.length)
 for(const name of images) assert.equal(read('public/onit-about/'+name+'.webp').toString('ascii',8,12),'WEBP')
})
test('each service leads to a different role',()=>{
 assert.deepEqual(services.map(s=>roles[s[4]][0]),['home','biz','factory','pro'])
})
test('sample booking and navigation wrap correctly',()=>{
 assert.equal(stages.length,progress.length)
 assert.equal(cycle(5,5),0)
 assert.equal(cycle(-1,4),3)
 assert.equal(cycle(4,4),0)
 assert.equal(new Set(cases.map(c=>c[1])).size,3)
})
