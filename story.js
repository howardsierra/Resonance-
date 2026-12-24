// The link between the music and the current chat: what the model is told, the markers it may
// write, and how both follow the CALLBOARD preset when it is loaded. Off until switched on per chat.
import {artistOf,plain} from './library.js?v=0.4.0'

const META='resonance'
const CANON='resonance_story',NOW='resonance_now'
const ctx=()=>globalThis.SillyTavern?.getContext?.()

// ───────────────────────────── per-chat choices ─────────────────────────────

const DEFAULTS={on:false,artists:[],cards:true,hear:'scene',lyrics:false,follow:false,persona:false,char:false,project:false,projectTitle:'',projectLead:'user',projectRoles:'',career:false,keeper:false,starter:null}
export const hasChat=()=>Boolean(ctx()?.getCurrentChatId?.())
export const story=()=>({...DEFAULTS,...(ctx()?.chatMetadata?.[META]||{})})
export function setStory(patch){
 const c=ctx()
 if(!hasChat())return false
 c.chatMetadata[META]={...story(),...patch}
 if(c.saveMetadataDebounced)c.saveMetadataDebounced();else c.saveMetadata?.()
 return true
}

// ───────────────────────────── CALLBOARD ─────────────────────────────

let oai=null
/** SillyTavern's prompt manager, the only place that knows which CALLBOARD modules are lit. */
export async function connect(){
 try{oai=await import('../../../openai.js')}catch{oai=null}
}
const SURFACES=['cb_press','cb_social','cb_twitch','cb_twitch_rx','cb_discord_rx','cb_x_rx','cb_reddit_rx','cb_insta_rx','cb_fanplatform_rx','cb_y2k_comms','cb_browser_rx']
export function callboard(manager=oai?.promptManager){
 try{
  if(ctx()&&ctx().mainApi&&ctx().mainApi!=='openai')return {live:false}
  if(!manager?.activeCharacter||!manager.getPromptById('cb_houserules'))return {live:false}
  const lit=id=>Boolean(manager.getPromptById(id)&&manager.getPromptOrderEntry(manager.activeCharacter,id)?.enabled)
  return {
   live:true,cue:lit('cb_cue_full')||lit('cb_cue_visual'),program:lit('cb_program'),fame:lit('cb_fame'),
   surfaces:SURFACES.some(lit),secrets:lit('cb_private_scenes'),pureHtml:lit('cb_pure_html'),impersonate:lit('cb_impersonate')
  }
 }catch{return {live:false}}
}

// ───────────────────────────── musicians in the cast ─────────────────────────────

const tidy=s=>String(s||'').replace(/\s+/g,' ').trim()
export const personaName=()=>tidy(ctx()?.name1)
/** {{char}}, or everyone in a group chat. */
export function characterNames(){
 const c=ctx()
 if(!c)return []
 const group=c.groupId&&c.groups?.find(g=>String(g.id)===String(c.groupId))
 const names=group?group.members.map(id=>c.characters?.find(x=>x.avatar===id)?.name):[c.name2]
 return [...new Set(names.map(tidy).filter(Boolean))]
}
/** Who is switched on as a musician: [{name,user}]. */
export function people(s=story()){
 const me=personaName(),out=[]
 if(s.persona&&me)out.push({name:me,user:true})
 if(s.char)for(const name of characterNames())if(plain(name)!==plain(me))out.push({name,user:false})
 return out
}
/** The names in a credit: "Remy & Kai", "Remy feat. Kai". Known names come back as they are written in the cast. */
export function writers(by,names){
 const one=text=>{
  const want=plain(text),full=names.find(n=>plain(n)===want)
  if(full||!want)return full
  const first=names.filter(n=>plain(n).split(' ')[0]===want)
  return first.length===1?first[0]:undefined
 }
 const whole=one(by)
 if(whole)return [whole]
 const list=String(by||'').split(/\s*(?:[,&+\/]|\s(?:and|with|x|feat\.?|ft\.?|featuring)\s)\s*/i).map(tidy).filter(Boolean)
 return [...new Set(list.map(x=>one(x)||x))]
}

