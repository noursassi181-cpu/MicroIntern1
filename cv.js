/* cv.js — éditeur de CV : aperçu en direct, score qualité, conseils, missions terminées ajoutées automatiquement. */
(function (MI) {
  MI.initCvPage = async function (user) {
    if (!MI.require(user, function (u) { return u && u.type === 'student'; })) return;
    var $ = MI.$, esc = MI.esc;
    var p = await MI.api.getProfile(); var apps = await MI.api.myApps();
    var done = apps.filter(function (a) { return a.status === 'completed' && a.job; });
    var edu = (p.education || []).slice(), exp = (p.experiences || []).slice();

    $('#f-level').innerHTML = '<option value="">— Niveau —</option>' + MI.LEVELS.map(function (l) { return '<option>' + esc(l) + '</option>'; }).join('');
    $('#f-study').innerHTML = '<option value="">— Statut —</option>' + MI.STUDY.map(function (l) { return '<option>' + esc(l) + '</option>'; }).join('');
    $('#f-field').innerHTML = '<option value="">— Domaine —</option>' + MI.CATEGORIES.map(function (c) { return '<option value="' + c.id + '">' + esc(c.label) + '</option>'; }).join('');
    var map = { first_name: 'f-first', last_name: 'f-last', headline: 'f-headline', level: 'f-level', study_status: 'f-study', field: 'f-field', school: 'f-school', city: 'f-city', phone: 'f-phone', bio: 'f-bio', links: 'f-links' };
    Object.keys(map).forEach(function (k) { $('#' + map[k]).value = p[k] || ''; });
    $('#f-skills').value = (p.skills || []).join(', '); $('#f-langs').value = (p.languages || []).join(', ');

    function rows(list, box, fields, ph) {
      box.innerHTML = list.map(function (it, i) {
        return '<div class="r" data-i="' + i + '">' + fields.map(function (f, j) { return '<input type="text" data-k="' + f + '" placeholder="' + ph[j] + '" aria-label="' + ph[j] + '" value="' + esc(it[f] || '') + '">'; }).join('') + '<button type="button" class="btn danger sm" data-del="' + i + '" aria-label="Supprimer">×</button></div>';
      }).join('');
      box.querySelectorAll('input').forEach(function (inp) { inp.oninput = function () { list[+inp.parentNode.dataset.i][inp.dataset.k] = inp.value; render(); }; });
      box.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { list.splice(+b.dataset.del, 1); drawRows(); render(); }; });
    }
    function drawRows() {
      rows(edu, $('#edu-list'), ['degree', 'school', 'years'], ['Diplôme', 'École / université', 'Années']);
      rows(exp, $('#exp-list'), ['role', 'org', 'period'], ['Poste / mission', 'Organisation', 'Période']);
    }
    $('#add-edu').onclick = function () { edu.push({ degree: '', school: '', years: '' }); drawRows(); };
    $('#add-exp').onclick = function () { exp.push({ role: '', org: '', period: '', desc: '' }); drawRows(); };

    function read() {
      var o = {}; Object.keys(map).forEach(function (k) { o[k] = $('#' + map[k]).value.trim(); });
      o.skills = MI.csv($('#f-skills').value); o.languages = MI.csv($('#f-langs').value);
      o.education = edu.filter(function (e) { return e.degree || e.school; }); o.experiences = exp.filter(function (e) { return e.role || e.org; });
      return o;
    }

    function analyse(o) {
      var s = 0, tips = [];
      function chk(ok, pts, tip) { if (ok) s += pts; else tips.push(tip); }
      chk(o.headline.length >= 15, 10, 'Ajoutez un titre professionnel clair (ex. « Étudiante en Master Finance, à la recherche d’un stage »).');
      chk(o.bio.length >= 150 && o.bio.length <= 600, 15, o.bio.length < 150 ? 'Rédigez un résumé de 150 à 600 caractères (utilisez le bouton « Générer un résumé »).' : 'Raccourcissez votre résumé (600 caractères maximum).');
      chk(o.skills.length >= 5, 15, 'Listez au moins 5 compétences précises (outils, logiciels, techniques).');
      chk(o.education.length >= 1, 10, 'Ajoutez votre formation actuelle.');
      chk(o.experiences.length + done.length >= 1, 20, 'Ajoutez une expérience : réalisez une mission sur MicroIntern, elle s’ajoutera automatiquement.');
      chk(o.languages.length >= 2, 10, 'Indiquez vos langues (au moins 2).');
      chk(!!(o.phone || user.email) && !!o.city, 10, 'Renseignez votre ville et un moyen de contact.');
      chk(!!o.links, 10, 'Ajoutez un lien (LinkedIn, GitHub, portfolio).');
      return { score: s, tips: tips };
    }

    function render() {
      var o = read(), a = analyse(o);
      var name = (o.first_name + ' ' + o.last_name).trim() || 'Votre nom';
      var lv = [o.level, o.study_status].filter(Boolean).join(' · ');
      var html = '<h1>' + esc(name) + '</h1><div class="sub">' + esc(o.headline || 'Titre professionnel') + '</div>' +
        '<div class="small muted">' + [user.email, o.phone, o.city, o.links].filter(Boolean).map(esc).join(' · ') + '</div>';
      if (o.bio) html += '<h2>Profil</h2><p>' + esc(o.bio) + '</p>';
      if (o.education.length || lv) {
        html += '<h2>Formation</h2>' + (o.education.length ? o.education.map(function (e) { return '<div class="item"><b>' + esc(e.degree) + '</b>' + esc(e.school) + (e.years ? ' — ' + esc(e.years) : '') + '</div>'; }).join('') : '') + (lv ? '<div class="small muted">' + esc(lv) + (o.field ? ' — ' + esc(MI.catLabel(o.field)) : '') + '</div>' : '');
      }
      if (done.length || o.experiences.length) {
        html += '<h2>Expériences</h2>';
        html += done.map(function (a) { return '<div class="item"><b>' + esc(a.job.title) + '<span class="badge">Vérifiée MicroIntern</span></b>' + esc(a.job.company_name) + ' — ' + esc(MI.TYPES[a.job.type] || '') + ' — ' + MI.fmtDate(a.completed_at || a.created_at) + '<div class="small muted">' + esc((a.job.skills || []).join(', ')) + '</div></div>'; }).join('');
        html += o.experiences.map(function (e) { return '<div class="item"><b>' + esc(e.role) + '</b>' + esc(e.org) + (e.period ? ' — ' + esc(e.period) : '') + '</div>'; }).join('');
      }
      if (o.skills.length) html += '<h2>Compétences</h2><p>' + o.skills.map(esc).join(' · ') + '</p>';
      if (o.languages.length) html += '<h2>Langues</h2><p>' + o.languages.map(esc).join(' · ') + '</p>';
      $('#cv-preview').innerHTML = html;
      $('#cv-score-num').textContent = a.score + ' / 100';
      $('#cv-score-bar').style.width = a.score + '%';
      $('#cv-tips').innerHTML = a.tips.length ? a.tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') : '<li>Votre CV est complet. Pensez à le relire et à l’adapter à chaque offre.</li>';
      $('#cv-done').textContent = done.length ? done.length + ' mission' + (done.length > 1 ? 's' : '') + ' terminée' + (done.length > 1 ? 's' : '') + ' ajoutée' + (done.length > 1 ? 's' : '') + ' automatiquement à votre CV.' : 'Aucune mission terminée pour l’instant : chaque mission validée par une entreprise s’ajoutera ici.';
    }

    $('#gen-bio').onclick = function () {
      var o = read(); var parts = [];
      var who = ((o.study_status === 'Diplômé(e)' ? 'Diplômé(e)' : 'Étudiant(e)') + ' en ' + (o.level || 'formation') + (o.field ? ' ' + MI.catLabel(o.field).toLowerCase() : '') + (o.school ? ' à ' + o.school : '')).trim() + '.';
      parts.push(who);
      if (o.skills.length) parts.push('Compétences clés : ' + o.skills.slice(0, 5).join(', ') + '.');
      if (done.length) parts.push(done.length + ' mission' + (done.length > 1 ? 's' : '') + ' réalisée' + (done.length > 1 ? 's' : '') + ' pour des entreprises via MicroIntern.');
      parts.push('Rigoureux(se), motivé(e) et orienté(e) résultats, je recherche une mission ou un stage pour mettre mes compétences en pratique.');
      $('#f-bio').value = parts.join(' '); render(); MI.toast('Résumé généré : relisez-le et personnalisez-le.');
    };
    $('#cv-print').onclick = function () { window.print(); };
    $('#cv-form').addEventListener('input', render);
    $('#cv-form').onsubmit = async function (e) {
      e.preventDefault(); var btn = $('#cv-save'); btn.disabled = true;
      try { await MI.api.saveProfile(read()); MI.toast('CV enregistré.'); } catch (err) { MI.toast(MI.errMsg(err), true); } finally { btn.disabled = false; }
    };
    drawRows(); render();
  };
})(window.MI);
