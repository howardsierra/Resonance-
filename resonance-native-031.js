// Resonance inside SillyTavern: launchers, the player bar, song cards in messages, and the story
// link. The player, catalog and story code load only when something needs them.
const V='?v=0.3.1';
const ctx=()=>globalThis.SillyTavern?.getContext?.();
const notify=(text,kind='info')=>globalThis.toastr?.[kind]?.(text,'Resonance');

// ───────────────────────────── loading ─────────────────────────────

let player=null, playerJob=null, storyJob=null;
/** Loads the player without opening it. Resolves once saved recordings are back. */
function getPlayer(){
    return playerJob ??= import('./player.js'+V).then(async ({createPlayer})=>{
        player=createPlayer(showBar,changed);
        await player.ready;
        changed();
        return player;
    }).catch(error=>{playerJob=null;player=null;throw error;});
}
const getStory=()=>storyJob ??= Promise.all([import('./story.js'+V),import('./library.js'+V)])
    .then(async ([story,library])=>{await story.connect();return {...story,...library};})
    .catch(error=>{storyJob=null;throw error;});

async function launch(title,artist){
    trigger.disabled=true;
    try {(await getPlayer()).open(title,artist);}
    catch(error) {
        console.error('Resonance',error);
        notify('Cannot open Resonance: '+error.message,'error');
    } finally {trigger.disabled=false;}
}

// ───────────────────────────── player bar ─────────────────────────────

// Sits in SillyTavern's own layout above the message box, so it never covers the chat.
const BAR_KEY='resonance-bar';
function barMode(){try{return localStorage.getItem(BAR_KEY)||'always';}catch{return 'always';}}
const bar=document.createElement('div');
bar.id='resonance-bar';
function control(label,text,run){
    const b=document.createElement('button');
    b.type='button';b.textContent=text;b.setAttribute('aria-label',label);b.title=label;b.onclick=run;
    return b;
}
const trigger=control('Open Resonance','♫ Resonance',()=>launch());
trigger.className='resonance-title';
const playButton=control('Play','▶',()=>player?.toggle());
const nextButton=control('Next song','❯❯',()=>player?.next());
bar.append(trigger,playButton,nextButton);

function showBar(mode){
    const now=player?.now(), live=Boolean(now?.song.src);
    if(typeof mode!=='string') mode=barMode();
    bar.hidden=mode==='never'||(mode==='playing'&&!now?.playing&&!started);
    if(now?.playing) started=true;
    trigger.textContent='♫ '+(live&&started?now.song.t:'Resonance');
    playButton.hidden=nextButton.hidden=!live;
    playButton.textContent=now?.playing?'Ⅱ':'▶';
    playButton.setAttribute('aria-label',now?.playing?'Pause':'Play');
}
let started=false;
function mountBar(){
    const form=document.getElementById('send_form');
    if(form&&bar.nextElementSibling!==form) form.before(bar);
    else if(!form&&!bar.isConnected) document.body.append(bar);
}
mountBar();
showBar();

// ───────────────────────────── wand and Extensions drawer ─────────────────────────────

function mountResonance() {
    const wand = document.getElementById('extensionsMenu');
    const settings = document.getElementById('extensions_settings');
    if (wand && !document.getElementById('resonance-wand')) {
        const entry = document.createElement('div');
        entry.id = 'resonance-wand';
        entry.className = 'list-group-item flex-container flexGap5';
        entry.innerHTML = '<div class="extensionsMenuExtensionButton fa-solid fa-music"></div><span>Resonance</span>';
        entry.tabIndex = 0;
        entry.setAttribute('role','button');
        entry.onclick = () => launch();
        entry.onkeydown = event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                entry.click();
            }
        };
        wand.append(entry);
    }
    if (settings && !document.getElementById('resonance-settings')) {
        const drawer = document.createElement('div');
        drawer.id = 'resonance-settings';
        drawer.className = 'inline-drawer';
        drawer.innerHTML = `
            <div class="inline-drawer-toggle inline-drawer-header">
                <b>Resonance · Native 0.3.1</b>
                <div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>
            </div>
            <div class="inline-drawer-content">
                <button type="button" class="menu_button menu_button_icon" style="width:fit-content">
                    <i class="fa-solid fa-music"></i><span>Open Resonance</span>
                </button>
                <label style="display:block;margin:8px 0">Player bar above the message box
                    <select class="text_pole">
                        <option value="always">Always</option>
                        <option value="playing">While music is playing</option>
                        <option value="never">Never</option>
                    </select>
                </label>
                <small>Use Studio to import your recordings, and Story to bring them into this chat. Minimize to keep listening.</small>
            </div>`;
        drawer.querySelector('button').onclick = () => launch();
        const choice = drawer.querySelector('select');
        choice.value = barMode();
        choice.onchange = () => { try { localStorage.setItem(BAR_KEY, choice.value); } catch { /* session only */ } showBar(choice.value); };
        settings.append(drawer);
    }
    return Boolean(wand && settings);
}

