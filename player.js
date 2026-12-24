import {shell} from './shell.js?v=0.5.1'
import {library} from './storage.js'
import {formats,requestText} from './commentary.js?v=0.5.1'
import {sidecar,setSidecar,label,profiles,models,ask,readJson} from './sidecar.js?v=0.5.1'
import {books,pickLore,usedByDefault} from './lore.js?v=0.5.1'
import {profileRequest,readProfile,PROFILE,catalogRequest,readCatalog,ideasRequest,readIdeas,eventMarker} from './career.js?v=0.5.1'
import {catalog,clean,readLibrary,writeLibrary,artistOf,describe,songList,findSong,plain,drawnCover,newId,AFTERIMAGE,NOTES_KEY} from './library.js?v=0.5.1'
import {story,setStory,hasChat,callboard,storyText,nowText,cast,people,writers,personaName,characterNames} from './story.js?v=0.5.1'

export function createPlayer(onClose,onChange=()=>{}){
const host=document.createElement('div')
host.id='resonance-native'
const ui=host.attachShadow({mode:'open'})
ui.innerHTML=shell
const panel=ui.querySelector('dialog')
const key=NOTES_KEY
const db=library('local-v1')
const unsaved=new Map()
let lib=readLibrary(),queue=null,T=catalog.map(x=>({...x})),k=4,page='Home',a=ui.querySelector('audio'),main=ui.querySelector('main'),$=id=>ui.getElementById(id),D=Object.create(null),drafts=new Map(),tm,mode=false
try{D=Object.assign(Object.create(null),JSON.parse(localStorage.getItem(key)||'{}'))}catch{}
// Songs without a recording live in the library only. Every refresh keeps the audio already loaded.
function refresh(){
 for(const s of songList(lib))if(!T.some(x=>x.v===s.v))T.push({v:s.v,m:s.m,src:''})
 for(const x of T){
  Object.assign(x,describe(lib,x))
  if(!catalog.some(c=>c.v===x.v))x.img=artistOf(lib,x.artist).img||drawnCover(x.t)
 }
}
refresh()
const artist=(x=song())=>artistOf(lib,x.artist)
function saveLibrary(){
 refresh()
 if(!writeLibrary(lib))msg('Browser storage is full. This change lasts until you reload.')
 onChange()
}
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'), B=(s,f,c='pill')=>'<button class="'+c+'" data-action="'+f+'">'+s+'</button>',song=()=>T[k],data=()=>D[song().v]??={lines:[]},time=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'),stamp=t=>'['+String(Math.floor(t/60)).padStart(2,'0')+':'+(t%60).toFixed(2).padStart(5,'0')+']'
function msg(t){$('toast').hidden=false;$('toast').textContent=t;clearTimeout(tm);tm=setTimeout(()=>$('toast').hidden=true,3300)}
function save(){try{localStorage.setItem(key,JSON.stringify(D))}catch{msg('Session only. Export lyrics before closing.')}}
function go(p){page=p;if(p!=='Artist'&&p!=='Studio')viewing=null;draw();panel.scrollTo(0,0)}
function pick(i,p,play=false){if(queue&&!queue.includes(i))queue=null;if(k!==i){a.pause();a.removeAttribute('src');a.load();k=i}if(p)go(p);else draw();if(play)start();onChange()}
function start(){if(!song().src){go('Studio');return msg('Load a recording of '+song().t+' first.')}if(!a.getAttribute('src'))a.src=song().src;a.play().catch(e=>{if(e.name!='AbortError')msg('Audio unavailable. Check the imported files.')})}
function toggle(){a.paused?start():a.pause()}
// Next and previous stay with the set list being played, else with the same artist.
function step(n){
 const order=queue||mine(),at=order.indexOf(k)
 for(let j=1;j<=order.length;j++){
  const i=order[(at+n*j+order.length*j)%order.length]
  if(T[i].src){if(i===k)a.currentTime=0;return pick(i,null,true)}
 }
 go('Studio')
}
a.onended=()=>step(1);a.onplay=a.onpause=()=>{$('play').textContent=a.paused?'▶︎':'Ⅱ';if($('big'))$('big').textContent=a.paused?'▶︎ Play':'Ⅱ Pause';panel.classList?.toggle('playing',!a.paused);mediaInfo();onChange()}
// Lock screen and headphone buttons.
function mediaInfo(){
 const m=globalThis.navigator?.mediaSession
 if(!m)return
 m.playbackState=a.paused?'paused':'playing'
 if(globalThis.MediaMetadata)m.metadata=new MediaMetadata({title:song().t,artist:artist().name,album:song().album,artwork:[{src:song().img}]})
}
for(const [name,run] of [['play',()=>start()],['pause',()=>a.pause()],['previoustrack',()=>step(-1)],['nexttrack',()=>step(1)]]){
 try{globalThis.navigator?.mediaSession?.setActionHandler(name,run)}catch{}
}
$('seek').oninput=e=>{if(a.duration)a.currentTime=a.duration*e.target.value/1000}
a.ontimeupdate=()=>{$('clock').textContent=time(a.currentTime)+' / '+(a.duration?time(a.duration):song().m);$('seek').value=a.duration?a.currentTime/a.duration*1000:0;$('seek').style?.setProperty('--p',$('seek').value/10+'%')}
function rows(ids){return ids.map(i=>'<div class=row><button class="flex grow '+(i===k?'on':'')+'" data-action="pick('+i+',null,true)"><img src="'+T[i].img+'"><span>'+(T[i].src?(i===k?'<span class=eq aria-hidden=true><i></i><i></i><i></i></span>':'▶︎　'):'')+esc(T[i].t)+(T[i].secret?'<span class=tag>Unreleased</span>':'')+'</span></button><small>'+esc(T[i].m)+'</small>'+B('Notes',"pick("+i+",'Notes')",'')+'</div>').join('')}
let ids=()=>T.map((_,i)=>i),mine=(id=song().artist)=>ids().filter(i=>T[i].artist===id)
function album(id=song().artist){
 const own=mine(id)
 return [...new Set(own.map(i=>T[i].album))].map(name=>'<h2>'+esc(name)+'</h2>'+rows(own.filter(i=>T[i].album===name))).join('')||'<p>No songs yet. Add one in Studio.</p>'
}
function grid(arr){return '<div class=grid>'+arr.map(i=>B('<img src="'+T[i].img+'"><b>'+esc(T[i].t)+'</b><small>'+esc(T[i].m?T[i].m+' · ':'')+esc(artist(T[i]).name)+'</small>',"pick("+i+",'Player',true)",'')).join('')+'</div>'}

