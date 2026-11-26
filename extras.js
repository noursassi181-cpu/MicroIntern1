/* extras.js — messagerie, évaluations, fidélité, vérification des entreprises.
   Données stockées dans le navigateur (mode démo). Pour la mise en ligne : tables Supabase nécessaires. */
window.MI = window.MI || {};
(function (MI) {
  var $ = MI.$, esc = MI.esc, K = 'mi_extras_v1';
  function db() { try { return JSON.parse(localStorage.getItem(K)) || { msgs: [], rates: [] }; } catch (e) { return { msgs: [], rates: [] }; } }
  function put(d) { try { localStorage.setItem(K, JSON.stringify(d)); } catch (e) { } }
  var stars = function (n) { n = Math.round(n); return '<span class="stars">' + '★'.repeat(n) + '☆'.repeat(5 - n) + '</span>'; };
  function rate(app, by) { return db().rates.find(function (r) { return r.app === app && r.by === by; }); }
  function wrap(name, fn) { var o = MI[name]; MI[name] = async function (u) { await o.apply(this, arguments); try { await fn(u); } catch (e) { console.error(e); } }; }
  function follow(el, panel) { panel.hidden = el.hidden; new MutationObserver(function () { panel.hidden = el.hidden; }).observe(el, { attributes: true, attributeFilter: ['hidden'] }); }
  var sName = function (a) { var s = a.student || {}; return ((s.first_name || '') + ' ' + (s.last_name || '')).trim() || 'Candidat'; };

  /* ----- Programme de fidélité ----- */
  function loyalty(pts, isC) {
    var lv = pts >= 250 ? 'Or' : pts >= 100 ? 'Argent' : 'Bronze', next = pts >= 250 ? null : pts >= 100 ? 250 : 100;
    var pct = next ? Math.min(100, Math.round(pts / next * 100)) : 100;
    return '<div class="panel"><h3><img class="ico" src="assets/img/ico-target.svg" alt="">Programme de fidélité : niveau <b>' + lv + '</b> · ' + pts + ' points</h3><div class="score"><i style="width:' + pct + '%"></i></div><p class="small muted">' +
      (next ? 'Plus que ' + (next - pts) + ' points pour le niveau ' + (next === 100 ? 'Argent' : 'Or') + '. ' : 'Niveau maximum atteint, bravo ! ') +
      'Vous gagnez des points à chaque candidature, mission terminée, entretien IA et évaluation donnée.' + (isC ? ' <b>Avantage entreprise : réduction de commission de ' + disc(pts) + ' point(s)</b> (Argent −1, Or −2).' : '') + '</p></div>';
  }

  /* ----- Évaluations (notation) ----- */
  function rateHtml(a, me, title, sub) {
    var other = me === 'company' ? 'student' : 'company', mine = rate(a.id, me), got = rate(a.id, other);
    var form = mine ? '<p class="small">Votre évaluation : ' + stars(mine.stars) + (mine.comment ? ' — ' + esc(mine.comment) : '') + '</p>' :
      '<div class="row2"><div class="field"><label for="rs-' + a.id + '">Note</label><select id="rs-' + a.id + '"><option value="5">5 — Excellent</option><option value="4">4 — Très bien</option><option value="3">3 — Bien</option><option value="2">2 — Moyen</option><option value="1">1 — Insuffisant</option></select></div>' +
      '<div class="field"><label for="rc-' + a.id + '">Commentaire</label><input id="rc-' + a.id + '" type="text" maxlength="300"></div></div><button class="btn sm" data-rate="' + a.id + '" data-by="' + me + '" type="button">Envoyer l’évaluation</button>';
    return '<div class="panel"><b>' + esc(title) + '</b><div class="muted small">' + esc(sub) + '</div>' + form +
      (got ? '<p class="small" style="margin-top:8px">Évaluation reçue : ' + stars(got.stars) + (got.comment ? ' — ' + esc(got.comment) : '') + '</p>' : '') + '</div>';
  }
  function bindRate(box, again) {
    box.querySelectorAll('[data-rate]').forEach(function (b) {
      b.onclick = function () {
        var id = b.dataset.rate, d = db();
        d.rates.push({ app: id, by: b.dataset.by, stars: Number($('#rs-' + id).value), comment: $('#rc-' + id).value.trim(), at: new Date().toISOString() });
        put(d); MI.toast('Évaluation enregistrée.'); again();
      };
    });
  }

  /* ----- Espace étudiant ----- */
  wrap('initCompte', async function (user) {
    if (user.type === 'company' || !$('#c-tiles')) return;
    var apps = await MI.api.myApps(), ivs = await MI.api.myInterviews(), d = db();
    var n = function (s) { return apps.filter(function (a) { return s.indexOf(a.status) > -1; }).length; };
    var given = d.rates.filter(function (r) { return r.by === 'student' && apps.some(function (a) { return a.id === r.app; }); }).length;
    var pts = apps.length * 10 + n(['accepted', 'completed']) * 20 + n(['completed']) * 50 + ivs.length * 20 + given * 5;
    $('#c-tiles').insertAdjacentHTML('beforebegin', loyalty(pts));
    var got = d.rates.filter(function (r) { return r.by === 'company' && apps.some(function (a) { return a.id === r.app; }); });
    if (got.length) $('#c-email').insertAdjacentHTML('afterend', ' <span class="tag dark">Note moyenne : ' + (got.reduce(function (s, r) { return s + r.stars; }, 0) / got.length).toFixed(1) + '/5 (' + got.length + ')</span>');
    var box = document.createElement('div'); $('#c-done').after(box); follow($('#c-done'), box);
    function draw() { var dn = apps.filter(function (a) { return a.status === 'completed'; }); box.innerHTML = dn.length ? '<h3>Évaluer les entreprises</h3>' + dn.map(function (a) { return rateHtml(a, 'student', a.job.company_name, a.job.title); }).join('') : '<div class="panel"><h3>Évaluer les entreprises</h3><p class="muted small">Vous pourrez noter l’entreprise (1 à 5 étoiles + commentaire) dès qu’une de vos missions sera marquée « terminée ».</p></div>'; bindRate(box, draw); }
    draw();
  });

  /* ----- Espace entreprise ----- */
  wrap('initEntreprise', async function (user) {
    if (user.type !== 'company' || !$('#e-tabs')) return;
    var prof = await MI.api.getProfile();
    function notice() {
      var h = prof.verified ? '<div class="notice"><span class="tag dark">✓ Entreprise vérifiée</span> Matricule fiscale : ' + esc(prof.matricule_fiscale || '') + ' · RNE : ' + esc(prof.rne || '') + '</div>' :
        '<div class="notice"><b>Vérification en cours.</b> Un administrateur contrôle votre matricule fiscale et votre RNE.' + (prof.matricule_fiscale && prof.rne ? ' (Matricule : ' + esc(prof.matricule_fiscale) + ' · RNE : ' + esc(prof.rne) + ')' :
          '<div class="row2" style="margin-top:8px"><input id="v-mf" type="text" placeholder="Matricule fiscale (ex. 1234567A)"><input id="v-rne" type="text" placeholder="Identifiant RNE"></div><button class="btn sm" id="v-save" type="button" style="margin-top:8px">Enregistrer</button>') + '</div>';
      nb.innerHTML = h; var s = $('#v-save');
      if (s) s.onclick = async function () { var mf = $('#v-mf').value.trim(), r = $('#v-rne').value.trim(); if (!/^\d{7}\s*[\/\-]?\s*[A-Za-z]/.test(mf) || r.length < 6) { MI.toast('Matricule fiscale ou RNE invalide.'); return; } await MI.api.saveProfile({ matricule_fiscale: mf, rne: r }); prof.matricule_fiscale = mf; prof.rne = r; notice(); };
    }
    var nb = document.createElement('div'); $('#e-tabs').before(nb); notice();
    var lb = document.createElement('div'); $('#e-tabs').before(lb);
    var rb = document.createElement('div'); $('#e-apps').after(rb); follow($('#e-apps'), rb);
    async function draw() {
      var apps = await MI.api.companyApps(), jobs = await MI.api.myJobs(), d = db();
      var n = function (s) { return apps.filter(function (a) { return s.indexOf(a.status) > -1; }).length; };
      var given = d.rates.filter(function (r) { return r.by === 'company' && apps.some(function (a) { return a.id === r.app; }); }).length;
      var cp = cPts(jobs, apps, d); lb.innerHTML = loyalty(cp, true) + billing(user, apps, cp);
      var dn = apps.filter(function (a) { return a.status === 'completed'; });
      rb.innerHTML = dn.length ? '<h3>Évaluer les étudiants</h3>' + dn.map(function (a) { return rateHtml(a, 'company', sName(a), a.job.title); }).join('') : '<div class="panel"><h3>Évaluer les étudiants</h3><p class="muted small">Pour noter un étudiant (1 à 5 étoiles + commentaire) : cliquez sur « Accepter » dans le tableau ci-dessus, puis sur « Terminée ». Le bloc de notation apparaîtra ici.</p></div>';
      bindRate(rb, draw); decorate(apps);
    }
    await draw(); var t; new MutationObserver(function () { clearTimeout(t); t = setTimeout(draw, 300); }).observe($('#e-apps'), { childList: true });
  });

  /* ----- Admin : vérification des entreprises ----- */
  wrap('initAdmin', async function (user) {
    if (!user.isAdmin || !$('#a-tiles') || !MI.api.adminVerify) return;
    var box = document.createElement('div'); $('#a-tiles').after(box);
    async function draw() {
      var cs = (await MI.api.adminUsers()).filter(function (u) { return u.account_type === 'company'; });
      box.innerHTML = '<div class="panel"><h3><img class="ico" src="assets/img/ico-shield.svg" alt="">Vérification des entreprises</h3>' + (cs.length ? '<div class="table-wrap"><table><thead><tr><th>Entreprise</th><th>Matricule fiscale</th><th>RNE</th><th>Statut</th><th></th></tr></thead><tbody>' + cs.map(function (u) {
        return '<tr><td>' + esc(u.company_name || u.email) + '</td><td>' + esc(u.matricule_fiscale || '—') + '</td><td>' + esc(u.rne || '—') + '</td><td><span class="status ' + (u.verified ? 'ok' : '') + '">' + (u.verified ? 'Vérifiée' : 'À vérifier') + '</span></td><td><button class="btn sm ' + (u.verified ? 'ghost' : '') + '" data-ver="' + u.id + '" data-v="' + (u.verified ? '' : '1') + '" type="button">' + (u.verified ? 'Retirer' : 'Vérifier') + '</button></td></tr>';
      }).join('') + '</tbody></table></div>' : '<p class="muted">Aucune entreprise inscrite.</p>') + '</div>';
      box.querySelectorAll('[data-ver]').forEach(function (b) { b.onclick = async function () { await MI.api.adminVerify(b.dataset.ver, !!b.dataset.v); MI.toast('Statut mis à jour.'); draw(); }; });
    }
    await draw(); await finance(box);
  });

  /* ----- Messagerie ----- */
  MI.initMessages = async function (user) {
    if (!MI.require(user, function (u) { return !!u; })) return;
    var isC = user.type === 'company';
    var apps = (isC ? await MI.api.companyApps() : await MI.api.myApps()).filter(function (a) { return a.job && a.status !== 'rejected'; });
    var sel = MI.param('app') || (apps[0] && apps[0].id);
    var who = function (a) { return isC ? sName(a) : a.job.company_name; };
    function draw() {
      $('#m-list').innerHTML = apps.length ? apps.map(function (a) { return '<button class="conv' + (a.id === sel ? ' on' : '') + '" data-id="' + a.id + '" type="button"><b>' + esc(who(a)) + '</b><div class="small muted">' + esc(a.job.title) + '</div></button>'; }).join('') : MI.empty('chat', 'Aucune conversation. Elles apparaissent dès qu’une candidature est envoyée.');
      MI.$$('.conv').forEach(function (b) { b.onclick = function () { sel = b.dataset.id; draw(); }; });
      var a = apps.find(function (x) { return x.id === sel; });
      if (!a) { $('#m-thread').innerHTML = ''; return; }
      var ms = db().msgs.filter(function (m) { return m.app === a.id; });
      $('#m-thread').innerHTML = '<h3 style="margin-top:0">' + esc(who(a)) + '</h3><div class="thread" id="m-box">' + (ms.length ? ms.map(function (m) { return '<div class="bub' + (m.from === user.id ? ' me' : '') + '"><small>' + esc(m.name) + ' · ' + MI.fmtDate(m.at) + '</small>' + esc(m.text) + '</div>'; }).join('') : '<p class="muted small">Aucun message. Écrivez le premier.</p>') + '</div><form id="m-form"><label for="m-text" class="sr-only">Message</label><textarea id="m-text" maxlength="1000" placeholder="Votre message…" required></textarea><button class="btn" style="margin-top:8px" type="submit">Envoyer</button></form>';
      var bx = $('#m-box'); bx.scrollTop = bx.scrollHeight;
      $('#m-form').onsubmit = function (e) { e.preventDefault(); var t = $('#m-text').value.trim(); if (!t) return; var d = db(); d.msgs.push({ app: a.id, from: user.id, name: user.first || user.email, text: t, at: new Date().toISOString() }); put(d); draw(); };
    }
    draw();
  };

  /* ----- Abonnements, commissions, frais de paiement (valeurs indicatives, à adapter) ----- */
  var PLANS = { free: { n: 'Découverte', p: 0, r: 10 }, pro: { n: 'Pro', p: 49, r: 7 }, premium: { n: 'Premium', p: 129, r: 5 } };
  var FEE_PCT = 2.5, FEE_FIX = 0.5; /* frais de paiement en ligne : 2,5 % + 0,5 DT par transaction (hypothèse) */
  function disc(pts) { return pts >= 250 ? 2 : pts >= 100 ? 1 : 0; }
  function getPlan(uid) { var d = db(); return (d.plans || {})[uid] || 'free'; }
  MI.setPlan = function (uid, p) { var d = db(); d.plans = d.plans || {}; d.plans[uid] = p; put(d); };
  var isDone = function (a) { return a.status === 'completed'; };
  var dt = function (x) { return x.toFixed(2).replace('.', ',') + ' DT'; };
  function cPts(jobs, apps, d) {
    var n = function (s) { return apps.filter(function (a) { return s.indexOf(a.status) > -1; }).length; };
    var given = d.rates.filter(function (r) { return r.by === 'company' && apps.some(function (a) { return a.id === r.app; }); }).length;
    return jobs.length * 10 + n(['accepted', 'completed']) * 10 + n(['completed']) * 30 + given * 5;
  }
  function calc(a, pk, pts) {
    var b = Number(a.job && a.job.budget) || 0, rate = Math.max(0, PLANS[pk].r - disc(pts));
    return { b: b, rate: rate, com: b * rate / 100, fee: b > 0 ? b * FEE_PCT / 100 + FEE_FIX : 0 };
  }
  function billing(user, apps, pts) {
    var pk = getPlan(user.id), P = PLANS[pk], dn = apps.filter(isDone), tot = 0;
    var rows = dn.map(function (a) { var c = calc(a, pk, pts); tot += c.com; return '<tr><td>' + esc(a.job.title) + '</td><td>' + dt(c.b) + '</td><td>' + c.rate + ' %</td><td>' + dt(c.com) + '</td></tr>'; }).join('');
    return '<div class="panel"><h3><img class="ico" src="assets/img/ico-money.svg" alt="">Abonnement et commissions</h3><p>Abonnement actuel : <b>' + P.n + '</b> (' + P.p + ' DT / mois) · <a href="tarifs.html">Changer d’abonnement</a></p>' +
      '<p class="small muted">Commission sur chaque mission réalisée : ' + P.r + ' % (abonnement) − ' + disc(pts) + ' point(s) (fidélité) = <b>' + Math.max(0, P.r - disc(pts)) + ' %</b> du montant de la mission.</p>' +
      (dn.length ? '<div class="table-wrap"><table><thead><tr><th>Mission réalisée</th><th>Montant</th><th>Taux</th><th>Commission</th></tr></thead><tbody>' + rows + '</tbody></table></div><p><b>Total des commissions : ' + dt(tot) + '</b></p>' : '<p class="muted small">Aucune mission réalisée pour le moment.</p>') + '</div>';
  }
  async function finance(after) {
    if (!MI.api.adminApps) return;
    var apps = await MI.api.adminApps(), jobs = await MI.api.adminJobs(), users = await MI.api.adminUsers(), d = db();
    var key = function (j) { return j.company_id || j.company_name; };
    var com = 0, fee = 0, sub = 0, rows = '';
    apps.filter(isDone).forEach(function (a) {
      var k = key(a.job), pk = getPlan(k), pts = cPts(jobs.filter(function (j) { return key(j) === k; }), apps.filter(function (x) { return x.job && key(x.job) === k; }), d), c = calc(a, pk, pts);
      com += c.com; fee += c.fee;
      rows += '<tr><td>' + esc(a.job.title) + '</td><td>' + esc(a.job.company_name) + '</td><td>' + dt(c.b) + '</td><td>' + c.rate + ' %</td><td>' + dt(c.com) + '</td><td>' + dt(c.fee) + '</td></tr>';
    });
    users.filter(function (u) { return u.account_type === 'company'; }).forEach(function (u) { sub += PLANS[getPlan(u.id)].p; });
    var box = document.createElement('div'); after.after(box);
    box.innerHTML = '<div class="panel"><h3><img class="ico" src="assets/img/ico-money.svg" alt="">Finances de la plateforme</h3><div class="tile-row">' +
      [['Commissions', dt(com)], ['Abonnements / mois', dt(sub)], ['Frais de paiement en ligne', dt(fee)], ['Résultat net', dt(com + sub - fee)]].map(function (t) { return '<div class="tile"><strong>' + t[1] + '</strong><span>' + t[0] + '</span></div>'; }).join('') + '</div>' +
      (rows ? '<div class="table-wrap"><table><thead><tr><th>Mission</th><th>Entreprise</th><th>Montant</th><th>Taux</th><th>Commission</th><th>Frais paiement</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<p class="muted small">Aucune mission réalisée.</p>') +
      '<p class="small muted">Frais de paiement en ligne estimés à ' + FEE_PCT + ' % + ' + FEE_FIX + ' DT par transaction (hypothèse à adapter). Résultat net = commissions + abonnements − frais.</p></div>';
  }
  /* ----- Dépôt du CV (PDF) et consultation par les entreprises ----- */
  wrap('initCvPage', async function (user) {
    if (user.type !== 'student' || !$('#cv-form')) return;
    var box = document.createElement('div'); box.style.gridColumn = '1/-1'; $('.cv-layout').prepend(box);
    function take(file) {
      if (!file) return;
      if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') { MI.toast('Seuls les fichiers PDF sont acceptés.'); return; }
      if (file.size > 1.5 * 1024 * 1024) { MI.toast('Fichier trop lourd (1,5 Mo maximum).'); return; }
      var r = new FileReader();
      r.onload = function () {
        var d = db(); d.files = d.files || {}; d.files[user.id] = { name: file.name, data: r.result, at: new Date().toISOString() }; put(d);
        if (!(db().files || {})[user.id]) { MI.toast('Enregistrement impossible (mémoire du navigateur pleine).'); return; }
        MI.toast('CV ajouté.'); draw();
      };
      r.readAsDataURL(file);
    }
    function draw() {
      var f = (db().files || {})[user.id];
      box.innerHTML = '<div class="panel" id="cv-drop" style="border:2px dashed #9b6fd0;text-align:center"><h3 style="margin-top:0">Déposez votre CV (PDF)</h3><p class="muted small">Glissez votre fichier ici ou cliquez sur le bouton. PDF, 1,5 Mo maximum. Les entreprises auxquelles vous postulez pourront le consulter et le télécharger.</p>' +
        (f ? '<p><b>' + esc(f.name) + '</b> · ajouté le ' + MI.fmtDate(f.at) + '</p><button class="btn ghost sm" id="cv-rm" type="button">Supprimer</button> ' : '') +
        '<button class="btn sm" id="cv-pick" type="button">' + (f ? 'Remplacer' : 'Choisir un fichier') + '</button><input type="file" id="cv-file" accept="application/pdf,.pdf" hidden></div>';
      var z = $('#cv-drop'), inp = $('#cv-file');
      $('#cv-pick').onclick = function () { inp.click(); };
      inp.onchange = function () { take(inp.files[0]); };
      z.ondragover = function (e) { e.preventDefault(); z.style.background = '#f4effb'; };
      z.ondragleave = function () { z.style.background = ''; };
      z.ondrop = function (e) { e.preventDefault(); z.style.background = ''; take(e.dataTransfer.files[0]); };
      var rm = $('#cv-rm'); if (rm) rm.onclick = function () { var d = db(); if (d.files) delete d.files[user.id]; put(d); draw(); };
    }
    draw();
  });
  function cvModal(a, apps) {
    var s = a.student || {}, d = db(), f = (d.files || {})[a.student_id];
    var rt = d.rates.filter(function (r) { return r.by === 'company' && apps.some(function (x) { return x.id === r.app && x.student_id === a.student_id; }); });
    var lv = [s.level, s.study_status].filter(Boolean).join(' · ');
    var h = '<div class="cv-sheet"><h1>' + esc(sName(a)) + '</h1><div class="sub">' + esc(s.headline || '') + '</div><div class="small muted">' + [s.email, s.phone, s.city, s.links].filter(Boolean).map(esc).join(' · ') + '</div>';
    if (rt.length) h += '<p>' + stars(rt.reduce(function (t, r) { return t + r.stars; }, 0) / rt.length) + ' <span class="small muted">' + (rt.reduce(function (t, r) { return t + r.stars; }, 0) / rt.length).toFixed(1) + '/5 (' + rt.length + ' évaluation(s))</span></p>';
    if (s.bio) h += '<h2>Profil</h2><p>' + esc(s.bio) + '</p>';
    if ((s.education || []).length || lv) h += '<h2>Formation</h2>' + (s.education || []).map(function (e) { return '<div class="item"><b>' + esc(e.degree) + '</b>' + esc(e.school) + (e.years ? ' — ' + esc(e.years) : '') + '</div>'; }).join('') + (lv ? '<div class="small muted">' + esc(lv) + (s.school ? ' — ' + esc(s.school) : '') + '</div>' : '');
    if ((s.experiences || []).length) h += '<h2>Expériences</h2>' + s.experiences.map(function (e) { return '<div class="item"><b>' + esc(e.role) + '</b>' + esc(e.org) + (e.period ? ' — ' + esc(e.period) : '') + '</div>'; }).join('');
    if ((s.skills || []).length) h += '<h2>Compétences</h2><p>' + s.skills.map(esc).join(' · ') + '</p>';
    if ((s.languages || []).length) h += '<h2>Langues</h2><p>' + s.languages.map(esc).join(' · ') + '</p>';
    h += '</div>' + (f ? '<p style="margin-top:12px"><a class="btn" id="cvm-dl" download="' + esc(f.name) + '">Télécharger le CV déposé (PDF)</a></p>' : '<p class="small muted" style="margin-top:12px">Ce candidat n’a pas déposé de fichier PDF.</p>');
    var m = document.getElementById('cvmodal'); if (!m) { m = document.createElement('div'); m.id = 'cvmodal'; document.body.appendChild(m); }
    m.className = 'modal-back open';
    m.innerHTML = '<div class="modal"><div class="body"><div class="actions" style="justify-content:space-between"><h3 style="margin:0">CV du candidat</h3><button class="btn ghost sm" id="cvm-x" type="button">Fermer</button></div>' + h + '</div></div>';
    var dl = document.getElementById('cvm-dl'); if (dl) dl.href = f.data;
    var close = function () { m.className = 'modal-back'; m.innerHTML = ''; };
    document.getElementById('cvm-x').onclick = close; m.onclick = function (e) { if (e.target === m) close(); };
  }
  function decorate(apps) {
    MI.$$('#e-apps tbody tr').forEach(function (tr, i) {
      var a = apps[i]; if (!a || tr.querySelector('[data-cv]')) return;
      var b = document.createElement('button'); b.className = 'btn ghost sm'; b.type = 'button'; b.dataset.cv = '1'; b.textContent = 'Voir le CV';
      b.onclick = function () { cvModal(a, apps); }; tr.lastElementChild.appendChild(b);
    });
  }
  /* ----- Session : déconnexion automatique après 15 minutes d'inactivité ----- */
  var IDLE_MS = 15 * 60 * 1000, idleT = null;
  function startIdle() {
    function reset() { clearTimeout(idleT); idleT = setTimeout(async function () { try { await MI.api.signOut(); } catch (e) { } location.href = 'login.html?expired=1'; }, IDLE_MS); }
    ['click', 'keydown', 'mousemove', 'scroll', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, reset, { passive: true }); });
    reset();
  }
  var oldBoot = MI.boot;
  MI.boot = function (page, fn) { return oldBoot.call(this, page, function (user) { if (user) startIdle(); return fn && fn.apply(this, arguments); }); };
  wrap('initLogin', async function () {
    if (MI.param('expired') && $('#l-err')) { $('#l-err').textContent = 'Votre session a expiré après 15 minutes d’inactivité. Reconnectez-vous.'; $('#l-err').hidden = false; }
  });
  MI.sendCodeEmail = async function (to, code) {
    var c = window.MI_EMAIL; if (!c || !c.serviceId || !c.templateId || !c.publicKey) return false;
    var res = await fetch('https://api.emailjs.com/api/v1.0/email/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ service_id: c.serviceId, template_id: c.templateId, user_id: c.publicKey, template_params: { to_email: to, email: to, code: code, app_name: 'MicroIntern' } }) });
    if (!res.ok) throw new Error('Impossible d’envoyer l’e-mail : ' + (await res.text()));
    return true;
  };
  MI.initTarifs = function (user) {
    var cur = user && user.type === 'company' ? getPlan(user.id) : null;
    MI.$$('[data-plan]').forEach(function (b) {
      var k = b.dataset.plan; if (k === cur) { b.textContent = 'Abonnement actuel'; b.disabled = true; }
      b.onclick = function () {
        if (!user) { location.href = 'signup.html?type=company'; return; }
        if (user.type !== 'company') { MI.toast('Les abonnements sont réservés aux comptes entreprise.'); return; }
        MI.setPlan(user.id, k); MI.toast('Abonnement ' + PLANS[k].n + ' activé (simulation, aucun paiement réel).'); setTimeout(function () { location.href = 'entreprise.html'; }, 900);
      };
    });
  };
})(window.MI);
