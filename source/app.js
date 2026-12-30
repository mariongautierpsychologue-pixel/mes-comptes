{
const B = Banque, { CATS } = B, CLE = 'mes-comptes'
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';')
const nf = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }), nf0 = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
const eur = c => nf.format((c || 0) / 100), rond = c => nf0.format(Math.round((c || 0) / 100))
const p2 = n => String(n).padStart(2, '0'), auj = () => { const d = new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) }
const decale = (m, k) => { const [y, n] = m.split('-').map(Number), i = y * 12 + n - 1 + k; return Math.floor(i / 12) + '-' + p2(i % 12 + 1) }
const cap = s => s && s[0].toUpperCase() + s.slice(1), nomMois = (m, o = { month: 'long', year: 'numeric' }) => new Date(+m.slice(0, 4), m.slice(5) - 1, 1).toLocaleDateString('fr-FR', o)
const dFr = d => d.slice(8) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4), joli = s => s.toLowerCase().replace(/(^|\s)\S/g, x => x.toUpperCase())
const s_ = (n, mot) => n.toLocaleString('fr-FR') + ' ' + mot.split(' ').map(x => x + (n > 1 ? 's' : '')).join(' ')
const vide = () => ({ format: 'mes-comptes', v: 1, comptes: {}, ops: {}, regles: {}, budgets: {}, sauve: null })
const valide = j => j?.format === 'mes-comptes' && ['comptes', 'ops', 'regles', 'budgets'].every(k => j[k] && typeof j[k] === 'object' && !Array.isArray(j[k])) &&
  Object.entries(j.comptes).every(([id, c]) => /^\w{1,40}$/.test(id) && c && typeof c.nom === 'string') && Object.entries(j.ops).every(([id, o]) => /^[\w-]{1,100}$/.test(id) && o && Object.hasOwn(j.comptes, o.a) && B.date(o.d) === o.d && Number.isInteger(o.c) && typeof o.l === 'string' && (!o.k || CATS[o.k]))

// --- État et enregistrement
let E = vide(), demo = false, bloque = '', per = null, compte = '', cat = '', cherche = '', limite = 60, toutVoir = false, L = [], T = []
try { const t = localStorage.getItem(CLE); if (t) { const j = JSON.parse(t); if (valide(j)) E = j; else throw 0 } }
catch (e) { bloque = e === 0 || e instanceof SyntaxError ? 'Les données enregistrées sont illisibles. Elles n’ont pas été effacées : restaurez une sauvegarde pour repartir.' : 'Ce navigateur empêche d’enregistrer vos données. Ouvrez ce fichier avec un autre navigateur, hors navigation privée.' }
function garder() { if (demo) return; if (bloque) throw Error(bloque); try { localStorage.setItem(CLE, JSON.stringify(E)) } catch { throw Error('Enregistrement impossible : l’espace du navigateur est plein ou bloqué.') } }
function changer(f, msg, annulable = true) { // toute modification passe ici : enregistrée, ou annulée en entier
  const avant = JSON.stringify(E)
  try { f(E); garder() } catch (e) { E = JSON.parse(avant); recalculer(); dessiner(); toast(e.message); return false }
  recalculer(); dessiner()
  if (msg) toast(msg, annulable && (() => { E = JSON.parse(avant); try { garder() } catch (e) { toast(e.message) } recalculer(); dessiner() }))
  return true
}
addEventListener('storage', e => { if (e.key !== CLE || demo || !e.newValue) return; try { const j = JSON.parse(e.newValue); if (valide(j)) { E = j; recalculer(); if (!$('#dlg').open) dessiner() } } catch {} })
function recalculer() {
  E.vus ??= {}
  T = B.classer(E); if (compte && !E.comptes[compte]) compte = ''
  L = compte ? T.filter(o => o.a === compte) : T
  const M = B.mois(L); if (!per || (per.length === 7 && M.length && (per < M[0] || per > M.at(-1))) || !M.some(m => m.startsWith(per))) per = M.at(-1) || null
}

let tt
function toast(msg, annuler) { clearTimeout(tt); const t = $('#toast'); t.textContent = msg; if (annuler) { const b = document.createElement('button'); b.className = 'txt'; b.textContent = 'Annuler'; b.onclick = () => { t.hidden = true; annuler() }; t.append(b) } t.hidden = false; tt = setTimeout(() => t.hidden = true, 9000) }