const ICONS={Home:'M4 11l8-7 8 7v9h-5v-6H9v6H4z',Artist:'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6',Album:'M12 21a9 9 0 100-18 9 9 0 000 18zM12 14a2 2 0 100-4 2 2 0 000 4z',Lyrics:'M5 6h14M5 11h14M5 16h9',Studio:'M7 4v9M7 17v3M17 4v3M17 11v9M12 4v5M12 13v7M5 15h4M15 9h4M10 11h4',Story:'M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2zM12 6v14'}
let nav=p=>B('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+ICONS[p]+'"/></svg>'+p,"go('"+p+"')",page==p?'on':''),btn=(s,p)=>B(s,"go('"+p+"')")
function draw(){
let s=song(),d=data(),t=esc(s.t),related=mine().filter(i=>i!=k&&T[i].t.split(' (')[0]==s.t.split(' (')[0]),cover='<img class=cover src="'+s.img+'">',choose='<select aria-label="Recording" id="recording">'+T.map((x,i)=>'<option value="'+i+'" '+(k==i?'selected':'')+'>'+esc(x.t)+'</option>').join('')+'</select>',hero=(i,l,h,b,c)=>'<section><img src="'+T[i].img+'"><em>'+l+'</em><h1>'+h+'</h1><p>'+b+'</p><div class=tools>'+c+'</div></section>',listen=B('▶︎　Play set','playSet','hot'),play='<button id=big class=hot data-action="toggle()">'+(a.paused?'▶︎ Play':'Ⅱ Pause')+'</button>'
ui.querySelector('nav').innerHTML=['Home','Artist','Album','Lyrics','Studio','Story'].map(nav).join('')
$('art').src=s.img;$('titlebar').textContent=s.t;$('who').textContent=artist().name
const glow=ui.querySelector('#glow').style;if(glow)glow.backgroundImage='url("'+s.img+'")'
const who=esc(artist().name),sampler=s.artist===AFTERIMAGE.id,own=mine()
let h=''
if(page=='Home')h=artistBar()+(!sampler?hero(own[0]??k,'In rotation',who,esc(artist().tagline),listen+btn('Explore artist','Artist'))+(own.length?'<h2>Songs</h2>'+grid(own.slice(0,5))+(own.length>5?'<h2>More songs</h2>'+rows(own.slice(5)):''):''):hero(4,'In rotation　/　Vol. 03',who,'Listener Sampler　·　11 tracks + 5 bonus cuts',listen+btn('Explore artist','Artist'))+'<h2>From the main set</h2>'+grid([4,1,9,7,10])+'<h2>After hours & alternate takes</h2>'+rows([11,12,13,14,15]))
if(page=='Album')h=artistBar()+hero(sampler?1:own[0]??k,who+(sampler?'　/　Vol. 03':'　/　Discography'),sampler?'Listener Sampler':who,sampler?'A fictional band’s studio collection, outside release chronology.':own.length+(own.length===1?' song':' songs'),listen+B('Random track','random'))+album()
if(page=='Artist')h=artistPage(hero,listen)
if(page=='Player')h='<div class=split>'+cover+'<div><em>Now playing'+(s.m?'　/　'+esc(s.m):'')+'</em><h1>'+t+'</h1><p>'+who+'　·　'+esc(s.album)+'</p>'+(s.about?'<p>'+esc(s.about)+'</p>':'')+'<div class=tools>'+play+btn('Lyrics','Lyrics')+btn('Liner notes','Notes')+'</div></div></div>'+(related.length?'<h2>Compare recordings</h2>'+rows(related):'')+'<h2>Up next</h2>'+rows(upNext())
if(page=='Notes')h='<em>Digital booklet　/　'+String(k+1).padStart(2,'0')+'</em><div class=tools>'+choose+B(mode?'View public edition':'Open director’s edition','edition')+'</div><div class=split>'+cover+'<div><h1>'+t+'</h1><p>'+who+(s.m?'　·　'+esc(s.m):'')+'</p><div class=tools>'+play+btn('Lyrics','Lyrics')+'</div><blockquote>'+({4:'Two strangers leave the dance floor. Where does the song leave them?',11:'What does the second take give away about that night?',2:'What happens to a prayer when the god who hears it is dying?',8:'Listen for what survives the move from studio to stage.',1:'Three takes made the archive. Which one tells the most convincing story?'}[k]||'What catches your ear on a second listen?')+'</blockquote><em>Listening prompt</em></div></div><article><em>'+(mode?'Director’s notes · local':'Listener notes')+'</em><p>'+esc(d[mode?'priv':'pub']||'')+'</p><textarea id=note placeholder="Add commentary, credits or an annotation…"></textarea><div class=tools>'+B('Save note','storeNote()','hot')+B('Insert timestamp','markNote()')+'</div></article><small>Original file · '+esc(s.v)+'</small>'+(related.length?'<h2>Compare recordings</h2>'+rows(related):'')
if(page=='Studio')h='<em>Creator studio</em><h1>Recordings</h1>'+importPanel()+batchPanel()+'<h2>Track editor</h2>'+choose+songEditor()+'<div class=tools>'+btn('Lyrics','Lyrics')+btn('Edit booklet','Notes')+'</div>'+sidecarCard()+'<small>Lyrics and notes save in this browser. Export a backup before switching devices.</small><div class=tools>'+B('Export backup','backup')+'</div><label>Restore a backup<input id=restoreFile type=file aria-label="Restore a backup" style="display:block;width:100%;padding:12px 0"></label>'+album()
if(page=='Lyrics')h='<div class=tools>'+choose+play+'</div><em>Lyrics　/　'+who+'</em><h1>'+t+'</h1><details '+(!d.lines.length||drafts.has(s.v)?'open':'')+'><summary>'+(d.lines.length?'Edit lyrics':'Add lyrics')+'</summary><input id=lyricFile type=file aria-label="Import TXT or LRC"><textarea id=words placeholder="Paste lyrics here. Blank lines separate verses."></textarea><div class=tools>'+B('Save lyrics','saveLyrics()','hot')+B('Cancel','cancelLyrics')+'</div></details><div id=lines>'+esc(d.lines.join('\n'))+'</div>'+(d.lines.length?B('Export TXT','exportText()')+B('Annotate a line','annotate')+lineChooser(d):'')
if(page==='Story')h=storyPage()
if(page==='Notes')h+=booklet(d)
if(page==='Player')h='<div class=tools>'+B('Insert in chat draft','share')+'</div>'+h
main.innerHTML=h
if($('recording'))$('recording').onchange=e=>pick(+e.target.value,page)
if($('preview'))wireBook(d,s)
if($('restoreFile'))$('restoreFile').onchange=e=>restoreBackup(e.target.files[0])
if($('artistImage'))$('artistImage').onchange=e=>setPicture(e.target.files[0])
if($('importArtist'))$('importArtist').onchange=e=>{importTo=e.target.value}
main.querySelectorAll('[data-story]').forEach(el=>el.onchange=()=>changeStory(el))
main.querySelectorAll('[data-side]').forEach(el=>el.onchange=()=>changeSidecar(el))
main.querySelectorAll('[data-pro]').forEach(el=>el.onchange=()=>changeProfile(el))
main.querySelectorAll('[data-cat]').forEach(el=>el.onchange=()=>{if(cat)cat.use[el.name]=el.checked;draw()})
main.querySelectorAll('[data-draft]').forEach(el=>el.onchange=()=>{const [kind,i]=el.dataset.draft.split(':');draftCatalog[kind][i].skip=!el.checked})
if($('batchFiles')){
 $('batchFiles').onchange=e=>scanLyrics(Array.from(e.target.files))
 $('useCues').onchange=e=>{cues=e.target.checked}
 main.querySelectorAll('[data-batch]').forEach(el=>el.onchange=()=>{
  batch[+el.dataset.batch].selected=el.checked
  $('applyBatch').textContent='Save selected ('+batch.filter(x=>x.selected).length+')'
 })
}
if($('audioFiles'))$('audioFiles').onchange=e=>importAudio(e.target)
if($('note')){
 const field=mode?'priv':'pub',id=s.v+field
 $('note').value=unsaved.get(id)??d[field]??''
 $('note').oninput=e=>unsaved.set(id,e.target.value)
}
if(page==='Lyrics'){
 const box=$('words')
 box.value=drafts.get(s.v)??d.lines.join('\n')
 box.oninput=()=>drafts.set(s.v,box.value)
 $('lyricFile').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  if(!/\.(txt|lrc)$/i.test(file.name)||file.size>1000000)return msg('Choose a TXT or LRC file under 1 MB.')
  try{const content=await file.text();if(box.isConnected){box.value=plainLyrics(content);box.oninput()}}
  catch{msg('Could not open this file. Try pasting the lyrics.')}
 }
}
a.ontimeupdate()
}
function storeNote(){unsaved.delete(song().v+(mode?'priv':'pub'));data()[mode?'priv':'pub']=$('note').value;save();draw()}
function markNote(){$('note').value+='\n'+stamp(a.currentTime)+' ';$('note').focus()}
let importing=true,report='Restoring library…'
// Match by complete basename only. Keep track numbers, mix names and version suffixes.
const baseName=name=>name.split(/[\\/]/).pop().normalize('NFC').trim().toLowerCase().replace(/\.(mp3|wav|m4a|ogg|aac|flac|txt|lrc)$/i,'')
let batch=[],batchBusy=false,cues=false,batchStatus=''
function batchPanel(){
 const summary=batch.filter(x=>x.selected).length
 return '<article><h2>Import lyrics</h2><p>Choose matching TXT or LRC files, or a lyrics JSON pack. Track numbers and mix names must match. Import custom audio first.</p>'+
 '<label><input id=useCues type=checkbox '+(cues?'checked ':'')+(batchBusy?'disabled':'')+'> Use performance cues from JSON on next import</label>'+
 '<input type=file multiple id=batchFiles aria-label="Choose lyric files" style="width:100%;padding:12px 0" '+(batchBusy||importing?'disabled':'')+'>'+
 '<p role=status>'+esc(batchStatus)+'</p>'+batch.map((x,i)=>
 '<label style="overflow-wrap:anywhere"><input type=checkbox data-batch="'+i+'" '+(x.selected?'checked ':'')+(x.block?'disabled':'')+'> '+esc(x.name)+'<small>'+esc(x.block||((x.old?'Replace saved lyrics':'New lyrics')+' · '+x.track.t))+'</small></label>').join('')+
 (batch.length?'<div class=tools><button class=hot id=applyBatch data-action=applyBatch>Save selected ('+summary+')</button>'+B('Cancel','cancelBatch')+'</div>':'')+'</article>'
}
async function scanLyrics(files){
 if(batchBusy||!files.length)return
 batchBusy=true;batch=[];batchStatus='Checking files…';draw()
 const bad=(name,block)=>batch.push({name,block})
 function add(name,text){
  const matches=T.filter(x=>[x.file,x.v].some(v=>v&&baseName(v)===baseName(name)))
  if(matches.length!==1)return bad(name,matches.length?'Ambiguous recording':'No matching recording')
  const track=matches[0]
  if(typeof text!=='string'||!plainLyrics(text))return bad(name,'No lyrics for this version')
  if(drafts.has(track.v))return bad(name,'Save or cancel the open lyric edit first')
  const lines=plainLyrics(text).split('\n'),old=D[track.v]?.lines?.join('\n')||''
  batch.push({name,track,lines,old,selected:!old})
 }
 for(const f of files){
  try{
   if(f.size>5000000){bad(f.name,'File exceeds 5 MB');continue}
   if(/\.json$/i.test(f.name)){
    const rows=JSON.parse((await f.text()).replace(/^\uFEFF/,''))
    if(!Array.isArray(rows)||!rows.length||rows.length>1000)throw Error()
    for(const row of rows){
     if(typeof row?.file!=='string'){bad(f.name,'Missing recording filename');continue}
     add(row.file,cues?row.with_cues:row.lyrics)
    }
   }else if(/\.(txt|lrc)$/i.test(f.name))add(f.name,await f.text())
   else bad(f.name,'Choose TXT, LRC or JSON')
  }catch{bad(f.name,'Unreadable file or invalid lyrics pack')}
 }
 const counts=new Map()
 for(const x of batch)if(x.track)counts.set(x.track,(counts.get(x.track)||0)+1)
 for(const x of batch)if(x.track){
  if(counts.get(x.track)>1)x.block='Duplicate match. Choose only one file per recording.'
  else if(x.old===x.lines.join('\n'))x.block='Already saved'
  if(x.block)x.selected=false
 }
 batchBusy=false;batchStatus='Review matches. Existing lyrics are unchecked.'
 if(page==='Studio')draw()
}
function applyBatch(){
 const selected=batch.filter(x=>x.selected&&!x.block)
 if(!selected.length)return msg('Select at least one match.')
 if(selected.some(x=>drafts.has(x.track.v)||(D[x.track.v]?.lines?.join('\n')||'')!==x.old))return msg('Lyrics changed. Select the files again.')
 if(selected.some(x=>x.old)&&!confirm('Replace existing lyrics for the checked recordings?'))return
 const next=Object.assign(Object.create(null),D)
 for(const x of selected){
  const v=x.track.v
  next[v]={...D[v],lines:x.lines}
  delete next[v].times
 }
 try{localStorage.setItem(key,JSON.stringify(next))}
 catch{return msg('Storage full or unavailable. No lyrics changed.')}
 for(const x of selected){
  const v=x.track.v
  if(D[v]){D[v].lines=x.lines;delete D[v].times}else D[v]=next[v]
 }
 batchStatus='Saved lyrics for '+selected.length+' recordings.'
 batch=[];draw()
}

