// The sidecar: the model that writes for Resonance outside the chat. It can be the chat's own
// connection, any Connection Manager profile, or a separate OpenAI-compatible endpoint.
// Choices, the endpoint's key included, stay in this browser and are left out of backups.
const KEY='resonance-sidecar'
const DEFAULTS={mode:'chat',profile:'',url:'',key:'',model:''}
const ctx=()=>globalThis.SillyTavern?.getContext?.()
let session=null

export const profiles=()=>ctx()?.extensionSettings?.connectionManager?.profiles||[]
export function sidecar(){
 if(session)return session
 try{return {...DEFAULTS,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{return {...DEFAULTS}}
}
/** False when the browser would not store it; it still applies until the page reloads. */
export function setSidecar(patch){
 const next={...sidecar(),...patch}
 try{localStorage.setItem(KEY,JSON.stringify(next));session=null;return true}catch{session=next;return false}
}
export function label(s=sidecar()){
 if(s.mode==='profile')return profiles().find(p=>p.id===s.profile)?.name||'a missing profile'
 if(s.mode==='custom')return s.model||'your endpoint'
 return 'the chat’s model'
}
/** Accepts a base address or a full /chat/completions address. */
export function endpoint(url){
 const text=String(url||'').trim().replace(/\/+$/,'').replace(/\/(chat\/completions|models)$/i,'')
 try{if(/^https?:$/.test(new URL(text).protocol))return text}catch{}
 throw Error('Enter the endpoint address, such as https://api.example.com/v1')
}
/**
 * Goes through SillyTavern's server, so the browser's cross-site rules don't apply. Sent as the OpenAI
 * source with its own address: the "custom" source would attach the user's saved Custom key to any address.
 */
const direct=s=>({chat_completion_source:'openai',reverse_proxy:endpoint(s.url),proxy_password:s.key||'none'})
async function post(path,body,signal){
 const res=await fetch('/api/backends/chat-completions/'+path,{method:'POST',headers:ctx().getRequestHeaders(),body:JSON.stringify(body),signal})
 const data=await res.json().catch(()=>null)
 if(!res.ok||!data||data.error)throw Error(data?.error?.message||'The endpoint did not answer. Check its address, key and model.')
 return data
}
export async function models(s=sidecar()){
 const data=await post('status',direct(s),AbortSignal.timeout(20000))
 return (Array.isArray(data.data)?data.data:Array.isArray(data)?data:[]).map(x=>String(x?.id||'')).filter(Boolean).sort()
}

/** Sends one request and returns the reply as text. `use` overrides the saved choice. */
export async function ask(messages,maxTokens=900,use){
 const c=ctx(),s={...sidecar(),...use}
 if(!c)throw Error('Open Resonance inside SillyTavern to generate.')
 let response
 if(s.mode==='profile'){
  if(!profiles().some(p=>p.id===s.profile)||!c.ConnectionManagerRequestService)throw Error('That connection profile is gone. Choose another sidecar.')
  response=await c.ConnectionManagerRequestService.sendRequest(s.profile,messages,maxTokens,{stream:false,extractData:true,includePreset:false,includeInstruct:false})
 }else if(s.mode==='custom'){
  if(!s.model.trim())throw Error('Enter a model name for your endpoint.')
  const data=await post('generate',{...direct(s),model:s.model.trim(),messages,max_tokens:maxTokens,stream:false},AbortSignal.timeout(180000))
  response=data.choices?.[0]?.message?.content
  if(Array.isArray(response))response=response.map(x=>x?.text||'').join('')
 }else{
  if(typeof c.generateRaw!=='function')throw Error('This SillyTavern version needs a connection profile here.')
  response=await c.generateRaw({systemPrompt:messages.filter(m=>m.role==='system').map(m=>m.content).join('\n\n'),prompt:messages.filter(m=>m.role!=='system').map(m=>m.content).join('\n\n'),responseLength:maxTokens})
 }
 const text=String((typeof response==='string'?response:response?.content)||'').replace(/<think>[\s\S]*?<\/think>/g,'').trim()
 if(!text)throw Error('Empty reply from '+label(s)+'. A thinking model may have run out of room.')
 return text
}
/** The JSON object in a reply, with or without fences and chatter around it. */
export function readJson(text){
 const from=text.indexOf('{'),to=text.lastIndexOf('}')
 try{const value=JSON.parse(text.slice(from,to+1));if(value&&typeof value==='object')return value}catch{}
 throw Error('The reply was cut off or not in the right format. Try again, or use another model.')
}
