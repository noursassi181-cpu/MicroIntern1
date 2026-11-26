/* chatbot.js — assistant d'aide (FAQ intelligente à mots-clés, fonctionne sans serveur).
   Il répond aux questions sur la plateforme ; il n'utilise pas de modèle de langage externe. */
window.MI = window.MI || {};
(function (MI) {
  var norm = function (s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9\s]/g, ' '); };

  var KB = [
    { k: ['bonjour', 'salut', 'hello', 'bonsoir', 'salam'], a: 'Bonjour ! Je suis l’assistant MicroIntern. Je peux vous expliquer comment chercher une offre, créer votre CV, passer un entretien avec l’IA ou publier une offre d’entreprise.' },
    { k: ['c est quoi', 'microintern', 'plateforme', 'presentation', 'principe', 'fonctionne'], a: 'MicroIntern relie les étudiants et les entreprises : missions ponctuelles, stages, stages PFE et premiers emplois. Les étudiants gagnent de l’expérience (et un revenu), les entreprises trouvent des compétences rapidement.' },
    { k: ['inscri', 'creer un compte', 'compte etudiant', 's inscrire'], a: 'Cliquez sur « Inscription », choisissez « Étudiant », renseignez votre nom, e-mail et mot de passe. Vous complétez ensuite votre profil dans « Mon CV ».', link: ['signup.html', 'Créer mon compte'] },
    { k: ['entreprise', 'recruteur', 'societe', 'publier', 'poster', 'deposer'], a: 'Les entreprises créent un compte « Entreprise », puis publient une offre avec son cahier des charges (objectifs, livrables, contraintes). L’offre est vérifiée par un administrateur avant d’être visible.', link: ['signup.html?type=company', 'Inscription entreprise'] },
    { k: ['cahier des charges', 'cahier de charge', 'brief', 'livrable'], a: 'Le cahier des charges décrit : 1) les objectifs de la mission, 2) les livrables attendus, 3) les contraintes (délais, outils, confidentialité). Plus il est précis, plus vous recevrez de candidatures adaptées.' },
    { k: ['cv', 'curriculum', 'profil'], a: 'Dans « Mon CV », vous saisissez votre parcours : un aperçu se met à jour en direct, avec un score de qualité et des conseils. Chaque mission terminée sur MicroIntern s’ajoute automatiquement à votre CV. Vous pouvez l’imprimer en PDF.', link: ['cv.html', 'Ouvrir mon CV'] },
    { k: ['entretien', 'interview', 'ia ', 'simulation', 'preparer', 'coach'], a: 'La section « Entretiens IA » vous pose 6 questions selon votre domaine, analyse vos réponses (contenu, structure, clarté, exemples) et vous donne une note avec des conseils. Vos séances sont sauvegardées.', link: ['interview.html', 'Passer un entretien'] },
    { k: ['pfe', 'projet de fin', 'fin d etude'], a: 'Les stages PFE sont dans la rubrique « Stages PFE » : filtrez par domaine et niveau (Cycle ingénieur, Master, Licence).', link: ['jobs.html?type=pfe', 'Voir les stages PFE'] },
    { k: ['stage', 'stages'], a: 'Utilisez la page « Offres » et le filtre Type = Stage. Vous pouvez aussi filtrer par domaine, niveau et télétravail.', link: ['jobs.html?type=stage', 'Voir les stages'] },
    { k: ['postuler', 'candidater', 'candidature', 'comment trouver', 'chercher', 'recherche', 'emploi', 'offre'], a: 'Allez sur « Offres », cherchez par mot-clé ou domaine, ouvrez une offre pour lire le cahier des charges, puis cliquez sur « Postuler ». Suivez vos candidatures dans « Mon espace ».', link: ['jobs.html', 'Voir les offres'] },
    { k: ['licence', 'master', 'ingenieur', 'ingenierie', 'niveau', 'etudes', 'diplome'], a: 'Tous les niveaux sont acceptés : Licence, Master, Cycle ingénieur ou étudiants en cours d’études. Vous indiquez votre niveau dans votre profil et pouvez filtrer les offres par niveau.' },
    { k: ['domaine', 'marketing', 'design', 'developpement', 'finance', 'traduction', 'service client', 'data'], a: 'Domaines disponibles : marketing digital, web design, développement, finance, traduction, service client, data et design graphique.', link: ['jobs.html', 'Parcourir par domaine'] },
    { k: ['prix', 'gratuit', 'commission', 'tarif', 'cout', 'abonnement', 'payer', 'paiement'], a: 'L’inscription étudiante est gratuite. Le modèle économique prévoit une commission sur les missions réalisées et des abonnements pour les entreprises. Ce prototype ne traite aucun paiement réel.' },
    { k: ['mot de passe', 'password', 'oublie', 'connexion', 'connecter', 'login'], a: 'Connectez-vous avec votre e-mail et votre mot de passe. La récupération de mot de passe n’est pas encore disponible dans cette version : contactez l’administrateur de la plateforme.', link: ['login.html', 'Connexion'] },
    { k: ['confirmation', 'confirmer', 'email', 'mail', 'verification'], a: 'Après l’inscription, un e-mail de confirmation peut être envoyé. Pensez à vérifier vos courriers indésirables. Sans confirmation, la connexion peut être refusée.' },
    { k: ['admin', 'administrateur', 'moderation', 'valider'], a: 'L’administrateur valide les offres publiées par les entreprises, supprime les contenus inappropriés et suit les statistiques de la plateforme.' },
    { k: ['securite', 'donnees', 'confidentialite', 'rgpd', 'prive'], a: 'Vos données sont protégées par des règles d’accès strictes : seul vous (et l’entreprise à laquelle vous postulez) pouvez voir votre profil de candidature.' },
    { k: ['contact', 'aide', 'support', 'probleme', 'bug', 'humain'], a: 'Pour un problème que je ne sais pas résoudre, contactez l’équipe MicroIntern en décrivant l’erreur rencontrée et la page concernée.' },
    { k: ['merci', 'thanks', 'ok merci'], a: 'Avec plaisir ! N’hésitez pas si vous avez d’autres questions.' }
  ];
  var QUICK = ['Comment postuler ?', 'Créer mon CV', 'Entretien IA', 'Publier une offre', 'Stages PFE'];

  function answer(text) {
    var t = ' ' + norm(text) + ' ', best = null, bs = 0;
    KB.forEach(function (e) {
      var s = 0; e.k.forEach(function (w) { if (t.indexOf(norm(w).trim()) > -1) s += norm(w).length > 4 ? 2 : 1; });
      if (s > bs) { bs = s; best = e; }
    });
    return bs > 0 ? best : null;
  }

  MI.initChatbot = function (user) {
    if (MI.$('#cb-win')) return;
    var fab = document.createElement('button'); fab.className = 'cb-fab'; fab.id = 'cb-fab'; fab.type = 'button';
    fab.innerHTML = '<img src="assets/img/ico-chat.svg" alt="">Aide'; fab.setAttribute('aria-label', 'Ouvrir l’assistant');
    var w = document.createElement('div'); w.className = 'cb-win'; w.id = 'cb-win'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', 'Assistant MicroIntern');
    w.innerHTML = '<div class="cb-head"><img src="assets/img/ico-chat.svg" alt=""><div><strong>Assistant MicroIntern</strong><small>Réponses instantanées</small></div><button type="button" id="cb-x" aria-label="Fermer">×</button></div>' +
      '<div class="cb-body" id="cb-body"></div><div class="cb-quick" id="cb-quick"></div>' +
      '<form class="cb-form" id="cb-form"><input id="cb-in" type="text" placeholder="Posez votre question…" autocomplete="off" aria-label="Votre question"><button type="submit">Envoyer</button></form>';
    document.body.appendChild(fab); document.body.appendChild(w);
    var body = MI.$('#cb-body');
    function add(cls, html) { var m = document.createElement('div'); m.className = 'msg ' + cls; m.innerHTML = html; body.appendChild(m); body.scrollTop = body.scrollHeight; }
    function bot(e) { add('bot', MI.esc(e.a) + (e.link ? '<span class="fb"><a href="' + e.link[0] + '">' + MI.esc(e.link[1]) + ' →</a></span>' : '')); }
    function send(text) {
      text = text.trim(); if (!text) return; add('me', MI.esc(text));
      setTimeout(function () {
        var e = answer(text);
        if (e) bot(e); else add('bot', 'Je n’ai pas bien compris. Essayez avec des mots-clés comme : CV, postuler, entretien, PFE, entreprise, cahier des charges, inscription.');
      }, 350);
    }
    var greet = user ? 'Bonjour ' + MI.esc(user.first || '') + ' ! Comment puis-je vous aider ?' : 'Bonjour ! Posez-moi une question sur MicroIntern ou choisissez un sujet ci-dessous.';
    add('bot', greet);
    MI.$('#cb-quick').innerHTML = QUICK.map(function (q) { return '<button type="button">' + MI.esc(q) + '</button>'; }).join('');
    MI.$$('#cb-quick button').forEach(function (b) { b.onclick = function () { send(b.textContent); }; });
    var toggle = function (open) { w.classList.toggle('open', open); if (open) MI.$('#cb-in').focus(); };
    fab.onclick = function () { toggle(!w.classList.contains('open')); };
    MI.$('#cb-x').onclick = function () { toggle(false); };
    MI.$('#cb-form').onsubmit = function (e) { e.preventDefault(); var i = MI.$('#cb-in'); send(i.value); i.value = ''; };
    var oc = MI.$('#open-chat'); if (oc) oc.onclick = function (e) { e.preventDefault(); toggle(true); };
  };
})(window.MI);
