/* ui.js — constantes, helpers, en-tête / pied de page partagés */
window.MI = window.MI || {};
(function (MI) {
  MI.TYPES = { mission: 'Mission', stage: 'Stage', pfe: 'Stage PFE', emploi: 'Emploi' };
  MI.CATEGORIES = [
    { id: 'marketing', label: 'Marketing digital' },
    { id: 'webdesign', label: 'Web design' },
    { id: 'dev', label: 'Développement' },
    { id: 'finance', label: 'Finance & comptabilité' },
    { id: 'translation', label: 'Traduction' },
    { id: 'support', label: 'Service client' },
    { id: 'data', label: 'Data & analyse' },
    { id: 'design', label: 'Design graphique' }
  ];
  MI.LEVELS = ['Licence', 'Master', 'Cycle ingénieur', 'Autre'];
  MI.STUDY = ['En cours d’études', 'Diplômé(e)'];
  MI.JOB_STATUS = { pending: 'En validation', open: 'Publiée', closed: 'Clôturée' };
  MI.APP_STATUS = { sent: 'Envoyée', accepted: 'Acceptée', rejected: 'Refusée', completed: 'Terminée' };

  MI.catLabel = function (id) { var c = MI.CATEGORIES.find(function (x) { return x.id === id; }); return c ? c.label : id; };
  MI.catImg = function (id) { return 'assets/img/cat-' + (MI.CATEGORIES.some(function (c) { return c.id === id; }) ? id : 'dev') + '.svg'; };
  MI.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  MI.$ = function (s, r) { return (r || document).querySelector(s); };
  MI.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  MI.fmtDate = function (d) { if (!d) return ''; var x = new Date(d); return isNaN(x) ? '' : x.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }); };
  MI.param = function (k) { return new URLSearchParams(location.search).get(k); };
  MI.csv = function (s) { return String(s || '').split(/[,;\n]/).map(function (x) { return x.trim(); }).filter(Boolean); };
  MI.errMsg = function (e) {
    var m = (e && (e.message || e.error_description)) || String(e || 'Erreur inconnue');
    if (/Invalid login/i.test(m)) return 'E-mail ou mot de passe incorrect.';
    if (/already registered|already been registered/i.test(m)) return 'Un compte existe déjà avec cet e-mail.';
    if (/Email not confirmed/i.test(m)) return 'Votre e-mail n’est pas encore confirmé. Ouvrez le message de confirmation reçu.';
    if (/duplicate key/i.test(m)) return 'Cette action a déjà été effectuée (doublon).';
    if (/row-level security/i.test(m)) return 'Action refusée : vous n’avez pas les droits nécessaires.';
    if (/Failed to fetch|NetworkError/i.test(m)) return 'Connexion impossible. Vérifiez votre réseau et réessayez.';
    return m;
  };

  MI.toast = function (msg, err) {
    var box = MI.$('#toasts');
    if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.setAttribute('role', 'status'); document.body.appendChild(box); }
    var t = document.createElement('div'); t.className = 'toast' + (err ? ' err' : ''); t.textContent = msg; box.appendChild(t);
    setTimeout(function () { t.remove(); }, 3800);
  };

  MI.empty = function (icon, text) { return '<div class="empty"><img src="assets/img/ico-' + icon + '.svg" alt="">' + MI.esc(text) + '</div>'; };

  /* Garde d'accès côté interface (la vraie sécurité est dans les politiques RLS). */
  MI.require = function (user, cond, redirect) {
    if (cond(user)) return true;
    location.href = redirect || ('login.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search));
    return false;
  };

  function nav(user, page) {
    var items = [
      { h: 'jobs.html', i: 'jobs', t: 'Offres', p: 'jobs' },
      { h: 'jobs.html?type=pfe', i: 'pfe', t: 'Stages PFE', p: 'pfe' }
    ];
    if (!user || user.type === 'student') {
      items.push({ h: 'cv.html', i: 'cv', t: 'Mon CV', p: 'cv' });
      items.push({ h: 'interview.html', i: 'ai', t: 'Entretiens IA', p: 'interview' });
    }
    if (user && user.type === 'company') items.push({ h: 'entreprise.html', i: 'company', t: 'Espace entreprise', p: 'entreprise' });
    if (!user) items.push({ h: 'signup.html?type=company', i: 'company', t: 'Entreprises', p: 'x' });
    if (user) items.push({ h: 'messages.html', i: 'chat', t: 'Messages', p: 'messages' });
    items.push({ h: 'tarifs.html', i: 'money', t: 'Tarifs', p: 'tarifs' });
    items.push({ h: 'index.html#fidelite', i: 'target', t: 'Fidélité', p: 'fidelite' });
    if (user && user.isAdmin) items.push({ h: 'admin.html', i: 'shield', t: 'Admin', p: 'admin' });
    return items.map(function (x) {
      var on = (x.p === page) || (page === 'jobs' && x.p === 'pfe' && MI.param('type') === 'pfe');
      if (page === 'jobs' && MI.param('type') === 'pfe' && x.p === 'jobs') on = false;
      return '<a href="' + x.h + '"' + (on ? ' class="active"' : '') + '><img src="assets/img/ico-' + x.i + '.svg" alt="">' + x.t + '</a>';
    }).join('');
  }

  MI.renderShell = function (user, page) {
    var h = MI.$('#site-header'), f = MI.$('#site-footer');
    var authHtml = user
      ? '<span class="user-chip">' + MI.esc(user.first || user.email) + ' · ' + (user.isAdmin ? 'Admin' : user.type === 'company' ? 'Entreprise' : 'Étudiant') + '</span><a class="btn ghost sm" href="' + (user.type === 'company' ? 'entreprise.html' : 'compte.html') + '">Mon espace</a><button class="btn sm" id="logout-btn" type="button">Déconnexion</button>'
      : '<a class="btn ghost sm" href="login.html">Connexion</a><a class="btn sm" href="signup.html">Inscription</a>';
    var bar = MI.mode === 'demo' ? '<div class="demo-bar">Mode démonstration : les données restent dans ce navigateur. Connectez Supabase pour la mise en ligne (voir SUPABASE.md).</div>' : '';
    if (h) h.outerHTML = bar + '<header class="site-header"><div class="container">' +
      '<a class="brand" href="index.html"><img class="brand-logo" src="assets/img/logo.jpg" alt="MicroIntern"></a>' +
      '<button class="menu-btn" id="menu-btn" aria-label="Menu" type="button">Menu</button>' +
      '<nav class="nav" id="nav" aria-label="Navigation principale">' + nav(user, page) +
      '<span class="auth-m auth">' + authHtml + '</span></nav>' +
      '<div class="auth">' + authHtml + '</div></div></header>';
    if (f) f.outerHTML = '<footer class="site-footer"><div class="container">' +
      '<div><a class="brand" href="index.html"><img class="brand-logo" src="assets/img/logo.jpg" alt="MicroIntern"></a><p style="margin-top:12px">La plateforme qui relie les étudiants et les entreprises pour des missions, stages, PFE et premiers emplois.</p></div>' +
      '<div><h4>Étudiants</h4><a href="jobs.html">Trouver une offre</a><a href="jobs.html?type=pfe">Stages PFE</a><a href="cv.html">Créer mon CV</a><a href="interview.html">Entretien avec l’IA</a></div>' +
      '<div><h4>Entreprises</h4><a href="signup.html?type=company">Publier une offre</a><a href="entreprise.html">Espace entreprise</a></div>' +
      '<div><h4>Plateforme</h4><a href="login.html">Connexion</a><a href="signup.html">Inscription</a><a href="tarifs.html">Tarifs</a><a href="modele.html">Modèle économique</a><a href="messages.html">Messages</a><a href="#" id="open-chat">Poser une question</a></div>' +
      '<div class="copy">© ' + new Date().getFullYear() + ' MicroIntern — Projet 1ère année LIG.<br>Créé par Mayssa Ben Fadhel, Nedhira Boussedra, Nour Sassi et Ela Boussadia.</div></div></footer>';
    var mb = MI.$('#menu-btn'); if (mb) mb.onclick = function () { MI.$('#nav').classList.toggle('open'); };
    MI.$$('#logout-btn').forEach(function (b) { b.onclick = async function () { await MI.api.signOut(); location.href = 'index.html'; }; });
  };

  /* Point d'entrée de chaque page */
  MI.boot = async function (page, cb) {
    var user = null;
    try { user = await MI.api.getUser(); } catch (e) { console.error(e); }
    MI.user = user;
    MI.renderShell(user, page);
    if (MI.initChatbot) MI.initChatbot(user);
    if (cb) { try { await cb(user); } catch (e) { console.error(e); MI.toast(MI.errMsg(e), true); } }
  };
})(window.MI);