function importPanel(){
 const ready=ids().filter(i=>T[i].src)
 if(!lib.artists.some(x=>x.id===importTo))importTo=song().artist
 return '<label>New recordings are by<select id=importArtist>'+lib.artists.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===importTo?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select></label><p>Choose MP3s from Files. Audio saves in this browser. Keep your originals.</p><input id="audioFiles" aria-label="Choose MP3 files" type="file" multiple style="display:block;width:100%;padding:14px 4px;font-size:16px" '+(importing?'disabled':'')+'><p role="status" id="importStatus">'+esc(report)+'</p>'+(song().src?B('Remove selected audio','removeFile'):'')+(ready.length?'<h2>Ready to play · '+ready.length+'</h2>'+rows(ready):'')
}
function probe(url){
 return new Promise((resolve,reject)=>{
  const audio=document.createElement('audio')
  const timer=setTimeout(()=>finish(false),20000)
  function finish(ok){
   clearTimeout(timer)
   audio.onloadedmetadata=audio.onerror=null
   const length=audio.duration
   audio.removeAttribute('src')
   audio.load()
   if(ok)resolve(Number.isFinite(length)?time(length):'Audio')
   else reject(Error('Cannot read audio. Download it to Files first or check the format.'))
  }
  audio.preload='metadata'
  audio.onloadedmetadata=()=>finish(true)
  audio.onerror=()=>finish(false)
  audio.src=url
  audio.load()
 })
}
async function importAudio(input){
 const files=Array.from(input.files)
 if(importing||!files.length)return
 importing=true
 input.disabled=true
 let count=0,errors=[]
 try{
  for(const f of files){
   report='Reading '+f.name+'…'
   if($('importStatus'))$('importStatus').textContent=report
   let url
   try{
    if(!f.size)throw Error('Empty file')
    if(!/\.(mp3|wav|m4a|ogg|flac|aac)$/i.test(f.name)&&!f.type.startsWith('audio/'))throw Error('Select an audio file')
    const blob=/\.mp3$/i.test(f.name)?f.slice(0,f.size,'audio/mpeg'):f
    url=URL.createObjectURL(blob)
    const m=await probe(url)
    const key=f.name.toLowerCase()
    let item=T.find(x=>[x.file,x.v].some(s=>s?.toLowerCase()===key))
    // A song added without a recording claims a file with the same title.
    const title=f.name.replace(/\.[^.]+$/,'')
    item??=T.find(x=>x.custom&&!x.src&&x.artist===importTo&&plain(x.t)===plain(title.replace(/^\d{1,3}\s*[-.)]\s+/,'')))
    const added=!item
    if(!item)item={v:f.name,t:title}
    try{await db.persist({v:item.v,t:item.t,m},blob)}
    catch{errors.push(f.name+' — Session only. Browser storage unavailable or full.')}
    if(added){T.push(item);(lib.songs[item.v]??={}).artist=importTo}
    if(lib.songs[item.v])lib.songs[item.v].m=m
    const old=item.src
    item.src=url
    item.m=m
    if(item===song())a.src=url
    if(old?.startsWith('blob:'))URL.revokeObjectURL(old)
    count++
   }catch(err){if(url)URL.revokeObjectURL(url);errors.push(f.name+' — '+err.message)}
  }
 }finally{
  importing=false
  saveLibrary()
  report=count+' of '+files.length+' loaded.'+(errors.length?'\n'+errors.join('\n'):' Tap ▶︎ below to listen.')
  if(page==='Studio')draw()
  else msg(count+' loaded. See Studio for details.')
 }
}
function plainLyrics(text){
 return text.replace(/\r\n?/g,'\n').replace(/^(?:\[\d+:\d{2}(?:[.:]\d+)?\][ \t]*)+/gm,'').trim()
}
function saveLyrics(){
 const d=data(),text=plainLyrics($('words').value)
 if(!text&&d.lines.length&&!confirm('Clear lyrics for this recording?'))return
 d.lines=text?text.split('\n'):[]
 delete d.times
 drafts.delete(song().v)
 save()
 go('Lyrics')
}
function download(v,n){let b=document.createElement('a');b.href=URL.createObjectURL(new Blob([v]));b.download=n;b.click()}
function exportText(){download(data().lines.join('\n'),song().t+'.txt')}

