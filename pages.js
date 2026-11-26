/* pages.js — logique des pages : accueil, offres, connexion, inscription, espaces étudiant / entreprise / admin */
(function (MI) {
  var $ = MI.$, esc = MI.esc;
  function busy(btn, fn) {
    return async function (ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      if (btn.disabled) return; btn.disabled = true;
      try { await fn(); } catch (e) { if (!(e && e.silent)) { console.error(e); MI.toast(MI.errMsg(e), true); } } finally { btn.disabled = false; }
    };
  }
  function safeNext(n) { return n && /^[a-z0-9\-_]+\.html(\?[\w=&%\-.]*)?$/i.test(n) ? n : null; }
  function home(u) { return u.isAdmin ? 'admin.html' : u.type === 'company' ? 'entreprise.html' : 'compte.html'; }

  function jobCard(j) {
    var price = j.budget ? '<span class="price">' + Number(j.budget) + ' DT</span>' : '';
    return '<article class="job" data-id="' + esc(j.id) + '" tabindex="0" role="button" aria-label="Voir ' + esc(j.title) + '">' +
      '<div class="thumb"><img src="' + MI.catImg(j.category) + '" alt=""></div>' +
      '<div><h3>' + esc(j.title) + '</h3><div class="meta">' + esc(j.company_name) + ' · ' + esc(j.location || '') + (j.remote ? ' · Télétravail possible' : '') + '</div>' +
      '<p>' + esc((j.description || '').slice(0, 140)) + (j.description && j.description.length > 140 ? '…' : '') + '</p>' +
      '<div style="margin-top:8px"><span class="tag dark">' + esc(MI.TYPES[j.type] || j.type) + '</span><span class="tag">' + esc(MI.catLabel(j.category)) + '</span>' + (j.level ? '<span class="tag line">' + esc(j.level) + '</span>' : '') + (j.duration ? '<span class="tag line">' + esc(j.duration) + '</span>' : '') + '</div></div>' +
      '<div class="side">' + price + '<span>' + MI.fmtDate(j.created_at) + '</span></div></article>';
  }

  /* ---------------- Accueil ---------------- */
  MI.initHome = async function () {
    var jobs = [], counts = {};
    try { jobs = await MI.api.listJobs({}); counts = await MI.api.openCounts(); } catch (e) { console.error(e); }
    $('#cats').innerHTML = MI.CATEGORIES.map(function (c) {
      return '<a class="card cat-card" href="jobs.html?category=' + c.id + '"><div class="pic"><img src="assets/img/cat-' + c.id + '.svg" alt=""></div><div class="body"><span><img class="ico" style="display:inline-block;vertical-align:middle;margin-right:8px" src="assets/img/ico-' + c.id + '.svg" alt="">' + esc(c.label) + '</span><span class="count">' + (counts[c.id] || 0) + '</span></div></a>';
    }).join('');
    $('#stat-offers').textContent = jobs.length;
    $('#latest').innerHTML = jobs.length ? jobs.slice(0, 4).map(jobCard).join('') : MI.empty('jobs', 'Aucune offre publiée pour le moment.');
    MI.$$('#latest .job').forEach(function (el) { el.onclick = function () { location.href = 'jobs.html?job=' + el.dataset.id; }; });
    $('#home-search').onsubmit = function (e) { e.preventDefault(); var q = $('#hs-q').value.trim(), t = $('#hs-t').value; location.href = 'jobs.html?' + (q ? 'q=' + encodeURIComponent(q) + '&' : '') + (t ? 'type=' + t : ''); };
  };

  /* ---------------- Offres ---------------- */
  MI.initJobs = async function (user) {
    var applied = {};
    if (user && user.type === 'student') { try { (await MI.api.myApps()).forEach(function (a) { applied[a.job_id] = true; }); } catch (e) { } }
    $('#f-type').innerHTML = '<option value="">Tous les types</option>' + Object.keys(MI.TYPES).map(function (k) { return '<option value="' + k + '">' + MI.TYPES[k] + '</option>'; }).join('');
    $('#f-cat').innerHTML = '<option value="">Tous les domaines</option>' + MI.CATEGORIES.map(function (c) { return '<option value="' + c.id + '">' + esc(c.label) + '</option>'; }).join('');
    $('#f-lvl').innerHTML = '<option value="">Tous les niveaux</option>' + MI.LEVELS.map(function (l) { return '<option>' + esc(l) + '</option>'; }).join('');
    $('#f-q').value = MI.param('q') || ''; $('#f-type').value = MI.param('type') || ''; $('#f-cat').value = MI.param('category') || '';
    if (MI.param('type') === 'pfe') { $('#jobs-title').textContent = 'Stages PFE'; $('#jobs-sub').textContent = 'Projets de fin d’études proposés par des entreprises.'; }
    var cache = {};
    async function load() {
      var box = $('#results'); box.innerHTML = '<p class="muted">Chargement…</p>';
      var f = { q: $('#f-q').value.trim(), type: $('#f-type').value, category: $('#f-cat').value, level: $('#f-lvl').value, remote: $('#f-remote').checked };
      var list = await MI.api.listJobs(f); list.forEach(function (j) { cache[j.id] = j; });
      $('#count').textContent = list.length + ' offre' + (list.length > 1 ? 's' : '');
      box.innerHTML = list.length ? list.map(jobCard).join('') : MI.empty('search', 'Aucune offre ne correspond à votre recherche. Essayez d’élargir les filtres.');
      MI.$$('.job', box).forEach(function (el) { el.onclick = function () { open(cache[el.dataset.id]); }; el.onkeydown = function (e) { if (e.key === 'Enter') open(cache[el.dataset.id]); }; });
    }
    function open(j) {
      if (!j) return; var b = j.brief || {};
      var back = $('#modal'); if (!back) { back = document.createElement('div'); back.id = 'modal'; back.className = 'modal-back'; document.body.appendChild(back); }
      var act;
      if (applied[j.id]) act = '<span class="status ok">Candidature envoyée</span>';
      else if (user && user.type !== 'student') act = '<p class="muted small">Seuls les comptes étudiants peuvent postuler.</p>';
      else act = '<div class="field"><label for="m-msg">Message à l’entreprise (facultatif)</label><textarea id="m-msg" maxlength="1500" placeholder="Présentez-vous et expliquez pourquoi vous êtes la bonne personne."></textarea></div><button class="btn" id="m-apply" type="button">' + (user ? 'Postuler' : 'Se connecter pour postuler') + '</button>';
      back.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-label="' + esc(j.title) + '"><div class="pic"><img src="' + MI.catImg(j.category) + '" alt=""></div><div class="body">' +
        '<button class="btn ghost sm close" id="m-close" type="button">Fermer ×</button><span class="tag dark">' + esc(MI.TYPES[j.type] || j.type) + '</span><span class="tag">' + esc(MI.catLabel(j.category)) + '</span>' +
        '<h2>' + esc(j.title) + '</h2><p class="muted">' + esc(j.company_name) + ' · ' + esc(j.location || '') + (j.remote ? ' · Télétravail possible' : '') + '</p>' +
        '<div class="row3"><div><b>' + (j.budget ? Number(j.budget) + ' DT' : 'À discuter') + '</b><div class="small muted">Rémunération</div></div><div><b>' + esc(j.duration || '—') + '</b><div class="small muted">Durée</div></div><div><b>' + esc(j.level || 'Tous niveaux') + '</b><div class="small muted">Niveau</div></div></div>' +
        '<h4>Description</h4><p>' + esc(j.description) + '</p>' +
        '<h4>Cahier des charges</h4><p><b>Objectifs :</b> ' + esc(b.objectifs || '—') + '</p><p><b>Livrables :</b> ' + esc(b.livrables || '—') + '</p><p><b>Contraintes :</b> ' + esc(b.contraintes || '—') + '</p>' +
        '<h4>Compétences demandées</h4><p>' + (j.skills || []).map(function (s) { return '<span class="tag line">' + esc(s) + '</span>'; }).join('') + '</p><div id="m-act">' + act + '</div></div></div>';
      back.classList.add('open');
      $('#m-close').onclick = function () { back.classList.remove('open'); };
      back.onclick = function (e) { if (e.target === back) back.classList.remove('open'); };
      var ap = $('#m-apply');
      if (ap) ap.onclick = busy(ap, async function () {
        if (!user) { location.href = 'login.html?next=' + encodeURIComponent('jobs.html?job=' + j.id); return; }
        await MI.api.apply(j.id, $('#m-msg').value.trim()); applied[j.id] = true; MI.toast('Candidature envoyée.'); open(j);
      });
    }
    $('#filters').onsubmit = function (e) { e.preventDefault(); load().catch(function (x) { MI.toast(MI.errMsg(x), true); }); };
    MI.$$('#filters select, #filters input[type=checkbox]').forEach(function (el) { el.onchange = function () { load().catch(function (x) { MI.toast(MI.errMsg(x), true); }); }; });
    await load();
    var jid = MI.param('job'); if (jid) { var j = cache[jid] || await MI.api.getJob(jid); if (j) open(j); }
  };

  /* ---------------- Connexion / inscription ---------------- */
  MI.initLogin = async function (user) {
    if (user) { location.href = home(user); return; }
    if (MI.mode === 'demo') {
      $('#demo-box').hidden = false;
      MI.$$('[data-demo]').forEach(function (b) { b.onclick = function () { $('#l-email').value = b.dataset.demo; $('#l-pw').value = 'Demo1234'; }; });
    }
    var form = $('#login-form'), pending = null;
    async function request(em, pw) {
      var r = await MI.api.startLoginCode(em, pw);
      if (r && r.demoCode && MI.sendCodeEmail && await MI.sendCodeEmail(em, r.demoCode)) return {};
      return r;
    }
    function showCode(r) {
      $('#l-step1').hidden = true; $('#l-step2').hidden = false; $('#l-btn').textContent = 'Valider le code';
      $('#l-sent').textContent = 'Un code à 6 chiffres a été envoyé à ' + pending + '. Il est valable 5 minutes.';
      $('#l-demo-code').hidden = !(r && r.demoCode); if (r && r.demoCode) $('#l-demo-code').innerHTML = '<b>Mode démonstration</b> : aucun e-mail n’est envoyé. Votre code est <b>' + r.demoCode + '</b>.';
      $('#l-code').value = ''; $('#l-code').focus();
    }
    $('#l-resend').onclick = async function () { try { showCode(await request(pending, $('#l-pw').value)); MI.toast('Nouveau code envoyé.'); } catch (e) { MI.toast(MI.errMsg(e), true); } };
    $('#l-back').onclick = function () { location.reload(); };
    form.onsubmit = busy($('#l-btn'), async function () {
      $('#l-err').hidden = true;
      try {
        if (!pending) {
          var em = $('#l-email').value, r = await request(em, $('#l-pw').value);
          pending = em; showCode(r); return;
        }
        var u = await MI.api.confirmLoginCode(pending, $('#l-code').value);
        location.href = safeNext(MI.param('next')) || home(u);
      } catch (e) { $('#l-err').textContent = MI.errMsg(e); $('#l-err').hidden = false; throw { message: MI.errMsg(e), silent: true }; }
    });
  };

  MI.initSignup = async function (user) {
    if (user) { location.href = home(user); return; }
    var type = MI.param('type') === 'company' ? 'company' : 'student';
    function setType(t) { type = t; $('#s-company-row').hidden = t !== 'company'; $('#s-legal-row').hidden = t !== 'company'; if (t !== 'company') { $('#s-mf').value = ''; $('#s-rne').value = ''; } MI.$$('input[name=type]').forEach(function (r) { r.checked = r.value === t; }); $('#s-title').textContent = t === 'company' ? 'Inscription entreprise' : 'Inscription étudiant'; }
    setType(type); MI.$$('input[name=type]').forEach(function (r) { r.onchange = function () { setType(r.value); }; });
    $('#signup-form').onsubmit = busy($('#s-btn'), async function () {
      var err = $('#s-err'); err.hidden = true;
      var pw = $('#s-pw').value, pw2 = $('#s-pw2').value, email = $('#s-email').value;
      function fail(m) { err.textContent = m; err.hidden = false; }
      if (pw.length < 8) return fail('Le mot de passe doit contenir au moins 8 caractères.');
      if (pw !== pw2) return fail('Les deux mots de passe ne correspondent pas.');
      if (type === 'company' && !$('#s-company').value.trim()) return fail('Indiquez le nom de votre entreprise.');
      var mf = $('#s-mf').value.trim(), rne = $('#s-rne').value.trim();
      if (type === 'company' && !/^\d{7}\s*[\/\-]?\s*[A-Za-z]/.test(mf)) return fail('Matricule fiscale invalide : 7 chiffres suivis d’une lettre (ex. 1234567A).');
      if (type === 'company' && rne.length < 6) return fail('Indiquez votre identifiant RNE (Registre National des Entreprises).');
      try {
        var r = await MI.api.signUp({ email: email, password: pw, first: $('#s-first').value.trim(), last: $('#s-last').value.trim(), type: type, companyName: $('#s-company').value.trim() });
        if (type === 'company') { try { await MI.api.saveProfile({ matricule_fiscale: mf, rne: rne }); } catch (e) { } }
        if (r.needsConfirmation) location.href = 'verification.html?email=' + encodeURIComponent(email);
        else location.href = type === 'company' ? 'entreprise.html' : 'cv.html';
      } catch (e) { fail(MI.errMsg(e)); }
    });
  };

  MI.initVerification = function () {
    var email = MI.param('email') || 'votre adresse e-mail';
    $('#v-text').innerHTML = MI.mode === 'demo'
      ? 'Mode démonstration : aucun e-mail n’est envoyé. Votre compte est directement utilisable.'
      : 'Nous avons demandé l’envoi d’un e-mail de confirmation à <b>' + esc(email) + '</b>. Ouvrez le message et cliquez sur le lien pour activer votre compte. Si vous ne le voyez pas après quelques minutes, vérifiez vos courriers indésirables. Nous ne pouvons pas garantir sa réception.';
  };

  /* ---------------- Espace étudiant ---------------- */
  MI.initCompte = async function (user) {
    if (!MI.require(user, function (u) { return !!u; })) return;
    if (user.type === 'company') { location.href = 'entreprise.html'; return; }
    var apps = await MI.api.myApps(), ivs = await MI.api.myInterviews();
    var done = apps.filter(function (a) { return a.status === 'completed'; });
    $('#c-name').textContent = (user.first + ' ' + user.last).trim() || user.email; $('#c-email').textContent = user.email;
    $('#c-tiles').innerHTML = [['jobs', apps.length, 'Candidatures'], ['check', apps.filter(function (a) { return a.status === 'accepted'; }).length, 'Acceptées'], ['cv', done.length, 'Missions terminées'], ['ai', ivs.length, 'Entretiens IA']].map(function (t) { return '<div class="tile"><img src="assets/img/ico-' + t[0] + '.svg" alt=""><div><strong>' + t[1] + '</strong><span>' + t[2] + '</span></div></div>'; }).join('');
    $('#c-apps').innerHTML = apps.length ? '<div class="table-wrap"><table><thead><tr><th>Offre</th><th>Entreprise</th><th>Date</th><th>Statut</th></tr></thead><tbody>' + apps.map(function (a) { return '<tr><td>' + esc(a.job ? a.job.title : '(offre supprimée)') + '</td><td>' + esc(a.job ? a.job.company_name : '') + '</td><td>' + MI.fmtDate(a.created_at) + '</td><td><span class="status ' + (a.status === 'accepted' || a.status === 'completed' ? 'ok' : a.status === 'rejected' ? 'no' : '') + '">' + MI.APP_STATUS[a.status] + '</span></td></tr>'; }).join('') + '</tbody></table></div>' : MI.empty('jobs', 'Vous n’avez pas encore postulé. Parcourez les offres pour commencer.');
    $('#c-done').innerHTML = done.length ? done.map(function (a) { return '<div class="panel"><b>' + esc(a.job.title) + '</b><div class="muted small">' + esc(a.job.company_name) + ' · terminée le ' + MI.fmtDate(a.completed_at) + '</div><span class="tag dark">Ajoutée à votre CV</span></div>'; }).join('') : MI.empty('cv', 'Aucune mission terminée. Quand une entreprise valide votre travail, la mission s’ajoute à votre CV.');
    $('#c-iv').innerHTML = ivs.length ? '<div class="table-wrap"><table><thead><tr><th>Date</th><th>Domaine</th><th>Note</th></tr></thead><tbody>' + ivs.map(function (i) { return '<tr><td>' + MI.fmtDate(i.created_at) + '</td><td>' + esc(i.field === 'general' ? 'Général' : MI.catLabel(i.field)) + '</td><td><b>' + Number(i.score).toFixed(1) + '</b> / 10</td></tr>'; }).join('') + '</tbody></table></div>' : MI.empty('ai', 'Aucun entretien passé.');
    tabs('#c-tabs', ['c-apps', 'c-done', 'c-iv']);
  };

  function tabs(sel, ids) {
    var btns = MI.$$(sel + ' button');
    function show(i) { btns.forEach(function (b, k) { b.classList.toggle('on', k === i); }); ids.forEach(function (id, k) { $('#' + id).hidden = k !== i; }); }
    btns.forEach(function (b, i) { b.onclick = function () { show(i); }; }); show(0);
  }

  /* ---------------- Espace entreprise ---------------- */
  MI.initEntreprise = async function (user) {
    if (!MI.require(user, function (u) { return !!u; })) return;
    if (user.type !== 'company') { $('#e-main').innerHTML = '<div class="notice err">Cette page est réservée aux comptes entreprise.</div>'; return; }
    $('#e-cat').innerHTML = MI.CATEGORIES.map(function (c) { return '<option value="' + c.id + '">' + esc(c.label) + '</option>'; }).join('');
    $('#e-type').innerHTML = Object.keys(MI.TYPES).map(function (k) { return '<option value="' + k + '">' + MI.TYPES[k] + '</option>'; }).join('');
    $('#e-level').innerHTML = '<option value="">Tous niveaux</option>' + MI.LEVELS.map(function (l) { return '<option>' + esc(l) + '</option>'; }).join('');
    tabs('#e-tabs', ['e-new', 'e-jobs', 'e-apps']);

    $('#job-form').onsubmit = busy($('#e-btn'), async function () {
      var d = $('#e-desc').value.trim(), o = $('#e-obj').value.trim(), l = $('#e-liv').value.trim();
      if ($('#e-title').value.trim().length < 5) throw new Error('Le titre doit contenir au moins 5 caractères.');
      if (d.length < 20) throw new Error('La description doit contenir au moins 20 caractères.');
      if (!o || !l) throw new Error('Renseignez les objectifs et les livrables du cahier des charges.');
      await MI.api.createJob({ title: $('#e-title').value.trim(), type: $('#e-type').value, category: $('#e-cat').value, level: $('#e-level').value, description: d, brief: { objectifs: o, livrables: l, contraintes: $('#e-con').value.trim() }, budget: $('#e-budget').value ? Math.round(Number($('#e-budget').value)) : null, duration: $('#e-dur').value.trim(), location: $('#e-loc').value.trim(), remote: $('#e-remote').checked, skills: MI.csv($('#e-skills').value) });
      $('#job-form').reset(); MI.toast('Offre envoyée : elle sera visible après validation par un administrateur.'); await refresh(); MI.$$('#e-tabs button')[1].click();
    });

    async function refresh() {
      var jobs = await MI.api.myJobs(), apps = await MI.api.companyApps();
      $('#e-jobs').innerHTML = jobs.length ? '<div class="table-wrap"><table><thead><tr><th>Offre</th><th>Type</th><th>Statut</th><th>Candidatures</th><th></th></tr></thead><tbody>' + jobs.map(function (j) {
        var n = apps.filter(function (a) { return a.job_id === j.id; }).length;
        return '<tr><td><b>' + esc(j.title) + '</b><div class="small muted">' + MI.fmtDate(j.created_at) + '</div></td><td>' + esc(MI.TYPES[j.type]) + '</td><td><span class="status ' + (j.status === 'open' ? 'ok' : '') + '">' + MI.JOB_STATUS[j.status] + '</span></td><td>' + n + '</td><td>' + (j.status !== 'closed' ? '<button class="btn ghost sm" data-close="' + j.id + '" type="button">Clôturer</button>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>' : MI.empty('post', 'Vous n’avez pas encore publié d’offre.');
      MI.$$('[data-close]').forEach(function (b) { b.onclick = busy(b, async function () { if (!confirm('Clôturer cette offre ?')) return; await MI.api.setJobStatus(b.dataset.close, 'closed'); MI.toast('Offre clôturée.'); await refresh(); }); });

      $('#e-apps').innerHTML = apps.length ? '<div class="table-wrap"><table><thead><tr><th>Candidat</th><th>Offre</th><th>Profil</th><th>Statut</th><th>Actions</th></tr></thead><tbody>' + apps.map(function (a) {
        var s = a.student || {};
        var acts = a.status === 'sent' ? '<button class="btn sm" data-st="accepted" data-id="' + a.id + '" type="button">Accepter</button><button class="btn danger sm" data-st="rejected" data-id="' + a.id + '" type="button">Refuser</button>' : a.status === 'accepted' ? '<button class="btn sm" data-st="completed" data-id="' + a.id + '" type="button">Marquer terminée</button>' : '';
        return '<tr><td><b>' + esc((s.first_name || '') + ' ' + (s.last_name || '')) + '</b><div class="small muted">' + esc(s.email || '') + '</div></td><td>' + esc(a.job ? a.job.title : '') + '</td><td class="small">' + esc([s.level, s.school].filter(Boolean).join(' · ')) + '<div>' + (s.skills || []).slice(0, 4).map(function (k) { return '<span class="tag line">' + esc(k) + '</span>'; }).join('') + '</div>' + (a.message ? '<div class="muted">« ' + esc(a.message) + ' »</div>' : '') + '</td><td><span class="status ' + (a.status === 'accepted' || a.status === 'completed' ? 'ok' : a.status === 'rejected' ? 'no' : '') + '">' + MI.APP_STATUS[a.status] + '</span></td><td><div class="actions">' + acts + '</div></td></tr>';
      }).join('') + '</tbody></table></div><p class="small muted" style="margin-top:10px">Quand vous marquez une mission « terminée », elle est ajoutée automatiquement au CV de l’étudiant.</p>' : MI.empty('users', 'Aucune candidature reçue pour le moment.');
      MI.$$('[data-st]').forEach(function (b) { b.onclick = busy(b, async function () { await MI.api.setAppStatus(b.dataset.id, b.dataset.st); MI.toast('Statut mis à jour.'); await refresh(); }); });
    }
    await refresh();
  };

  /* ---------------- Admin ---------------- */
  MI.initAdmin = async function (user) {
    if (!MI.require(user, function (u) { return !!u; })) return;
    if (!user.isAdmin) { $('#a-main').innerHTML = '<div class="notice err"><b>Accès réservé.</b> Cette page est destinée aux administrateurs de la plateforme. Votre compte n’a pas ce rôle. <a href="' + (user.type === 'company' ? 'entreprise.html' : 'compte.html') + '">Retour à mon espace</a></div>'; return; }
    tabs('#a-tabs', ['a-pending', 'a-all', 'a-users']);
    async function refresh() {
      var st = await MI.api.adminStats(), jobs = await MI.api.adminJobs(), users = await MI.api.adminUsers();
      $('#a-tiles').innerHTML = [['student', st.students, 'Étudiants'], ['company', st.companies, 'Entreprises'], ['jobs', st.jobs, 'Offres (dont ' + st.pending + ' à valider)'], ['check', st.apps, 'Candidatures'], ['ai', st.interviews, 'Entretiens IA']].map(function (t) { return '<div class="tile"><img src="assets/img/ico-' + t[0] + '.svg" alt=""><div><strong>' + t[1] + '</strong><span>' + t[2] + '</span></div></div>'; }).join('');
      var pend = jobs.filter(function (j) { return j.status === 'pending'; });
      $('#a-pending').innerHTML = pend.length ? pend.map(function (j) { var b = j.brief || {}; return '<div class="panel"><span class="tag dark">' + esc(MI.TYPES[j.type]) + '</span><span class="tag">' + esc(MI.catLabel(j.category)) + '</span><h3>' + esc(j.title) + '</h3><p class="muted small">' + esc(j.company_name) + ' · ' + MI.fmtDate(j.created_at) + '</p><p>' + esc(j.description) + '</p><p class="small"><b>Objectifs :</b> ' + esc(b.objectifs || '—') + '<br><b>Livrables :</b> ' + esc(b.livrables || '—') + '</p><div class="actions"><button class="btn sm" data-ap="' + j.id + '" type="button">Approuver</button><button class="btn danger sm" data-rej="' + j.id + '" type="button">Refuser</button></div></div>'; }).join('') : MI.empty('check', 'Aucune offre en attente de validation.');
      $('#a-all').innerHTML = jobs.length ? '<div class="table-wrap"><table><thead><tr><th>Offre</th><th>Entreprise</th><th>Statut</th><th></th></tr></thead><tbody>' + jobs.map(function (j) { return '<tr><td>' + esc(j.title) + '</td><td>' + esc(j.company_name) + '</td><td><span class="status ' + (j.status === 'open' ? 'ok' : '') + '">' + MI.JOB_STATUS[j.status] + '</span></td><td><button class="btn danger sm" data-del="' + j.id + '" type="button">Supprimer</button></td></tr>'; }).join('') + '</tbody></table></div>' : MI.empty('jobs', 'Aucune offre.');
      $('#a-users').innerHTML = '<div class="table-wrap"><table><thead><tr><th>Nom</th><th>E-mail</th><th>Type</th><th>Inscrit le</th></tr></thead><tbody>' + users.map(function (u) { return '<tr><td>' + esc((u.first_name || '') + ' ' + (u.last_name || '')) + (u.company_name ? '<div class="small muted">' + esc(u.company_name) + '</div>' : '') + '</td><td>' + esc(u.email || '') + '</td><td>' + (u.account_type === 'company' ? 'Entreprise' : 'Étudiant') + '</td><td>' + MI.fmtDate(u.created_at) + '</td></tr>'; }).join('') + '</tbody></table></div>';
      MI.$$('[data-ap]').forEach(function (b) { b.onclick = busy(b, async function () { await MI.api.setJobStatus(b.dataset.ap, 'open'); MI.toast('Offre publiée.'); await refresh(); }); });
      MI.$$('[data-rej]').forEach(function (b) { b.onclick = busy(b, async function () { await MI.api.setJobStatus(b.dataset.rej, 'closed'); MI.toast('Offre refusée.'); await refresh(); }); });
      MI.$$('[data-del]').forEach(function (b) { b.onclick = busy(b, async function () { if (!confirm('Supprimer définitivement cette offre et ses candidatures ?')) return; await MI.api.deleteJob(b.dataset.del); MI.toast('Offre supprimée.'); await refresh(); }); });
    }
    await refresh();
  };
})(window.MI);
