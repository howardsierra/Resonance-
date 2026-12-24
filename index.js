const root=document.createElement('div');
root.style='position:fixed;right:12px;bottom:85px;z-index:5000';
const trigger=document.createElement('button');
trigger.textContent='♫ Resonance';
trigger.style='background:#201b19;color:#ffbf90;border:1px solid #75543c;border-radius:20px;padding:9px;cursor:pointer';

// Keep the player outside the floating launcher's stacking context. Native
// modal dialogs occupy the browser top layer above themed ST drawers.
const panel = document.createElement('dialog');
panel.id = 'resonance-player';
panel.setAttribute('aria-label', 'Resonance player');
panel.style.cssText = `
    position:fixed!important;inset:0!important;margin:0!important;
    padding:0!important;border:none!important;border-radius:0!important;
    width:100%!important;height:100vh!important;height:100dvh!important;
    max-width:none!important;max-height:none!important;
    background:#101111!important;overflow:hidden!important;
    z-index:2147483647!important;box-sizing:border-box!important;
    visibility:visible!important;opacity:1!important;transform:none!important;
`;
panel.style.setProperty('display','none','important');
const frame = document.createElement('iframe');
frame.title = 'Resonance';
frame.style.cssText = `
    display:block!important;position:static!important;min-height:0!important;
    flex:1 1 0%!important;width:100%!important;max-width:none!important;
    border:0!important;background:#101111!important;visibility:visible!important;
`;
const minimize = document.createElement('button');
minimize.type='button';
minimize.textContent='↓ Minimize Resonance';
minimize.style.cssText='background:#201b19;color:white;border:none;width:100%;min-height:44px;flex:none;cursor:pointer;padding-top:env(safe-area-inset-top)';
const notice=document.createElement('div');
notice.style.cssText='padding:16px;color:white;background:#201b19;text-align:center';
const retry=document.createElement('button');
retry.textContent='Retry';
retry.type='button';
retry.style.cssText='margin-left:12px;color:#ffbf90;background:transparent;cursor:pointer';
let timer;
function fail(){
    clearTimeout(timer);
    notice.textContent='Resonance could not display the player. ';
    notice.append(retry);
    notice.hidden=false;
}
function loadPlayer(){
    clearTimeout(timer);
    notice.textContent='Loading Resonance…';
    notice.hidden=false;
    timer=setTimeout(fail,15000);
    frame.src=new URL('./index.html',import.meta.url).href;
}
frame.addEventListener('load',()=>{
    if(!frame.hasAttribute('src')) return;
    try {
        if(frame.contentWindow.location.href==='about:blank') return;
        if(!frame.contentDocument?.querySelector('main section, main h1, main .split, main #lines')) return fail();
        clearTimeout(timer);
        notice.hidden=true;
    } catch { fail(); }
});
frame.addEventListener('error',fail);
retry.onclick=loadPlayer;
function hidePanel(){
    panel.style.setProperty('display','none','important');
    trigger.hidden=false;
}
panel.addEventListener('close',()=>{if(!panel.open) hidePanel()});
minimize.onclick=()=>{
    if(panel.open) panel.close();
    hidePanel();
};
trigger.onclick=()=>{
    if(!panel.open && typeof panel.showModal==='function') panel.showModal();
    panel.style.setProperty('display','flex','important');
    panel.style.setProperty('flex-direction','column','important');
    trigger.hidden=true;
    if(!frame.hasAttribute('src')) loadPlayer();
};
panel.append(minimize,notice,frame);
root.append(trigger);
document.body.append(root,panel);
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
                <b>Resonance</b>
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