let choosing=false
function lineChooser(d){
 if(!choosing)return ''
 return '<article><em>Select a line</em>'+d.lines.map((l,i)=>l.trim()?B(esc(l),'line:'+i,'row'):'').join('')+'</article>'
}
const jobs=new Set()
function settings(d){
 return d.form??={profile:'',format:formats[0],speaker:(artist().members.split('\n')[0]||artist().name).split(/\s+[—–-]\s+/)[0].trim(),tone:'Candid',length:'One paragraph',audience:'Public',freedom:'Only supplied facts',facts:'',selection:'',include:false,direction:''}
}
function booklet(d){
 const f=settings(d)
 function select(label,key,choices){
  return '<label>'+label+'<select data-field="'+key+'">'+choices.map(x=>{
    let [v,l]=Array.isArray(x)?x:[x,x]
    return '<option value="'+esc(v)+'" '+(f[key]===v?'selected':'')+'>'+esc(l)+'</option>'
  }).join('')+'</select></label>'
 }
 function field(label,key){return '<label>'+label+'<input type=text data-field="'+key+'" value="'+esc(f[key])+'"></label>'}
 const cards=(d.entries||[]).map((x,i)=>x.private&&!mode?'':'<article><em>'+esc(x.format)+' · '+(x.private?'Private':'Public')+'</em><h2>'+esc(x.speaker)+'</h2><small>'+esc(x.freedom)+'</small>'+(x.selection?'<blockquote>'+esc(x.selection)+'</blockquote>':'')+'<p>'+esc(x.text)+'</p>'+B('Remove','remove:'+i)+'</article>').join('')
 if(!mode)return cards+'<p>Open the director’s edition to draft commentary and review annotations.</p>'
 return cards+'<article id=commentary><em>Director’s edition</em><h2>Commentary Studio</h2>'+
 select('Write with','profile',[['','Sidecar: '+label()],...profiles().map(p=>[p.id,p.name])])+
 select('Perspective','format',formats)+field('Speaker or byline','speaker')+
 select('Tone','tone',['Candid','Technical','Reflective','Funny','Intimate','Editorial'])+
 select('Length','length',['Two sentences','One paragraph','Three paragraphs'])+
 select('Audience','audience',['Public','Industry','Close friends','Private'])+
 select('Creative freedom','freedom',['Only supplied facts','Interpretation allowed','Proposed headcanon'])+
 field('Facts and listening notes','facts')+field('Selected lyric or motif','selection')+field('Direction','direction')+
 '<label><input type=checkbox data-field=include '+(f.include?'checked':'')+'> Include saved lyrics</label>'+
 '<small>Only the text below goes to the model you choose. Audio, other notes and chats stay out. Drafts stay local until you export them.</small><details><summary>Inspect outgoing prompt</summary><pre id=preview></pre></details>'+
 (jobs.has(d)?'<p>Drafting…</p>':B(d.pending?'Regenerate draft':'Generate draft','generate','hot'))+
 (d.pending?'<h2>Review draft</h2><small>'+esc(d.pending.format+' · '+d.pending.audience+' · '+d.pending.freedom)+'</small><textarea id=review>'+esc(d.pending.text)+'</textarea><div class=tools>'+B('Approve entry','approve','hot')+B('Reject','reject')+'</div>':'')+'</article>'
}
function wireBook(d,s){
 const f=settings(d)
 const refresh=()=>{$('preview').textContent=requestText(s,f,d.lines.join('\n'),artist(s)).map(x=>x.content).join('\n\n')}
 refresh()
 main.querySelectorAll('[data-field]').forEach(el=>el.oninput=()=>{
   f[el.dataset.field]=el.type==='checkbox'?el.checked:el.value
   if(f.format==='Private reflection'){f.audience='Private';main.querySelector('[data-field=audience]').value='Private'}
   refresh();save()
 })
 if($('review'))$('review').oninput=e=>{d.pending.text=e.target.value;save()}
}
async function draft(){
 const d=data(),s=song(),f={...settings(d)}
 if(jobs.has(d))return
 if(f.profile&&!profiles().some(p=>p.id===f.profile))return msg('That profile is gone. Choose another.')
 if(d.pending&&!confirm('Replace this draft if generation succeeds?'))return
 jobs.add(d);draw()
 try{
  const text=await ask(requestText(s,f,d.lines.join('\n'),artist(s)),900,f.profile?{mode:'profile',profile:f.profile}:undefined)
  d.pending={selection:f.selection,format:f.format,speaker:f.speaker,freedom:f.freedom,audience:f.audience,private:f.audience!=='Public'||f.format==='Private reflection',text}
  save();msg('Draft ready for '+s.t)
 }catch(err){msg(err.message)}
 finally{
  jobs.delete(d)
  if(page==='Notes'&&mode&&data()===d){draw();$('review')?.scrollIntoView({block:'center'})}
 }
}
function review(accept){
 const d=data()
 if(!d.pending)return
 if(accept){if(!d.pending.text.trim())return msg('Add text before approving.');(d.entries??=[]).push(d.pending)}
 delete d.pending;save();draw()
}

