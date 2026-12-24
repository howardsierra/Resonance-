// The link between the music and the current chat: what the model is told, the markers it may
// write, and how both follow the CALLBOARD preset when it is loaded. Off until switched on per chat.
import {artistOf} from './library.js?v=0.3.0'

const META='resonance'
const CANON='resonance_story',NOW='resonance_now'
const ctx=()=>globalThis.SillyTavern?.getContext?.()

// ───────────────────────────── per-chat choices ─────────────────────────────

const DEFAULTS={on:false,artists:[],cards:true,hear:'scene',lyrics:false,follow:false}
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
   surfaces:SURFACES.some(lit),secrets:lit('cb_private_scenes'),pureHtml:lit('cb_pure_html')
  }
 }catch{return {live:false}}
}

// ───────────────────────────── what the model reads ─────────────────────────────

const clip=(s,n)=>{s=String(s||'').replace(/\s+/g,' ').trim();return s.length>n?s.slice(0,n-1).trimEnd()+'…':s}
const MAX_SONGS=80

/** Discography and marker rules. Reads public details only: never notes, commentary or background. */
export function storyText(lib,songs,s,cb={}){
 if(!s?.on)return ''
 const out=[]
 let left=MAX_SONGS,secrets=false
 const artists=lib.artists.filter(a=>s.artists.includes(a.id))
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
     block.push('- "'+x.t+'"'+(x.secret?' [UNRELEASED]':'')+(x.about?': '+clip(x.about,200):''))
    }
   }
   if(own.length>shown.length)block.push('- and '+(own.length-shown.length)+' more songs')
   out.push(block.join('\n'))
  }
  if(secrets)out.push('UNRELEASED songs are secret. Only people who made them or were played them know they exist. '+(cb.live?'The press, fans, feeds and chat panels':'The press and the public')+' do not, unless one leaks or comes out on the page.'+(cb.secrets?' Private Scenes decides who has heard them.':''))
  out.push('If this world has no recordings, these are songs people perform, remember or write down.')
  if(cb.surfaces||cb.fame)out.push('Press pages, posts and chat panels that discuss this music use these titles. Critics and fans may be wrong about what a song means.')
 }
 if(s.cards){
  const rules=['SONG CARDS. When music itself becomes an event in the scene, write one marker on its own line. The Resonance extension draws it as a card. Plain text, no HTML, no code fence.',
   '[Resonance: Artist — Song title] when a song starts, on a stereo or on a stage',
   '[Resonance lyric: Song title — line / line / line] for original words being written or sung, six short lines at most',
   '[Resonance set: Venue or occasion — Song / Song / Song] for a set list',
   '[Resonance new: Song title — what it is, in a few words] when a new song comes into being',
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
 set(CANON,storyText(lib,songs,s,callboard()),1,4,false,0)
 set(NOW,nowText(lib,s,now),1,0,false,0)
}

// ───────────────────────────── markers in messages ─────────────────────────────

const MARKER=/\[Resonance(?:[ \t]+(lyric|set|new))?:[ \t]*([^\]\n]{1,900})\]/gi
function read(kind,body){
 kind=(kind||'play').toLowerCase()
 const cut=body.search(/\s+[—–]\s+/)
 const first=(cut<0?body:body.slice(0,cut)).trim(),rest=cut<0?'':body.slice(cut).replace(/^\s+[—–]\s+/,'').trim()
 const bare=s=>s.replace(/^["“”]+|["“”]+$/g,'').trim()
 const items=()=>rest.split(/\s+\/\s+/).map(x=>x.trim()).filter(Boolean)
 if(kind==='play')return cut<0?{kind,artist:'',title:bare(first)}:{kind,artist:first,title:bare(rest)}
 if(kind==='new')return {kind,title:bare(first),about:rest}
 if(!items().length)return null
 return kind==='lyric'?{kind,title:bare(first),lines:items()}:{kind,where:first,songs:items().map(bare)}
}
/** Every marker in a text, with its position. Unfinished or empty ones are left as they are. */
export function markers(text){
 return [...String(text).matchAll(MARKER)].map(m=>{
  const card=read(m[1],m[2])
  return card&&(card.title||card.where)?{...card,at:m.index,length:m[0].length}:null
 }).filter(Boolean)
}
export const spoken=mes=>String(mes??'').replace(/^(?![\s\S]*?<think>)[\s\S]*?<\/think>|<think>[\s\S]*?<\/think>/g,'')
