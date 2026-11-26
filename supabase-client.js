/* ------------------------------------------------------------------
   supabase-client.js — UNE seule initialisation du client Supabase.
   1. Créez un projet sur https://supabase.com
   2. Settings > API : copiez "Project URL" et la clé "Publishable" (anon).
   3. Remplacez les deux valeurs ci-dessous.
   NE METTEZ JAMAIS la clé secret / service_role dans ce fichier.
   Tant que les valeurs contiennent "VOTRE-", le site fonctionne en MODE DÉMO
   (données stockées dans le navigateur) pour pouvoir tester sans serveur.
------------------------------------------------------------------- */
window.MI = window.MI || {};
(function () {
  var SUPABASE_URL = 'https://VOTRE-PROJET.supabase.co';
  var SUPABASE_PUBLISHABLE_KEY = 'VOTRE-CLE-PUBLISHABLE';

  var configured = SUPABASE_URL.indexOf('VOTRE-') === -1 && SUPABASE_PUBLISHABLE_KEY.indexOf('VOTRE-') === -1;
  if (configured && window.supabase && window.supabase.createClient) {
    window.MI_SB = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
  } else {
    window.MI_SB = null;
  }
})();