async function restore(){
 try{
  for(const {v,t,m,blob} of await db.all()){
   const src=URL.createObjectURL(blob)
   const item=T.find(x=>x.v===v)
   if(item)Object.assign(item,{src,m})
   else T.push({v,t,m,src})
   if(!catalog.some(x=>x.v===v)){const s=lib.songs[v]??={};s.t??=t;s.m??=m}
  }
  report=''
  saveLibrary()
 }catch{report='Cannot restore local audio. Check browser storage permissions.'}
 finally{importing=false;draw();onChange()}
}
async function removeFile(){
 const track=song()
 if(!confirm('Remove the local audio for '+track.t+'? Lyrics and notes will stay.'))return
 try{await db.remove(track.v)}catch{return msg('Cannot remove saved audio. Check browser storage.')}
 if(track===song()){a.pause();a.removeAttribute('src');a.load()}
 URL.revokeObjectURL(track.src)
 track.src=''
 report='Removed audio for '+track.t
 draw();onChange()
}
function playSet(random){
 const ready=mine().filter(i=>T[i].src)
 if(!ready.length){go('Studio');return msg('Choose MP3s to play first.')}
 pick(ready[random?Math.floor(Math.random()*ready.length):0],'Album',true)
}
const safe=s=>s.replace(/[\[\]<>{}\r\n]/g,'')
// Puts a marker in the message box. The user decides whether to send it.
function compose(marker){
 const input=document.getElementById('send_textarea')
 if(!input||input.disabled)return msg('Open a SillyTavern chat first.')
 input.value+=(input.value?'\n':'')+marker
 input.dispatchEvent(new Event('input',{bubbles:true}))
 panel.close()
 input.focus()
}
function share(){
 compose('[Resonance: '+safe(artist().name)+' — '+safe(song().t)+']')
}
// ───────────── artists and song details ─────────────
let importTo='',viewing=null
const viewed=()=>(viewing&&lib.artists.find(x=>x.id===viewing))||artist()
function artistBar(current=artist().id){
 if(lib.artists.length<2)return ''
 return '<div class="tools artists">'+lib.artists.map(x=>B(esc(x.name),'artist:'+esc(x.id),'pill'+(x.id===current?' on':''))).join('')+'</div>'
}
function upNext(){
 const order=queue||mine(),at=order.indexOf(k)
 return [1,2,3].map(n=>order[(at+n)%order.length]).filter((i,n,all)=>i!==k&&all.indexOf(i)===n)
}
const input=(label,id,value,hint='')=>'<label>'+label+'<input type=text id="'+id+'" value="'+esc(value)+'" placeholder="'+esc(hint)+'"></label>'
const area=(label,id,value,hint='')=>'<label>'+label+'<textarea id="'+id+'" placeholder="'+esc(hint)+'">'+esc(value)+'</textarea></label>'
function artistPage(hero,listen){
 const x=viewed(),own=mine(x.id),sampler=x.id===AFTERIMAGE.id
 const place=[x.origin,x.genre].filter(Boolean).map(esc).join('　/　')||'Artist'
 const members=x.members.split('\n').filter(m=>m.trim()).map(m=>{
  const [name,...role]=m.split(/\s+[—–-]\s+/)
  return '<blockquote>'+esc(name)+'</blockquote><p>'+esc(role.join(' · '))+'</p>'
 }).join('')
 const top=own.length?hero(sampler?8:own[0],place,esc(x.name),esc(x.tagline),(x.id===song().artist?listen:'')+btn('Discography','Album'))
  :'<h1>'+esc(x.name)+'</h1><p>'+esc(x.tagline)+'</p>'
 return artistBar(x.id)+top+(profilePanel()||'<div class=tools>'+B('Write a profile with AI','openProfile')+'</div>')+(members||x.bio?'<article><em>In the studio</em>'+members+'<p>'+esc(x.bio)+'</p></article>':'')+
 (sampler?'<h2>Three songs, two sides</h2>'+rows([4,11,8,12,1,14]):own.length?'<h2>Songs</h2>'+rows(own):'')+
 '<details '+(own.length?'':'open')+'><summary>Edit artist</summary>'+
 input('Name','aName',x.name)+input('Genre','aGenre',x.genre)+input('From','aOrigin',x.origin)+input('One-line description','aTagline',x.tagline)+
 area('Members, one per line','aMembers',x.members,'Name — role')+area('Public story','aBio',x.bio,'What anyone in the story could know')+
 area('Private background','aBackground',x.background,'Used by Commentary Studio only. Never sent to the chat.')+
 '<label>Picture<input type=file id=artistImage accept="image/*" style="display:block;padding:12px 0"></label>'+
 '<div class=tools>'+B('Save artist','saveArtist','hot')+(x.img?B('Remove picture','clearPicture'):'')+(sampler?'':B('Delete artist','deleteArtist'))+'</div></details>'+
 '<div class=tools>'+B('+ Add a song','addSong')+B('+ New artist','addArtist')+'</div>'
}
function saveArtist(){
 const x=viewed()
 if(!$('aName').value.trim())return msg('Give the artist a name.')
 for(const [id,key] of [['aName','name'],['aGenre','genre'],['aOrigin','origin'],['aTagline','tagline'],['aMembers','members'],['aBio','bio'],['aBackground','background']])x[key]=$(id).value.trim()
 lib=clean(lib);saveLibrary();draw();msg('Saved '+x.name)
}
function addArtist(){
 const name=prompt('Artist or band name')?.trim()
 if(!name)return
 const id=newId('a')
 lib=clean({...lib,artists:[...lib.artists,{id,name}]})
 viewing=id;importTo=id
 saveLibrary();go('Artist')
}
function deleteArtist(){
 const x=viewed()
 if(mine(x.id).length)return msg('Move or delete this artist’s songs in Studio first.')
 if(!confirm('Delete '+x.name+'?'))return
 lib=clean({...lib,artists:lib.artists.filter(y=>y.id!==x.id)})
 viewing=null;saveLibrary();go('Home')
}
/** Shrinks a picture so it fits in browser storage. */
async function setPicture(file){
 if(!file)return
 const x=viewed(),url=URL.createObjectURL(file)
 try{
  const img=new Image()
  img.src=url;await img.decode()
  const size=Math.min(480,img.naturalWidth,img.naturalHeight),side=Math.min(img.naturalWidth,img.naturalHeight)
  const c=document.createElement('canvas');c.width=c.height=size
  c.getContext('2d').drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,0,0,size,size)
  x.img=c.toDataURL('image/jpeg',.8);saveLibrary();draw()
 }catch{msg('Could not read this picture.')}
 finally{URL.revokeObjectURL(url)}
}
function songEditor(){
 const s=song()
 return '<details><summary>Edit song details</summary>'+input('Title','sTitle',s.t)+
 '<label>Artist<select id=sArtist>'+lib.artists.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===s.artist?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select></label>'+
 input('Album, EP or single','sAlbum',s.album)+area('What it is about','sAbout',s.about,'Shared with the chat when Story is on')+
 '<label><input type=checkbox id=sSecret '+(s.secret?'checked':'')+'>Unreleased: only people who made it or heard it know it exists</label>'+
 '<div class=tools>'+B('Save details','saveSong','hot')+(s.custom&&!s.src?B('Delete song','deleteSong'):'')+'</div></details>'+
 '<div class=tools>'+B('+ Add a song without a recording','addSong')+'</div>'
}
function saveSong(){
 const s=song(),t=$('sTitle').value.trim()
 if(!t)return msg('Give the song a title.')
 lib.songs[s.v]={...lib.songs[s.v],t,artist:$('sArtist').value,album:$('sAlbum').value,about:$('sAbout').value,secret:$('sSecret').checked}
 lib=clean(lib);saveLibrary();draw();msg('Saved '+t)
}
function createSong(t,extra={}){
 const v='song:'+newId('s')
 lib.songs[v]={t:t.trim(),custom:true,...extra}
 lib=clean(lib);saveLibrary()
 a.pause();a.removeAttribute('src');a.load()
 k=T.findIndex(x=>x.v===v);queue=null
 return k
}
function deleteSong(){
 const s=song()
 if(!confirm('Delete '+s.t+', with its lyrics and notes?'))return
 delete lib.songs[s.v];delete D[s.v];drafts.delete(s.v)
 T.splice(k,1);k=0;queue=null
 save();saveLibrary();draw()
}
async function restoreBackup(file){
 if(!file)return
 try{
  const raw=JSON.parse((await file.text()).replace(/^\uFEFF/,''))
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error()
  // Version 0.1 and 0.2 exported the notes alone.
  const packed=raw.format==='resonance-backup',notes=packed?raw.notes:raw
  const good=Object.entries(notes||{}).filter(([,d])=>d&&typeof d==='object'&&(Array.isArray(d.lines)||typeof d.pub==='string'||typeof d.priv==='string'))
  if(!packed&&!good.length)throw Error()
  if(!confirm('Restore '+good.length+' songs’ lyrics and notes'+(packed?', plus artists and song details':'')+'? Matching entries here are replaced.'))return
  for(const [v,d] of good)D[v]={...d,lines:Array.isArray(d.lines)?d.lines.map(String):[],entries:Array.isArray(d.entries)?d.entries.filter(x=>x&&typeof x==='object'):[]}
  if(packed){
   const extra=clean(raw.library)
   const artists=new Map([...lib.artists,...extra.artists].map(x=>[x.id,x]))
   lib=clean({artists:[...artists.values()],songs:{...lib.songs,...extra.songs}})
  }
  drafts.clear();unsaved.clear()
  save();saveLibrary();draw();msg('Backup restored. Audio is not part of a backup.')
 }catch{msg('This is not a Resonance backup.')}
}

// ───────────── story ─────────────
const nowPlaying=()=>({song:song(),artist:artist().name,playing:!a.paused&&Boolean(song().src),lines:D[song().v]?.lines||[]})
// ───────────── sidecar ─────────────
let modelList=[],testing=''
function sidecarChoice(){
 const s=sidecar(),now=s.mode==='profile'?'p:'+s.profile:s.mode
 return '<select data-side=choice aria-label="Sidecar model">'+[['chat','Same as the chat'],...profiles().map(p=>['p:'+p.id,'Profile: '+p.name]),['custom','My own endpoint…']].map(([v,l])=>'<option value="'+esc(v)+'" '+(v===now?'selected':'')+'>'+esc(l)+'</option>').join('')+'</select>'
}
function sidecarCard(s){
 const now=sidecar()
 return '<article id=sidecar><h2>Sidecar</h2><p>The model that writes artist profiles, back catalogs, career ideas, notes and commentary. Change it whenever you like. Your chat keeps its own model.</p><label>Write with'+sidecarChoice()+'</label>'+
 (now.mode==='custom'?'<label>Address<input type=text data-side=url value="'+esc(now.url)+'" placeholder="https://api.example.com/v1" autocapitalize=off autocorrect=off spellcheck=false></label>'+
 '<label>API key<input type=password data-side=key value="'+esc(now.key)+'" placeholder="Leave empty if it needs none" autocomplete=off></label>'+
 '<label>Model<input type=text data-side=model value="'+esc(now.model)+'" list=models placeholder="Model name" autocapitalize=off autocorrect=off spellcheck=false></label><datalist id=models>'+modelList.map(x=>'<option value="'+esc(x)+'">').join('')+'</datalist>'+
 '<small>Any OpenAI-compatible address works. The key is saved unencrypted in this browser only, goes to this address through your SillyTavern server, and is left out of backups.</small>':'')+
 '<div class=tools>'+(now.mode==='custom'?B('Load models','loadModels'):'')+B(testing||'Test','testSidecar')+'</div>'+
 (s?'<label class=switch><span>Let the sidecar take notes<small>After each reply it writes down new songs, lyrics, who heard what and career news, even when the story’s model forgets the cards. One extra request per reply.</small></span><input type=checkbox data-story=keeper '+(s.keeper?'checked':'')+'></label>':'')+'</article>'
}
function changeSidecar(el){
 const field=el.dataset.side,value=el.value.trim()
 const patch=field!=='choice'?{[field]:value}:value.startsWith('p:')?{mode:'profile',profile:value.slice(2)}:{mode:value}
 if(!setSidecar(patch))msg('Browser storage is full. This lasts until you reload.')
 if(field==='choice'||field==='url')modelList=[]
 if(field==='choice')draw()
}
async function loadModels(){
 try{modelList=await models();msg(modelList.length?modelList.length+' models. Tap the Model box to choose.':'This endpoint does not list its models. Type the name.')}
 catch(err){msg(err.message)}
 if(page==='Story'||page==='Studio')draw()
}
async function testSidecar(){
 if(testing)return
 testing='Testing…';draw()
 try{await ask([{role:'system',content:'Reply with the single word OK.'},{role:'user',content:'Ready?'}],300);msg('It works: '+label())}
 catch(err){msg(err.message)}
 finally{testing='';draw()}
}

