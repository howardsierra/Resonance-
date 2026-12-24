const root=document.createElement('div');
root.style='position:fixed;right:12px;bottom:85px;z-index:5000';
const trigger=document.createElement('button');
trigger.textContent='♫ Resonance';
trigger.style='background:#201b19;color:#ffbf90;border:1px solid #75543c;border-radius:20px;padding:9px;cursor:pointer';


let player;
trigger.type='button';
trigger.onclick=()=>launch();
async function launch(title){
    trigger.disabled=true;
    try {
        player ??= (await import('./player.js?v=0.2.2')).createPlayer(() => {trigger.hidden=false;});
        player.open(title);
        trigger.hidden=true;
    } catch(error) {
        console.error('Resonance',error);
        globalThis.toastr?.error('Cannot open Resonance: '+error.message);
    } finally {trigger.disabled=false}
};
root.append(trigger);
document.body.append(root);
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
        entry.onclick = () => trigger.click();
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
                <b>Resonance · Native 0.2.2</b>
                <div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>
            </div>
            <div class="inline-drawer-content">
                <button type="button" class="menu_button menu_button_icon" style="width:fit-content">
                    <i class="fa-solid fa-music"></i><span>Open Resonance</span>
                </button>
                <small>Use Studio to import your recordings. Minimize to keep listening.</small>
            </div>`;
        drawer.querySelector('button').onclick = () => trigger.click();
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

// Keep the text marker intact for the narrator. Buttons are local UI only.
function decorateMessages(){
    for (const message of document.querySelectorAll('#chat .mes_text')) {
        const titles = [...message.textContent.matchAll(/\[Resonance:\s*Afterimage\s*—\s*([^\]\n]{1,200})\]/gi)].map(m=>m[1].trim());
        const existing = [...message.querySelectorAll('.resonance-open-track')];
        if (existing.length===titles.length && existing.every((b,n)=>b.dataset.track===titles[n])) continue;
        existing.forEach(b=>b.remove());
        for(const title of titles){
            const button=document.createElement('button');
            button.type='button';
            button.dataset.track=title;
            button.textContent='♫  '+title;
            button.className='menu_button resonance-open-track';
            button.style.cssText='width:fit-content;max-width:100%;margin:8px 0;padding:10px 16px;border-radius:22px;white-space:normal;background:#201914;color:#ffbf90';
            button.onclick=()=>launch(title);
            message.append(button);
        }
    }
}
const ctx=globalThis.SillyTavern?.getContext();
for (const name of ['APP_READY','CHAT_CHANGED','USER_MESSAGE_RENDERED','CHARACTER_MESSAGE_RENDERED','MESSAGE_SWIPED','MESSAGE_UPDATED']){
    const event=ctx?.event_types?.[name];
    if(event) ctx.eventSource.on(event,()=>requestAnimationFrame(decorateMessages));
}
decorateMessages();
