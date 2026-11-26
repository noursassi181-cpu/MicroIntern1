/* api-demo.js — MODE DÉMO : même interface que api-supabase.js, données dans localStorage.
   Utilisé seulement tant que Supabase n'est pas configuré. Aucune donnée n'est envoyée à un serveur. */
window.MI = window.MI || {};
MI.demoApi = (function () {
  var KEY = 'mi_demo_db_v2';
  var uid = function () { return 'id' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); };
  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return String(h); }
  var daysAgo = function (n) { return new Date(Date.now() - n * 864e5).toISOString(); };

  function seed() {
    var jobs = [
      ['Atlas Digital', 'Gestion des réseaux sociaux pour une marque de cosmétiques', 'mission', 'marketing', 'Licence', 'Calendrier éditorial, création de 12 publications, reporting hebdomadaire.', 350, '4 semaines', 'Tunis', true, ['Community management', 'Canva', 'Rédaction'], 2],
      ['Nova Conseil', 'Stage PFE : tableau de bord de pilotage commercial', 'pfe', 'data', 'Cycle ingénieur', 'Concevoir un tableau de bord (ETL, modélisation, visualisation) pour l’équipe commerciale.', 800, '6 mois', 'Sfax', false, ['SQL', 'Power BI', 'Python'], 3],
      ['Carthage Tech', 'Développement d’un site vitrine responsive', 'mission', 'dev', 'Licence', 'Intégration HTML/CSS/JS à partir de maquettes fournies, formulaire de contact.', 600, '3 semaines', 'Télétravail', true, ['HTML', 'CSS', 'JavaScript'], 1],
      ['Carthage Tech', 'Stage PFE : application web de gestion de stock', 'pfe', 'dev', 'Cycle ingénieur', 'Analyse, conception UML et développement d’une application web avec API REST.', 900, '6 mois', 'Tunis', false, ['React', 'Node.js', 'PostgreSQL'], 4],
      ['Medina Studio', 'Refonte de la charte graphique d’un restaurant', 'mission', 'design', 'Licence', 'Logo, palette, menus et supports imprimables.', 450, '3 semaines', 'Télétravail', true, ['Illustrator', 'Photoshop'], 5],
      ['Medina Studio', 'Maquettes UI/UX d’une application mobile', 'mission', 'webdesign', 'Master', 'Parcours utilisateur, wireframes et prototype Figma de 12 écrans.', 700, '4 semaines', 'Télétravail', true, ['Figma', 'UX research'], 6],
      ['Sahel Finance', 'Stage d’été en comptabilité et contrôle de gestion', 'stage', 'finance', 'Licence', 'Saisie, rapprochements bancaires, préparation de la clôture mensuelle.', 500, '2 mois', 'Sousse', false, ['Excel', 'Comptabilité'], 7],
      ['Sahel Finance', 'Analyse financière d’un portefeuille de PME', 'mission', 'finance', 'Master', 'Ratios, scoring simple et note de synthèse de 10 pages.', 650, '3 semaines', 'Télétravail', true, ['Excel', 'Analyse financière'], 8],
      ['Lingua Plus', 'Traduction français ↔ anglais de fiches produits', 'mission', 'translation', 'Licence', '120 fiches produits e-commerce, relecture incluse.', 300, '2 semaines', 'Télétravail', true, ['Anglais', 'Français', 'SEO'], 9],
      ['Lingua Plus', 'Traduction arabe ↔ français d’un rapport annuel', 'mission', 'translation', 'Master', 'Document de 40 pages, terminologie financière.', 520, '3 semaines', 'Télétravail', true, ['Arabe', 'Français'], 10],
      ['Orbit Support', 'Conseiller service client (chat et e-mail) à temps partiel', 'emploi', 'support', 'Licence', 'Réponse aux clients, qualification des demandes, suivi des tickets.', 700, 'Temps partiel', 'Tunis', false, ['Communication', 'Français', 'Anglais'], 11],
      ['Orbit Support', 'Création d’une base de connaissances client', 'mission', 'support', 'Licence', 'Rédiger 30 articles d’aide et une FAQ structurée.', 380, '3 semaines', 'Télétravail', true, ['Rédaction', 'Support'], 12],
      ['DataNord', 'Nettoyage et analyse d’une base de données clients', 'mission', 'data', 'Master', 'Dédoublonnage, statistiques descriptives, rapport de recommandations.', 560, '2 semaines', 'Télétravail', true, ['Python', 'Pandas', 'Excel'], 13],
      ['Atlas Digital', 'Stage PFE : stratégie SEO et acquisition pour un site e-commerce', 'pfe', 'marketing', 'Master', 'Audit SEO, plan d’actions, suivi des indicateurs sur 4 mois.', 600, '5 mois', 'Tunis', true, ['SEO', 'Google Analytics'], 14]
    ].map(function (a, i) {
      return {
        id: 'job-seed-' + i, company_id: a[0] === 'Atlas Digital' ? 'u-company' : null, company_name: a[0], title: a[1], type: a[2], category: a[3], level: a[4],
        description: a[5], brief: { objectifs: 'Livrer un résultat conforme aux attentes décrites ci-dessus.', livrables: 'Livrables fournis au format numérique, avec point d’étape hebdomadaire.', contraintes: 'Respect des délais, confidentialité des informations de l’entreprise.' },
        budget: a[6], duration: a[7], location: a[8], remote: a[9], skills: a[10], status: 'open', created_at: daysAgo(a[11])
      };
    });
    jobs.push({ id: 'job-seed-pending', company_id: 'u-company', company_name: 'Atlas Digital', title: 'Audit d’accessibilité d’un site institutionnel', type: 'mission', category: 'webdesign', level: 'Licence', description: 'Audit RGAA/WCAG et rapport de recommandations.', brief: { objectifs: 'Identifier les non-conformités.', livrables: 'Rapport PDF.', contraintes: '2 semaines.' }, budget: 400, duration: '2 semaines', location: 'Télétravail', remote: true, skills: ['Accessibilité', 'HTML'], status: 'pending', created_at: daysAgo(0) });
    return {
      users: [
        { id: 'u-student', email: 'etudiant@demo.tn', pw: hash('Demo1234'), first: 'Yasmine', last: 'Trabelsi', type: 'student', isAdmin: false, created_at: daysAgo(30) },
        { id: 'u-company', email: 'entreprise@demo.tn', pw: hash('Demo1234'), first: 'Karim', last: 'Ben Salah', type: 'company', isAdmin: false, created_at: daysAgo(40) },
        { id: 'u-admin', email: 'admin@demo.tn', pw: hash('Demo1234'), first: 'Admin', last: 'MicroIntern', type: 'student', isAdmin: true, created_at: daysAgo(60) }
      ],
      profiles: {
        'u-student': { first_name: 'Yasmine', last_name: 'Trabelsi', headline: 'Étudiante en Licence Marketing digital', level: 'Licence', study_status: 'En cours d’études', field: 'marketing', school: 'ISG Tunis', city: 'Tunis', phone: '', bio: '', skills: ['Canva', 'Rédaction', 'SEO'], languages: ['Français', 'Anglais', 'Arabe'], education: [{ school: 'ISG Tunis', degree: 'Licence en marketing', years: '2023 – 2026' }], experiences: [], links: '' },
        'u-company': { first_name: 'Karim', last_name: 'Ben Salah', company_name: 'Atlas Digital', matricule_fiscale: '1234567A', rne: 'B0123452020', verified: false, website: '', sector: 'Informatique' }
      },
      jobs: jobs,
      apps: [{ id: 'app-seed-1', job_id: 'job-seed-0', student_id: 'u-student', message: 'Je suis disponible immédiatement.', status: 'completed', created_at: daysAgo(25), completed_at: daysAgo(10) }],
      interviews: [],
      session: null
    };
  }
  /* La session est propre à chaque onglet (sessionStorage) ; les données restent communes (localStorage). */
  function load() { var d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) { } if (!(d && d.users)) { d = seed(); save(d); } d.session = sessionStorage.getItem('mi_sess') || null; return d; }
  function save(d) { try { if (d.session) sessionStorage.setItem('mi_sess', d.session); else sessionStorage.removeItem('mi_sess'); localStorage.setItem(KEY, JSON.stringify(Object.assign({}, d, { session: null }))); } catch (e) { console.warn(e); } }
  var wait = function (v) { return Promise.resolve(JSON.parse(JSON.stringify(v === undefined ? null : v))); };
  function publicUser(u) { return u ? { id: u.id, email: u.email, first: u.first, last: u.last, type: u.type, isAdmin: !!u.isAdmin } : null; }
  function cur(d) { var u = d.users.find(function (x) { return x.id === d.session; }); return u || null; }
  function need(d) { var u = cur(d); if (!u) throw new Error('Veuillez vous connecter.'); return u; }
  function join(d, a) {
    var j = d.jobs.find(function (x) { return x.id === a.job_id; });
    var u = d.users.find(function (x) { return x.id === a.student_id; });
    var p = d.profiles[a.student_id] || {};
    return Object.assign({}, a, { job: j, student: Object.assign({ email: u && u.email }, p) });
  }

  return {
    mode: 'demo',
    async getUser() { return wait(publicUser(cur(load()))); },
    async signUp(o) {
      var d = load(); var email = o.email.trim().toLowerCase();
      if (d.users.some(function (u) { return u.email === email; })) throw new Error('Un compte existe déjà avec cet e-mail.');
      var u = { id: uid(), email: email, pw: hash(o.password), first: o.first, last: o.last, type: o.type === 'company' ? 'company' : 'student', isAdmin: false, created_at: new Date().toISOString() };
      d.users.push(u); d.session = u.id;
      d.profiles[u.id] = u.type === 'company' ? { first_name: o.first, last_name: o.last, company_name: o.companyName || '', website: '', sector: '' } : { first_name: o.first, last_name: o.last, headline: '', level: '', study_status: '', field: '', school: '', city: '', phone: '', bio: '', skills: [], languages: [], education: [], experiences: [], links: '' };
      save(d); return wait({ needsConfirmation: false });
    },
    async signIn(email, pw) {
      var d = load(); var u = d.users.find(function (x) { return x.email === email.trim().toLowerCase() && x.pw === hash(pw); });
      if (!u) throw new Error('Invalid login credentials'); d.session = u.id; save(d); return wait(publicUser(u));
    },
    async startLoginCode(email, pw) {
      var d = load(); var u = d.users.find(function (x) { return x.email === email.trim().toLowerCase() && x.pw === hash(pw); });
      if (!u) throw new Error('Invalid login credentials');
      var code = String(Math.floor(100000 + Math.random() * 900000));
      sessionStorage.setItem('mi_otp', JSON.stringify({ id: u.id, h: hash(code), exp: Date.now() + 5 * 60000, tries: 0 }));
      return { demoCode: code };
    },
    async confirmLoginCode(email, code) {
      var o = null; try { o = JSON.parse(sessionStorage.getItem('mi_otp')); } catch (e) { }
      if (!o || Date.now() > o.exp) throw new Error('Code expiré. Demandez un nouveau code.');
      if (o.tries >= 5) throw new Error('Trop de tentatives. Demandez un nouveau code.');
      if (hash(String(code).trim()) !== o.h) { o.tries++; sessionStorage.setItem('mi_otp', JSON.stringify(o)); throw new Error('Code incorrect.'); }
      sessionStorage.removeItem('mi_otp');
      var d = load(); var u = d.users.find(function (x) { return x.id === o.id; }); d.session = u.id; save(d); return wait(publicUser(u));
    },
    async signOut() { var d = load(); d.session = null; save(d); },
    async getProfile() { var d = load(); var u = need(d); return wait(d.profiles[u.id] || {}); },
    async saveProfile(p) { var d = load(); var u = need(d); d.profiles[u.id] = Object.assign({}, d.profiles[u.id], p); if (p.first_name) { u.first = p.first_name; u.last = p.last_name || u.last; } save(d); },

    async listJobs(f) {
      f = f || {}; var d = load(); var q = (f.q || '').toLowerCase();
      var r = d.jobs.filter(function (j) {
        if (j.status !== 'open') return false;
        if (f.type && j.type !== f.type) return false;
        if (f.category && j.category !== f.category) return false;
        if (f.level && j.level !== f.level) return false;
        if (f.remote && !j.remote) return false;
        if (q && (j.title + ' ' + j.company_name + ' ' + j.description + ' ' + (j.skills || []).join(' ') + ' ' + MI.catLabel(j.category)).toLowerCase().indexOf(q) === -1) return false;
        return true;
      }).sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); });
      return wait(r);
    },
    async getJob(id) { var d = load(); var j = d.jobs.find(function (x) { return x.id === id; }); return wait(j && (j.status === 'open' || (cur(d) && (cur(d).isAdmin || cur(d).id === j.company_id))) ? j : null); },
    async createJob(j) {
      var d = load(); var u = need(d); if (u.type !== 'company') throw new Error('Réservé aux comptes entreprise.');
      var p = d.profiles[u.id] || {};
      var job = Object.assign({}, j, { id: uid(), company_id: u.id, company_name: p.company_name || u.first, status: 'pending', created_at: new Date().toISOString() });
      d.jobs.push(job); save(d); return wait(job);
    },
    async myJobs() { var d = load(); var u = need(d); return wait(d.jobs.filter(function (j) { return j.company_id === u.id; }).sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); })); },
    async setJobStatus(id, status) {
      var d = load(); var u = need(d); var j = d.jobs.find(function (x) { return x.id === id; });
      if (!j) throw new Error('Offre introuvable.');
      if (!u.isAdmin && !(j.company_id === u.id && status === 'closed')) throw new Error('Action refusée : vous n’avez pas les droits nécessaires.');
      j.status = status; save(d);
    },
    async deleteJob(id) { var d = load(); var u = need(d); if (!u.isAdmin) throw new Error('Action refusée : vous n’avez pas les droits nécessaires.'); d.jobs = d.jobs.filter(function (j) { return j.id !== id; }); d.apps = d.apps.filter(function (a) { return a.job_id !== id; }); save(d); },
    async adminJobs() { var d = load(); if (!need(d).isAdmin) throw new Error('Réservé aux administrateurs.'); return wait(d.jobs.slice().sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); })); },

    async apply(jobId, message) {
      var d = load(); var u = need(d); if (u.type !== 'student') throw new Error('Seuls les étudiants peuvent postuler.');
      if (d.apps.some(function (a) { return a.job_id === jobId && a.student_id === u.id; })) throw new Error('duplicate key : vous avez déjà postulé à cette offre.');
      d.apps.push({ id: uid(), job_id: jobId, student_id: u.id, message: message || '', status: 'sent', created_at: new Date().toISOString(), completed_at: null }); save(d);
    },
    async myApps() { var d = load(); var u = need(d); return wait(d.apps.filter(function (a) { return a.student_id === u.id; }).map(function (a) { return join(d, a); }).sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); })); },
    async companyApps() { var d = load(); var u = need(d); var mine = d.jobs.filter(function (j) { return j.company_id === u.id; }).map(function (j) { return j.id; }); return wait(d.apps.filter(function (a) { return mine.indexOf(a.job_id) > -1; }).map(function (a) { return join(d, a); }).sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); })); },
    async setAppStatus(id, status) {
      var d = load(); var u = need(d); var a = d.apps.find(function (x) { return x.id === id; }); if (!a) throw new Error('Candidature introuvable.');
      var j = d.jobs.find(function (x) { return x.id === a.job_id; });
      if (!(u.isAdmin || (j && j.company_id === u.id))) throw new Error('Action refusée : vous n’avez pas les droits nécessaires.');
      a.status = status; if (status === 'completed') a.completed_at = new Date().toISOString(); save(d);
    },
    async saveInterview(s) { var d = load(); var u = need(d); d.interviews.push(Object.assign({}, s, { id: uid(), user_id: u.id, created_at: new Date().toISOString() })); save(d); },
    async myInterviews() { var d = load(); var u = need(d); return wait(d.interviews.filter(function (i) { return i.user_id === u.id; }).sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); })); },
    async adminStats() {
      var d = load(); if (!need(d).isAdmin) throw new Error('Réservé aux administrateurs.');
      return wait({ students: d.users.filter(function (u) { return u.type === 'student'; }).length, companies: d.users.filter(function (u) { return u.type === 'company'; }).length, jobs: d.jobs.length, pending: d.jobs.filter(function (j) { return j.status === 'pending'; }).length, apps: d.apps.length, interviews: d.interviews.length });
    },
    async adminUsers() { var d = load(); if (!need(d).isAdmin) throw new Error('Réservé aux administrateurs.'); return wait(d.users.map(function (u) { var p = d.profiles[u.id] || {}; return { id: u.id, email: u.email, first_name: u.first, last_name: u.last, account_type: u.type, company_name: p.company_name || '', matricule_fiscale: p.matricule_fiscale || '', rne: p.rne || '', verified: !!p.verified, created_at: u.created_at, is_admin: !!u.isAdmin }; })); },
    async adminVerify(id, v) { var d = load(); if (!need(d).isAdmin) throw new Error('Réservé aux administrateurs.'); d.profiles[id] = Object.assign({}, d.profiles[id], { verified: !!v }); save(d); },
    async adminApps() { var d = load(); if (!need(d).isAdmin) throw new Error('Réservé aux administrateurs.'); return wait(d.apps.map(function (a) { return join(d, a); })); },
    async openCounts() { var d = load(); var c = {}; d.jobs.forEach(function (j) { if (j.status === 'open') c[j.category] = (c[j.category] || 0) + 1; }); return wait(c); }
  };
})();
