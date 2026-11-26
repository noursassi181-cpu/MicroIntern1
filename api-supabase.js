/* api-supabase.js — accès Supabase (auth, offres, candidatures, profils, entretiens, admin).
   Toute la sécurité repose sur les politiques RLS définies dans sql/. Le navigateur n'envoie jamais
   de rôle admin : il est lu dans la table user_roles (lecture seule pour l'utilisateur). */
window.MI = window.MI || {};
MI.sbApi = (function () {
  var sb = function () { return window.MI_SB; };
  function ok(res) { if (res.error) throw res.error; return res.data; }
  var cache = { user: null };

  async function loadUser() {
    var s = await sb().auth.getSession();
    var au = s.data && s.data.session && s.data.session.user;
    if (!au) return null;
    var p = ok(await sb().from('profiles').select('first_name,last_name,account_type').eq('id', au.id).maybeSingle()) || {};
    var r = ok(await sb().from('user_roles').select('role').eq('user_id', au.id));
    return {
      id: au.id, email: au.email,
      first: p.first_name || (au.user_metadata && au.user_metadata.first_name) || '',
      last: p.last_name || (au.user_metadata && au.user_metadata.last_name) || '',
      type: p.account_type || 'student',
      isAdmin: (r || []).some(function (x) { return x.role === 'admin'; })
    };
  }
  async function uid() { var u = cache.user || await loadUser(); if (!u) throw new Error('Veuillez vous connecter.'); return u.id; }

  return {
    mode: 'supabase',
    async getUser() { cache.user = await loadUser(); return cache.user; },
    async signUp(o) {
      var redirect = location.origin + location.pathname.replace(/[^/]*$/, '') + 'login.html';
      var res = await sb().auth.signUp({
        email: o.email.trim(), password: o.password,
        options: { emailRedirectTo: redirect, data: { first_name: o.first, last_name: o.last, account_type: o.type === 'company' ? 'company' : 'student', company_name: o.companyName || '' } }
      });
      if (res.error) throw res.error;
      // Si la confirmation d'e-mail est active, aucune session n'est ouverte.
      return { needsConfirmation: !res.data.session };
    },
    async signIn(email, pw) {
      var res = await sb().auth.signInWithPassword({ email: email.trim(), password: pw });
      if (res.error) throw res.error;
      cache.user = await loadUser(); return cache.user;
    },
    async startLoginCode(email, pw) {
      var r = await sb().auth.signInWithPassword({ email: email.trim(), password: pw }); if (r.error) throw r.error;
      await sb().auth.signOut(); cache.user = null;
      var o = await sb().auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: false } }); if (o.error) throw o.error;
      return {};
    },
    async confirmLoginCode(email, code) {
      var r = await sb().auth.verifyOtp({ email: email.trim(), token: String(code).trim(), type: 'email' }); if (r.error) throw r.error;
      cache.user = await loadUser(); return cache.user;
    },
    async signOut() { cache.user = null; await sb().auth.signOut(); },
    async getProfile() { var id = await uid(); return ok(await sb().from('profiles').select('*').eq('id', id).maybeSingle()) || {}; },
    async saveProfile(p) {
      var id = await uid(); var allowed = ['first_name', 'last_name', 'headline', 'level', 'study_status', 'field', 'school', 'city', 'phone', 'bio', 'skills', 'languages', 'education', 'experiences', 'links', 'company_name', 'website', 'sector'];
      var row = {}; allowed.forEach(function (k) { if (p[k] !== undefined) row[k] = p[k]; });
      ok(await sb().from('profiles').update(row).eq('id', id));
    },

    async listJobs(f) {
      f = f || {}; var q = sb().from('jobs').select('*').eq('status', 'open').order('created_at', { ascending: false }).limit(200);
      if (f.type) q = q.eq('type', f.type);
      if (f.category) q = q.eq('category', f.category);
      if (f.level) q = q.eq('level', f.level);
      if (f.remote) q = q.eq('remote', true);
      if (f.q) { var t = f.q.replace(/[%,()]/g, ' ').trim(); if (t) q = q.or('title.ilike.%' + t + '%,description.ilike.%' + t + '%,company_name.ilike.%' + t + '%'); }
      return ok(await q);
    },
    async getJob(id) { return ok(await sb().from('jobs').select('*').eq('id', id).maybeSingle()); },
    async createJob(j) {
      var u = cache.user || await loadUser(); if (!u) throw new Error('Veuillez vous connecter.');
      var p = await this.getProfile();
      var row = { title: j.title, type: j.type, category: j.category, level: j.level, description: j.description, brief: j.brief, budget: j.budget, duration: j.duration, location: j.location, remote: j.remote, skills: j.skills, company_id: u.id, company_name: p.company_name || u.first, status: 'pending' };
      return ok(await sb().from('jobs').insert(row).select().single());
    },
    async myJobs() { var id = await uid(); return ok(await sb().from('jobs').select('*').eq('company_id', id).order('created_at', { ascending: false })); },
    async setJobStatus(id, status) { ok(await sb().from('jobs').update({ status: status }).eq('id', id)); },
    async deleteJob(id) { ok(await sb().from('jobs').delete().eq('id', id)); },
    async adminJobs() { return ok(await sb().from('jobs').select('*').order('created_at', { ascending: false }).limit(300)); },

    async apply(jobId, message) { var id = await uid(); ok(await sb().from('applications').insert({ job_id: jobId, student_id: id, message: message || '' })); },
    async myApps() { var id = await uid(); var r = ok(await sb().from('applications').select('*, job:jobs(*)').eq('student_id', id).order('created_at', { ascending: false })); return r; },
    async companyApps() {
      var id = await uid();
      var r = ok(await sb().from('applications').select('*, job:jobs!inner(*), student:profiles(*)').eq('job.company_id', id).order('created_at', { ascending: false }));
      return r;
    },
    async setAppStatus(id, status) { ok(await sb().from('applications').update({ status: status }).eq('id', id)); },
    async saveInterview(s) { var id = await uid(); ok(await sb().from('interview_sessions').insert({ user_id: id, field: s.field, level: s.level, score: s.score, metrics: s.metrics, transcript: s.transcript })); },
    async myInterviews() { var id = await uid(); return ok(await sb().from('interview_sessions').select('*').eq('user_id', id).order('created_at', { ascending: false }).limit(50)); },
    async adminStats() {
      var c = async function (t, f) { var q = sb().from(t).select('*', { count: 'exact', head: true }); if (f) q = f(q); var r = await q; if (r.error) throw r.error; return r.count || 0; };
      return {
        students: await c('profiles', function (q) { return q.eq('account_type', 'student'); }),
        companies: await c('profiles', function (q) { return q.eq('account_type', 'company'); }),
        jobs: await c('jobs'), pending: await c('jobs', function (q) { return q.eq('status', 'pending'); }),
        apps: await c('applications'), interviews: await c('interview_sessions')
      };
    },
    async adminUsers() { return ok(await sb().from('profiles').select('id,email,first_name,last_name,account_type,company_name,created_at').order('created_at', { ascending: false }).limit(300)); },
    async openCounts() { var r = ok(await sb().from('jobs').select('category').eq('status', 'open').limit(1000)); var c = {}; r.forEach(function (j) { c[j.category] = (c[j.category] || 0) + 1; }); return c; }
  };
})();