// ───────────── back catalog and career ideas ─────────────
let writing='',draftCatalog=null,ideas=null,cat=null
const chatId=()=>globalThis.SillyTavern?.getContext?.()?.getCurrentChatId?.()
/** Runs one sidecar job. The result is dropped if the user has moved to another chat. */
async function write(kind,run){
 if(writing)return msg('Still writing. One moment.')
 const at=chatId()
 writing=kind;draw()
 try{const done=await run();if(chatId()===at)done();else msg('The chat changed, so the draft was dropped.')}
 catch(err){msg(err.message)}
 finally{writing='';draw()}
}
const catBooks=()=>{const who=people().map(x=>x.name);return (cat?.books||[]).filter(b=>cat.use[b.id]??usedByDefault(b,who))}
async function openCatalog(){
 const mine=cat={chat:chatId(),use:{},books:[],loading:true}
 draw();await loadBooks(mine,()=>cat===mine&&page==='Story')
}
const writeCatalog=()=>cat?.loading?msg('Still reading lorebooks. One moment.'):write('catalog',async()=>{
 const names=people().map(x=>x.name),lore=pickLore(catBooks(),names).entries,found=readCatalog(readJson(await ask(catalogRequest(cast(lib,T),lore),4000)),names),chat=chatId()
 return ()=>{draftCatalog={...found,chat}}
})
const writeIdeas=()=>write('ideas',async()=>{
 const own=lib.artists.filter(a=>story().artists.includes(a.id)),names=[...people().map(x=>x.name),...own.map(a=>a.name)]
 if(!names.length)throw Error('Switch on a musician or choose an artist first.')
 const found=readIdeas(readJson(await ask(ideasRequest(cast(lib,T),own),2500)),names),chat=chatId()
 return ()=>{ideas={events:found,chat}}
})
function catalogPanel(who){
 const s=story(),draft=draftCatalog?.chat===chatId()?draftCatalog:null
 const row=(kind,x,i,title,detail)=>'<label class=switch><span>'+esc(title)+'<small>'+esc(detail)+'</small></span><input type=checkbox data-draft="'+kind+':'+i+'" '+(x.skip?'':'checked')+'></label>'
 if(draft)return '<h2>Review the back catalog</h2><p>Switch off anything that does not fit.</p>'+
  draft.songs.map((x,i)=>row('songs',x,i,x.t,'by '+x.by.join(' & ')+[x.album,x.year].filter(Boolean).map(y=>' · '+y).join('')+(x.out?'':' · unreleased')+(x.about?' · '+x.about:'')+(x.subject?' · about '+x.subject:''))).join('')+
  (draft.events.length?'<em>History</em>'+draft.events.map((x,i)=>row('events',x,i,x.what,x.who.join(' & ')+(x.detail?' · '+x.detail:''))).join(''):'')+
  '<div class=tools>'+B('Keep in this chat','keepCatalog','hot')+B('Keep songs for every chat','keepCatalogAll')+B('Write again','writeCatalog')+B('Discard','dropCatalog')+'</div>'
 if(cat&&cat.chat!==chatId())cat=null
 const more=Boolean(s.starter?.songs?.length)
 if(!cat)return '<div class=tools>'+B(more?'Write more past songs':'Write a starter catalog','openCatalog')+'</div><small>Past songs and history, from their descriptions and lorebooks. You choose what is sent and review everything.</small>'
 return '<div id=catalog><h2>'+(more?'More past songs':'Starter catalog')+'</h2>'+bookSwitches(cat,catBooks(),'cat')+
 '<div class=tools>'+(writing==='catalog'?'<small>Writing songs…</small>':B('Write songs','writeCatalog','hot')+B('Close','closeCatalog'))+'</div>'+
 '<small>Sends their descriptions, the scenario, their songs and history so far'+loreSize(pickLore(catBooks(),people().map(x=>x.name)))+' to '+esc(label())+'. You review everything first.</small></div>'
}
function keepCatalog(everywhere){
 const draft=draftCatalog,s=story()
 if(!draft||draft.chat!==chatId())return
 const pickKept=list=>list.filter(x=>!x.skip).map(({skip,...x})=>x),old=s.starter||{songs:[],events:[]}
 const songs=pickKept(draft.songs),events=pickKept(draft.events)
 if(everywhere)for(const x of songs){
  const by=x.by.join(' & ')
  if(findSong(T,lib,x.t,by)<0)addFromStory(x.t,[x.about,x.subject&&'about '+x.subject].filter(Boolean).join(' '),artistNamed(by),{album:[x.album,x.year].filter(Boolean).join(', '),secret:!x.out})
 }
 const fresh=everywhere?[]:songs.filter(x=>!old.songs.some(y=>plain(y.t)===plain(x.t)&&y.by.some(n=>x.by.includes(n))))
 setStory({starter:{songs:[...old.songs,...fresh],events:[...old.events,...events]}})
 draftCatalog=null;cat=null;onChange();draw();msg('Kept '+songs.length+' songs.')
}
function dropStarter(kind,i){
 const s=story(),starter={songs:[...s.starter?.songs||[]],events:[...s.starter?.events||[]]}
 starter[kind].splice(i,1);setStory({starter});onChange();draw()
}
const starterAt=(kind,x)=>(story().starter?.[kind]||[]).findIndex(y=>y===x.starter||JSON.stringify(y)===JSON.stringify(x.starter))
const removeStarter=(kind,x)=>x.starter?B('Remove','starter:'+kind+':'+starterAt(kind,x)):''
function careerPanel(who){
 const list=who?.events||[],found=ideas?.chat===chatId()?ideas.events:null
 return (list.length?'<div class=timeline>'+list.slice().reverse().map(x=>'<div><b>'+esc(x.what)+'</b><small>'+esc(x.who.join(' & '))+(x.detail?' · '+esc(x.detail):'')+'</small>'+removeStarter('events',x)+'</div>').join('')+'</div>':'<small>Nothing yet.</small>')+
 (found?'<h2>What could happen next</h2><div class=songs>'+found.map((x,i)=>'<div class=sheet><b>'+esc(x.what)+'</b><small>'+esc(x.who.join(' & '))+'</small><p>'+esc(x.detail)+'</p>'+B('Put in my message','useIdea:'+i)+'</div>').join('')+'</div>':'')+
 '<div class=tools>'+(writing==='ideas'?'<small>Thinking…</small>':B(found?'Other ideas':'What happens next?','writeIdeas'))+'</div><small>Sends their descriptions, songs, history and the last six messages to '+esc(label())+'.</small>'
}

// ───────────── lorebooks, for profiles and catalogs ─────────────
/** `state` holds {books,use,loading}; `attr` names the data attribute its switches use. */
function bookSwitches(state,used,attr){
 return '<em>Lorebooks</em>'+(state.loading?'<small>Reading lorebooks…</small>':state.books.length?state.books.map(b=>'<label class=switch><span>'+esc(b.name)+'<small>'+esc(b.from)+' · '+b.entries.length+(b.entries.length===1?' entry':' entries')+'</small></span><input type=checkbox data-'+attr+'=book name="'+esc(b.id)+'" '+(used.includes(b)?'checked':'')+'></label>').join(''):'<small>No lorebooks are attached to this character, persona or chat.</small>')
}
function loreSize(lore){
 const all=lore.entries.length===lore.total
 return lore.entries.length?', and '+(all?'':lore.entries.length+' of ')+lore.total+' lorebook '+(lore.total===1?'entry':'entries')+' ('+(all?'':'the most relevant that fit, ')+'about '+Math.ceil(lore.size/3.6)+' tokens)':''
}
async function loadBooks(state,on){
 try{state.books=await books()}catch(err){console.error('Resonance lorebooks',err);msg('The lorebooks could not be read.')}
 state.loading=false
 if(on())draw()
}

