/* interview.js — simulateur d'entretien. L'analyse est automatique et locale (règles : mots-clés,
   structure, clarté, exemples). Ce n'est pas un modèle de langage : voir README pour le brancher à une vraie IA. */
(function (MI) {
  var norm = function (s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' '); };
  var clamp = function (x) { return Math.max(0, Math.min(10, x)); };

  var COMMON = [
    { q: 'Présentez-vous en une minute : votre parcours, vos études et ce que vous recherchez.', kw: ['etudiant', 'etudes', 'licence', 'master', 'ingenieur', 'stage', 'competences', 'projet', 'recherche', 'objectif'], star: false, tip: 'Structurez en 3 temps : qui vous êtes, ce que vous savez faire, ce que vous cherchez.' },
    { q: 'Racontez une situation où vous avez dû résoudre un problème ou travailler sous pression. Que s’est-il passé ?', kw: ['situation', 'probleme', 'equipe', 'j ai', 'resultat', 'delai', 'solution'], star: true, tip: 'Utilisez la méthode STAR : Situation, Tâche, Action, Résultat (avec un chiffre si possible).' }
  ];
  var BANK = {
    marketing: [
      { q: 'Comment mesureriez-vous la performance d’une campagne sur les réseaux sociaux ?', kw: ['kpi', 'taux', 'engagement', 'conversion', 'portee', 'impressions', 'cout', 'analytics'], tip: 'Citez des indicateurs précis (taux d’engagement, coût par clic, conversions).' },
      { q: 'Quelle est la différence entre SEO et SEA ? Quand utiliser l’un ou l’autre ?', kw: ['referencement', 'naturel', 'payant', 'google', 'mots cles', 'budget', 'long terme', 'ads'], tip: 'Comparez le délai, le coût et la durabilité des résultats.' },
      { q: 'Comment définiriez-vous la cible d’une marque qui lance un nouveau produit ?', kw: ['persona', 'cible', 'segment', 'etude', 'besoins', 'age', 'comportement', 'concurrence'], tip: 'Parlez de personas, de segmentation et d’études de marché.' },
      { q: 'Décrivez un contenu que vous créeriez pour une marque locale avec un petit budget.', kw: ['contenu', 'audience', 'format', 'video', 'calendrier', 'storytelling', 'reseaux', 'budget'], tip: 'Justifiez le format et le canal choisis par rapport à l’audience.' }
    ],
    webdesign: [
      { q: 'Quelles étapes suivez-vous pour concevoir l’interface d’une application ?', kw: ['recherche', 'wireframe', 'maquette', 'prototype', 'utilisateur', 'test', 'figma', 'ux'], tip: 'Allez de la recherche utilisateur jusqu’au test du prototype.' },
      { q: 'Comment rendez-vous un site accessible et lisible sur mobile ?', kw: ['responsive', 'contraste', 'accessibilite', 'taille', 'mobile', 'navigation', 'wcag', 'grille'], tip: 'Mentionnez contraste, tailles de police, navigation clavier et responsive.' },
      { q: 'Quelle est la différence entre UX et UI ?', kw: ['experience', 'interface', 'parcours', 'visuel', 'utilisabilite', 'ergonomie', 'usage'], tip: 'UX = parcours et usage ; UI = apparence et composants.' },
      { q: 'Un client n’aime pas votre maquette. Comment réagissez-vous ?', kw: ['ecoute', 'feedback', 'comprendre', 'objectif', 'iteration', 'proposer', 'argument', 'client'], tip: 'Montrez que vous écoutez, reformulez le besoin et proposez une itération.' }
    ],
    dev: [
      { q: 'Expliquez la différence entre une base de données SQL et NoSQL.', kw: ['relationnelle', 'tables', 'schema', 'requetes', 'json', 'documents', 'scalabilite', 'transactions'], tip: 'Comparez structure, cohérence et cas d’usage.' },
      { q: 'Comment organisez-vous et testez-vous votre code dans un projet d’équipe ?', kw: ['git', 'branche', 'test', 'revue', 'commit', 'documentation', 'merge', 'ci'], tip: 'Parlez de Git, de revues de code et de tests.' },
      { q: 'Décrivez un projet technique que vous avez réalisé : choix, difficultés, résultat.', kw: ['projet', 'langage', 'framework', 'difficulte', 'solution', 'base de donnees', 'resultat', 'api'], tip: 'Expliquez vos choix techniques et ce que vous avez appris.' },
      { q: 'Comment déboguez-vous une erreur que vous ne comprenez pas ?', kw: ['reproduire', 'logs', 'console', 'isoler', 'hypothese', 'documentation', 'test', 'recherche'], tip: 'Décrivez une méthode : reproduire, isoler, formuler une hypothèse, vérifier.' }
    ],
    finance: [
      { q: 'Quelle est la différence entre le bilan et le compte de résultat ?', kw: ['patrimoine', 'actif', 'passif', 'charges', 'produits', 'resultat', 'exercice', 'date'], tip: 'Le bilan est une photo à une date ; le compte de résultat décrit une période.' },
      { q: 'Comment analysez-vous la santé financière d’une PME ?', kw: ['ratios', 'liquidite', 'endettement', 'rentabilite', 'tresorerie', 'chiffre d affaires', 'marge', 'bfr'], tip: 'Citez quelques ratios : liquidité, rentabilité, endettement.' },
      { q: 'Comment assurez-vous la fiabilité des chiffres que vous saisissez ?', kw: ['verification', 'rapprochement', 'controle', 'justificatif', 'rigueur', 'double', 'excel', 'erreur'], tip: 'Parlez de contrôles, de justificatifs et de rapprochements.' },
      { q: 'Comment présenteriez-vous un budget à un responsable non financier ?', kw: ['clair', 'synthese', 'graphique', 'hypotheses', 'ecart', 'objectif', 'simple', 'indicateurs'], tip: 'Simplifiez : 3 chiffres clés, un graphique, les hypothèses.' }
    ],
    translation: [
      { q: 'Comment traduisez-vous un terme technique que vous ne connaissez pas ?', kw: ['glossaire', 'recherche', 'contexte', 'terminologie', 'source', 'dictionnaire', 'client', 'coherence'], tip: 'Citez recherche terminologique, glossaire et validation par le client.' },
      { q: 'Quelle est la différence entre traduire mot à mot et adapter un texte au public visé ?', kw: ['contexte', 'culture', 'sens', 'ton', 'public', 'registre', 'naturel', 'localisation'], tip: 'Parlez du sens, du registre et de la localisation.' },
      { q: 'Comment relisez-vous votre traduction avant de la livrer ?', kw: ['relecture', 'orthographe', 'coherence', 'outils', 'pause', 'comparaison', 'qualite', 'delai'], tip: 'Décrivez plusieurs passes de relecture.' },
      { q: 'Comment gérez-vous un délai très serré sur un long document ?', kw: ['planning', 'priorites', 'decouper', 'outil', 'memoire', 'communication', 'delai', 'qualite'], tip: 'Planifiez, découpez et prévenez le client si nécessaire.' }
    ],
    support: [
      { q: 'Un client est mécontent et en colère. Comment réagissez-vous ?', kw: ['ecoute', 'calme', 'empathie', 'reformuler', 'solution', 'excuses', 'suivi', 'comprendre'], tip: 'Écoutez, reformulez, proposez une solution, puis assurez le suivi.' },
      { q: 'Comment priorisez-vous plusieurs demandes clients en même temps ?', kw: ['urgence', 'priorite', 'impact', 'delai', 'ticket', 'file', 'organiser', 'communication'], tip: 'Expliquez vos critères : urgence, impact, engagement de délai.' },
      { q: 'Que faites-vous quand vous ne connaissez pas la réponse à la question d’un client ?', kw: ['verifier', 'collegue', 'base de connaissances', 'honnete', 'rappeler', 'escalade', 'documentation', 'delai'], tip: 'Soyez honnête, cherchez la réponse, rappelez dans un délai annoncé.' },
      { q: 'Quelles qualités sont essentielles pour un bon conseiller client ?', kw: ['patience', 'ecoute', 'clarte', 'empathie', 'rigueur', 'reactivite', 'communication', 'exemple'], tip: 'Illustrez chaque qualité par un exemple vécu.' }
    ],
    data: [
      { q: 'Comment nettoyez-vous un jeu de données avec des valeurs manquantes et des doublons ?', kw: ['doublons', 'manquantes', 'imputation', 'outliers', 'format', 'pandas', 'verification', 'nettoyage'], tip: 'Détaillez les étapes : audit, traitement, vérification.' },
      { q: 'Quel type de graphique choisiriez-vous pour montrer une évolution dans le temps ? Pourquoi ?', kw: ['courbe', 'temps', 'tendance', 'barres', 'lisibilite', 'axe', 'audience', 'message'], tip: 'Reliez le choix du graphique au message à faire passer.' },
      { q: 'Expliquez simplement ce qu’est une corrélation et pourquoi elle n’implique pas une causalité.', kw: ['relation', 'variables', 'cause', 'correlation', 'exemple', 'facteur', 'hasard', 'lien'], tip: 'Donnez un exemple concret.' },
      { q: 'Comment présenteriez-vous vos résultats à un public non technique ?', kw: ['simple', 'synthese', 'visuel', 'recommandation', 'message', 'chiffres', 'public', 'decision'], tip: 'Commencez par la conclusion, puis un visuel, puis une recommandation.' }
    ],
    design: [
      { q: 'Comment concevez-vous un logo pour une petite entreprise ?', kw: ['brief', 'identite', 'recherche', 'croquis', 'declinaison', 'couleurs', 'typographie', 'client'], tip: 'Partez du brief et de l’identité, puis croquis, déclinaisons et validation.' },
      { q: 'Comment choisissez-vous une palette de couleurs et des polices ?', kw: ['contraste', 'identite', 'lisibilite', 'emotion', 'coherence', 'hierarchie', 'public', 'charte'], tip: 'Parlez de lisibilité, de cohérence et de la charte.' },
      { q: 'Comment gérez-vous les retours multiples et contradictoires sur un visuel ?', kw: ['priorites', 'objectif', 'centraliser', 'decideur', 'iteration', 'feedback', 'versions', 'dialogue'], tip: 'Centralisez les retours et recentrez sur l’objectif.' },
      { q: 'Quels outils utilisez-vous et comment préparez-vous vos fichiers pour l’impression ou le web ?', kw: ['illustrator', 'photoshop', 'figma', 'cmjn', 'rvb', 'resolution', 'export', 'vectoriel'], tip: 'Précisez formats, résolution et modes colorimétriques.' }
    ],
    general: [
      { q: 'Pourquoi souhaitez-vous travailler dans ce domaine ?', kw: ['passion', 'interet', 'competences', 'projet', 'apprendre', 'objectif', 'avenir', 'experience'], tip: 'Reliez votre motivation à des actions concrètes.' },
      { q: 'Quels sont vos points forts et vos axes d’amélioration ?', kw: ['force', 'faiblesse', 'exemple', 'ameliorer', 'progresser', 'travail', 'equipe', 'rigueur'], tip: 'Donnez des exemples et montrez ce que vous faites pour progresser.' },
      { q: 'Où vous voyez-vous dans cinq ans ?', kw: ['evolution', 'competences', 'projet', 'responsabilites', 'carriere', 'objectif', 'formation', 'entreprise'], tip: 'Restez réaliste, liez votre projet à l’entreprise.' },
      { q: 'Avez-vous des questions à nous poser sur la mission ?', kw: ['mission', 'equipe', 'outils', 'objectifs', 'accompagnement', 'evolution', 'delai', 'livrables'], tip: 'Préparez toujours 2 questions sur la mission et l’équipe.' }
    ]
  };

  var FILLERS = ['euh', 'genre', 'voila', 'en fait', 'du coup', 'bah', 'enfin bref', 'tu vois', 'quoi'];
  var STRUCT = ['premierement', 'd abord', 'ensuite', 'puis', 'enfin', 'apres', 'finalement', 'resultat', 'donc', 'parce que', 'car', 'afin de', 'pour cela', 'en conclusion', 'situation', 'objectif'];
  var STAR = [['situation', 'contexte', 'lors de', 'quand', 'pendant'], ['mission', 'tache', 'objectif', 'devais', 'fallait', 'responsable'], ['j ai', 'nous avons', 'action', 'mis en place', 'realise', 'organise', 'propose'], ['resultat', 'grace a', 'finalement', 'au final', 'obtenu', 'permis']];

  function evaluate(answer, q) {
    var t = ' ' + norm(answer) + ' ', words = t.trim().split(' ').filter(Boolean).length;
    var len = words < 10 ? words * 0.3 : words < 25 ? 3 + (words - 10) / 15 * 5 : words <= 130 ? 10 : words <= 200 ? 8 : 6;
    var hits = q.kw.filter(function (k) { return t.indexOf(' ' + norm(k) + ' ') > -1 || t.indexOf(norm(k)) > -1; }).length;
    var content = clamp(hits / Math.min(4, q.kw.length) * 10);
    var structure;
    if (q.star) { var c = STAR.filter(function (g) { return g.some(function (w) { return t.indexOf(norm(w)) > -1; }); }).length; structure = clamp(c / 4 * 10); content = clamp((content + structure) / 2 + 1); }
    else { var s = STRUCT.filter(function (w) { return t.indexOf(' ' + w + ' ') > -1; }).length; structure = clamp(s / 3 * 10); }
    var fill = FILLERS.reduce(function (n, f) { return n + (t.split(' ' + f + ' ').length - 1); }, 0);
    var sentences = answer.split(/[.!?]+/).filter(function (x) { return x.trim(); }); var avg = sentences.length ? words / sentences.length : words;
    var clarity = clamp(Math.min(10, len + 1) - fill * 1.5 - (avg > 35 ? 2 : 0));
    var ex = 0; if (/\d/.test(answer)) ex += 4; if (/exemple|notamment|comme /.test(t)) ex += 3; if (/projet|mission|stage|client|equipe|association|universite/.test(t)) ex += 3;
    var examples = clamp(ex);
    var score = Math.round((content * 0.35 + structure * 0.2 + clarity * 0.2 + examples * 0.25) * 10) / 10;
    if (words < 10) score = Math.min(score, 3);
    var fb = [];
    if (words < 25) fb.push('Réponse trop courte : développez (visez 40 à 100 mots).');
    if (words > 180) fb.push('Réponse trop longue : allez à l’essentiel.');
    if (content < 5) fb.push('Ajoutez des éléments clés attendus : ' + q.kw.slice(0, 4).join(', ') + '.');
    if (structure < 5) fb.push(q.star ? 'Suivez la méthode STAR (Situation, Tâche, Action, Résultat).' : 'Structurez avec des connecteurs (d’abord, ensuite, enfin).');
    if (examples < 5) fb.push('Appuyez-vous sur un exemple concret et, si possible, un chiffre.');
    if (fill > 0) fb.push('Évitez les mots de remplissage (' + fill + ' repéré' + (fill > 1 ? 's' : '') + ').');
    if (!fb.length) fb.push('Bonne réponse : claire, structurée et illustrée.');
    return { score: score, metrics: { content: content, structure: structure, clarity: clarity, examples: examples }, feedback: fb, tip: q.tip };
  }

  function buildQuestions(field) {
    var pool = (BANK[field] || BANK.general).slice();
    var extra = BANK.general.slice(0, 1);
    return COMMON.concat(pool.slice(0, 4)).slice(0, 5).concat(extra).slice(0, 6);
  }

  MI.interview = { evaluate: evaluate, buildQuestions: buildQuestions };

  MI.initInterviewPage = async function (user) {
    var $ = MI.$, st = { qs: [], i: 0, res: [], transcript: [], field: '', level: '' };
    $('#iv-field').innerHTML = MI.CATEGORIES.map(function (c) { return '<option value="' + c.id + '">' + MI.esc(c.label) + '</option>'; }).join('') + '<option value="general">Général (tous domaines)</option>';
    $('#iv-level').innerHTML = MI.LEVELS.map(function (l) { return '<option>' + MI.esc(l) + '</option>'; }).join('');
    if (!user) $('#iv-note').innerHTML = '<div class="notice">Vous n’êtes pas connecté : vous pouvez vous entraîner, mais la séance ne sera pas sauvegardée. <a href="login.html?next=interview.html">Se connecter</a></div>';
    var chat = $('#iv-chat');
    function say(cls, html) { var m = document.createElement('div'); m.className = 'msg ' + cls; m.innerHTML = html; chat.appendChild(m); chat.scrollTop = chat.scrollHeight; }
    function ask() {
      var q = st.qs[st.i]; $('#iv-progress').textContent = 'Question ' + (st.i + 1) + ' / ' + st.qs.length;
      $('#iv-progress-bar').style.width = (st.i / st.qs.length * 100) + '%';
      say('bot', '<b>Question ' + (st.i + 1) + '.</b> ' + MI.esc(q.q)); $('#iv-answer').value = ''; $('#iv-answer').focus();
    }
    $('#iv-start').onclick = function () {
      st.field = $('#iv-field').value; st.level = $('#iv-level').value; st.qs = buildQuestions(st.field); st.i = 0; st.res = []; st.transcript = [];
      chat.innerHTML = ''; $('#iv-setup').hidden = true; $('#iv-session').hidden = false; $('#iv-report').hidden = true;
      say('bot', 'Bonjour ! Je suis votre recruteur virtuel. Nous allons simuler un entretien de ' + st.qs.length + ' questions (niveau ' + MI.esc(st.level) + '). Répondez comme à l’oral, en phrases complètes.'); ask();
    };
    async function next(skip) {
      var ans = $('#iv-answer').value.trim(); var q = st.qs[st.i];
      if (!skip && ans.length < 3) { MI.toast('Écrivez votre réponse avant de continuer.', true); return; }
      if (skip) ans = '';
      say('me', ans ? MI.esc(ans) : '<i>(question passée)</i>');
      var r = ans ? evaluate(ans, q) : { score: 0, metrics: { content: 0, structure: 0, clarity: 0, examples: 0 }, feedback: ['Question passée : préparez toujours une réponse, même courte.'], tip: q.tip };
      st.res.push(r); st.transcript.push({ q: q.q, a: ans, score: r.score });
      say('bot', 'Note : <b>' + r.score.toFixed(1) + ' / 10</b><span class="fb">' + r.feedback.map(function (f) { return '• ' + MI.esc(f); }).join('<br>') + '<br><i>Conseil : ' + MI.esc(r.tip) + '</i></span>');
      st.i++;
      if (st.i < st.qs.length) setTimeout(ask, 500); else finish();
    }
    $('#iv-form').onsubmit = function (e) { e.preventDefault(); next(false); };
    $('#iv-skip').onclick = function () { next(true); };

    async function finish() {
      $('#iv-progress-bar').style.width = '100%'; $('#iv-form').hidden = true;
      var avg = function (k) { return st.res.reduce(function (s, r) { return s + r.metrics[k]; }, 0) / st.res.length; };
      var m = { content: avg('content'), structure: avg('structure'), clarity: avg('clarity'), examples: avg('examples') };
      var score = Math.round(st.res.reduce(function (s, r) { return s + r.score; }, 0) / st.res.length * 10) / 10;
      var labels = { content: 'Contenu', structure: 'Structure', clarity: 'Clarté', examples: 'Exemples' };
      var keys = Object.keys(m).sort(function (a, b) { return m[a] - m[b]; });
      var verdict = score >= 8 ? 'Excellent niveau : vous êtes prêt(e) pour un vrai entretien.' : score >= 6 ? 'Bon niveau : quelques points à renforcer.' : score >= 4 ? 'Niveau moyen : entraînez-vous encore avec des exemples concrets.' : 'À travailler : préparez des réponses structurées et illustrées.';
      var rep = $('#iv-report'); rep.hidden = false;
      rep.innerHTML = '<div class="panel"><h2>Résultat de votre entretien</h2><p style="font-size:2rem;margin:0"><b>' + score.toFixed(1) + '</b> / 10</p><p>' + verdict + '</p><div class="bars">' +
        Object.keys(m).map(function (k) { return '<div class="bar"><span>' + labels[k] + '</span><div class="track"><i style="width:' + m[k] * 10 + '%"></i></div><b>' + m[k].toFixed(1) + '</b></div>'; }).join('') +
        '</div><h3 style="margin-top:18px">Axes de progression</h3><ul><li>Priorité : <b>' + labels[keys[0]] + '</b> — ' + ({ content: 'utilisez davantage le vocabulaire du métier.', structure: 'annoncez un plan et utilisez des connecteurs.', clarity: 'faites des phrases courtes, sans mots de remplissage.', examples: 'ajoutez un projet réel et un chiffre.' })[keys[0]] + '</li><li>Point fort : <b>' + labels[keys[3]] + '</b>.</li></ul>' +
        '<p class="small muted" id="iv-saved"></p><div class="actions"><button class="btn" id="iv-again" type="button">Recommencer</button><a class="btn ghost" href="cv.html">Améliorer mon CV</a></div></div>';
      $('#iv-again').onclick = function () { $('#iv-setup').hidden = false; $('#iv-session').hidden = true; $('#iv-report').hidden = true; $('#iv-form').hidden = false; $('#iv-progress-bar').style.width = '0'; };
      if (user) {
        try { await MI.api.saveInterview({ field: st.field, level: st.level, score: score, metrics: m, transcript: st.transcript }); $('#iv-saved').textContent = 'Séance sauvegardée dans votre espace.'; loadHistory(); }
        catch (e) { $('#iv-saved').textContent = 'La séance n’a pas pu être sauvegardée : ' + MI.errMsg(e); }
      } else $('#iv-saved').textContent = 'Connectez-vous pour sauvegarder vos séances.';
    }
    async function loadHistory() {
      if (!user) return; var h = $('#iv-history'); var list = await MI.api.myInterviews();
      h.innerHTML = list.length ? '<div class="table-wrap"><table><thead><tr><th>Date</th><th>Domaine</th><th>Niveau</th><th>Note</th></tr></thead><tbody>' +
        list.map(function (i) { return '<tr><td>' + MI.fmtDate(i.created_at) + '</td><td>' + MI.esc(i.field === 'general' ? 'Général' : MI.catLabel(i.field)) + '</td><td>' + MI.esc(i.level) + '</td><td><b>' + Number(i.score).toFixed(1) + '</b> / 10</td></tr>'; }).join('') + '</tbody></table></div>' : MI.empty('ai', 'Aucune séance pour le moment.');
    }
    loadHistory();
  };
})(window.MI);
