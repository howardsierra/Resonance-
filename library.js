// Artists and song details. Recordings stay in IndexedDB (storage.js); lyrics, notes and
// commentary stay under resonance01, filed by recording filename (player.js).
import catalog from './catalog.js'

export {catalog}
export const LIBRARY_KEY='resonance-library-v1'
export const NOTES_KEY='resonance01'

const text=(v,max=4000)=>String(v??'').trim().slice(0,max)
const line=(v,max=200)=>text(v,max).replace(/\s+/g,' ')
const picture=v=>/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v||'')?v:''
export const newId=prefix=>prefix+Date.now().toString(36)+Math.random().toString(36).slice(2,7)

export const AFTERIMAGE={
 id:'afterimage',name:'Afterimage',genre:'Alternative metal',origin:'Atlanta, GA',
 tagline:'Four musicians. R&B vocals, synths and heavy breakdowns.',
 bio:'Before the Atlanta sessions, there was a South Carolina church choir. Listen for that history in the vocal runs and the biblical imagery.',
 members:'Malachi Buchanan — Lead vocals, rhythm guitar, lyrics, production',
 background:'Atlanta alternative metal quartet. Malachi Buchanan (Mal publicly, Kai in private) sings, produces, writes lyrics and plays rhythm guitar. South Carolina choir background and an English literature degree.',
 img:''
}

function cleanArtist(a){
 return {
  id:/^[\w-]{1,60}$/.test(a?.id||'')?a.id:newId('a'),name:line(a?.name,120)||'Untitled artist',
  genre:line(a?.genre),origin:line(a?.origin),tagline:line(a?.tagline,300),bio:text(a?.bio),
  members:text(a?.members),background:text(a?.background),img:picture(a?.img)
 }
}
function cleanSong(s){
 const out={}
 for(const key of ['t','artist','album','m'])if(line(s?.[key]))out[key]=line(s[key])
 if(typeof s?.about==='string')out.about=text(s.about,600)
 if(s?.secret)out.secret=true
 if(s?.custom)out.custom=true
 return out
}
/** Turns saved or imported data into a library the rest of the code can trust. */
export function clean(raw){
 const artists=new Map((Array.isArray(raw?.artists)?raw.artists:[AFTERIMAGE]).filter(a=>a&&typeof a==='object').map(cleanArtist).map(a=>[a.id,a]))
 // The bundled catalog always needs its artist.
 if(!artists.has(AFTERIMAGE.id))artists.set(AFTERIMAGE.id,{...AFTERIMAGE})
 const songs=Object.create(null)
 for(const [v,s] of Object.entries(raw?.songs||{}))if(s&&typeof s==='object')songs[v]=cleanSong(s)
 return {artists:[...artists.values()],songs}
}
export function readLibrary(){
 try{return clean(JSON.parse(localStorage.getItem(LIBRARY_KEY)||'{}'))}catch{return clean({})}
}
/** False when the browser refuses to store it. */
export function writeLibrary(lib){
 try{localStorage.setItem(LIBRARY_KEY,JSON.stringify(lib));return true}catch{return false}
}
export const artistOf=(lib,id)=>lib.artists.find(a=>a.id===id)||lib.artists.find(a=>a.id===AFTERIMAGE.id)

/** A song's details: what was saved, over what the bundled catalog says. */
export function describe(lib,track){
 const i=catalog.findIndex(x=>x.v===track.v),saved=lib.songs[track.v]||{}
 const artist=artistOf(lib,saved.artist||AFTERIMAGE.id).id
 return {
  t:saved.t||catalog[i]?.t||track.t||track.v,artist,
  album:saved.album||(i<0?'Loose tracks':i<11?'Listener Sampler':'Listener Sampler: bonus recordings'),
  about:saved.about||'',secret:Boolean(saved.secret),custom:Boolean(saved.custom)
 }
}
/** Every known song, with or without a recording on this device. */
export function songList(lib){
 const out=catalog.map(x=>({v:x.v,m:x.m,...describe(lib,x)}))
 for(const v of Object.keys(lib.songs))if(!catalog.some(x=>x.v===v)){
  out.push({v,m:lib.songs[v].m||'',...describe(lib,{v})})
 }
 return out
}

export const plain=s=>String(s??'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f"'“”‘’`]/g,'').replace(/&/g,' and ').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
/** Finds a song by title, and artist when one is named. Someone else's "Glutton" is not this one. */
export function findSong(list,lib,title,artist=''){
 const want=plain(title)
 if(!want)return -1
 const by=x=>!artist||plain(artistOf(lib,x.artist).name)===plain(artist)
 const exact=list.findIndex(x=>by(x)&&plain(x.t)===want)
 if(exact>=0)return exact
 const stem=s=>plain(String(s).replace(/\s*[([].*$/,''))
 return list.findIndex(x=>by(x)&&stem(x.t)&&stem(x.t)===stem(title))
}

/** Drawn cover for songs and artists without a picture. */
export function drawnCover(title){
 let h=7
 for(const c of String(title))h=(h*31+c.codePointAt(0))>>>0
 const letter=([...String(title).trim()][0]||'♫').toUpperCase().replace(/[&<>"']/g,'♫'),hue=h%360
 return 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="hsl('+hue+' 22% 17%)"/><circle cx="'+(60+(h>>>4)%90)+'" cy="'+(50+(h>>>9)%100)+'" r="86" fill="hsl('+(hue+30)%360+' 34% 27%)"/><text x="100" y="134" text-anchor="middle" font-family="Georgia,serif" font-size="100" fill="#ffbf90">'+letter+'</text></svg>').replace(/'/g,'%27')
}