// ───────────── artist profiles ─────────────
let pro=null
const OTHER='*someone else*'
const proName=()=>(pro.who===OTHER?pro.name:pro.who).trim()
const proBooks=()=>pro.books.filter(b=>pro.use[b.id]??usedByDefault(b,pro.who===OTHER?'':pro.who))
/** Starts with whoever the page shows when they are in this chat, else with the character. */
async function openProfile(){
 const cast=[...characterNames(),personaName()].filter(Boolean),x=viewed(),here=cast.find(n=>plain(n)===plain(x.name))
 const mine=pro={chat:chatId(),who:here||(x.id===AFTERIMAGE.id?cast[0]:'')||OTHER,name:here||x.id===AFTERIMAGE.id?'':x.name,notes:'',use:{},books:[],loading:true,draft:null}
 draw();$('profile')?.scrollIntoView({block:'start'})
 await loadBooks(mine,()=>pro===mine&&page==='Artist')
}
function changeProfile(el){
 if(!pro)return
 const [kind,key]=[el.dataset.pro,el.value]
 if(kind==='book')pro.use[el.name]=el.checked
 else if(kind.startsWith('draft:'))return void(pro.draft[kind.slice(6)]=key)
 else pro[kind]=key
 if(kind==='who')pro.use={}
 if(kind!=='notes')draw()
}
const writeProfile=()=>{
 const name=proName()
 if(!name)return msg('Say who the profile is for.')
 const job=pro
 return write('profile',async()=>{
  const found=readProfile(readJson(await ask(profileRequest({name,current:known(name),lore:pickLore(proBooks(),name).entries,notes:pro.notes,who:hasChat()?cast(lib,T):null}),3500)))
  return ()=>{if(pro===job)job.draft={name,...found}}
 })
}
function saveProfile(){
 const d=pro?.draft
 if(!d)return
 const name=d.name.trim()
 if(!name)return msg('Give the artist a name.')
 const old=known(name),id=old?.id||newId('a'),next={...old,id,name:old?.name||name}
 for(const key of PROFILE)if(d[key].trim())next[key]=d[key].trim() // an empty box leaves the old text alone
 lib=clean({...lib,artists:old?lib.artists.map(x=>x.id===id?next:x):[...lib.artists,next]})
 viewing=id;importTo=id;pro=null
 saveLibrary();onChange();draw();msg('Saved '+next.name)
}
function profilePanel(){
 if(!pro)return ''
 if(pro.chat!==chatId()){pro=null;return ''}
 const d=pro.draft,close=B('Close','closeProfile')
 if(d){
  const old=known(d.name),field=(tag,key,title,hint='')=>'<label>'+title+(tag==='input'?'<input type=text data-pro="draft:'+key+'" value="'+esc(d[key])+'">':'<textarea data-pro="draft:'+key+'">'+esc(d[key])+'</textarea>')+(hint?'<small>'+hint+'</small>':'')+'</label>'
  return '<article id=profile><h2>Review '+esc(d.name)+'</h2><p>Change anything you like before saving.</p>'+
  field('input','name','Name')+field('input','genre','Genre')+field('input','origin','From')+field('input','tagline','One-line description')+field('textarea','members','Members, one per line')+
  field('textarea','bio','Public story','The story’s AI can read this when you add the artist to a chat. Check it for spoilers.')+field('textarea','background','Private background','Used by Commentary Studio only. Never sent to the chat.')+
  (d.invented.length?'<em>Made up to fill gaps</em><div class=chips>'+d.invented.map(x=>'<span>'+esc(x)+'</span>').join('')+'</div>':'')+
  (old?'<p>'+esc(old.name)+' is already in your library. Saving replaces these fields and keeps their songs and picture.</p>':'')+
  '<div class=tools>'+(writing==='profile'?'<small>Writing the profile…</small>':B(old?'Update '+esc(old.name):'Save artist','saveProfile','hot')+B('Write again','writeProfile')+B('Back','backProfile')+close)+'</div></article>'
 }
 const people=[...new Set([...characterNames(),personaName()].filter(Boolean))],name=proName(),lore=pickLore(proBooks(),name)
 const person=pro.who!==OTHER
 return '<article id=profile><h2>Write a profile with AI</h2>'+
 '<label>Who is it for?<select data-pro=who>'+people.map(n=>'<option value="'+esc(n)+'" '+(n===pro.who?'selected':'')+'>'+esc(n)+(n===personaName()?' (you)':'')+'</option>').join('')+'<option value="'+OTHER+'" '+(person?'':'selected')+'>A band or someone else…</option></select></label>'+
 (person?'':'<label>Name<input type=text data-pro=name value="'+esc(pro.name)+'" placeholder="As it is written in the lore"></label>')+
 bookSwitches(pro,proBooks(),'pro')+
 '<label>Anything it should know or do (optional)<textarea data-pro=notes placeholder="Shoegaze, still unsigned, hates interviews">'+esc(pro.notes)+'</textarea></label>'+
 '<div class=tools>'+(writing==='profile'?'<small>Writing the profile…</small>':B('Write profile','writeProfile','hot')+close)+'</div>'+
 '<small>Sends '+(person?'their description':'the name')+', the scenario, songs and events so far, any profile they already have'+loreSize(lore)+' to '+esc(label())+'. You can change the model under Sidecar in Studio.</small></article>'
}

function chatSong(x){
 const known=[...x.credits.map(c=>c.role[0].toUpperCase()+c.role.slice(1)+' by '+c.who.join(', ')),x.subject&&'About '+x.subject,x.heard.length&&'Heard by '+x.heard.join(', '),x.knows.length&&x.knows.join(', ')+(x.knows.length>1?' know':' knows')+' who it is about'].filter(Boolean)
 return '<div class=sheet><b>'+esc(x.t)+'</b><small>by '+esc(x.by.join(' & '))+(x.starter?[x.album,x.year].filter(Boolean).map(y=>' · '+esc(y)).join('')+(x.out?'':' · unreleased'):'')+'</small>'+(x.about?'<p>'+esc(x.about)+'</p>':'')+(x.lines.length?'<i>'+esc(x.lines.join('\n'))+'</i>':'')+(known.length?'<div class=chips>'+known.map(y=>'<span>'+esc(y)+'</span>').join('')+'</div>':'')+removeStarter('songs',x)+'</div>'
}
function storyPage(){
 const head='<em>Story</em><h1>Music in this chat</h1>'
 if(!hasChat())return head+'<p>Open a chat, then come back here to bring your artists into the story.</p>'+sidecarCard()
 const s=story(),cb=callboard(),who=cast(lib,T,s)
 const box=(key,label,hint)=>'<label class=switch><span>'+label+'<small>'+hint+'</small></span><input type=checkbox data-story="'+key+'" '+(s[key]?'checked':'')+'></label>'
 const text=[storyText(lib,T,s,cb,who),nowText(lib,s,nowPlaying())].filter(Boolean).join('\n\n')
 return head+'<p>When this is on, the text at the bottom of this page goes to your AI provider with every reply in this chat. Notes, commentary, private background and audio never do.</p>'+
 '<article>'+box('on','Use my music in this chat','Off for every new chat until you turn it on.')+'</article>'+
 (!s.on?'':'<article><h2>Musicians in this story</h2>'+
 box('persona','Use current persona',esc(personaName()||'Your persona')+' is a musician.')+
 box('char',characterNames().length>1?'Use the characters in this group':'Use current character',esc(characterNames().join(', ')||'The character')+(characterNames().length>1?' are musicians.':' is a musician.'))+
 '<p>The AI works from each description and makes up their songs and lyrics. Nothing to upload.</p>'+
 (who?.people.length?(who.songs.length?'<em>Songs so far in this chat</em>'+'<div class=songs>'+who.songs.map(chatSong).join('')+'</div>':'<small>Songs show up here as the story creates them.</small>')+catalogPanel(who)+(s.cards||s.keeper?'':'<small>Turn on Song cards or note-taking below so the songs are remembered.</small>'):'')+'</article>'+
 (who?.people.length&&characterNames().length?'<article><h2>Working together</h2>'+box('project','They are making music together','For a producer, co-writer, engineer, player, or an equal partner.')+
 (s.project?'<label>Whose project is it?<select data-story=projectLead>'+[['user',personaName()||'You'],['char',characterNames().join(' & ')],['both','Both of us']].map(([v,l])=>'<option value='+v+' '+(s.projectLead===v?'selected':'')+'>'+esc(l)+'</option>').join('')+'</select></label>'+
 '<label>'+(s.projectLead==='both'?'Who does what (optional)':'What '+esc(s.projectLead==='char'?personaName()||'you':characterNames().join(' & '))+(s.projectLead==='user'&&characterNames().length>1?' do':' does')+' on it (optional)')+'<input type=text data-story=projectRoles value="'+esc(s.projectRoles)+'" placeholder="Producer and co-writer"></label>'+
 '<label>Project title (optional)<input type=text data-story=projectTitle value="'+esc(s.projectTitle)+'" placeholder="Album, EP or single"></label><small>Leave these empty and the AI works them out from your descriptions and the story.</small>':'')+'</article>':'')+
 '<article><h2>Artists in this story</h2>'+lib.artists.map(x=>'<label class=switch><span>'+esc(x.name)+'<small>'+mine(x.id).length+' songs</small></span><input type=checkbox data-story=artists value="'+esc(x.id)+'" '+(s.artists.includes(x.id)?'checked':'')+'></label>').join('')+'</article>'+
 '<article><h2>In the scene</h2>'+
 '<label>While a song plays here<select data-story=hear>'+[['scene','Characters can hear it'],['mood','It only sets the mood'],['off','Do not tell the story']].map(([v,l])=>'<option value='+v+' '+(s.hear===v?'selected':'')+'>'+l+'</option>').join('')+'</select></label>'+
 (s.hear==='scene'?box('lyrics','Share the lyrics of the song that is playing','Only that song, only while it plays.'):'')+
 box('cards','Song cards','The story can start a song, write lyrics, post a set list or create a new song as a card in the chat.')+
 (s.cards?box('follow','Let the scene start and change the music','When a new reply plays a song you have a recording of, it starts by itself.'):'')+'</article>'+
 '<article><h2>Careers</h2>'+box('career','Career events','Releases, charts, reviews, tours, awards and setbacks happen as the story goes, and are remembered.')+(s.career?careerPanel(who):'')+'</article>'+sidecarCard(s)+
 '<article><h2>CALLBOARD</h2><p>'+(cb.live?'Loaded. Song cards follow its rules'+[cb.cue&&'get a STANDBY cue',cb.program&&'appear in the Program',(cb.surfaces||cb.fame)&&'share their titles with the press and feeds',cb.secrets&&'leave unreleased songs to Private Scenes'].filter(Boolean).map((x,i,all)=>(i===0?', ':i===all.length-1?' and ':', ')+x).join('')+'.':'Not the active preset. Everything here works without it.')+'</p></article>'+
 '<details id=reads><summary>What the AI reads · about '+Math.ceil(text.length/3.6)+' tokens</summary><pre>'+esc(text||'Nothing yet. Choose an artist or turn on song cards.')+'</pre></details>')
}
function changeStory(el){
 const field=el.dataset.story,s=story()
 let value=el.type==='checkbox'?el.checked:el.value
 if(field==='artists')value=el.checked?[...new Set([...s.artists,el.value])]:s.artists.filter(x=>x!==el.value)
 if(field==='keeper'&&value&&!confirm('After every reply in this chat, that reply, your message before it, and the songs and events so far go to '+label()+'. That is one extra request each time. Turn it on?'))return draw()
 const patch={[field]:value}
 if(field==='on'&&value&&!s.artists.length&&!s.persona&&!s.char)patch.artists=[song().artist]
 if(!setStory(patch))return msg('Open a chat first.')
 onChange();draw()
}