// --- Analyse : pistes pour réduire et mieux répartir
function analyse() {
  const an = per.length === 4, C = B.complets(L, auj()), b = B.bilan(L, per), avant = an ? [] : C.filter(m => m < per), h = B.habitude(L, avant)
  const ref = C.filter(m => an ? m.startsWith(per) : m <= per).slice(-6), moy = B.habitude(L, ref, 6), reg = B.reguliers(L)
  return { an, C, b, h, moy, reg, complet: C.includes(per) }
}
function pistes(A) {
  const P = [], { b, h, moy, reg } = A
  const add = (titre, texte, an, k) => P.push({ titre, texte, an, k })
  if (!A.an) for (const [k, max] of Object.entries(E.budgets)) { const t = b.cats[k]?.total || 0; if (t > max) add(`Budget dépassé : ${CATS[k][0]}`, `${eur(t)} dépensés pour ${eur(max)} prévus, soit ${eur(t - max)} de plus.`, 1e12, k) }
  if (!A.an && h.n) for (const c of b.liste) { const u = h.cats[c.k] || 0; if (u > 0 && c.total > u * 1.2 && c.total - u > 3000 && c.k !== 'autre' && !(E.budgets[c.k] < c.total)) add(`Plus que d’habitude : ${CATS[c.k][0]}`, `${rond(c.total)} ce mois-ci, contre ${rond(u)} en moyenne les mois précédents.`, (c.total - u) * 3, c.k) }
  const abos = reg.filter(r => ['abos', 'telecom', 'assurance'].includes(r.k)), ab = abos.reduce((s, r) => s + r.mois, 0)
  if (abos.length) add(`${s_(abos.length, 'abonnement')} et contrat${abos.length > 1 ? 's' : ''} : ${rond(ab * 12)} par an`, `${abos.slice(0, 5).map(r => esc(joli(r.nom)) + ' (' + eur(r.mois) + ')').join(', ')}${abos.length > 5 ? '…' : ''}. Vérifiez ceux qui ne vous servent plus, et comparez les prix des autres.`, ab * 12 * .2, null)
  for (const r of reg) if (r.hausse) add(`${esc(joli(r.nom))} a augmenté`, `De ${eur(r.hausse.de)} à ${eur(r.mois)} depuis le ${dFr(r.hausse.date)}, soit ${eur((r.mois - r.hausse.de) * 12)} de plus par an.`, (r.mois - r.hausse.de) * 12, r.k)
  if (moy.n) {
    const f = Math.round((moy.cats.frais || 0) * 12); if (f > 1500) add(`Frais bancaires : environ ${rond(f)} par an`, 'Demandez à votre banque à quoi ils correspondent. Certains se négocient, et des banques en ligne ne facturent pas la carte.', f, 'frais')
    const red = Object.entries(moy.cats).filter(([k, v]) => CATS[k][1] === 'p' && !['autre', 'abos', 'especes'].includes(k) && v > 4000).sort((x, y) => y[1] - x[1])[0]
    if (red) add(`${CATS[red[0]][0]} : votre plus gros poste non essentiel`, `Environ ${rond(red[1])} par mois. Le réduire de 20 % libérerait ${rond(red[1] * .2 * 12)} par an.`, red[1] * .2 * 12, red[0])
    if (moy.recu > 0 && moy.recu < moy.depense) add('Vous dépensez plus que vous ne recevez', `Sur vos ${moy.n > 1 ? moy.n + ' derniers mois complets' : 'dernier mois complet'}, il manque ${rond(moy.depense - moy.recu)} par mois en moyenne.`, 1e11, null)
  }
  const pt = L.filter(o => o.d.startsWith(per) && o.c < 0 && o.c > -1000 && B.depense(o.k)), st = -pt.reduce((s, o) => s + o.c, 0)
  if (pt.length >= 10 && !A.an) add(`${pt.length} petites dépenses de moins de 10 €`, `Ensemble, elles font ${eur(st)} ce mois-ci.`, st * 3, null)
  const nc = b.cats.autre; if (nc?.n >= 3 && nc.total > b.depense * .08) add(`${s_(nc.n, 'opération')} à classer`, `Elles représentent ${rond(nc.total)}. Les classer rend l’analyse plus juste.`, 1e10, 'autre')
  return P.sort((x, y) => y.an - x.an).slice(0, 7)
}

