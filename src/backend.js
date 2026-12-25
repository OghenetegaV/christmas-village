// Storage for personalised villages. Uses Supabase when configured, otherwise a local demo mode
// (saved in this browser only) so the whole flow can be tried before the Supabase account exists.
import { createClient } from '@supabase/supabase-js';

export const BACKEND = {
  url: 'https://msmauwxjzjqwgxztwvoo.supabase.co',       // Supabase → Project Settings → API → Project URL
  anonKey: 'sb_publishable_d9xJxWrGM3a7ptO9tXBoKQ_XCmPTXKK',   // Supabase → Project Settings → API → anon public key
};

const sb = BACKEND.url && BACKEND.anonKey ? createClient(BACKEND.url, BACKEND.anonKey) : null;
export const isDemo = !sb;
const DEMO = 'hollybrook-demo-villages';
const demoAll = () => JSON.parse(localStorage.getItem(DEMO) || '{}');
const demoSave = all => localStorage.setItem(DEMO, JSON.stringify(all));
const rand = () => Math.random().toString(36).slice(2, 6);
export const slugify = s => (s || 'village').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'village';

export async function registerLead({ email, name, consent, source }) {
  if (!sb) return 'demo-' + rand();
  const { data, error } = await sb.rpc('register_lead', { p_email: email, p_name: name, p_consent: consent, p_source: source });
  if (error) throw new Error(error.message);
  return data;
}

/** Upload one compressed JPEG blob; returns its public URL. */
export async function uploadPhoto(blob, folder) {
  if (!sb) return await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); });
  const path = `v/${folder}/${Date.now()}-${rand()}.jpg`;
  const { error } = await sb.storage.from('village-photos').upload(path, blob, { contentType: 'image/jpeg', upsert: false });
  if (error) throw new Error(error.message);
  return sb.storage.from('village-photos').getPublicUrl(path).data.publicUrl;
}

/** Upload a voice note (recorded or chosen file); returns its public URL. */
export async function uploadVoice(blob, folder) {
  if (!sb) return await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); });
  const type = (blob.type || 'audio/webm').split(';')[0];
  const ext = { 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/mpeg': 'mp3', 'audio/aac': 'aac', 'audio/wav': 'wav' }[type] || 'webm';
  const path = `v/${folder}/voice-${Date.now()}-${rand()}.${ext}`;
  const { error } = await sb.storage.from('village-photos').upload(path, blob, { contentType: type, upsert: false });
  if (error) throw new Error(error.message);
  return sb.storage.from('village-photos').getPublicUrl(path).data.publicUrl;
}

export async function createVillage(leadId, slugBase, data) {
  if (!sb) {
    const all = demoAll(), slug = `${slugify(slugBase)}-${rand()}`, edit_token = crypto.randomUUID();
    all[slug] = { data, edit_token }; demoSave(all); return { slug, edit_token };
  }
  const { data: rows, error } = await sb.rpc('create_village', { p_lead: leadId, p_slug_base: slugify(slugBase), p_data: data });
  if (error) throw new Error(error.message);
  return rows[0];
}

export async function updateVillage(slug, token, data) {
  if (!sb) { const all = demoAll(); if (all[slug]?.edit_token !== token) return false; all[slug].data = data; demoSave(all); return true; }
  const { data: ok, error } = await sb.rpc('update_village', { p_slug: slug, p_token: token, p_data: data });
  if (error) throw new Error(error.message);
  return ok;
}

export async function getVillage(slug) {
  if (!sb) return demoAll()[slug]?.data || null;
  const { data, error } = await sb.rpc('get_village', { p_slug: slug });
  if (error) throw new Error(error.message);
  return data;
}
