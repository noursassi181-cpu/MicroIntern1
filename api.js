/* api.js — choisit Supabase si configuré, sinon le mode démo. */
window.MI = window.MI || {};
(function (MI) {
  MI.api = window.MI_SB ? MI.sbApi : MI.demoApi;
  MI.mode = MI.api.mode;
})(window.MI);
