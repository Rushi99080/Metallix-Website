/* Metallix admin: Supabase connection used by the admin panel and the on-page editor.
   Needs supabase-js (loaded from jsdelivr) and cms-config.js. */
(function(){
'use strict';
const C = window.MX_CMS || {};
if(!C.url || !C.key || !window.supabase) return;
const startHash = location.hash;
const sb = window.supabase.createClient(C.url, C.key, {
  auth:{persistSession:true, autoRefreshToken:true, detectSessionInUrl:true, storageKey:'mx-admin-auth'}
});
const BUCKET = 'mx-media';

function friendly(err){
  const m = String((err && err.message) || err || '');
  if(/invalid login credentials/i.test(m)) return 'The email or password is wrong.';
  if(/email not confirmed/i.test(m)) return 'This email is not confirmed yet. Open the confirmation email from Supabase, or create the user again with "Auto Confirm User" ticked.';
  if(/failed to fetch|network/i.test(m)) return 'Could not reach Supabase. Check your internet connection.';
  if(/row-level security|permission denied|not authorized|unauthorized/i.test(m)) return 'This account is not allowed to change the website. Add its email to the mx_admins table in Supabase.';
  if(/payload too large|exceeded the maximum allowed size|entity too large/i.test(m)) return 'The file is larger than the upload limit (50 MB).';
  if(/rate limit/i.test(m)) return 'Too many tries. Wait a few minutes and try again.';
  if(/should be at least|weak password/i.test(m)) return 'Choose a longer password (at least 8 characters).';
  return m || 'Something went wrong.';
}
function chk(res){ if(res.error) throw new Error(friendly(res.error)); return res.data; }

let recovery = false;
sb.auth.onAuthStateChange(ev => { if(ev === 'PASSWORD_RECOVERY') recovery = true; });

window.MXDB = {
  kind:'live',
  friendly,
  get recovering(){ return recovery || /type=recovery/.test(startHash); },
  async session(){ const r = await sb.auth.getSession(); return r.data && r.data.session ? {email:r.data.session.user.email} : null; },
  async signIn(email, password){ const d = chk(await sb.auth.signInWithPassword({email, password})); return {email:d.user.email}; },
  async signOut(){ await sb.auth.signOut(); },
  async setPassword(password){ chk(await sb.auth.updateUser({password})); recovery = false; },
  async sendReset(email, redirectTo){ chk(await sb.auth.resetPasswordForEmail(email, {redirectTo})); },
  async isAdmin(){ return !!chk(await sb.rpc('mx_is_admin')); },

  async content(){ return chk(await sb.from('mx_content').select('key,value,updated_at,updated_by').order('updated_at', {ascending:false})); },
  async saveContent(rows, who){
    if(!rows.length) return;
    const now = new Date().toISOString();
    chk(await sb.from('mx_content').upsert(rows.map(r => ({key:r.key, value:r.value, updated_at:now, updated_by:who || null}))));
  },
  async removeContent(keys){ if(keys.length) chk(await sb.from('mx_content').delete().in('key', keys)); },

  async media(){ return chk(await sb.from('mx_media').select('*').order('sort', {ascending:true}).order('created_at', {ascending:false})); },
  async upload(path, blob, type){
    chk(await sb.storage.from(BUCKET).upload(path, blob, {contentType:type, cacheControl:'31536000', upsert:false}));
    return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  },
  async addMedia(row){ return chk(await sb.from('mx_media').insert(row).select().single()); },
  async updateMedia(id, patch){ chk(await sb.from('mx_media').update(patch).eq('id', id)); },
  async removeFiles(paths){ paths = paths.filter(Boolean); if(paths.length){ const r = await sb.storage.from(BUCKET).remove(paths); if(r.error) console.warn('[Metallix] File not removed:', r.error.message); } },
  async removeMedia(m){ chk(await sb.from('mx_media').delete().eq('id', m.id)); await this.removeFiles([m.path, m.poster_path]); }
};
})();