/**
 * The cast's songs, read from the markers in this chat. Nothing is stored: a swiped or deleted reply
 * takes its songs with it, and a branch keeps its own. A song without a credit is nobody's until
 * someone is named, except in the user's own messages. `taken` lists the songs of artists in the
 * library, so their titles are never mistaken for the cast's.
 * `artists` names library artists in the story, whose careers are followed too. `starter` is the back
 * catalog kept for this chat. Returns {songs,facts,events}; facts hold who heard a library song and
 * who knows what it is about.
 */
export function castSongs(chat,cast,taken=[],others=[],{artists=[],starter=null}={}){
 const own=cast.map(x=>x.name),names=[...own,...others.filter(n=>!own.some(x=>plain(x)===plain(n)))],me=cast.find(x=>x.user)?.name,songs=[],facts=new Map(),events=[]
 const add=(list,values)=>{for(const v of values)if(v&&!list.some(x=>plain(x)===plain(v)))list.push(v)}
 if(!own.length&&!artists.length)return {songs,facts,events}
 for(const x of starter?.songs||[])if(x.by.some(n=>own.includes(n)))songs.push({...x,by:[...x.by],lines:[],heard:[],knows:[],credits:[],starter:x})
 for(const x of starter?.events||[])if(x.who.some(n=>own.includes(n)))events.push({...x,starter:x})
 const followed=[...own,...artists]
 const library=new Set(taken.map(x=>plain(x.t)))
 for(const m of chat||[]){
  // Notes from the sidecar sit in the message's extra data, so they follow its swipes.
  const text=m?.is_system?'':spoken(m?.mes)+'\n'+(m?.extra?.resonance||'')
  if(!text.includes('[Resonance'))continue
  for(const c of markers(text)){
   if(c.kind==='set')continue
   if(c.kind==='career'){
    const who=writers(c.who,[...names,...artists])
    if(who.some(n=>followed.includes(n))&&!events.some(x=>plain(x.what)===plain(c.title)&&x.who.some(n=>who.includes(n))))events.push({who,what:c.title,detail:c.detail})
    continue
   }
   const key=plain(c.title),same=songs.filter(x=>plain(x.t)===key)
   if(!key)continue
   if(c.kind==='heard'||c.kind==='knows'){
    const who=writers(c.who,names)
    let at=same.length===1&&!library.has(key)?same[0]:null
    if(!at&&!same.length&&library.has(key)){at=facts.get(key)||{heard:[],knows:[]};facts.set(key,at)}
    if(at)add(at[c.kind],who)
    continue
   }
   const by=c.kind==='play'?c.artist:c.by
   let credit=by?writers(by,names):[]
   if(by&&!credit.some(x=>own.includes(x)))continue
   let song=credit.length?same.find(x=>x.by.some(n=>credit.includes(n))):null
   if(!credit.length){
    // The title alone settles it only when a single known song has it.
    if(same.length===1&&!library.has(key))song=same[0]
    else if(m.is_user&&me&&c.kind!=='play'&&!same.length)credit=[me]
    else continue
   }
   if(!song)songs.push(song={t:c.title,by:[],about:'',subject:'',lines:[],heard:[],knows:[],credits:[]})
   add(song.by,credit)
   if(c.kind==='new'){
    if(c.about)song.about=c.about
    for(const x of c.credits){
     const who=writers(x.who,names),old=song.credits.find(y=>y.role===x.role)
     if(old)add(old.who,who);else song.credits.push({role:x.role,who:[...who]})
     add(song.heard,who.filter(n=>!song.by.includes(n))) // you can't work on a song without hearing it
    }
    if(c.subject)song.subject=writers(c.subject,names).join(' & ')
   }
   if(c.kind==='lyric')for(const l of c.lines)if(!song.lines.includes(l))song.lines.push(l)
  }
 }
 return {songs,facts,events}
}
/** The cast for storyText, or null when nobody is switched on and no career is followed. */
export function cast(lib,songs,s=story()){
 const who=people(s),artists=s.career?lib.artists.filter(a=>s.artists.includes(a.id)).map(a=>a.name):[]
 return who.length||artists.length?{people:who,...castSongs(ctx()?.chat,who,songs.filter(x=>s.artists.includes(x.artist)),characterNames(),{artists,starter:s.starter}),career:s.career,project:who.length?projectOf(s):null}:null
}
/** Writes a missing credit into a raw message. Returns the new text, or null when there is nothing to credit. */
export function withCredit(mes,kind,title,by){
 const c=markers(mes).find(x=>x.kind===kind&&!x.by&&plain(x.title)===plain(title))
 if(!c)return null
 const end=c.at+c.length-1
 return mes.slice(0,end).trimEnd()+' — by '+by.replace(/[\[\]\r\n]/g,'')+mes.slice(end)
}

