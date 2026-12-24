import catalog from './catalog.js'
import {shell} from './shell.js'
import {library} from './storage.js'
import {formats,profiles,requestText,generate} from './commentary.js'

export function createPlayer(onClose){
const host=document.createElement('div')
host.id='resonance-native'
const ui=host.attachShadow({mode:'open'})
ui.innerHTML=shell
const panel=ui.querySelector('dialog')
const key='resonance01'
const db=library('local-v1')
const unsaved=new Map()
let T=catalog.map(x=>({...x})),k=4,page='Home',a=ui.querySelector('audio'),main=ui.querySelector('main'),$=id=>ui.getElementById(id),D=Object.create(null),drafts=new Map(),tm,mode=false
try{D=Object.assign(Object.create(null),JSON.parse(localStorage.getItem(key)||'{}'))}catch{}
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'), B=(s,f,c='pill')=>'<button class="'+c+'" data-action="'+f+'">'+s+'</button>',song=()=>T[k],data=()=>D[song().v]??={lines:[]},time=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'),stamp=t=>'['+String(Math.floor(t/60)).padStart(2,'0')+':'+(t%60).toFixed(2).padStart(5,'0')+']'
function msg(t){$('toast').hidden=false;$('toast').textContent=t;clearTimeout(tm);tm=setTimeout(()=>$('toast').hidden=true,3300)}
function save(){try{localStorage.setItem(key,JSON.stringify(D))}catch{msg('Session only. Export lyrics before closing.')}}
function go(p){page=p;draw();panel.scrollTo(0,0)}
function pick(i,p,play=false){if(k!==i){a.pause();a.removeAttribute('src');a.load();k=i}if(p)go(p);else draw();if(play)start()}
function start(){if(!song().src){go('Studio');return msg('Load your sampler MP3s first.')}if(!a.getAttribute('src'))a.src=song().src;a.play().catch(e=>{if(e.name!='AbortError')msg('Audio unavailable. Check the imported files.')})}
function toggle(){a.paused?start():a.pause()}
function step(n){for(let j=1;j<=T.length;j++){let i=(k+n*j+T.length)%T.length;if(T[i].src){if(i===k)a.currentTime=0;return pick(i,null,true)}}go('Studio')}
a.onended=()=>step(1);a.onplay=a.onpause=()=>{$('play').textContent=a.paused?'▶':'Ⅱ';if($('big'))$('big').textContent=a.paused?'▶ Play':'Ⅱ Pause'}
$('seek').oninput=e=>{if(a.duration)a.currentTime=a.duration*e.target.value/1000}
a.ontimeupdate=()=>{$('clock').textContent=time(a.currentTime)+' / '+(a.duration?time(a.duration):song().m);$('seek').value=a.duration?a.currentTime/a.duration*1000:0}
function rows(ids){return ids.map(i=>'<div class=row><button class="flex grow '+(i===k?'on':'')+'" data-action="pick('+i+',null,true)"><img src="'+T[i].img+'"><span>'+(T[i].src?'▶　':'')+esc(T[i].t)+'</span></button><small>'+T[i].m+'</small>'+B('Notes',"pick("+i+",'Notes')",'')+'</div>').join('')}
let ids=()=>T.map((_,i)=>i),album=()=>'<h2>Main set</h2>'+rows(ids().slice(0,11))+'<h2>Bonus recordings</h2>'+rows(ids().slice(11,16))+(T.length>16?'<h2>Imports</h2>'+rows(ids().slice(16)):'')
function grid(arr){return '<div class=grid>'+arr.map(i=>B('<img src="'+T[i].img+'"><b>'+T[i].t+'</b><small>'+T[i].m+' · Afterimage</small>',"pick("+i+",'Player',true)",'')).join('')+'</div>'}

