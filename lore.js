// Lorebooks SillyTavern already has for this chat, read for artist profiles. Nothing here changes a book.
import {plain} from './library.js?v=0.5.1'
import {personaName,characterNames} from './story.js?v=0.5.1'

const ctx=()=>globalThis.SillyTavern?.getContext?.()
/** About 6,500 tokens. A whole world would crowd out the person the profile is about. */
export const LORE_LIMIT=24000
let world
async function worldInfo(){
 if(world===undefined)try{world=await import('../../../world-info.js')}catch{world=null}
 return world
}
export const cardOf=name=>{
 const c=ctx(),open=!c?.groupId&&c?.characters?.[c.characterId]
 return open&&plain(open.name)===plain(name)?open:c?.characters?.find(x=>plain(x.name)===plain(name))
}
/** Names only. Other macros are dropped rather than run, since some of them change chat variables. */
export const names=(text,name)=>String(text||'').replace(/\{\{char\}\}|<BOT>/gi,name).replace(/\{\{user\}\}|<USER>/gi,personaName()||'the user').replace(/\{\{[^{}]*\}\}/g,'').trim()

function entries(data,who,file){
 const list=Array.isArray(data?.entries)?data.entries:Object.values(data?.entries||{})
 return list.filter(x=>x&&!x.disable&&x.enabled!==false&&String(x.content||'').trim()).filter(x=>{
  const only=x.characterFilter?.names
  return !only?.length||!file||only.includes(file)!==Boolean(x.characterFilter.isExclude)
 }).map(x=>({title:String(x.comment||x.name||'').trim(),keys:(x.key||x.keys||[]).map(String),constant:Boolean(x.constant),text:names(String(x.content).replace(/^(@@.*\n)+/,''),who||characterNames()[0]||'the character')})).filter(x=>x.text)
}
/** Every book in play: [{id,name,from,owner,entries}]. `owner` is whose card or persona it is attached to. */
export async function books(){
 const c=ctx(),wi=await worldInfo(),out=[]
 if(!c)return out
 const add=async(name,from,owner,file)=>{
  if(!name||out.some(x=>x.id===name))return
  const data=await c.loadWorldInfo?.(name).catch(()=>null)
  if(data)out.push({id:name,name,from,owner,entries:entries(data,file&&owner,file)})
 }
 for(const who of characterNames()){
  const card=cardOf(who),file=String(card?.avatar||'').replace(/\.[^/.]+$/,''),main=card?.data?.extensions?.world
  await add(main,who+'’s lorebook',who,file)
  // A card can carry a book that was never imported.
  const inside=card?.data?.character_book
  if(inside&&!out.some(x=>x.id===main)){
   const found=entries(inside,who,file)
   if(found.length)out.push({id:'card:'+who,name:inside.name||'Inside the card',from:who+'’s card',owner:who,entries:found})
  }
  for(const extra of wi?.world_info?.charLore?.find(x=>x.name===file)?.extraBooks||[])await add(extra,who+'’s extra lorebook',who,file)
 }
 await add(c.powerUserSettings?.persona_description_lorebook,'Your persona’s lorebook',personaName())
 await add(c.chatMetadata?.world_info,'This chat’s lorebook','')
 for(const name of wi?.selected_world_info||[])await add(name,'Active in every chat',null)
 return out.filter(x=>x.entries.length)
}
/** Books switched on until the user says otherwise: the chat's, and those of `who` (a name, or several). */
export const usedByDefault=(book,who)=>{
 const wanted=[who].flat().filter(Boolean).map(plain)
 return book.owner!==null&&(!book.owner||!wanted.length||wanted.includes(plain(book.owner)))
}

const MUSIC=/\b(music\w*|songs?|sing\w*|sang|bands?|albums?|records?|label|tour\w*|guitar\w*|bass|drum\w*|piano|vocal\w*|stage|gigs?|concerts?|lyrics?|studio|produc\w+|bards?|choir|melod\w+|lute|harp|violin|perform\w*)\b/i
/** Entries that fit, the ones about `who` (a name, or several) and about music first. */
export function pickLore(list,who,limit=LORE_LIMIT){
 const wanted=[who].flat().map(plain).filter(Boolean),has=text=>wanted.some(want=>(' '+plain(text)+' ').includes(' '+want+' '))
 const all=list.flatMap(b=>b.entries.map(e=>({...e,book:b.name})))
 const seen=new Set(),ranked=all.filter(e=>!seen.has(e.text)&&seen.add(e.text)).map((e,i)=>({e,i,score:(has(e.title+' '+e.keys.join(' '))?4:0)+(has(e.text)?3:0)+(MUSIC.test(e.title+' '+e.text)?2:0)+(e.constant?1:0)})).sort((a,b)=>b.score-a.score||a.i-b.i)
 const kept=[]
 let size=0
 for(const {e} of ranked){
  const text=e.text.slice(0,6000)
  if(size+text.length>limit)continue
  size+=text.length;kept.push({...e,text})
 }
 return {entries:kept,size,total:ranked.length}
}