/** The record they are making together, as set on the Story page, or null. */
export function projectOf(s=story()){
 const me=personaName(),others=characterNames()
 if(!s.project||!me||!others.length)return null
 const crew=others.join(' & ')
 return {title:tidy(s.projectTitle),roles:tidy(s.projectRoles),lead:s.projectLead==='char'?crew:s.projectLead==='both'?me+' & '+crew:me,crew:s.projectLead==='char'?me:crew,both:s.projectLead==='both',userLeads:s.projectLead!=='char'}
}
function projectText(p,me,cb){
 const name=p.title?'"'+p.title+'"':'a project that has no title yet'
 const out=['WORKING TOGETHER. '+(p.both?p.lead+' are making '+name+' together, as equals.'+(p.roles?' Who does what: '+p.roles+'.':''):p.crew+' works on '+p.lead+'\'s project, '+name+'.'+(p.roles?' Role: '+p.roles+'.':' Take the role from the descriptions and the story.'))]
 if(!p.both)out.push('It is '+p.lead+'\'s record, credited to '+p.lead+' as the artist. '+p.crew+' brings real skill, taste and opinions to the job, and can push back, but '+p.lead+' has the final say.')
 out.push('Show the work when a scene is in it: takes, arrangements, a line that will not sit right, what to cut, tiredness, small wins. Use the craft their role would really have, without lectures. Credit, money, deadlines and who gets listened to are all fair sources of tension.')
 out.push('The work and the personal relationship affect each other, but one does not replace the other. Take how close they are from the story, and do not assume romance.')
 if(!cb.impersonate)out.push('Creative decisions that belong to '+me+' stay with the user. Offer options and wait.')
 return out.join(' ')
}

const MAX_EVENTS=14
function careerText(c,s,cb){
 const me=c.people.find(x=>x.user),out=[]
 if(c.events.length){
  out.push('CAREERS SO FAR, oldest first:')
  for(const x of c.events.slice(-MAX_EVENTS))out.push('- '+x.who.join(' & ')+': '+x.what+(x.detail?' ('+clip(x.detail,160)+')':''))
 }
 out.push('CAREERS KEEP MOVING. When the story has room, let something happen to a musician in it: a release, a chart position, a review, a booking, a tour date, a nomination, a cancelled show, a leak, a call from the label. It must follow from what they have done and fit their level of fame and era. Mix good news with bad, and keep most of it small. Most replies have none. News reaches people through someone or something in the scene, and what happened before still counts.'+(cb.fame||cb.surfaces?' Press pages and feeds can report it, and get it partly wrong.':'')+(cb.pureHtml?' Tell it through the artifacts.':''))
 if(me)out.push('How '+me.name+' answers an offer or a setback is up to the user'+(cb.impersonate?', unless they leave it open.':'.'))
 if(s.cards)out.push('Mark each one: [Resonance career: Name — what happened — detail]')
 return out.join('\n')
}

