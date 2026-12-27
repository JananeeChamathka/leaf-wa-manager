import assert from 'node:assert/strict'
import {JSDOM} from 'jsdom'
import fs from 'node:fs'
import send from './api/send.mjs'
const {window:w}=new JSDOM(fs.readFileSync('dist/index.html','utf8'),{url:'http://localhost',runScripts:'dangerously'})
const $=id=>w.document.getElementById(id)
assert.match($('bubble').textContent,/Nimali/)
$('sinhala').click();assert.match($('bubble').textContent,/ආයු/)
assert.match($('msg').value,/ආයුබෝවන් Nimali Perera!/)
$('msg').value+=' Extra';$('msg').oninput()
$('recipient').value=1;$('recipient').dispatchEvent(new w.Event('change'))
assert.match($('msg').value,/Kasun Silva!.*Extra$/)
assert.equal($('msg').value,$('bubble').textContent)
$('modal').showModal=$('modal').close=()=>{}
$('add').click();$('person').value='Test';$('number').value='+12025550199';$('form').requestSubmit()
assert.equal($('who').textContent,'Test')
$('edit').click();$('person').value='Edited';$('form').requestSubmit()
assert.equal($('who').textContent,'Edited')
let location={};w.open=()=>({location});$('action').click()
assert.match(decodeURIComponent(location.href),/wa.me\/12025550199.*Edited/)
w.confirm=()=>true;$('remove').click();assert.equal($('count').textContent,'4')
await $('file').onchange({target:{files:[{text:async()=> 'name,phone,tags\n"One, Two",12025550198,"A,B"\nDup,12025550198,X'}]}})
assert.equal($('count').textContent,'5')
$('historyBtn').click();assert.match($('entries').textContent,/Draft opened/)
Object.assign(process.env,{WA_PASSWORD:'mock'.repeat(6),WA_TOKEN:'mock',WA_PHONE_ID:'123',WA_TO:'12025550100',WA_VERSION:'v1.0'})
let payload
global.fetch=async(url,opts)=>{payload=JSON.parse(opts.body);return {ok:true,json:async()=>({messages:[{id:'mock'}]})}}
const call=body=>send({method:'POST',headers:{'content-type':'application/json'},body},{status:code=>({json:()=>code})})
const body={password:process.env.WA_PASSWORD,to:process.env.WA_TO,text:'ආයුබෝවන්'}
assert.equal(await call({}),403);assert.equal(await call({...body,to:'123456789'}),422)
assert.equal(await call(body),200);assert.equal(payload.text.body,body.text)
assert.equal(await call({...body,template:true}),200);assert.equal(payload.template.name,'hello_world')
assert.equal(await call({...body,text:' '}),422)
assert.equal(await call({...body,text:'a'.repeat(4097)}),422)
global.fetch=async()=>{throw Error('simulated timeout')}
assert.equal(await call(body),504)
delete process.env.WA_TOKEN
assert.equal(await call(body),503)
console.log('PASS contacts, CSV, Sinhala preview, demo URL, history, password, recipient, mocked text and template')
