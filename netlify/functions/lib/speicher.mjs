/* Speicher der Push-Einträge: Netlify Blobs, Store „coach-push“ in Frankfurt (eu-central-1), starke Konsistenz.
   Nur von push.mjs und push-plan.mjs genutzt (nicht von der Testseite, die nimmt einen Speicher im Arbeitsspeicher). */
import {getStore} from '@netlify/blobs';

export function puSpeicher(){
  const s = getStore({name:'coach-push', region:'eu-central-1', consistency:'strong'});
  return {
    get:k => s.get(k, {type:'json'}),
    set:(k, v) => s.setJSON(k, v),
    del:k => s.delete(k),
    keys:async () => { const out = []; for await (const page of s.list({paginate:true})) for (const b of page.blobs) out.push(b.key); return out; }
  };
}