const MAX_OWN=60
const credited=x=>(x.credits||[]).map(c=>c.role+' by '+c.who.join(', ')).join(', ')
const knowledge=x=>[credited(x),x.subject&&'about '+x.subject,x.heard?.length&&'heard by '+x.heard.join(', '),x.knows?.length&&'who it is about is known to '+x.knows.join(', ')].filter(Boolean).join('; ')
function castText(lib,songs,c,s,cb){
 const names=c.people.map(x=>x.name),me=c.people.find(x=>x.user),others=c.people.filter(x=>!x.user)
 const list=a=>a.length<3?a.join(' and '):a.slice(0,-1).join(', ')+' and '+a.at(-1)
 const out=[list(names)+(names.length>1?' ARE MUSICIANS.':' IS A MUSICIAN.')+(me?' '+me.name+' is the user\'s own character.':'')]
 out.push('Take each one\'s sound, instrument, skill, career and level of fame from their own description and from what the story has established. The user has asked you to make up the rest: song titles, what the songs are about, and original lyrics. Fit what is already known, and once something is established keep it.')
 for(const name of names){
  for(const a of lib.artists){
   const same=plain(a.name)===plain(name)
   const facts=same&&[a.genre,a.origin,a.tagline,clip(a.bio,600)].filter(Boolean).join('. ')
   if(facts)out.push('Known about '+name+': '+facts)
   if(!same&&s.artists.includes(a.id)&&a.members.split('\n').some(m=>plain(m.split(/\s+[—–-]\s+/)[0])===plain(name)))out.push(name+' is a member of '+a.name+'.')
  }
 }
 const saved=lib.artists.filter(a=>names.some(n=>plain(n)===plain(a.name))).flatMap(a=>songs.filter(x=>x.artist===a.id).map(x=>({...x,by:[a.name]})))
 const own=[...saved.filter(x=>!c.songs.some(y=>plain(y.t)===plain(x.t)&&y.by.some(n=>plain(n)===plain(x.by[0])))),...c.songs]
 if(own.length){
  out.push('Their songs so far. These are canon:')
  for(const x of own.slice(-MAX_OWN)){
   const known=knowledge(x)
   out.push('- "'+x.t+'" by '+x.by.join(' & ')+(x.starter?(x.out?' [OUT'+([x.album,x.year].some(Boolean)?': '+[x.album,x.year].filter(Boolean).join(', '):'')+']':' [UNRELEASED]'):x.secret?' [UNRELEASED]':'')+(x.about?': '+clip(x.about,200):'')+(known?' ('+known+')':'')+(x.lines?.length?' (words so far: '+clip(x.lines.join(' / '),240)+')':''))
  }
 }
 if(c.project)out.push(projectText(c.project,personaName(),cb))
 if(names.length>1||s.artists.length)out.push('SEPARATE VOICES. Every writer sounds like themselves. Give each their own subjects, images, vocabulary, line length and rhyme habits, drawn from who they are, and never lend one writer\'s habits to another. In a co-write both hands can be heard.')
 out.push('WHO KNOWS. A song is known only to its writers and the people who have heard it, until it comes out in the story. Hearing a song, or working on it as a producer, engineer or player, does not tell anyone who it is about. Only its writers and the people listed as knowing do. Everyone else can wonder, miss it, ask, or guess wrong.'+(cb.secrets?' Private Scenes decides who was there to hear it.':'')+' Characters have honest opinions about each other\'s music, good or bad.')
 if(me)out.push(cb.impersonate?'You may show '+me.name+' writing, rehearsing and performing.':'Making up '+me.name+'\'s songs does not mean playing the character. What '+me.name+' does, says, feels, plays or admits in the scene stays with the user.')
 if(s.cards)out.push('REMEMBERING. The first time one of these songs is named, mark it, always with the credit: [Resonance new: Song title — what it is — about Name — by '+names[0]+']. Leave out "about Name" when it is not about a particular person. '+(names.length>1?'For a co-write credit both, as in "by '+names[0]+' & '+names[1]+'". ':'')+'If others worked on it, add their credits before the artist: produced by Name — engineered by Name — co-written by Name. The artist stays the artist. Lyrics take only the "by" credit, at the end. Use the new-song marker again if the song changes, such as when it is released.\n[Resonance heard: Song title — Name] when someone hears it for the first time\n[Resonance knows: Song title — Name] when someone learns or works out who it is about')
 return out.join('\n')
}

// ───────────────────────────── what the model reads ─────────────────────────────

const clip=(s,n)=>{s=String(s||'').replace(/\s+/g,' ').trim();return s.length>n?s.slice(0,n-1).trimEnd()+'…':s}
const MAX_SONGS=80

