/* Speicher der Coach-Funktionen in Netlify Blobs, Frankfurt (eu-central-1), starke Konsistenz:
   „coach-push“ für die Push-Einträge (push.mjs, push-plan.mjs), „coach-budget“ für einen einzigen Zähler
   „Tokens diesen Monat“ ohne Personenbezug (coach.mjs). Die Testseite nimmt einen Speicher im Arbeitsspeicher. */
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

export function kiSpeicher(){
  const s = getStore({name:'coach-budget', region:'eu-central-1', consistency:'strong'});
  return {get:k => s.get(k, {type:'json'}), set:(k, v) => s.setJSON(k, v)};
}
