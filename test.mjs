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
// Musicians in the cast: songs come from the chat, and follow swipes and deletions
const {castSongs,writers,withCredit}=await import('./story.js')
const remy={name:'Remy',user:true},kai={name:'Kai Moreau'},both=[remy,kai]
const read=(list,who=both,taken)=>castSongs(list.map(m=>typeof m==='string'?{mes:m}:m),who,taken)
const chat=['[Resonance new: Ash — a slow one — about Kai — by Remy]\n[Resonance new: Rust — theirs — by Kai]\n[Resonance: Remy — Kerosene]',
 '[Resonance lyric: Ash — one / two]',{is_user:true,mes:'[Resonance new: Mine — a hook]'},'[Resonance new: Stray — whose]','[Resonance new: Ash — out as a single — by Remy]',
 '[Resonance new: Twice — a duet — by Remy & Kai]\n[Resonance heard: Ash — Kai]','[Resonance knows: Ash — Kai]']
const got=read(chat).songs,ash=got[0]
assert.deepEqual(got.map(x=>x.t+':'+x.by.join('+')),['Ash:Remy','Rust:Kai Moreau','Kerosene:Remy','Mine:Remy','Twice:Remy+Kai Moreau'])
assert.deepEqual([ash.about,ash.subject,ash.lines,ash.heard,ash.knows],['out as a single','Kai Moreau',['one','two'],['Kai Moreau'],['Kai Moreau']])
assert(!read(['[Resonance new: Stray — whose]'],[remy]).songs.length,'uncredited songs are never guessed as the user’s')
assert.deepEqual(read(chat,[remy]).songs.map(x=>x.t),['Ash','Kerosene','Mine','Twice'])
// The same title by two people: an uncredited line belongs to neither
const twin=read(['[Resonance new: Ash — a — by Remy]\n[Resonance new: Ash — b — by Kai]','[Resonance lyric: Ash — whose line]','[Resonance lyric: Ash — kai line — by Kai]']).songs
assert.deepEqual(twin.map(x=>x.lines),[[],['kai line']])
const shared=read(['[Resonance new: Glutton — a cover — by Remy]','[Resonance lyric: Glutton — line]'],both,[{t:'Glutton'}]).songs
assert.deepEqual(shared[0].lines,[]);assert.deepEqual(read(['[Resonance heard: Glutton — Kai]'],both,[{t:'Glutton'}]).facts.get('glutton').heard,['Kai Moreau'])
assert.deepEqual(writers('Remy feat. Dana',['Remy']),['Remy','Dana']);assert.deepEqual(writers('Hall & Oates',['Hall & Oates']),['Hall & Oates'])
assert.equal(markers('[Resonance new: X — a song about home — about time]')[0].subject,'')
assert.equal(withCredit('a [Resonance new: Stray — whose] b','new','stray','Kai'),'a [Resonance new: Stray — whose — by Kai] b')
assert.equal(withCredit('[Resonance new: Stray — by Kai]','new','Stray','Remy'),null)
// Someone who worked on it: credited and has heard it, but is not the artist and is not told who it is about
const worked='[Resonance new: Low Tide — a confession — about Kai — produced and mixed by Kai — co-written by Dana Fox — by Remy]'
const made=castSongs([{mes:worked}],[remy],[],['Kai Moreau']).songs[0]
assert.deepEqual([made.by,made.heard,made.knows,made.subject],[['Remy'],['Kai Moreau','Dana Fox'],[],'Kai Moreau'])
assert.deepEqual(made.credits,[{role:'produced and mixed',who:['Kai Moreau']},{role:'co-written',who:['Dana Fox']}])
assert.equal(castSongs([{mes:worked}],[kai]).songs.length,0,'a producer credit does not make it their song')
const {projectOf}=await import('./story.js'),context=SillyTavern.getContext
SillyTavern.getContext=()=>({...context(),name1:'Remy',name2:'Kai Moreau'})
const deal={project:true,projectLead:'user',projectRoles:'producer',projectTitle:'Saltwater'},project=projectOf(deal)
const work=storyText(lib,songs,{...on,artists:[]},{},{people:[remy],songs:[made],facts:new Map(),project})
assert(work.includes('Kai Moreau works on Remy\'s project, "Saltwater". Role: producer.')&&work.includes('produced and mixed by Kai Moreau')&&work.includes('Offer options and wait'))
assert(storyText(lib,songs,on,{impersonate:true},{people:[remy],songs:[],facts:new Map(),project:projectOf({...deal,projectLead:'both'})}).includes('as equals'))
assert.equal(projectOf({...deal,project:false}),null);SillyTavern.getContext=context
// Artist profiles and lorebooks
{
 const {books,pickLore,usedByDefault}=await import('./lore.js'),{profileRequest,readProfile}=await import('./career.js'),base=SillyTavern.getContext
 const store={Main:{entries:{0:{comment:'Weather',key:['rain'],content:'It rains.'},1:{comment:'The Tidewrecks',key:['Kai Moreau'],content:'@@activate\n{{char}} sings in a band. {{setvar::x::1}}'},2:{content:'Off',disable:true},3:{content:'Not theirs',characterFilter:{names:['kai'],isExclude:true}}}},Chat:{entries:{0:{content:'Chat lore'}}}}
 const card={name:'Kai Moreau',avatar:'kai.png',description:'{{char}} is shy. {{setvar::x::1}}',data:{extensions:{world:'Main'}}}
 let live={...base(),name1:'Remy',name2:'Kai Moreau',groupId:null,characterId:0,characters:[card],chatMetadata:{world_info:'Chat'},powerUserSettings:{persona_description:'p',persona_description_lorebook:'Chat'},substituteParams:x=>x,loadWorldInfo:async n=>store[n]||null}
 SillyTavern.getContext=()=>live
 const found=await books()
 assert.deepEqual(found.map(b=>[b.id,b.owner,b.entries.length]),[['Main','Kai Moreau',2],['Chat','Remy',1]])
 assert(usedByDefault(found[0],'Kai Moreau')&&!usedByDefault(found[1],'Kai Moreau')&&usedByDefault(found[1],'')&&!usedByDefault({owner:null},''))
 const lore=pickLore(found,'Kai Moreau');assert.equal(lore.entries[0].title,'The Tidewrecks');assert.equal(pickLore(found,'Kai Moreau',30).entries.length<3,true)
 assert(usedByDefault(found[0],['Remy','Kai Moreau'])&&usedByDefault(found[1],['Remy','Kai Moreau'])&&!usedByDefault(found[0],['Remy']))
 assert.equal(pickLore(found,['Remy','Kai Moreau']).entries[0].title,'The Tidewrecks')
 const asked=(await import('./career.js')).catalogRequest(null,lore.entries)[1].content
 assert(asked.includes('Kai Moreau sings in a band.')&&asked.includes('The Tidewrecks')&&!asked.includes('setvar'))
 const sent=profileRequest({name:'Kai Moreau',lore:lore.entries,who:null})[1].content
 assert(sent.includes('Kai Moreau sings in a band.')&&sent.includes('Kai Moreau is shy.')&&!sent.includes('setvar')&&!sent.includes('@@'))
 live={...live,characters:[{...card,data:{extensions:{world:'Gone'},character_book:{entries:[{keys:['a'],content:'Inside',enabled:true},{content:'No',enabled:false}]}}}]}
 assert.deepEqual((await books())[0].entries.map(e=>e.text),['Inside'])
 SillyTavern.getContext=base
 const made=readProfile({genre:'Folk\n[x]',bio:'Two\n\nparts',members:[{name:'Kai',role:'voice'},'Bo'],background:null,invented:['town']})
 assert.deepEqual([made.genre,made.members,made.background,made.bio],['Folk x','Kai — voice\nBo','','Two\n\nparts']);assert.throws(()=>readProfile({}))
}
// Sidecar, back catalog, careers and notes
const {endpoint,readJson,ask,setSidecar,label}=await import('./sidecar.js')
const {readCatalog,readIdeas,eventMarker,readNotes}=await import('./career.js')
assert.equal(endpoint(' https://a.test/v1/chat/completions/ '),'https://a.test/v1');assert.throws(()=>endpoint('javascript:1'));assert.throws(()=>endpoint(''))
assert.deepEqual(readJson('Sure!\n```json\n{"a":1}\n```'),{a:1});assert.throws(()=>readJson('{"a":'))
{
 const base=SillyTavern.getContext,calls=[]
 SillyTavern.getContext=()=>({...base(),getRequestHeaders:()=>({}),generateRaw:async x=>{calls.push(x);return '<think>x</think>hi'}})
 globalThis.fetch=async(url,o)=>{calls.push(JSON.parse(o.body));return {ok:true,json:async()=>({choices:[{message:{content:'yo'}}]})}}
 assert.equal(await ask([{role:'system',content:'s'},{role:'user',content:'u'}]),'hi');assert.equal(calls[0].systemPrompt,'s')
 setSidecar({mode:'custom',url:'https://a.test/v1/',key:'K',model:'m'})
 assert.equal(await ask([{role:'user',content:'u'}]),'yo');assert.equal(label(),'m')
 assert.equal(calls[1].reverse_proxy,'https://a.test/v1');assert.equal(calls[1].proxy_password,'K')
 assert.notEqual(calls[1].chat_completion_source,'custom','the custom source would send the saved Custom key to this address')
 setSidecar({mode:'chat',url:'',key:'',model:''});SillyTavern.getContext=base
}
const drafted=readCatalog({songs:[{by:'kai',title:'Salt <b>|[x]',album:'EP',about:'home',released:false},{by:'Stranger',title:'No'},{by:'Remy',title:''}],history:[{who:'Kai',what:'Dropped by a label'},{who:'X',what:'no'}]},['Remy','Kai Moreau'])
assert.deepEqual(drafted.songs.map(x=>[x.t,x.by,x.out]),[['Salt b x',['Kai Moreau'],false]]);assert.equal(drafted.events.length,1);assert.throws(()=>readCatalog({},['Remy']))
const idea=readIdeas({events:[{who:'Remy',what:'Charts — at 40',detail:'low'},{who:'Remy'}]},['Remy'])
assert.equal(eventMarker(idea[0]),'[Resonance career: Remy — Charts, at 40 — low]')
assert.equal(readNotes('ok\n[Resonance new: A — b — by Remy]\n[Resonance set: X — y]\nNONE'),'[Resonance new: A — b — by Remy]')
{
 const cast=[{name:'Remy',user:true}],starter={songs:[{t:'Old',by:['Remy'],album:'EP',year:'2001',about:'youth',subject:'',out:true}],events:[{who:['Remy'],what:'Signed',detail:''}]}
 const found=castSongs([{mes:'[Resonance career: Remy — Number 40 — first week]',extra:{resonance:'[Resonance new: Noted — quiet — by Remy]\n[Resonance career: Remy — Number 40 — again]'}},{mes:'[Resonance career: Afterimage — Tour cancelled]\n[Resonance career: Nobody — x]'}],cast,[],[],{artists:['Afterimage'],starter})
 assert.deepEqual(found.songs.map(x=>x.t),['Old','Noted']);assert.deepEqual(found.events.map(x=>x.what),['Signed','Number 40','Tour cancelled'])
 const text=storyText(lib,songs,{...on,artists:[]},{},{people:cast,...found,career:true})
 assert(text.includes('"Old" by Remy [OUT: EP, 2001]: youth')&&text.includes('- Remy: Number 40 (first week)')&&text.includes('up to the user'))
 assert(storyText(lib,songs,on,{},{people:[],...castSongs([],[],[],[],{artists:['Afterimage']}),career:true}).includes('CAREERS KEEP MOVING'))
}
const solo={...on,artists:[]},meText=storyText(lib,songs,solo,{},{people:both,...read(chat)})
assert(meText.includes('Remy and Kai Moreau ARE MUSICIANS')&&meText.includes('SEPARATE VOICES')&&meText.includes('stays with the user')&&!meText.includes('Afterimage'))
assert(meText.includes('"Ash" by Remy: out as a single (about Kai Moreau; heard by Kai Moreau; who it is about is known to Kai Moreau) (words so far: one / two)'))
assert(!storyText(lib,songs,solo,{impersonate:true},{people:[remy],songs:[],facts:new Map()}).includes('stays with the user'))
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