/** Discography and marker rules. Reads public details only: never notes, commentary or background. */
export function storyText(lib,songs,s,cb={},cast=null){
 if(!s?.on)return ''
 const out=[]
 let left=MAX_SONGS,secrets=false
 const artists=lib.artists.filter(a=>s.artists.includes(a.id)&&!cast?.people.some(p=>plain(p.name)===plain(a.name)))
 if(artists.length){
  out.push('MUSIC CANON. This is the established music of this story. When it comes up, use these exact titles and credits. Never rename a listed song or invent another release for these artists unless the scene itself creates one. Mention music only when the scene calls for it.')
  for(const a of artists){
   const head=[a.genre,a.origin].filter(Boolean).join(', ')
   const block=['ARTIST: '+a.name+(head?' ('+head+')':'')]
   if(a.tagline||a.bio)block.push([a.tagline,clip(a.bio,600)].filter(Boolean).join(' '))
   if(a.members)block.push('Members: '+clip(a.members.split('\n').filter(x=>x.trim()).join('; '),600))
   const own=songs.filter(x=>x.artist===a.id),shown=own.slice(0,left)
   left-=shown.length
   for(const album of new Set(shown.map(x=>x.album))){
    block.push(album+':')
    for(const x of shown.filter(y=>y.album===album)){
     if(x.secret)secrets=true
     const known=cast?.facts?.get(plain(x.t))
     block.push('- "'+x.t+'"'+(x.secret?' [UNRELEASED]':'')+(x.about?': '+clip(x.about,200):'')+(known?' ('+knowledge(known)+')':''))
    }
   }
   if(own.length>shown.length)block.push('- and '+(own.length-shown.length)+' more songs')
   out.push(block.join('\n'))
  }
  if(secrets)out.push('UNRELEASED songs are secret. Only people who made them or were played them know they exist. '+(cb.live?'The press, fans, feeds and chat panels':'The press and the public')+' do not, unless one leaks or comes out on the page.'+(cb.secrets?' Private Scenes decides who has heard them.':''))
  out.push('If this world has no recordings, these are songs people perform, remember or write down.')
  if(cb.surfaces||cb.fame)out.push('Press pages, posts and chat panels that discuss this music use these titles. Critics and fans may be wrong about what a song means.')
 }
 if(cast?.people.length)out.push(castText(lib,songs,cast,s,cb))
 if(cast?.career)out.push(careerText(cast,s,cb))
 if(s.cards){
  const rules=['SONG CARDS. When music itself becomes an event in the scene, write one marker on its own line. The Resonance extension draws it as a card. Plain text, no HTML, no code fence.',
   '[Resonance: Artist — Song title] when a song starts, on a stereo or on a stage',
   '[Resonance lyric: Song title — line / line / line] for original words being written or sung, six short lines at most',
   '[Resonance set: Venue or occasion — Song / Song / Song] for a set list',
   '[Resonance new: Song title — what it is, in a few words — by Artist] when a new song comes into being',
   'Most replies need none. Two is the most. The characters hear the music and never see the card, so write the moment in the story too.']
  if(cb.live){
   rules.push('This is a lit CALLBOARD module. '+(cb.pureHtml?'Put the marker between artifacts, never inside one.':'Put the marker between prose paragraphs. The reply still ends on prose.')+' Never put it inside <cb_state> or a [[PANEL]].')
   if(cb.cue)rules.push('Cue Calls are lit, so put one cue line directly above each marker, with its usual four fields: CUE> 🎵|Song card|why now|what it means. Fill the last field only the first time (tap ▶ to hear it if its recording is loaded). After that leave it empty and keep the final |.')
   if(cb.program)rules.push('If the Program is owed this reply, give song cards one PG> act line.')
  }
  out.push(rules.join('\n'))
 }
 return out.length?'<resonance>\n'+out.join('\n\n')+'\n</resonance>':''
}

/** The short part that changes: the song playing in Resonance right now. `now` is {song, playing, lines}. */
export function nowText(lib,s,now){
 if(!s?.on||!now?.playing||!now.song||!['scene','mood'].includes(s.hear))return ''
 const name='"'+now.song.t+'" by '+artistOf(lib,now.song.artist).name,about=now.song.about?', about '+clip(now.song.about,160):''
 if(s.hear==='mood')return '[Soundtrack for this reply: '+name+about+'. Let it color the mood. It is not playing inside the story and nobody hears it.]'
 const words=s.lyrics?clip((now.lines||[]).filter(x=>x.trim()).join(' / '),1800):''
 return '[Playing in the scene right now: '+name+about+'. Anyone in earshot can hear it.'+(words?' Its lyrics: '+words+' (Quote one line at most.)':'')+']'
}