// --- Affichage
const btn = (f, key, t, cl = '') => `<button type="button" class="${cl}" data-do="${f}" data-key="${esc(key)}" id="b-${f}-${esc(key)}">${t}</button>`
const options = (o, v) => o.map(([k, t]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(t)}</option>`).join('')
const listeCats = v => [['e', 'Essentiel'], ['p', 'Plaisir et confort'], ['x', 'Hors dépenses']].map(([g, t]) => `<optgroup label="${t}">${options(Object.entries(CATS).filter(([, c]) => c[1] === g).map(([k, c]) => [k, c[0]]), v)}</optgroup>`).join('')
const solde = id => { const c = E.comptes[id]; if (c.solde == null) return null; let s = c.solde, d = c.date; for (const o of T) if (o.a === id && o.d > c.date) { s += o.c; if (o.d > d) d = o.d } return { s, d } }

const accueil = () => `<section class="pan bienvenue"><h2>Suivez vos dépenses, sans donner accès à votre banque</h2>
<p>Cette page n’a aucun lien avec votre banque : elle ne demande ni identifiant ni mot de passe, et ne peut pas toucher à votre argent. Elle lit seulement les relevés que vous téléchargez vous-même.</p>
<ol><li>Sur le site de votre banque, ouvrez votre compte puis téléchargez vos <b>relevés PDF</b>. Si votre banque propose aussi le format CSV ou OFX, il convient également.</li><li>Prenez au moins les 3 derniers mois pour obtenir des comparaisons.</li><li>Revenez ici et ouvrez ces fichiers. Vous pouvez en choisir plusieurs à la fois.</li></ol>
<div class="act"><button class="main" data-do="fichier" type="button">Ouvrir mes relevés</button><button data-do="demo" type="button">Essayer avec un exemple</button><button data-do="restaurer" type="button">Restaurer une sauvegarde</button></div></section>`

function ligneCat(c, max, A) {
  const [nom] = CATS[c.k], bud = !A.an && E.budgets[c.k], u = A.h.cats[c.k], part = A.b.depense > 0 ? Math.round(c.total / A.b.depense * 100) : 0, trop = bud && c.total > bud
  const info = [part > 0 && part <= 100 ? part + ' %' : '', !A.an && A.h.n ? (u ? 'd’habitude ' + rond(u) : 'nouveau ce mois-ci') : ''].filter(Boolean).join(' · ')
  return `<li><div class="cl">${btn('cat', c.k, nom, 'txt')}<b>${eur(c.total)}</b></div><div class="piste">${c.total > 0 ? `<i style="width:${c.total / max * 100}%"></i>` : ''}${bud ? `<u style="left:${Math.min(100, bud / max * 100)}%"></u>` : ''}</div>
<div class="cl mut"><span>${info}</span>${A.an ? '' : btn('budget', c.k, bud ? (trop ? '⚠ dépassé de ' + eur(c.total - bud) : 'reste ' + eur(bud - c.total) + ' sur ' + rond(bud)) : 'Fixer un budget', 'txt' + (trop ? ' trop' : ''))}</div></li>`
}
function aVerifier() {
  const A = B.anomalies(L, compte ? { ...E, comptes: { [compte]: E.comptes[compte] } } : E, auj()); if (!A.length) return ''
  const op = id => T.find(o => o.id === id), nomO = o => esc(o.m ? joli(o.m) : o.l), le = o => dFr(o.d), nomC = x => esc(E.comptes[x.compte].nom)
  const texte = {
    double: (x, o, p) => [`Peut-être payé deux fois : ${nomO(o)}`, `${eur(-o.c)} le ${le(p)} et ${o.d === p.d ? 'encore le même jour' : 'le ' + le(o)}. Si l’argent a vraiment été débité deux fois, demandez un remboursement au commerçant.`],
    abo: (x, o, p) => [`Prélevé deux fois dans le mois : ${nomO(o)}`, `${eur(-o.c)} le ${le(p)}, puis le ${le(o)}.`],
    gros: (x, o) => [`Montant inhabituel : ${nomO(o)}`, `${eur(-o.c)} le ${le(o)}, alors que vous y payez plutôt ${eur(x.med)}.`],
    futur: (x, o) => [`Date dans le futur : ${nomO(o)}`, `${eur(o.c)} au ${le(o)}. La date a peut-être été mal lue.`],
    trou: x => [`Mois sans opération : ${nomC(x)}`, `Rien en ${x.mois.map(m => nomMois(m)).join(', ')}. Il manque peut-être un relevé.`],
    solde: x => [`Soldes qui ne se suivent pas : ${nomC(x)}`, `Le relevé du ${dFr(x.au)} ne repart pas du solde de celui du ${dFr(x.de)} (écart de ${eur(Math.abs(x.ecart))}). Il manque peut-être un relevé entre les deux.`]
  }
  return `<section class="pan"><h2>À vérifier <span class="mut">(${A.length})</span></h2><p class="mut">Repéré sur tous vos relevés. Ce ne sont pas forcément des erreurs.</p><ul class="pistes">${A.slice(0, toutVoir ? 200 : 5).map(x => { const o = x.op && op(x.op), [t, d] = texte[x.type](x, o, x.autre && op(x.autre)); return `<li><b>${t}</b><span>${d}</span><div class="act"><button type="button" data-do="normal" data-key="${esc(x.cle)}">C’est normal</button>${x.autre ? `<button type="button" data-do="doublon" data-key="${esc(x.op)}">Ne compter qu’une fois</button>` : o ? `<button type="button" data-do="op" data-key="${esc(x.op)}">Voir</button>` : ''}</div></li>` }).join('')}</ul>${A.length > 5 && !toutVoir ? '<div class="act"><button type="button" data-do="toutvoir">Tout voir</button></div>' : ''}</section>`
}
function graphique() {
  const M = B.mois(L), fin = per.length === 7 ? [M.at(-1), decale(per, 5)].sort()[0] : [M.at(-1), per + '-12'].sort()[0], S = []
  for (let i = 11; i >= 0; i--) { const m = decale(fin, -i); if (m >= M[0]) S.push({ m, ...B.bilan(L, m) }) }
  if (S.length < 2) return ''
  const max = Math.max(1, ...S.flatMap(x => [x.recu, x.depense])) / 100, p = 10 ** Math.floor(Math.log10(max)), pas = [.25, .5, 1, 2, 2.5].map(x => x * p).find(x => max / x <= 4) || 5 * p, haut = Math.ceil(max / pas) * pas, h = v => Math.max(0, v / 100 / haut * 100)
  return `<section class="pan"><div class="hd"><h2>Mois par mois</h2><p class="lg"><i class="r"></i>Reçu <i class="d"></i>Dépensé</p></div>
<div class="gr"><div class="axe">${Array.from({ length: Math.round(haut / pas) + 1 }, (_, i) => `<span style="bottom:${i * pas / haut * 100}%"><em>${nf0.format(i * pas)}</em></span>`).join('')}</div><div class="cols">${S.map(x => `<button type="button" data-do="mois" data-key="${x.m}" id="b-mois-${x.m}" class="${x.m === per ? 'ici' : ''}" aria-label="${cap(nomMois(x.m))} : reçu ${eur(x.recu)}, dépensé ${eur(x.depense)}" data-bulle="${cap(nomMois(x.m))}|Reçu ${eur(x.recu)}|Dépensé ${eur(x.depense)}|Épargné ${eur(x.epargne)}"><span><i class="r" style="height:${h(x.recu)}%"></i><i class="d" style="height:${h(x.depense)}%"></i></span><em>${nomMois(x.m, { month: 'short' })}</em></button>`).join('')}</div></div>
<details><summary>Voir en tableau</summary><div class="scroll"><table><thead><tr><th>Mois</th><th class="n">Reçu</th><th class="n">Dépensé</th><th class="n">Épargné</th><th class="n">Reste</th></tr></thead><tbody>${S.map(x => `<tr><td>${cap(nomMois(x.m))}</td>${['recu', 'depense', 'epargne', 'reste'].map(k => `<td class="n">${eur(x[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details></section>`
}
function repartition(A) {
  const { moy } = A; if (!moy.n || moy.recu <= 0) return ''
  const som = g => Object.entries(moy.cats).filter(([k]) => CATS[k][1] === g).reduce((s, [, v]) => s + v, 0), e = som('e'), p = som('p'), pc = v => Math.round(v / moy.recu * 100), reste = moy.recu - e - p
  const cour = Object.keys(E.comptes).filter(id => !compte || id === compte).map(solde), tot = cour.every(Boolean) ? cour.reduce((s, x) => s + x.s, 0) : null, couv = tot > 0 && moy.depense > 0 ? tot / moy.depense : 0
  const l = (n, v, r) => `<li><div class="cl"><span>${n}</span><b>${pc(v)} %</b></div><div class="piste"><i style="width:${Math.max(0, Math.min(100, pc(v)))}%"></i><u style="left:${r}%"></u></div><div class="cl mut"><span>${rond(v)} par mois</span><span>repère : ${r} %</span></div></li>`
  return `<section class="pan"><h2>Votre équilibre</h2><p class="mut">Part de vos revenus, en moyenne sur ${moy.n > 1 ? moy.n + ' mois complets' : 'un mois complet'}.</p><ul class="cats">${l('Essentiel', e, 50)}${l('Plaisir et confort', p, 30)}${l('Épargne et reste', reste, 20)}</ul>
<p class="mut">Le repère 50/30/20 est une règle courante et indicative. Selon votre loyer ou votre famille, dépasser 50 % d’essentiel peut être normal.</p>
${couv ? `<p>Vos comptes couvrent environ <b>${couv.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} mois</b> de dépenses. On conseille souvent d’en garder au moins 3 de côté pour les imprévus.</p>` : ''}</section>`
}
const filtrees = () => { const q = B.norme(cherche); return L.filter(o => o.d.startsWith(per) && (!cat || o.k === cat) && (!q || (B.norme(o.l + ' ' + (o.note || '')).includes(q)))) }
function operations() {
  const F = filtrees(), t = F.reduce((s, o) => s + o.c, 0), plus = Object.keys(E.comptes).length > 1
  return `<p class="mut">${s_(F.length, 'opération')}, total ${eur(t)}. Touchez une ligne pour ajouter un commentaire ou ne changer qu’elle.</p>
${F.length ? `<table class="ops"><tbody>${F.slice(0, limite).map(o => `<tr><td class="dt">${o.d.slice(8)}/${o.d.slice(5, 7)}</td><td class="li">${btn('op', o.id, esc(o.l), 'txt')}${o.note ? `<small class="mut">${esc(o.note)}</small>` : ''}${plus && !compte ? `<small class="mut">${esc(E.comptes[o.a].nom)}</small>` : ''}</td><td class="ca"><select data-op="${esc(o.id)}" id="k-${esc(o.id)}" aria-label="Catégorie de ${esc(o.l)}">${listeCats(o.k)}</select></td><td class="n">${o.c > 0 ? '+ ' : ''}${eur(o.c).replace('-', '− ')}</td></tr>`).join('')}</tbody></table>${F.length > limite ? '<div class="act"><button data-do="plus" type="button">Afficher la suite</button></div>' : ''}` : '<p>Aucune opération ne correspond.</p>'}`
}
function page() {
  if (!T.length) return accueil()
  const A = analyse(), { b } = A, M = B.mois(L)
  const choix = [['Mois', []], ['Année entière', []]]; for (let m = M.at(-1); m && m >= M[0]; m = decale(m, -1)) choix[0][1].push([m, cap(nomMois(m))]); for (const y of new Set(M.map(m => m.slice(0, 4)).reverse())) choix[1][1].push([y, 'Année ' + y])
  const max = Math.max(1, ...b.liste.map(c => Math.max(c.total, (!A.an && E.budgets[c.k]) || 0))), P = pistes(A), regT = A.reg.reduce((s, r) => s + r.mois, 0), vieux = !demo && (!E.sauve || B.jours(E.sauve, auj()) > 30)
  return `<div class="pick"><button data-do="nav" data-key="-1" id="prec" type="button" aria-label="Mois précédent"${A.an || per <= M[0] ? ' disabled' : ''}>‹</button><select id="per" aria-label="Période">${choix.map(([t, o]) => `<optgroup label="${t}">${options(o, per)}</optgroup>`).join('')}</select><button data-do="nav" data-key="1" id="suiv" type="button" aria-label="Mois suivant"${A.an || per >= M.at(-1) ? ' disabled' : ''}>›</button>
${Object.keys(E.comptes).length > 1 ? `<select id="cpt" aria-label="Compte">${options([['', 'Tous les comptes'], ...Object.entries(E.comptes).map(([i, c]) => [i, c.nom])], compte)}</select>` : ''}<button class="main" data-do="fichier" type="button">Ajouter un relevé</button></div>
${vieux ? `<p class="note bande"><span>${E.sauve ? 'Votre dernière sauvegarde a plus d’un mois.' : 'Vos données sont enregistrées sur cet appareil seulement. Gardez-en une copie.'}</span><button data-do="sauver" type="button">Sauvegarder</button></p>` : ''}
${(n => n.length ? `<p class="note bande tri"><span><b>${s_(n.length, 'commerçant')} à classer</b> (${s_(n.reduce((s, g) => s + g.ids.length, 0), 'opération')}). Un geste par commerçant suffit.</span><button class="main" data-do="trier" type="button">Classer vite</button></p>` : '')(B.aClasser(T))}
<div class="tuiles"><section class="pan hot"><p>Dépensé</p><div class="big">${eur(b.depense)}</div><p>${A.an ? s_(b.n, 'opération') : A.h.n ? (Math.abs(b.depense - A.h.depense) < 100 ? 'comme d’habitude' : rond(Math.abs(b.depense - A.h.depense)) + (b.depense > A.h.depense ? ' de plus' : ' de moins') + ' que d’habitude') : 'premier mois suivi'}${A.an || A.complet ? '' : ', mois incomplet'}</p></section>
<section class="pan"><p>Reçu</p><div class="moy">${eur(b.recu)}</div></section><section class="pan"><p>Épargné</p><div class="moy">${eur(b.epargne)}</div></section><section class="pan"><p>${b.reste < 0 ? 'Il a manqué' : 'Reste'}</p><div class="moy">${eur(Math.abs(b.reste))}</div></section></div>
<div class="two"><section class="pan"><h2>Où part l’argent</h2>${b.liste.length ? `<p class="mut">Touchez une catégorie pour voir ses opérations.${!A.an && Object.keys(E.budgets).length ? ' Le trait marque votre budget.' : ''}</p><ul class="cats">${b.liste.map(c => ligneCat(c, max, A)).join('')}</ul>` : '<p class="mut">Aucune dépense sur cette période.</p>'}</section>
<div class="col"><section class="pan lil"><h2>Où réduire</h2>${P.length ? `<ul class="pistes">${P.map(x => `<li><b>${x.titre}</b><span>${x.texte}</span>${x.k && b.cats[x.k] ? `<button type="button" class="txt" data-do="cat" data-key="${x.k}">Voir les opérations</button>` : ''}</li>`).join('')}</ul>` : '<p>Rien à signaler. Avec 3 ou 4 mois de relevés, les comparaisons et les abonnements apparaîtront ici.</p>'}</section>${aVerifier()}</div></div>
${graphique()}
<div class="deux">${repartition(A)}${A.reg.length ? `<section class="pan"><h2>Paiements réguliers</h2><p class="mut">Repérés chaque mois au même rythme : ${eur(regT)} par mois, ${rond(regT * 12)} par an.</p><table><tbody>${A.reg.map(r => `<tr><td>${esc(joli(r.nom))}<small class="mut">${CATS[r.k][0]}</small></td><td class="n">${eur(r.mois)}<small class="mut">${rond(r.mois * 12)} par an</small></td></tr>`).join('')}</tbody></table></section>` : ''}
<section class="pan"><h2>Mes comptes</h2><table><tbody>${Object.entries(E.comptes).map(([i, c]) => { const s = solde(i); return `<tr><td>${btn('compte', i, esc(c.nom), 'txt')}<small class="mut">${c.type === 'epargne' ? 'Épargne' : 'Courant'}${s ? ', au ' + dFr(s.d) : ''}</small></td><td class="n">${s ? eur(s.s) : '<span class="mut">solde à indiquer</span>'}</td></tr>` }).join('')}</tbody></table>
<div class="act"><button data-do="sauver" type="button">Sauvegarder</button><button data-do="restaurer" type="button">Restaurer</button><button data-do="effacer" type="button" class="txt">Tout effacer</button></div></section></div>
<section class="pan" id="liste"><div class="hd"><h2>Opérations</h2><div class="fil"><input id="q" type="search" placeholder="Rechercher" aria-label="Rechercher une opération" value="${esc(cherche)}"><select id="fc" aria-label="Filtrer par catégorie"><option value="">Toutes les catégories</option>${listeCats(cat)}</select></div></div><div id="ops">${operations()}</div></section>`
}
function dessiner() {
  const f = document.activeElement?.id
  $('#app').innerHTML = (bloque ? `<p class="note">${esc(bloque)}</p>` : '') + page(); $('#demo').hidden = !demo; $('#bulle').hidden = true
  if (f && !$('#dlg').open) document.getElementById(f)?.focus({ preventScroll: true })
}
const redessinerOps = () => { $('#ops').innerHTML = operations() }

// --- Fenêtres de saisie
const cents = (s, vide_) => { s = String(s).trim(); if (!s && vide_) return null; const v = B.montant(s); if (v === null) throw Error('Montant non reconnu. Exemple : 1 250,40'); return v }
const str = c => c == null ? '' : (c / 100).toFixed(2).replace('.', ',')
const champ = (n, l, h, aide = '') => `<label id="l-${n}" for="f-${n}">${l}${h}${aide ? `<small>${aide}</small>` : ''}</label>`
const saisie = (n, v, a = '') => `<input id="f-${n}" name="${n}" value="${esc(v)}" autocomplete="off" ${a}>`
let cur = null, tri = null
function ouvrir(d) { cur = d; $('#df').innerHTML = `<h2 id="dt">${d.titre}</h2>${d.html}<p class="err" role="alert"></p><div class="act"><button class="main">${d.ok || 'Enregistrer'}</button><button type="button" data-non>Annuler</button>${d.suppr ? '<button type="button" class="txt" data-suppr>Supprimer</button>' : ''}</div>`; d.maj?.(); if (!$('#dlg').open) $('#dlg').showModal() }
$('#df').addEventListener('input', () => cur?.maj?.())
$('#df').addEventListener('click', e => { if (e.target.closest('[data-non]')) $('#dlg').close(); if (e.target.closest('[data-suppr]')) { const d = cur; $('#dlg').close(); d.suppr() } })
$('#df').addEventListener('submit', e => { e.preventDefault(); try { const d = cur; d.valider(Object.fromEntries(new FormData($('#df')))); if (cur === d) $('#dlg').close() } catch (x) { $('#df .err').textContent = x.message } })
$('#dlg').addEventListener('close', () => { if (!$('#dlg').open) cur = null })

const typeCompte = v => `<select id="f-type" name="type">${options([['courant', 'Compte courant'], ['epargne', 'Compte d’épargne (livret, etc.)']], v)}</select>`
function verifSolde(v) { const s = cents(v.solde, true); if (s !== null && !v.date) throw Error('Indiquez la date de ce solde.'); return s }
const D = {
  importer(r, rang = '', apres = () => {}) {
    const ids = Object.entries(E.comptes), parNum = r.num && ids.find(([, c]) => c.num === r.num)?.[0], defaut = parNum || (ids.length ? compte || ids[0][0] : '+')
    const e = r.ops.filter(o => o.c > 0).reduce((s, o) => s + o.c, 0), s = r.ops.filter(o => o.c < 0).reduce((s, o) => s - o.c, 0)
    const pertes = [r.ignorees && s_(r.ignorees, 'ligne') + ' illisible' + (r.ignorees > 1 ? 's' : ''), r.devises && s_(r.devises, 'opération') + ' en devise étrangère'].filter(Boolean).join(' et ')
    ouvrir({
      titre: (r.n > 1 ? `Ajouter ces ${r.n} relevés` : 'Ajouter ce relevé') + rang, ok: 'Ajouter',
      html: `<p>Du <b>${dFr(r.ops[0].d)}</b> au <b>${dFr(r.ops.at(-1).d)}</b><br>Entrées : ${eur(e)}<br>Sorties : ${eur(s)}</p>${pertes ? `<p class="note">⚠ ${pertes} : non repris.</p>` : ''}${r.pdf ? (r.aVerifier.length ? `<div class="note"><p>⚠ Le calcul ne retombe pas sur les soldes imprimés${r.n > 1 ? ' pour ' + s_(r.aVerifier.length, 'relevé') + ' (' + r.aVerifier.map(x => nomMois(x.ops.at(-1).d.slice(0, 7))).join(', ') + ')' : ', ou je ne les ai pas trouvés'}. Comparez les entrées et les sorties avec le PDF avant d’ajouter.</p>${voirSchema(r.aVerifier[0].schema)}</div>` : '<p class="note">✓ Vérifié : le calcul retombe sur les soldes imprimés.</p>') : ''}${rang ? `<p class="mut">Première opération : ${esc(r.ops[0].l)}, ${eur(r.ops[0].c)}</p>` : ''}
${champ('compte', 'Dans quel compte ?', `<select id="f-compte" name="compte">${options([...ids.map(([i, c]) => [i, c.nom]), ['+', 'Nouveau compte…']], defaut)}</select>`)}
${champ('nom', 'Nom du compte', saisie('nom', ids.length ? '' : 'Compte courant', 'maxlength="40"'))}${champ('type', 'Type', typeCompte('courant'))}
${champ('solde', 'Solde affiché par la banque (facultatif)', saisie('solde', str(r.solde), 'inputmode="decimal"'), 'Permet de suivre l’argent disponible.')}${champ('date', 'À la date du', saisie('date', r.quand || r.ops.at(-1).d, 'type="date"'))}<p id="bil" class="mut"></p>`,
      maj() { const c = $('#f-compte').value, neuf = c === '+'; $('#l-nom').hidden = $('#l-type').hidden = !neuf; const x = B.nouvelles(r.ops, E.ops, c); $('#bil').textContent = s_(x.n, 'opération') + ' à ajouter' + (x.doublons ? ', ' + x.doublons.toLocaleString('fr-FR') + ' déjà présente' + (x.doublons > 1 ? 's' : '') + '.' : '.') },
      valider(v) {
        const so = verifSolde(v), neuf = v.compte === '+'; if (neuf && !v.nom.trim()) throw Error('Donnez un nom au compte.')
        const id = neuf ? 'c' + Date.now().toString(36) : v.compte, x = B.nouvelles(r.ops, E.ops, id)
        const ok = changer(E => {
          const c = E.comptes[id] ??= { nom: v.nom.trim(), type: v.type, solde: null, date: null }; if (r.num) c.num = r.num; if (r.releves) c.releves = { ...c.releves, ...r.releves }
          if (so !== null && (!c.date || v.date >= c.date)) { c.solde = so; c.date = v.date }
          Object.assign(E.ops, x.ajout); if (compte && compte !== id) compte = ''; if (x.n) per = null
        }, x.n ? s_(x.n, 'opération') + (x.n > 1 ? ' ajoutées.' : ' ajoutée.') : 'Tout était déjà là.')
        if (!ok) throw Error('Non enregistré.')
        apres()
      }
    })
  },
  op(id) {
    const o = T.find(x => x.id === id), memes = o.m ? T.filter(x => x.m === o.m && (x.c < 0) === (o.c < 0)).length : 1
    ouvrir({
      titre: eur(o.c), html: `<p>${esc(o.l)}<br><span class="mut">${dFr(o.d)}, ${esc(E.comptes[o.a].nom)}</span></p>${champ('k', 'Catégorie', `<select id="f-k" name="k">${listeCats(o.k)}</select>`)}
${memes > 1 ? champ('ou', 'Appliquer à', `<select id="f-ou" name="ou">${options([['une', 'Cette opération seulement'], ['tout', `Les ${memes} opérations « ${joli(o.m)} »`]], 'une')}</select>`) : ''}${champ('note', 'Commentaire (facultatif)', saisie('note', o.note || '', 'maxlength="200"'))}`,
      valider(v) { changer(E => { const x = E.ops[id]; if (v.note.trim()) x.note = v.note.trim(); else delete x.note; if (v.ou === 'tout') regle(E, o, v.k); else if (v.k !== o.k) x.k = v.k }, 'Enregistré.') }
    })
  },
  trier(i = 0, liste = B.aClasser(T), faits = {}) {
    const g = liste[i], fin = !g, suite = (j, f = faits) => D.trier(j, liste, f)
    tri = { choisir: k => { if (changer(E => { if (g.o.m) regle(E, g.o, k); else for (const id of g.ids) E.ops[id].k = k })) suite(i + 1, { ...faits, [i]: k }) }, passer: () => suite(i + 1), retour: () => suite(Math.max(0, i - 1)) }
    const n = Object.keys(faits).length, noms = [...new Set(liste.filter((x, j) => !faits[j] && x.o.m && x.o.m !== 'RETRAIT' && !/\b(VIR\w*|WERO|PAYLIB|LYDIA)\b/.test(B.norme(x.o.l))).map(x => x.o.m))]
    ouvrir({ titre: fin ? 'Tri terminé' : `À classer : ${i + 1} sur ${liste.length}`, ok: 'Terminer', valider() {}, html: fin
      ? `<p>${n ? s_(n, 'commerçant') + (n > 1 ? ' classés.' : ' classé.') + ' Vos choix serviront aussi pour les prochains relevés.' : 'Rien n’a été changé.'}</p>${noms.length ? `<details><summary>Faire reconnaître les commerçants restants</summary><p class="mut">Cette liste contient seulement des noms, sans date ni montant. Les virements n’y sont pas. Relisez-la, retirez ce que vous ne voulez pas montrer, puis envoyez-la à Claude.</p><textarea rows="6" aria-label="Commerçants non reconnus">${esc(noms.join('\n'))}</textarea><button type="button" data-do="copier">Copier</button></details>` : ''}${liste.length ? '<div class="act"><button type="button" data-do="tri" data-key="retour">Revenir au dernier</button></div>' : ''}`
      : `<p class="gros">${esc(g.o.m ? joli(g.o.m) : g.o.l)}</p><p class="mut">${esc(g.o.l)}<br>${g.ids.length > 1 ? s_(g.ids.length, 'opération') + ', ' + eur(-g.total) + ' au total' : eur(-g.total) + ', le ' + dFr(g.o.d)}</p><div class="puces">${Object.entries(CATS).filter(([k]) => !['autre', 'revenu', 'frais'].includes(k)).map(([k, c]) => `<button type="button" data-do="tri" data-key="${k}"${faits[i] === k ? ' aria-pressed="true"' : ''}>${k === 'interne' ? 'Entre mes comptes' : c[0]}</button>`).join('')}</div><div class="act"><button type="button" data-do="tri" data-key="retour"${i ? '' : ' disabled'}>Précédent</button><button type="button" data-do="tri" data-key="passer">Passer</button></div>` })
    $('#dlg').scrollTop = 0
  },
  budget(k) { ouvrir({ titre: 'Budget : ' + CATS[k][0], html: champ('b', 'Maximum par mois', saisie('b', str(E.budgets[k]), 'inputmode="decimal"'), 'Laissez vide pour ne plus avoir de budget.'), valider(v) { const c = cents(v.b, true); if (c !== null && c <= 0) throw Error('Le budget doit être supérieur à zéro.'); changer(E => { if (c === null) delete E.budgets[k]; else E.budgets[k] = c }, 'Enregistré.') } }) },
  compte(id) {
    const c = E.comptes[id], n = Object.values(E.ops).filter(o => o.a === id).length
    ouvrir({
      titre: 'Modifier le compte', html: champ('nom', 'Nom', saisie('nom', c.nom, 'maxlength="40"')) + champ('type', 'Type', typeCompte(c.type)) + champ('solde', 'Solde affiché par la banque', saisie('solde', str(c.solde), 'inputmode="decimal"'), 'Les opérations plus récentes seront ajoutées à ce solde.') + champ('date', 'À la date du', saisie('date', c.date || auj(), 'type="date"')),
      valider(v) { const s = verifSolde(v); if (!v.nom.trim()) throw Error('Donnez un nom au compte.'); changer(E => { Object.assign(E.comptes[id], { nom: v.nom.trim(), type: v.type, solde: s, date: s === null ? null : v.date }) }, 'Enregistré.') },
      suppr() { ouvrir({ titre: 'Supprimer ce compte ?', ok: 'Supprimer', html: `<p>« ${esc(c.nom)} » et ses ${s_(n, 'opération')} seront retirés de cette page. Votre compte en banque n’est pas concerné.</p>`, valider() { changer(E => { delete E.comptes[id]; for (const k in E.ops) if (E.ops[k].a === id) delete E.ops[k] }, 'Compte supprimé.') } }) }
    })
  }
}
function regle(E, o, k) { E.regles[(o.c < 0 ? '-' : '+') + o.m] = k; for (const x of T) if (x.m === o.m && (x.c < 0) === (o.c < 0)) delete E.ops[x.id].k }

// --- Fichiers
const tactile = matchMedia('(pointer:coarse)').matches // sur téléphone, un filtre par extension grise parfois les relevés
const choisir = (accept, f, plusieurs) => { const i = $('#fic'); i.multiple = !!plusieurs; if (tactile) i.removeAttribute('accept'); else i.accept = accept; i.value = ''; i.onchange = async () => { const F = [...i.files]; if (!F.length) return; try { if (F.some(x => x.size > 30e6)) throw Error('Ce fichier est trop gros.'); const O = []; for (const x of F) O.push({ nom: x.name, o: new Uint8Array(await x.arrayBuffer()) }); await f(plusieurs ? O : O[0].o) } catch (e) { nonLu(e) } }; i.click() }
async function sauver() {
  const f = new File([JSON.stringify({ ...E, sauve: auj() })], 'mes-comptes-' + auj() + '.json', { type: 'application/json' })
  if (tactile && navigator.canShare?.({ files: [f] })) { // téléphone : Fichiers, AirDrop…
    try { await navigator.share({ files: [f] }) } catch (e) { if (e.name !== 'AbortError') toast('La sauvegarde n’a pas pu être créée. Réessayez.'); return }
    return changer(E => { E.sauve = auj() }, 'Sauvegarde créée.', false)
  }
  const u = URL.createObjectURL(f), a = document.createElement('a')
  a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1e4); changer(E => { E.sauve = auj() }, 'Sauvegarde enregistrée dans vos téléchargements.', false)
}
function restaurer() { choisir('.json', o => {
  let j; try { j = JSON.parse(new TextDecoder().decode(o)) } catch {} if (!valide(j)) throw Error('Ce fichier n’est pas une sauvegarde de Mes comptes.')
  const faire = () => { demo = false; bloque = ''; compte = cat = cherche = ''; per = null; changer(() => { E = { ...vide(), ...j } }, 'Sauvegarde restaurée.', false) }
  if (!demo && Object.keys(E.ops).length) ouvrir({ titre: 'Remplacer les données actuelles ?', ok: 'Remplacer', html: `<p>La sauvegarde contient ${s_(Object.keys(j.ops).length, 'opération')}. Elle remplacera tout ce qui est affiché.</p>`, valider: faire }); else faire()
}) }

// --- Exemple fictif, jamais enregistré
function exemple() {
  E = vide(); demo = true; compte = cat = cherche = ''; per = null
  E.comptes = { perso: { nom: 'Compte courant', type: 'courant', solde: 184230, date: auj() }, livret: { nom: 'Livret A', type: 'epargne', solde: 420000, date: auj() } }
  let g = 7, n = 0; const al = () => (g = g * 16807 % 2147483647) / 2147483647, put = (m, j, l, e, a = 'perso') => { const d = m + '-' + p2(j); if (d <= auj()) E.ops['x' + n++] = { a, d, l, c: Math.round(e * 100) } }
  for (let i = 7; i >= 0; i--) {
    const m = decale(auj().slice(0, 7), -i), v = (a, b) => a + al() * (b - a)
    put(m, 2, 'VIR SEPA RECU REMUNERATION', 2350); put(m, 3, 'PRLV SEPA LOYER AGENCE DU PARC', -780); put(m, 5, 'PRLV SEPA EDF CLIENTS PARTICULIERS', -68); put(m, 6, 'PRLV SEPA FREE MOBILE', -15.99); put(m, 7, 'PRLV SEPA SFR FIBRE', i > 2 ? -32.99 : -37.99); put(m, 8, 'PRLV SEPA MAIF ASSURANCES', -41.5); put(m, 9, 'CB NETFLIX.COM', -14.99); put(m, 11, 'CB SPOTIFY', -11.12); put(m, 12, 'CB BASIC FIT', -24.99); put(m, 1, 'COTISATION CARTE VISA', -4.2)
    put(m, 4, 'VIR VERS LIVRET A', -150); put(m, 4, 'VIR DEPUIS COMPTE COURANT', 150, 'livret'); put(m, 10, 'PRLV NAVIGO IDFM', -88.8)
    for (const [l, k, a, b] of [['CB CARREFOUR CITY', 5, 18, 62], ['CB BIOCOOP', 3, 14, 48], ['CB BOULANGERIE DES LILAS', 6, 2, 9], ['CB UBER EATS', i ? 3 : 6, 16, 34], ['CB RESTAURANT LE JARDIN', 2, 22, 48], ['CB CAFE DU COIN', 4, 3, 8], ['CB AMAZON EU', 2, 12, 70], ['CB PHARMACIE CENTRALE', 1, 8, 30], ['CB SNCF INTERNET', 1, 25, 80], ['CB ATELIER MIRABELLE', 1, 20, 55], ['CB LIBRAIRIE DES QUAIS', 1, 9, 30]]) for (let q = 0; q < k; q++) put(m, 1 + Math.floor(al() * 28), l, -v(a, b))
  }
  put(decale(auj().slice(0, 7), -1), 14, 'CB ATELIER MIRABELLE', -45); put(decale(auj().slice(0, 7), -1), 15, 'CB ATELIER MIRABELLE', -45)
  E.budgets = { resto: 20000, courses: 40000 }; recalculer(); dessiner(); scrollTo(0, 0)
}
function quitterExemple() { demo = false; E = vide(); try { const j = JSON.parse(localStorage.getItem(CLE)); if (valide(j)) E = j } catch {} compte = cat = cherche = ''; per = null; recalculer(); dessiner() }
const voirSchema = s => s ? `<details><summary>Aider à corriger la lecture</summary><p class="mut">Voici la forme de votre relevé. Les noms sont remplacés par des x et les chiffres par des 0. Copiez ce texte et envoyez-le à Claude, avec le nom de votre banque.</p><textarea readonly rows="6" aria-label="Forme du relevé">${esc(s)}</textarea><button type="button" data-do="copier">Copier</button></details>` : ''
const nonLu = e => ouvrir({ titre: 'Fichier non lu', ok: 'Compris', html: `<p>${esc(e.message)}</p>${voirSchema(e.schema)}`, valider() {} })
let lecteur = null
function lecteurPdf() { // chargé seulement au premier PDF ; il est contenu dans cette page
  return lecteur ??= (async () => {
    const mod = async id => { const u = URL.createObjectURL(new Blob([document.getElementById(id).textContent], { type: 'text/javascript' })); try { return await import(u) } finally { URL.revokeObjectURL(u) } }
    globalThis.pdfjsWorker = await mod('pdf-moteur'); return mod('pdf-lecteur')
  })().catch(e => { lecteur = null; console.error(e); throw Error('La lecture des PDF ne fonctionne pas dans ce navigateur. Mettez-le à jour, puis réessayez.') })
}
async function lirePdf(o) {
  const pdf = await lecteurPdf(), tache = pdf.getDocument({ data: o, isEvalSupported: false, disableFontFace: true, useSystemFonts: false, useWasm: false, verbosity: 0 })
  try {
    const doc = await tache.promise, P = []
    for (let i = 1; i <= Math.min(doc.numPages, 100); i++) {
      const p = await doc.getPage(i), vue = p.getViewport({ scale: 1 }), t = await p.getTextContent()
      P.push(t.items.filter(m => m.str).map(m => { const [a, b, , , x, y] = pdf.Util.transform(vue.transform, m.transform); return { s: m.str, x, y, w: m.width, h: m.height || Math.hypot(a, b) || 8 } }))
    }
    return RelevePdf.lire(P)
  } catch (e) { throw e.name === 'PasswordException' ? Error('Ce PDF est protégé par un mot de passe. Ouvrez-le, puis enregistrez-en une copie sans mot de passe.') : e.name === 'InvalidPDFException' ? Error('Ce PDF est abîmé ou incomplet. Téléchargez-le à nouveau.') : e }
  finally { tache.destroy() }
}
function fichier() { choisir('.pdf,.csv,.ofx,.txt,.tsv,.qfx', async F => {
  toast('Lecture en cours…'); const R = []
  for (const { nom, o } of F) try { R.push(o[0] === 0x25 && o[1] === 0x50 ? await lirePdf(o) : [B.lire(o)]) } catch (e) { $('#toast').hidden = true; throw Object.assign(Error((F.length > 1 ? nom + ' : ' : '') + e.message), { schema: e.schema }) }
  $('#toast').hidden = true; if (demo) quitterExemple()
  const G = RelevePdf.reunir(R), suite = i => { if (G[i]) D.importer(G[i], G.length > 1 ? ` (${i + 1} sur ${G.length})` : '', () => suite(i + 1)) }; suite(0)
}, true) }

const actions = {
  normal: k => changer(E => { E.vus[k] = 1 }, 'Noté, cette alerte ne reviendra pas.'), toutvoir: () => { toutVoir = true; dessiner() },
  doublon: id => changer(E => { E.ops[id].k = 'ignore' }, 'La seconde n’est plus comptée dans vos dépenses.'),
  trier: () => D.trier(), tri: k => k === 'passer' || k === 'retour' ? tri[k]() : tri.choisir(k),
  copier: () => { const t = $('#df textarea'); t.select(); navigator.clipboard?.writeText(t.value).then(() => toast('Copié.'), () => document.execCommand('copy') && toast('Copié.')) },
  fichier, demo: exemple, sauver, restaurer, quitter: quitterExemple, op: D.op, budget: D.budget, compte: D.compte,
  nav: k => { per = decale(per, +k); limite = 60; dessiner() }, mois: m => { per = m; limite = 60; dessiner() }, plus: () => { limite += 200; redessinerOps() },
  cat: k => { cat = k; cherche = ''; limite = 60; dessiner(); $('#liste').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }) },
  effacer: () => demo ? quitterExemple() : ouvrir({ titre: 'Tout effacer ?', ok: 'Tout effacer', html: '<p>Comptes, opérations, catégories choisies et budgets seront retirés de ce navigateur. Votre banque n’est pas concernée. Faites une sauvegarde avant si vous hésitez.</p>', valider: () => { cat = cherche = ''; changer(() => { E = vide() }, 'Tout est effacé.') } })
}
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) actions[b.dataset.do](b.dataset.key) })
$('#app').addEventListener('input', e => { if (e.target.id === 'q') { cherche = e.target.value; limite = 60; redessinerOps() } })
$('#app').addEventListener('change', e => {
  const t = e.target
  if (t.id === 'per') { per = t.value; limite = 60; dessiner() } else if (t.id === 'cpt') { compte = t.value; recalculer(); dessiner() } else if (t.id === 'fc') { cat = t.value; limite = 60; redessinerOps() }
  else if (t.dataset.op) { // depuis la liste : la catégorie est retenue pour ce commerçant
    const o = T.find(x => x.id === t.dataset.op), n = o.m ? T.filter(x => x.m === o.m && (x.c < 0) === (o.c < 0)).length : 1
    changer(E => { if (o.m) regle(E, o, t.value); else E.ops[o.id].k = t.value }, o.m ? `« ${joli(o.m)} » : ${CATS[t.value][0]}, pour ${n > 1 ? 'ses ' + n + ' opérations et ' : 'cette opération et '}les prochaines.` : 'Enregistré.')
  }
})
const bulle = e => { const b = e.target.closest?.('[data-bulle]'), t = $('#bulle'); if (!b) { t.hidden = true; return } t.innerHTML = b.dataset.bulle.split('|').map((x, i) => i ? `<span>${esc(x)}</span>` : `<b>${esc(x)}</b>`).join(''); t.hidden = false; const r = b.getBoundingClientRect(); t.style.left = Math.max(8, Math.min(innerWidth - t.offsetWidth - 8, r.left + r.width / 2 - t.offsetWidth / 2)) + 'px'; t.style.top = Math.max(8, r.top - t.offsetHeight - 6) + 'px' }
document.addEventListener('mouseover', bulle); document.addEventListener('focusin', bulle); addEventListener('scroll', () => { $('#bulle').hidden = true }, { passive: true })
recalculer(); dessiner()
if (location.protocol === 'https:' || location.hostname === 'localhost') { navigator.serviceWorker?.register('hors-ligne.js').catch(() => {}); navigator.storage?.persist?.().catch(() => {}) }
}
