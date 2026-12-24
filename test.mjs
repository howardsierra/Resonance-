import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createPlayer} from './player.js'
import {requestText} from './commentary.js'
const files=new Map(),notes=new Map()
let ui, resolveDraft, sent
globalThis.indexedDB={open(){
 const result={transaction(){
  let tx={objectStore:()=>({
   getAll:()=>({result:[...files.values()]}),
   put:o=>{files.set(o.v,o);return {}},
   delete:v=>{files.delete(v);return {}}
  })}
  queueMicrotask(()=>tx.oncomplete());return tx
 }}
 const r={result};queueMicrotask(()=>r.onsuccess());return r
}}
globalThis.localStorage={getItem:k=>notes.get(k),setItem:(k,v)=>notes.set(k,v)}
globalThis.SillyTavern={getContext:()=>({
 extensionSettings:{connectionManager:{profiles:[{id:'mock',name:'Demo'}]}},
 ConnectionManagerRequestService:{sendRequest:(id,m)=>{sent=JSON.stringify(m);return new Promise(resolve=>resolveDraft=resolve)}}
})}
globalThis.confirm=()=>true
class El{
 constructor(){this.map={};this.value='';this.innerHTML='';this.paused=true;this.currentTime=0;this.duration=123}
 addEventListener(k,f){this[k]=f}
 scrollTo(){} scrollIntoView(){} append(){} showModal(){}
 attachShadow(){ui=new El;ui.map={};return ui}
 querySelector(s){return this.map[s]??=new El}
 getElementById(id){if(['mini','clock','titlebar','who','seek','art','play','toast'].includes(id)||this.querySelector('main').innerHTML.replaceAll('"','').includes('id='+id))return this.querySelector('#'+id);return null}
 querySelectorAll(){return []}
 load(){this.onloadedmetadata?.()}
 removeAttribute(){this.src=''}
 getAttribute(){return this.src}
 play(){this.paused=false;return Promise.resolve()}
 pause(){this.paused=true}
}
globalThis.document={body:new El,createElement:()=>new El}
const click=action=>ui.click({target:{closest:()=>({dataset:{action}})}})
const tick=()=>new Promise(r=>setImmediate(r))
const html=()=>ui.querySelector('main').innerHTML
const get=id=>ui.getElementById(id)
createPlayer(()=>{}).open()
await tick()
for(let p of ['Home','Artist','Album','Player','Notes','Lyrics','Studio']){click("go('"+p+"')");assert(html().length>80)}
const base=process.env.SAMPLER_DIR
const catalog=(await import('./catalog.js')).default
const input=!base?catalog.map(s=>new File(['mock bytes'],s.file)):fs.readdirSync(base,{recursive:true}).filter(f=>f.endsWith('.mp3')).map(f=>new File([fs.readFileSync(base+f)],f.split('/').pop()))
await get('audioFiles').onchange({target:{files:input}})
assert.equal(files.size,16)
createPlayer(()=>{}).open();await tick()
click("go('Studio')");assert.match(html(),/Ready to play · 16/)
click("pick(4,'Player',true)");assert.equal(ui.querySelector('audio').paused,false)
click("go('Lyrics')");get('words').value='[00:02.11]TEST\n\n[Verse]\nSecond'
click('saveLyrics()');assert(html().includes('TEST\n\n[Verse]\nSecond'));assert(!html().includes('00:02'))
click("go('Notes')");click('edition')
get('note').value='CONFIDENTIAL';click('storeNote()')
const d=JSON.parse(notes.get('resonance01'))
const song=Object.values(d).find(s=>s.priv)
assert(song)
song.form.profile='mock';song.form.audience='Private'
notes.set('resonance01',JSON.stringify(d))
createPlayer(()=>{});await tick();click("go('Notes')");click('edition')
const job=click('generate');assert(!sent.includes('CONFIDENTIAL'));assert(!sent.includes('TEST'))
click("pick(1,'Notes')");resolveDraft({content:'UNPUBLISHED'});await job
assert(!html().includes('UNPUBLISHED'))
click("pick(4,'Notes')");assert(html().includes('UNPUBLISHED'))
click('approve');assert(html().includes('UNPUBLISHED'))
click('edition');assert(!html().includes('UNPUBLISHED'));assert(!html().includes('CONFIDENTIAL'))
click("go('Lyrics')");click('annotate');click('line:0');assert(html().includes('value="TEST"'))
click('reject')
click("go('Player')")
const composer={value:'draft',dispatchEvent(){},focus(){}}
document.getElementById=()=>composer
ui.querySelector('dialog').close=()=>{}
click('share')
assert.equal(composer.value,'draft\n[Resonance: Afterimage — Body Language]')
click("go('Studio')")
const pack=process.env.LYRICS_PACK?JSON.parse(fs.readFileSync(process.env.LYRICS_PACK)):catalog.map(s=>({file:s.file,lyrics:'plain',with_cues:'cued'}))
const scan=files=>get('batchFiles').onchange({target:{files}})
const all=()=>scan([new File([JSON.stringify(pack)],'lyrics.json')])
await all()
assert(html().includes('Save selected (15)'))
click('applyBatch')
const saved=JSON.parse(notes.get('resonance01'))
assert.equal(saved[catalog[4].v].lines[0],'TEST')
assert.equal(saved[catalog[11].v].lines.join('\n'),pack[11].lyrics.trim())
notes.clear();createPlayer(()=>{});await tick();click("go('Studio')")
get('useCues').onchange({target:{checked:true}})
await all();assert(html().includes('Save selected (16)'));click('applyBatch')
for(let i=0;i<16;i++)assert.equal(JSON.parse(notes.get('resonance01'))[catalog[i].v].lines.join('\n'),pack[i].with_cues.trim())
const lyric=(i,ext)=>new File(['[00:00.00]sample'],catalog[i].file.slice(0,-3)+ext)
await scan([lyric(0,'txt'),lyric(0,'LRC'),new File(['test'],'missing.txt')])
assert(html().includes('Duplicate match')&&html().includes('No matching recording'))
notes.clear();createPlayer(()=>{});await tick();click("go('Studio')")
await scan([lyric(0,'TXT'),lyric(1,'lrc')]);click('applyBatch')
assert.equal(JSON.parse(notes.get('resonance01'))[catalog[1].v].lines[0],'sample')
console.log('Batch lyric import passed')
// Artists, song details, story link and backups
const {clean,songList,findSong,AFTERIMAGE}=await import('./library.js')
const {storyText,nowText,markers,spoken}=await import('./story.js')
const {shell}=await import('./shell.js')
assert(!shell.includes('label input{display:none}'),'labelled fields must stay visible')
const lib=clean({artists:[AFTERIMAGE,{id:'nova',name:'Nova',background:'HIDDEN',img:'javascript:1'}],songs:{x:{t:'Glutton',artist:'nova',secret:true,custom:true}}})
const songs=songList(lib),at=(t,by)=>songs[findSong(songs,lib,t,by)]
assert.equal(lib.artists[1].img,'')
assert.equal(songs.length,17)
assert.equal(at('glutton','Nova').v,'x');assert.equal(at('“Glutton”','Afterimage').v,catalog[8].v)
assert.equal(at('Glutton','Someone else'),undefined);assert.equal(at('Glutton (Live)').v,catalog[12].v)
const on={on:true,artists:['afterimage','nova'],cards:true,hear:'scene',lyrics:false}
assert.equal(storyText(lib,songs,{...on,on:false}),'')
const plainRules=storyText(lib,songs,on),lit=storyText(lib,songs,on,{live:true,cue:true,program:true})
assert(plainRules.includes('"Glutton" [UNRELEASED]')&&!plainRules.includes('HIDDEN')&&!plainRules.includes('Kai')&&!plainRules.includes('CUE>'))
assert(lit.includes('CUE>')&&lit.includes('<cb_state>'))
const now={song:at('Glutton','Nova'),playing:true,lines:['one','','two']}
assert(!nowText(lib,on,now).includes('one / two'));assert(nowText(lib,{...on,lyrics:true},now).includes('one / two'))
assert.equal(nowText(lib,on,{...now,playing:false}),'');assert.equal(nowText(lib,{...on,hear:'off'},now),'')
const cards=markers('a [Resonance: Afterimage — In Bad Faith (Alternate Take v1.2)]\n[Resonance lyric: X — a / b][Resonance set: Y — ][Resonance new: Z')
assert.deepEqual(cards.map(c=>c.kind),['play','lyric']);assert.equal(cards[0].title,'In Bad Faith (Alternate Take v1.2)')
assert.equal(markers(spoken('<think>[Resonance: A — B]</think>hi')).length,0)
const nova=requestText(now.song,{},'',lib.artists[1])
assert(!JSON.stringify(nova).includes('Malachi'));assert(JSON.stringify(nova).includes('HIDDEN'))
assert(JSON.stringify(requestText(catalog[0],{},'',lib.artists[0])).includes('English literature'))
// The persona as a musician: songs come from the chat, and follow swipes and deletions
const {personaSongs}=await import('./story.js')
const chat=[{mes:'[Resonance new: Ash — a slow one — by Remy]\n[Resonance new: Rust — theirs — by Nova]\n[Resonance: Remy — Kerosene]'},
 {mes:'[Resonance lyric: Ash — one / two]'},{is_user:true,mes:'[Resonance new: Mine — a hook]'},{mes:'[Resonance new: Stray — whose]'},{mes:'[Resonance new: Ash — out as a single — by Remy]'}]