// The wand is rendered asynchronously during SillyTavern startup.
if (!mountResonance()) {
    const observer = new MutationObserver(() => {
        if (mountResonance()) observer.disconnect();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => observer.disconnect(), 60000);
}

// ───────────────────────────── story link ─────────────────────────────

const linked=()=>Boolean(ctx()?.chatMetadata?.resonance?.on);
let told=false;
async function syncStory(){
    // Nothing is loaded for chats that don't use it. Once used, switching off has to clear the text.
    if(!linked()&&!told) return;
    try {
        const s=await getStory();
        const lib=player?.lib??s.readLibrary();
        s.sync(lib,player?.songs??s.songList(lib),player?.now());
        told=linked();
    } catch(error) {console.error('Resonance story link',error);}
}
function changed(){showBar();refreshCards();syncStory();}

/** "Let the scene start and change the music": the last song a new reply plays, if it has a recording. */
async function followScene(id,type){
    const setting=ctx()?.chatMetadata?.resonance;
    if(!setting?.on||!setting.cards||!setting.follow||type==='first_message') return;
    const mes=ctx().chat?.[id];
    if(!mes||mes.is_user||!mes.mes?.includes('[Resonance')) return;
    const s=await getStory();
    const last=s.markers(s.spoken(mes.mes)).filter(c=>c.kind==='play').pop();
    if(last) (await getPlayer()).play(last.title,last.artist);
}

// ───────────────────────────── song cards ─────────────────────────────

// The marker stays as plain text in the saved message, so the narrator still reads it.
// Only its display is replaced, during streaming as well.
const BREAKS=new Set(['BR','P','DIV','LI','UL','OL','PRE','BLOCKQUOTE','TABLE','TR','TD','H1','H2','H3','H4','H5','H6','HR','DETAILS','SUMMARY','SECTION','ARTICLE']);
function readText(root){
    let text='';
    const spots=[];
    (function walk(node){
        for(const n of node.childNodes){
            if(n.nodeType===3){spots.push({n,at:text.length});text+=n.data;continue;}
            if(n.nodeType!==1||n.classList.contains('resonance-card')||n.tagName==='STYLE'||n.tagName==='TEXTAREA') continue;
            const block=BREAKS.has(n.tagName);
            if(block) text+='\n';
            walk(n);
            if(block) text+='\n';
        }
    })(root);
    return {text,spots};
}
function decorate(root,markers){
    const {text,spots}=readText(root);
    const spot=at=>{const s=spots.findLast(x=>x.at<=at);return [s.n,Math.min(at-s.at,s.n.data.length)];};
    for(const card of markers(text).reverse()){
        const range=document.createRange();
        range.setStart(...spot(card.at));
        const [endNode,endAt]=spot(card.at+card.length-1);
        range.setEnd(endNode,endAt+1);
        range.deleteContents();
        range.insertNode(drawCard(card));
    }
}
function el(tag,cls,text){
    const e=document.createElement(tag);
    if(cls) e.className=cls;
    if(text!==undefined) e.textContent=text;
    if(tag==='button') e.type='button';
    return e;
}
function action(label,run){
    const b=el('button','resonance-act',label);
    b.onclick=async()=>{
        b.disabled=true;
        try {const said=await run(await getPlayer());if(said) notify(said);}
        catch(error) {notify(error.message,'error');}
        finally {b.disabled=false;}
    };
    return b;
}
const linkOf=()=>ctx()?.chatMetadata?.resonance;
const isPersona=artist=>Boolean(linkOf()?.persona&&artist&&artist.trim().toLowerCase()===String(ctx()?.name1||'').trim().toLowerCase());
/** Who a saved song belongs to: its credit, else the persona if they are the only artist, else the first one chosen. */
const creditOf=card=>card.by||linkOf()?.artists?.[0]||(linkOf()?.persona?ctx()?.name1:undefined);
const NAMES={play:'Now playing',lyric:'Lyrics',set:'Set list',new:'New song'};
function songButton(title,artist){
    const b=el('button','resonance-song');
    b.dataset.title=title;b.dataset.artist=artist||'';
    b.append(el('span','resonance-icon','♫'),el('span','',title));
    b.onclick=async()=>{
        const p=await getPlayer();
        const now=p.now();
        if(b.classList.contains('is-on')&&now.song.src) p.toggle();
        else if(!p.play(title,artist)) p.has(title,artist)===null?notify('“'+title+'” '+(isPersona(artist)?'only exists in the story, so there is nothing to play.':'is not in your library.')):p.open(title,artist);
    };
    return b;
}
function drawCard(card){
    const box=el('div','resonance-card');
    box.dataset.kind=card.kind;
    box.append(el('div','resonance-kind',NAMES[card.kind]));
    if(card.kind==='play'){
        box.append(songButton(card.title,card.artist));
        if(card.artist) box.append(el('div','resonance-sub',card.artist));
    }
    if(card.kind==='lyric'){
        box.append(el('div','resonance-name',card.title),el('div','resonance-lines',card.lines.join('\n')));
        if(card.by) box.append(el('div','resonance-sub','by '+card.by));
        box.append(action('Keep lyrics',p=>p.keepLyric(card.title,card.lines,creditOf(card))));
    }
    if(card.kind==='set'){
        box.append(el('div','resonance-name',card.where));
        const list=el('ol');
        for(const title of card.songs){const li=el('li');li.append(songButton(title));list.append(li);}
        box.append(list,action('Play set',p=>{
            const n=p.playSet(card.songs);
            return n===card.songs.length?'':n+' of '+card.songs.length+' songs have a recording here.';
        }));
    }
    if(card.kind==='new'){
        box.append(el('div','resonance-name',card.title));
        if(card.about) box.append(el('div','resonance-sub',card.about));
        if(card.by) box.append(el('div','resonance-sub','by '+card.by));
        box.append(action('Add to library',p=>p.keepSong(card.title,card.about,creditOf(card))));
    }
    return box;
}
/** Shows which songs can be played here, and which one is playing. */
function refreshCards(){
    if(!player) return;
    const now=player.now();
    for(const b of document.querySelectorAll('#chat .resonance-song')){
        const {title,artist}=b.dataset;
        const ready=player.has(title,artist), on=player.is(title,artist);
        b.classList.toggle('is-on',on);
        b.classList.toggle('is-ready',Boolean(ready));
        const icon=ready?(on&&now.playing?'Ⅱ':'▶'):'♫';
        if(b.firstChild.textContent!==icon) b.firstChild.textContent=icon;
        b.title=ready?(on&&now.playing?'Pause':'Play'):ready===null?(isPersona(artist)?'Only exists in the story':'Not in your library'):'No recording on this device yet';
    }
}
let markersOf=null;
function scan(roots){
    const found=[...roots].filter(r=>r.textContent.includes('[Resonance'));
    if(!found.length) return;
    if(!markersOf){
        getStory().then(s=>{markersOf=s.markers;scan(document.querySelectorAll('#chat .mes_text'));}).catch(error=>console.error('Resonance cards',error));
        return;
    }
    for(const root of found) try {decorate(root,markersOf);} catch(error) {console.error('Resonance card',error);}
    if(!document.querySelector('#chat .resonance-song')) return;
    if(player) refreshCards(); else getPlayer().catch(error=>console.error('Resonance',error));
}
function watchChat(){
    const chat=document.getElementById('chat');
    if(!chat) return;
    // An observer runs before the browser paints, so the raw marker never flashes.
    new MutationObserver(records=>{
        const roots=new Set();
        for(const {target,addedNodes} of records){
            const at=target.nodeType===1?target:target.parentElement;
            if(at?.closest('.resonance-card')) continue; // our own updates must never re-trigger a scan
            const own=at?.closest('.mes_text');
            if(own) roots.add(own);
            else for(const n of addedNodes) if(n.nodeType===1) n.querySelectorAll('.mes_text').forEach(x=>roots.add(x));
        }
        scan(roots);
    }).observe(chat,{childList:true,subtree:true,characterData:true});
    scan(chat.querySelectorAll('.mes_text'));
}

// ───────────────────────────── slash commands ─────────────────────────────

function registerCommands(){
    const c=ctx();
    if(!c?.SlashCommandParser?.addCommandObject||!c.SlashCommand?.fromProps) return;
    const title=c.SlashCommandArgument.fromProps({description:'song title',typeList:[c.ARGUMENT_TYPE.STRING],isRequired:false});
    const add=(name,helpString,callback,args=[])=>c.SlashCommandParser.addCommandObject(c.SlashCommand.fromProps({name,helpString,callback,unnamedArgumentList:args,returns:'the song title'}));
    const current=p=>p.now().playing?p.now().song.t:'';
    add('resonance','Open Resonance.',async()=>{await launch();return '';});
    add('res-play','Play a song by title, or resume. <code>/res-play Glutton</code>',async(_,text)=>{
        const p=await getPlayer(), want=String(text??'').trim();
        if(!want){if(!p.now().playing) p.toggle();return p.now().song.t;}
        if(p.play(want)) return want;
        notify(p.has(want)===null?'“'+want+'” is not in your library.':'“'+want+'” has no recording on this device.','warning');
        return '';
    },[title]);
    add('res-pause','Pause the music.',async()=>{player?.pause();return '';});
    add('res-next','Skip to the next song.',async()=>{const p=await getPlayer();p.next();return p.now().song.t;});
    add('res-now','Return the title of the song that is playing, or nothing.',async()=>player?current(player):'');
}

// ───────────────────────────── start ─────────────────────────────

const events=ctx()?.eventSource, E=ctx()?.event_types??{};
if(events){
    if(E.APP_READY) events.on(E.APP_READY,()=>{mountBar();syncStory();});
    if(E.CHAT_CHANGED) events.on(E.CHAT_CHANGED,()=>{player?.redraw();syncStory();});
    if(E.MESSAGE_RECEIVED) events.on(E.MESSAGE_RECEIVED,(id,type)=>{followScene(id,type).catch(error=>console.error('Resonance',error));});
    // Awaited by SillyTavern right before it builds the prompt, so presets and songs are current.
    if(E.GENERATION_AFTER_COMMANDS) events.on(E.GENERATION_AFTER_COMMANDS,syncStory);
}
watchChat();
registerCommands();
syncStory();
