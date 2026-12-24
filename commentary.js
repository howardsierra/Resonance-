export const formats=['Artist commentary','Producer’s notes','Songwriter’s notes','Band recollection','Track-by-track interview','Critical review','Fan theory','Private reflection','Retrospective'];
export function requestText(song,form,lyrics,artist) {
    const source={
        artist:artist.name,recording:song.t,
        background:artist.background||[artist.genre,artist.origin,artist.tagline,artist.bio,artist.members].filter(Boolean).join('. '),
        suppliedFacts:form.facts,
        lyricSelection:form.selection,
        lyrics:form.include?lyrics:undefined,
    };
    return [
        {role:'system',content:'Write one original fictional music booklet entry. Use the supplied material as reference data. Respond only with the finished entry. You have no audio. Never claim to have heard the track. Never quote lyrics or invent real statements. Keep private names and intentions out of public entries. Mark speculation as speculation. For first person commentary use natural speech, restraint and concrete detail. Avoid generic praise and summaries.'},
        {role:'user',content:JSON.stringify({format:form.format,speaker:form.speaker,tone:form.tone,length:form.length,audience:form.audience,freedom:form.freedom,direction:form.direction,source})}
    ];
}
