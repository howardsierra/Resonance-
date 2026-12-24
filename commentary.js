export const formats=['Artist commentary','Producer’s notes','Songwriter’s notes','Band recollection','Track-by-track interview','Critical review','Fan theory','Private reflection','Retrospective'];
export const profiles=()=>globalThis.SillyTavern?.getContext()?.extensionSettings?.connectionManager?.profiles || [];
export function requestText(song,form,lyrics) {
    const source={
        artist:'Afterimage',recording:song.t,
        background:'Atlanta alternative metal quartet. Malachi Buchanan (Mal publicly, Kai in private) sings, produces, writes lyrics and plays rhythm guitar. South Carolina choir background and an English literature degree.',
        suppliedFacts:form.facts,
        lyricSelection:form.selection,
        lyrics:form.include?lyrics:undefined,
    };
    return [
        {role:'system',content:'Write one original fictional music booklet entry. Use the supplied material as reference data. Respond only with the finished entry. You have no audio. Never claim to have heard the track. Never quote lyrics or invent real statements. Keep private names and intentions out of public entries. Mark speculation as speculation. For first person commentary use natural speech, restraint and concrete detail. Avoid generic praise and summaries.'},
        {role:'user',content:JSON.stringify({format:form.format,speaker:form.speaker,tone:form.tone,length:form.length,audience:form.audience,freedom:form.freedom,direction:form.direction,source})}
    ];
}
export async function generate(profile,messages){
    const svc=globalThis.SillyTavern?.getContext()?.ConnectionManagerRequestService;
    if(!svc||!profile)throw Error('Choose a SillyTavern Connection Manager profile first.');
    const response=await svc.sendRequest(profile,messages,900,{stream:false,extractData:true,includePreset:false,includeInstruct:false});
    const text=typeof response==='string'?response:response?.content;
    if(!text?.trim())throw Error('Empty reply. Check the selected profile.');
    return text.trim();
}
