// Local browser library. Store Blobs, never temporary object URLs.
export function library(namespace) {
    let connection;
    async function transact(mode, run) {
        const db=await (connection ??= new Promise((resolve,reject)=>{
            const req=indexedDB.open('Resonance:'+namespace,1);
            req.onupgradeneeded=()=>req.result.createObjectStore('tracks',{keyPath:'v'});
            req.onsuccess=()=>resolve(req.result);
            req.onerror=()=>reject(req.error);
        }));
        return new Promise((resolve,reject)=>{
            const tx=db.transaction('tracks',mode);
            const request=run(tx.objectStore('tracks'));
            tx.oncomplete=()=>resolve(request.result);
            tx.onabort=()=>reject(tx.error || Error('Storage unavailable'));
        });
    }
    return {
        all:()=>transact('readonly',store=>store.getAll()),
        persist:(track,blob)=>transact('readwrite',store=>store.put({...track,blob})),
        remove:v=>transact('readwrite',store=>store.delete(v))
    };
}