/**
 * Hands the text to SillyTavern as in-chat notes. Not "in prompt": those attach to the Main Prompt,
 * which CALLBOARD's prompt order leaves out, so some versions of SillyTavern would drop them.
 */
export function sync(lib,songs,now){
 const set=ctx()?.setExtensionPrompt
 if(typeof set!=='function')return
 const s=hasChat()?story():DEFAULTS
 set(CANON,storyText(lib,songs,s,callboard(),cast(lib,songs,s)),1,4,false,0)
 set(NOW,nowText(lib,s,now),1,0,false,0)
}

// ───────────────────────────── markers in messages ─────────────────────────────

const MARKER=/\[Resonance(?:[ \t]+(lyric|set|new|heard|knows|career))?:[ \t]*([^\]\n]{1,900})\]/gi
const JOB='(?:co-?\\s?)?(?:produced|written|engineered|recorded|tracked|mixed|mastered|arranged|composed|programmed|remixed)|(?:additional |backing |lead )?(?:production|vocals|harmonies|guitars?|bass|drums|keys|piano|synths|strings|lyrics|beat)'
const CREDIT=new RegExp('^((?:'+JOB+')(?:\\s*(?:,|and|&)\\s*(?:'+JOB+'))*)\\s+by\\s+(.+)$','i')
function read(kind,body){
 kind=(kind||'play').toLowerCase()
 const cut=body.search(/\s+[—–]\s+/)
 const first=(cut<0?body:body.slice(0,cut)).trim(),after=cut<0?'':body.slice(cut).replace(/^\s+[—–]\s+/,'').trim()
 // Lyrics may end in a credit: "— by Artist".
 const credit=kind==='lyric'?after.match(/(?:^|\s+[—–]\s+)by\s+([^—–\/]+)$/i):null
 const rest=credit?after.slice(0,credit.index).trim():after,by=credit?credit[1].trim():''
 const bare=s=>s.replace(/^["“”]+|["“”]+$/g,'').trim()
 const items=()=>rest.split(/\s+\/\s+/).map(x=>x.trim()).filter(Boolean)
 if(kind==='play')return cut<0?{kind,artist:'',title:bare(first)}:{kind,artist:first,title:bare(rest)}
 if(kind==='new'){
  const card={kind,title:bare(first),about:'',subject:'',by:'',credits:[]},about=[]
  for(const field of after.split(/\s+[—–]\s+/).map(x=>x.trim()).filter(Boolean)){
   const job=field.match(CREDIT)
   if(job){card.credits.push({role:job[1].toLowerCase().replace(/\s+/g,' '),who:job[2]});continue}
   const writer=field.match(/^by\s+(.+)$/i),who=field.match(/^about\s+((?:\p{Lu}|\p{Lo}).*)$/u)
   if(writer)card.by=writer[1]
   else if(who&&who[1].split(' ').length<5)card.subject=who[1]
   else about.push(field)
  }
  return {...card,about:about.join(' — ')}
 }
 if(kind==='career'){
  const [what,...detail]=after.split(/\s+[—–]\s+/)
  return what?{kind,title:what.trim(),who:first,detail:detail.join(', ').trim()}:null
 }
 if(kind==='heard'||kind==='knows')return rest?{kind,title:bare(first),who:rest}:null
 if(!items().length)return null
 return kind==='lyric'?{kind,title:bare(first),lines:items(),by}:{kind,where:first,songs:items().map(bare)}
}
/** Every marker in a text, with its position. Unfinished or empty ones are left as they are. */
export function markers(text){
 return [...String(text).matchAll(MARKER)].map(m=>{
  const card=read(m[1],m[2])
  return card&&(card.title||card.where)?{...card,at:m.index,length:m[0].length}:null
 }).filter(Boolean)
}
export const spoken=mes=>String(mes??'').replace(/^(?![\s\S]*?<think>)[\s\S]*?<\/think>|<think>[\s\S]*?<\/think>/g,'')
