const root=document.createElement('div');
root.style='position:fixed;right:12px;bottom:85px;z-index:5000';
const trigger=document.createElement('button');
trigger.textContent='♫ Resonance';
trigger.style='background:#201b19;color:#ffbf90;border:1px solid #75543c;border-radius:20px;padding:9px;cursor:pointer';
const panel=document.createElement('div');
panel.style='position:fixed;inset:0;background:#101111;z-index:5001';
panel.hidden=true;
const frame=document.createElement('iframe');
frame.title='Resonance';
frame.style='width:100%;height:calc(100% - 38px);border:0;display:block';
const close=document.createElement('button');
close.textContent='↓ Minimize Resonance';
close.style='background:#201b19;color:white;border:none;width:100%;height:38px;cursor:pointer';
close.onclick=()=>{panel.hidden=true;trigger.hidden=false};
trigger.onclick=()=>{if(!frame.src)frame.src=new URL('index.html',import.meta.url).href;trigger.hidden=true;panel.hidden=false};
panel.append(close,frame);root.append(trigger,panel);document.body.append(root);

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