const actions={
 openCatalog,closeCatalog:()=>{cat=null;draw()}, openProfile,writeProfile,saveProfile,backProfile:()=>{pro.draft=null;draw()},closeProfile:()=>{pro=null;draw()},loadModels,testSidecar,writeCatalog,writeIdeas,keepCatalog:()=>keepCatalog(false),keepCatalogAll:()=>keepCatalog(true),dropCatalog:()=>{draftCatalog=null;draw()},
 applyBatch,cancelBatch:()=>{batch=[];batchStatus='';draw()},
 share,
 annotate:()=>{choosing=!choosing;draw();if(choosing)main.querySelector('[data-action^="line:"]')?.scrollIntoView({block:'center'})},
 'toggle()':toggle,'step(-1)':()=>step(-1),'step(1)':()=>step(1),
 'saveLyrics()':saveLyrics,'exportText()':exportText,'storeNote()':storeNote,
 'markNote()':markNote,edition:()=>{mode=!mode;draw()},
 cancelLyrics:()=>{drafts.delete(song().v);draw()},
 backup:()=>download(JSON.stringify({format:'resonance-backup',version:1,notes:D,library:lib}),'Resonance.json'),
 saveSong,addSong:()=>{const t=prompt('Song title');if(t?.trim()){createSong(t,{artist:page==='Artist'?viewed().id:importTo||song().artist});viewing=null;go('Studio')}},deleteSong,
 saveArtist,addArtist,deleteArtist,clearPicture:()=>{artist().img='';saveLibrary();draw()},
 playSet:()=>playSet(false),random:()=>playSet(true),removeFile,
 generate:draft,approve:()=>review(true),reject:()=>review(false)
}
ui.addEventListener('click',e=>{
 const action=e.target.closest('[data-action]')?.dataset.action
 if(!action)return
 if(Object.hasOwn(actions,action))return actions[action]()
 const view=action.match(/^go\('(\w+)'\)$/)
 if(view)return go(view[1])
 const item=action.match(/^pick\((\d+),(null|'Notes'|'Player')(,true)?\)$/)
 if(item)return pick(+item[1],item[2]==='null'?null:item[2].slice(1,-1),!!item[3])
 if(/^line:\d+$/.test(action)){
  settings(data()).selection=data().lines[Number(action.slice(5))]
  choosing=false;mode=true;save();go('Notes')
  $('commentary')?.scrollIntoView()
 }
 if(/^starter:(songs|events):\d+$/.test(action)){const [,kind,i]=action.split(':');return dropStarter(kind,+i)}
 if(/^useIdea:\d+$/.test(action)&&ideas)return compose(eventMarker(ideas.events[+action.slice(8)]))
 if(action.startsWith('artist:')){
  const id=action.slice(7),first=mine(id)[0]
  if(first===undefined){viewing=id;return go('Artist')}
  viewing=null;importTo=id
  return song().artist===id?go('Artist'):pick(first,page==='Artist'?'Artist':null)
 }
 if(/^remove:\d+$/.test(action)&&confirm('Remove this commentary?')){
  data().entries.splice(Number(action.slice(7)),1);save();draw()
 }
})
ui.addEventListener('keydown',e=>e.stopPropagation())
$('mini').onclick=()=>panel.close()
panel.addEventListener('close',onClose)
draw()
document.body.append(host)
const find=(title,by)=>findSong(T,lib,title,by)
const ready=restore()
return {
 ready,
 get lib(){return lib},
 get songs(){return T},
 now:nowPlaying,
 toggle,next:()=>step(1),pause:()=>a.pause(),
 cover:(title,by)=>T[find(title,by)]?.img||'',
 is:(title,by)=>find(title,by)===k,
 has:(title,by)=>{const i=find(title,by);return i<0?null:Boolean(T[i].src)},
 /** Plays without opening the player. False when there is no recording here. */
 play(title,by){
  const i=find(title,by)
  if(i<0||!T[i].src)return false
  if(i===k&&!a.paused)return true
  pick(i,null,true)
  return true
 },
 /** Plays the songs of a set list that have recordings, in order. Returns how many do. */
 playSet(titles){
  const list=[...new Set(titles.map(t=>find(t)).filter(i=>i>=0&&T[i].src))]
  if(list.length){queue=list;pick(list[0],null,true)}
  return list.length
 },
 /** Adds lyrics written in the chat to the end of a song's lyrics, creating the song if needed. */
 keepLyric(title,lines,by){
  let i=find(title,credited(by))
  if(i>=0&&drafts.has(T[i].v))return 'Save or cancel the open lyric edit first.'
  if(i<0)i=addFromStory(title,'',artistNamed(by))
  const d=D[T[i].v]??={lines:[]}
  if(('\n'+d.lines.join('\n')+'\n').includes('\n'+lines.join('\n')+'\n'))return 'Already saved.'
  d.lines=[...d.lines,...(d.lines.length?['']:[]),...lines]
  save();draw()
  return 'Saved to '+T[i].t+'.'
 },
 keepSong(title,about,by){
  by=artistNamed(by)
  if(find(title,artistOf(lib,by).name)>=0)return title+' is already in your library.'
  addFromStory(title,about,by)
  return 'Added '+title+' as unreleased.'
 },
 redraw:draw,
 open(title,by){
 if(!panel.open)panel.showModal()
 if(page==='Story')draw()
 if(title){
  const target=find(title,by)
  if(target<0){go('Studio');msg('Import this recording on this device.');return}
  pick(target,'Player',Boolean(T[target].src))
  if(!song().src)msg('Add this MP3 in Studio to listen.')
 }
}}
// `by` is an artist's id or name. A musician from the cast, or a pair of them, gets a library entry
// the first time a song is kept.
function known(by){return lib.artists.find(x=>x.id===by||plain(x.name)===plain(by))}
function fromCast(by){
 const names=people().map(x=>x.name)
 return by&&writers(by,names).some(x=>names.includes(x))?writers(by,names).join(' & '):''
}
function credited(by){return known(by)?.name||fromCast(by)}
function artistNamed(by){
 const name=fromCast(by),found=known(by)||(name&&known(name))
 if(found||!name)return found?.id
 const id=newId('a')
 lib=clean({...lib,artists:[...lib.artists,{id,name}]})
 return id
}
// Leaves whatever is playing alone.
function addFromStory(title,about,by,extra={}){
 const v='song:'+newId('s')
 lib.songs[v]={t:title,about,custom:true,secret:true,artist:by||song().artist,...extra}
 lib=clean(lib);saveLibrary()
 return T.findIndex(x=>x.v===v)
}
}