let nav=p=>B(p,"go('"+p+"')",page==p?'on':''),btn=(s,p)=>B(s,"go('"+p+"')")
function draw(){
let s=song(),d=data(),t=esc(s.t),related=ids().filter(i=>i!=k&&T[i].t.split(' (')[0]==s.t.split(' (')[0]),cover='<img class=cover src="'+s.img+'">',choose='<select aria-label="Recording" id="recording">'+T.map((x,i)=>'<option value="'+i+'" '+(k==i?'selected':'')+'>'+esc(x.t)+'</option>').join('')+'</select>',hero=(i,l,h,b,c)=>'<section><img src="'+T[i].img+'"><em>'+l+'</em><h1>'+h+'</h1><p>'+b+'</p><div class=tools>'+c+'</div></section>',listen=B('▶　Play set','playSet','hot'),play='<button id=big class=hot data-action="toggle()">'+(a.paused?'▶ Play':'Ⅱ Pause')+'</button>'
ui.querySelector('nav').innerHTML=['Home','Artist','Album','Lyrics','Studio'].map(nav).join('')
$('art').src=s.img;$('titlebar').textContent=s.t
let h=''
if(page=='Home')h=hero(4,'In rotation　/　Vol. 03','Afterimage','Listener Sampler　·　11 tracks + 5 bonus cuts',listen+btn('Explore artist','Artist'))+'<h2>From the main set</h2>'+grid([4,1,9,7,10])+'<h2>After hours & alternate takes</h2>'+rows([11,12,13,14,15])
if(page=='Album')h=hero(1,'Afterimage　/　Vol. 03','Listener Sampler','A fictional band’s studio collection, outside release chronology.',listen+B('Random track','random'))+album()
if(page=='Artist')h=hero(8,'Atlanta, GA　/　Alternative metal','Afterimage','Four musicians. R&B vocals, synths and heavy breakdowns.',listen+btn('Discography','Album'))+'<article><em>In the studio</em><blockquote>Malachi Buchanan</blockquote><p>Lead vocals · Rhythm guitar · Lyrics · Production</p>Before the Atlanta sessions, there was a South Carolina church choir. Listen for that history in the vocal runs and the biblical imagery.</article><h2>Three songs, two sides</h2>'+rows([4,11,8,12,1,14])
if(page=='Player')h='<div class=split>'+cover+'<div><em>Now playing　/　'+s.m+'</em><h1>'+t+'</h1><p>Afterimage　·　'+(k<11?'Main set':k<16?'Bonus recordings':'Imported')+'</p><div class=tools>'+play+btn('Lyrics','Lyrics')+btn('Liner notes','Notes')+'</div></div></div>'+(related.length?'<h2>Compare recordings</h2>'+rows(related):'')+'<h2>Up next</h2>'+rows([1,2,3].map(n=>(k+n)%T.length))
if(page=='Notes')h='<em>Digital booklet　/　'+String(k+1).padStart(2,'0')+'</em><div class=tools>'+choose+B(mode?'View public edition':'Open director’s edition','edition')+'</div><div class=split>'+cover+'<div><h1>'+t+'</h1><p>Afterimage　·　'+s.m+'</p><div class=tools>'+play+btn('Lyrics','Lyrics')+'</div><blockquote>'+({4:'Two strangers leave the dance floor. Where does the song leave them?',11:'What does the second take give away about that night?',2:'What happens to a prayer when the god who hears it is dying?',8:'Listen for what survives the move from studio to stage.',1:'Three takes made the archive. Which one tells the most convincing story?'}[k]||'What catches your ear on a second listen?')+'</blockquote><em>Listening prompt</em></div></div><article><em>'+(mode?'Director’s notes · local':'Listener notes')+'</em><p>'+esc(d[mode?'priv':'pub']||'')+'</p><textarea id=note placeholder="Add commentary, credits or an annotation…"></textarea><div class=tools>'+B('Save note','storeNote()','hot')+B('Insert timestamp','markNote()')+'</div></article><small>Original file · '+esc(s.v)+'</small>'+(related.length?'<h2>Compare recordings</h2>'+rows(related):'')
if(page=='Studio')h='<em>Creator studio</em><h1>Recordings</h1>'+importPanel()+batchPanel()+'<h2>Track editor</h2>'+choose+'<div class=tools>'+btn('Lyrics','Lyrics')+btn('Edit booklet','Notes')+'</div><small>Lyrics and notes save in this browser. Export a backup before switching devices.</small><div class=tools>'+B('Export notes & lyrics','backup')+'</div>'+album()
if(page=='Lyrics')h='<div class=tools>'+choose+play+'</div><em>Lyrics　/　Afterimage</em><h1>'+t+'</h1><details '+(!d.lines.length||drafts.has(s.v)?'open':'')+'><summary>'+(d.lines.length?'Edit lyrics':'Add lyrics')+'</summary><input id=lyricFile type=file aria-label="Import TXT or LRC"><textarea id=words placeholder="Paste lyrics here. Blank lines separate verses."></textarea><div class=tools>'+B('Save lyrics','saveLyrics()','hot')+B('Cancel','cancelLyrics')+'</div></details><div id=lines>'+esc(d.lines.join('\n'))+'</div>'+(d.lines.length?B('Export TXT','exportText()')+B('Annotate a line','annotate')+lineChooser(d):'')
if(page==='Notes')h+=booklet(d)
if(page==='Player')h='<div class=tools>'+B('Insert in chat draft','share')+'</div>'+h
main.innerHTML=h
if($('recording'))$('recording').onchange=e=>pick(+e.target.value,page)
if($('preview'))wireBook(d,s)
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
 return '<p>Choose MP3s from Files. Audio saves in this browser. Keep your originals.</p><input id="audioFiles" aria-label="Choose MP3 files" type="file" multiple style="display:block;width:100%;padding:14px 4px;font-size:16px" '+(importing?'disabled':'')+'><p role="status" id="importStatus">'+esc(report)+'</p>'+(song().src?B('Remove selected audio','removeFile'):'')+(ready.length?'<h2>Ready to play · '+ready.length+'</h2>'+rows(ready):'')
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
    if(!item){item={v:f.name,t:f.name.replace(/\.[^.]+$/,''),img:T[4].img}}
    try{await db.persist({v:item.v,t:item.t,m},blob)}
    catch{errors.push(f.name+' — Session only. Browser storage unavailable or full.')}
    if(!T.includes(item))T.push(item)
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
  report=count+' of '+files.length+' loaded.'+(errors.length?'\n'+errors.join('\n'):' Tap ▶ below to listen.')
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
 return d.form??={profile:'',format:formats[0],speaker:'Malachi Buchanan',tone:'Candid',length:'One paragraph',audience:'Public',freedom:'Only supplied facts',facts:'',selection:'',include:false,direction:''}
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
 select('Connection profile','profile',[['','Choose a profile'],...profiles().map(p=>[p.id,p.name])])+
 select('Perspective','format',formats)+field('Speaker or byline','speaker')+
 select('Tone','tone',['Candid','Technical','Reflective','Funny','Intimate','Editorial'])+
 select('Length','length',['Two sentences','One paragraph','Three paragraphs'])+
 select('Audience','audience',['Public','Industry','Close friends','Private'])+
 select('Creative freedom','freedom',['Only supplied facts','Interpretation allowed','Proposed headcanon'])+
 field('Facts and listening notes','facts')+field('Selected lyric or motif','selection')+field('Direction','direction')+
 '<label><input type=checkbox data-field=include '+(f.include?'checked':'')+'> Include saved lyrics</label>'+
 '<small>Only the text below goes to your configured provider. Audio, other notes and chats stay out. Drafts stay local until you export them.</small><details><summary>Inspect outgoing prompt</summary><pre id=preview></pre></details>'+
 (jobs.has(d)?'<p>Drafting…</p>':B(d.pending?'Regenerate draft':'Generate draft','generate','hot'))+
 (d.pending?'<h2>Review draft</h2><small>'+esc(d.pending.format+' · '+d.pending.audience+' · '+d.pending.freedom)+'</small><textarea id=review>'+esc(d.pending.text)+'</textarea><div class=tools>'+B('Approve entry','approve','hot')+B('Reject','reject')+'</div>':'')+'</article>'
}
function wireBook(d,s){
 const f=settings(d)
 const refresh=()=>{$('preview').textContent=requestText(s,f,d.lines.join('\n')).map(x=>x.content).join('\n\n')}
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
 if(!profiles().some(p=>p.id===f.profile))return msg('Choose a connection profile first.')
 if(d.pending&&!confirm('Replace this draft if generation succeeds?'))return
 jobs.add(d);draw()
 try{
  const text=await generate(f.profile,requestText(s,f,d.lines.join('\n')))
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
   else T.push({v,t,m,src,img:T[4].img})
  }
  report=''
 }catch{report='Cannot restore local audio. Check browser storage permissions.'}
 finally{importing=false;draw()}
}
async function removeFile(){
 const track=song()
 if(!confirm('Remove the local audio for '+track.t+'? Lyrics and notes will stay.'))return
 try{await db.remove(track.v)}catch{return msg('Cannot remove saved audio. Check browser storage.')}
 if(track===song()){a.pause();a.removeAttribute('src');a.load()}
 URL.revokeObjectURL(track.src)
 track.src=''
 report='Removed audio for '+track.t
 draw()
}
function playSet(random){
 const ready=ids().filter(i=>T[i].src)
 if(!ready.length){go('Studio');return msg('Choose MP3s to play first.')}
 pick(ready[random?Math.floor(Math.random()*ready.length):0],'Album',true)
}
function share(){
 const input=document.getElementById('send_textarea')
 if(!input||input.disabled)return msg('Open a SillyTavern chat first.')
 const marker='[Resonance: Afterimage — '+song().t.replace(/[\[\]<>{}\r\n]/g,'')+']'
 input.value+=(input.value?'\n':'')+marker
 input.dispatchEvent(new Event('input',{bubbles:true}))
 panel.close()
 input.focus()
}
const actions={
 applyBatch,cancelBatch:()=>{batch=[];batchStatus='';draw()},
 share,
 annotate:()=>{choosing=!choosing;draw();if(choosing)main.querySelector('[data-action^="line:"]')?.scrollIntoView({block:'center'})},
 'toggle()':toggle,'step(-1)':()=>step(-1),'step(1)':()=>step(1),
 'saveLyrics()':saveLyrics,'exportText()':exportText,'storeNote()':storeNote,
 'markNote()':markNote,edition:()=>{mode=!mode;draw()},
 cancelLyrics:()=>{drafts.delete(song().v);draw()},
 backup:()=>download(JSON.stringify(D),'Resonance.json'),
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
 if(/^remove:\d+$/.test(action)&&confirm('Remove this commentary?')){
  data().entries.splice(Number(action.slice(7)),1);save();draw()
 }
})
ui.addEventListener('keydown',e=>e.stopPropagation())
$('mini').onclick=()=>panel.close()
panel.addEventListener('close',onClose)
draw()
document.body.append(host)
restore()
return {open(title){
 if(!panel.open)panel.showModal()
 if(title){
  const target=T.findIndex(x=>x.t===title)
  if(target<0){go('Studio');msg('Import this recording on this device.');return}
  pick(target,'Player',Boolean(T[target].src))
  if(!song().src)msg('Add this MP3 in Studio to listen.')
 }
}}
}