const own=personaSongs(chat,'Remy')
assert.deepEqual(own.map(x=>x.t),['Ash','Kerosene','Mine']);assert.equal(own[0].about,'out as a single');assert.deepEqual(own[0].lines,['one','two'])
assert(personaSongs(chat,'Remy',true).some(x=>x.t==='Stray'));assert.deepEqual(personaSongs(chat.slice(1),'Remy').map(x=>x.t),['Mine','Ash']);assert.equal(personaSongs(chat,'').length,0)
const solo={...on,artists:[]},meText=storyText(lib,songs,solo,{},{name:'Remy',songs:own})
assert(meText.includes('Remy IS A MUSICIAN')&&meText.includes('"Ash": out as a single (words so far: one / two)')&&meText.includes('stays with the user')&&!meText.includes('Afterimage'))
assert(!storyText(lib,songs,solo,{impersonate:true},{name:'Remy',songs:[]}).includes('stays with the user'))
assert(!storyText(lib,songs,solo).includes('MUSICIAN'))
files.set('old.mp3',{v:'old.mp3',t:'Old import',m:'1:00',blob:new Blob(['x'])})
const p=createPlayer(()=>{});await p.ready
assert.equal(p.has('Old import','Afterimage'),true,'0.2 imports stay with Afterimage')
assert.equal(p.keepSong('Ticket Stub','a bridge','afterimage'),'Added Ticket Stub as unreleased.')
p.keepLyric('Ticket Stub',['l1','l2']);assert.equal(p.keepLyric('Ticket Stub',['l1','l2']),'Already saved.')
assert.equal(p.playSet(['Glutton','Ticket Stub','Locusts']),2);assert.equal(p.now().song.t,'Glutton')
p.next();assert.equal(p.now().song.t,'Locusts');p.next();assert.equal(p.now().song.t,'Glutton')
click("go('Studio')")
const restoreFile=data=>get('restoreFile').onchange({target:{files:[new File([JSON.stringify(data)],'b.json')]}})
await restoreFile({[catalog[0].v]:{lines:['from 0.2'],pub:'note'}})
assert.equal(JSON.parse(notes.get('resonance01'))[catalog[0].v].lines[0],'from 0.2')
await restoreFile({format:'resonance-backup',version:1,notes:{},library:{artists:[{id:'z9',name:'Zed'}],songs:{}}})
assert(p.lib.artists.some(x=>x.name==='Zed')&&p.has('Ticket Stub')===false)
console.log('Artists, story link, cards and backups passed')
console.log('PASS: screens, import and reload, playback dispatch, lyrics, private notes, scoped request, draft routing and approval')
process.exit(0)
