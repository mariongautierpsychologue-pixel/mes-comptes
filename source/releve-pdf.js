// Reconstitue les opérations d'un relevé PDF à partir de la position des mots. Fonctions pures.
// pages : [[{ s: texte, x, y (vers le bas), w, h }]]
const RelevePdf = ((B) => {
  const MNT = /^[-+−–]?\s?(?:\d{1,3}(?:[ .\u00a0\u202f]\d{3})+|\d+)[,.]\d{2}\s?(?:€|EUR)?\s?[-+−–]?$/i, FIN_MNT = /\s([-+−–]?\s?(?:\d{1,3}(?:[ .\u00a0\u202f]\d{3})+|\d+),\d{2}\s?(?:€|EUR)?\s?[-+]?)$/i
  const DATE = /^(\d{1,2})\s?[./\-\s]\s?(\d{1,2})(?:\s?[./\-\s]\s?(\d{4}|\d{2}))?(?=\s|$)/
  const MOIS = ['JANVIER', 'FEVRIER', 'MARS', 'AVRIL', 'MAI', 'JUIN', 'JUILLET', 'AOUT', 'SEPTEMBRE', 'OCTOBRE', 'NOVEMBRE', 'DECEMBRE'], p2 = n => String(n).padStart(2, '0')

  function lignes(page) {
    const L = []
    for (const m of page.filter(m => m.s.trim()).sort((a, b) => a.y - b.y || a.x - b.x)) {
      const l = L.findLast(l => Math.abs(l.y - m.y) <= Math.max(2, m.h * .3)); if (l) l.m.push(m); else L.push({ y: m.y, h: m.h, m: [m] })
    }
    return L.map(l => {
      const C = []
      for (const m of l.m.sort((a, b) => a.x - b.x)) {
        const c = C.at(-1), e = c ? m.x - c.x2 : 0
        if (c && e < m.h * .6) { c.s += (e > m.h * .12 && !/\s$/.test(c.s) ? ' ' : '') + m.s; c.x2 = Math.max(c.x2, m.x + m.w) } else C.push({ s: m.s, x: m.x, x2: m.x + m.w })
      }
      for (const c of C) c.s = c.s.replace(/\s+/g, ' ').trim()
      return { y: l.y, h: l.h, C, t: C.map(c => c.s).join(' ') }
    })
  }
  function toutesDates(t) { // dates complètes : 31/12/2026, 31.12.26, 31 décembre 2026
    const D = []; for (const m of t.matchAll(/(?<![\d,])(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})(?![\d,])/g)) D.push(B.date(`${m[1]}/${m[2]}/${m[3]}`))
    for (const m of B.norme(t).matchAll(/\b(\d{1,2})(?:ER)? ([A-Z]+) (\d{4})\b/g)) { const k = MOIS.indexOf(m[2]); if (k >= 0) D.push(B.date(`${m[1]}/${k + 1}/${m[3]}`)) }
    return D.filter(Boolean)
  }
  function entete(l) { // position des colonnes débit et crédit
    const r = {}, vu = l.C.map(c => ({ c, n: B.norme(c.s) }))
    if (l.C.some(c => MNT.test(c.s))) return null
    for (const { c, n } of vu) for (const [k, re] of [['deb', /\b(DEBITS?|RETRAITS?|SORTIES?|DEPENSES?)\b/], ['cre', /\b(CREDITS?|VERSEMENTS?|ENTREES?|RECETTES?|DEPOTS?)\b/], ['solde', /\bSOLDE\b/], ['mnt', /\bMONTANT\b/]]) {
      const m = re.exec(n); if (m && !r[k]) { const e = (c.x2 - c.x) / n.length; r[k] = { x: c.x + e * m.index, x2: c.x + e * (m.index + m[0].length) }; r[k].m = (r[k].x + r[k].x2) / 2 }
    }
    if (r.deb && r.cre && r.deb.x2 < r.cre.x + 5 && l.C.length <= 9) return r
    if (r.mnt && !r.deb && !r.cre && vu.some(v => /\bDATE\b/.test(v.n))) return { mnt: r.mnt, solde: r.solde }
    return null
  }

  function lire(pages) {
    const P = pages.map(lignes), tout = P.flat().map(l => l.t)
    if (tout.join('').length < 40) throw Error('Ce PDF ne contient que des images : ses chiffres ne peuvent pas être lus. Téléchargez l’original depuis le site de votre banque, plutôt qu’un scan ou une photo.')
    const auj = new Date(Date.now() + 864e5 * 40).toISOString().slice(0, 10)
    const cle = tout.filter(t => /SOLDE|ARRETE|\bDU\b.*\bAU\b|PERIODE|RELEVE/.test(B.norme(t))).flatMap(toutesDates).filter(d => d <= auj).sort(), autres = tout.flatMap(toutesDates).filter(d => d <= auj).sort()
    const ref = cle.at(-1) || autres.at(-1)
    const dater = m => { if (m[3]) return B.date(`${m[1]}/${m[2]}/${m[3]}`); if (!ref) return null; const f = a => B.date(`${m[1]}/${m[2]}/${a}`), d = f(+ref.slice(0, 4)), lim = new Date(Date.parse(ref) + 10 * 864e5).toISOString().slice(0, 10); return d && d > lim ? f(ref.slice(0, 4) - 1) : d || f(ref.slice(0, 4) - 1) }

    const segs = []; let seg = null, H = null, douteuses = 0, incertain = false
    const neuf = () => { seg = { ops: [], soldes: [] }; segs.push(seg) }; neuf()
    for (const page of P) {
      let op = null, dernier = null, avance = ''
      const finir = () => { if (op && op.c === null && op.l) douteuses++; op = null }
      for (const [i, l] of page.entries()) {
        const h = entete(l); if (h) { H = h; finir(); continue }
        const n = B.norme(l.t), dm = DATE.exec(l.C[0].s), d = dm && dater(dm)
        // montants de la ligne, avec leur colonne
        let A = l.C.map((c, i) => ({ ...c, i })).filter(c => (c.i || l.C.length === 1) && MNT.test(c.s))
        if (!A.length) { const c = l.C.at(-1), m = FIN_MNT.exec(c.s); if (m && !toutesDates(m[1]).length) { A = [{ s: m[1], x: c.x + (c.x2 - c.x) * m.index / c.s.length, x2: c.x2, i: -1 }]; c.s = c.s.slice(0, m.index) } }
        const lu = A.map(a => {
          const v = B.montant(a.s), signe = /[-+−–]/.test(a.s), mil = (a.x + a.x2) / 2
          if (H?.deb) { // débit à gauche, crédit à droite (ou l'inverse), solde éventuel ignoré
            const cols = ['deb', 'cre', 'solde'].filter(k => H[k]), g = Math.min(H.deb.x, H.cre.x) - Math.max(35, Math.abs(H.cre.m - H.deb.m) * .55)
            if (a.x2 < g) return null
            const ecart = k => Math.min(Math.abs(H[k].m - mil), Math.abs(H[k].x2 - a.x2)), k = cols.sort((x, y) => ecart(x) - ecart(y))[0]
            return { k, v: k === 'deb' ? -Math.abs(v) : k === 'cre' ? Math.abs(v) : v, a }
          }
          if (H?.solde && Math.abs(H.solde.x2 - a.x2) < Math.abs(H.mnt.x2 - a.x2)) return { k: 'solde', v, a }
          return { k: 'mnt', v, a, signe }
        }).filter(Boolean)
        const corps = B.norme(l.C.map(c => c.s).join(' ').replace(DATE, '').trim().replace(DATE, ''))
        const mSolde = /^(?:VOTRE |NOTRE )?(?:(ANCIEN|NOUVEAU) )?SOLDE\b(.*)/.exec(corps)
        if (mSolde && lu.length && !/TOUT COMPTE/.test(corps)) {
          finir(); dernier = null; const x = lu.at(-1), s = /DEBITEUR|EN NOTRE FAVEUR/.test(corps) ? -Math.abs(x.v) : x.k === 'solde' || x.k === 'mnt' ? x.v : x.v
          const debut = mSolde[1] === 'ANCIEN' || /PRECEDENT|INITIAL|ANTERIEUR|DEBUT|REPORT/.test(mSolde[2])
          if (seg.ops.length && (debut || seg.soldes.some(z => z.apres))) { if (!/REPORT/.test(mSolde[2])) neuf(); else continue }
          seg.soldes.push({ v: s, apres: seg.ops.length > 0, d: toutesDates(l.t).at(-1) || null }); continue
        }
        if (/^(SOUS )?TOTA(L|UX)\b|^(A )?REPORT(ER|E)?\b|^SOLDE\b/.test(corps)) { finir(); dernier = null; continue }
        const M = lu.filter(x => x.k !== 'solde'), m = M.at(-1)
        const mots = l.C.filter(c => !A.some(a => a.i >= 0 && l.C[a.i] === c && lu.some(x => x.a.i === a.i))).map((c, i) => ({ x: c.x, s: i ? (DATE.exec(c.s)?.[0] === c.s && /^\d\d?[./]\d\d?/.test(c.s) ? '' : c.s) : dm ? c.s.replace(DATE, '').trim().replace(/^\d{2}[./]\d{2}([./]\d{2,4})?(?=\s|$)/, '').trim() : c.s })).filter(c => c.s)
        const suiv = page[i + 1], prec = page[i - 1]
        if (!d && !M.length && mots.length && suiv && prec && DATE.test(suiv.C[0].s) && suiv.y - l.y < l.h * 1.6 && suiv.y - l.y < (l.y - prec.y) * .8) { avance = mots.map(c => c.s).join(' '); continue } // début d'un libellé centré sur sa date
        if (d) {
          finir(); if (!mots.length && !m) continue
          op = { d, l: (avance + ' ' + mots.map(c => c.s).join(' ')).trim(), c: m ? m.v : null, signe: m?.signe, col: m?.k, x: mots[0]?.x ?? l.C[0].x, y: l.y, h: l.h, n: 0 }; avance = ''
          if (m) { seg.ops.push(op); dernier = op; op = null } else dernier = op
        } else if (dernier && l.y - dernier.y < l.h * 2.6 && mots.concat(M).length) {
          if (op && m) { op.c = m.v; op.signe = m.signe; op.col = m.k; seg.ops.push(op); op = null }
          else if (!op && m) { dernier = null; continue } // montant sans date : autre tableau
          if (mots.length && dernier.n < 2 && mots[0].x >= dernier.x - 12) { dernier.l = (dernier.l + ' ' + mots.map(c => c.s).join(' ')).trim(); dernier.n++ }
          dernier.y = l.y
        } else { finir(); dernier = null }
      }
      finir()
    }
    const S = segs.filter(s => s.ops.length)
    if (!S.length) throw Object.assign(Error('Aucune opération reconnue dans ce PDF.'), { schema: schema(P) })
    const sansCol = S.flatMap(s => s.ops).filter(o => o.col === 'mnt')
    if (sansCol.length && !sansCol.some(o => o.signe)) incertain = true // ni colonnes ni signes : entrées et sorties indiscernables
    if (incertain) throw Object.assign(Error('Les opérations sont lisibles, mais pas les colonnes « débit » et « crédit ». Je préfère ne rien importer.'), { schema: schema(P) })
    const iban = [...new Set([...tout.join('\n').matchAll(/FR\d\d(?:\s?[0-9A-Z]{4}){5}\s?[0-9A-Z]{3}/g)].map(m => m[0].replace(/\s/g, '')))]
    return S.map(s => {
      s.ops = s.ops.filter(o => o.c); const t = s.ops.reduce((a, o) => a + o.c, 0)
      const paire = s.soldes.filter(a => !a.apres).flatMap(a => s.soldes.filter(b => b !== a && (b.apres || s.soldes.every(z => !z.apres))).map(b => [a, b])).find(([a, b]) => a.v + t === b.v)
      const fin = paire?.[1], der = s.ops.reduce((a, o) => o.d > a ? o.d : a, '')
      return {
        ops: s.ops.map(o => ({ d: o.d, l: (o.l || 'Sans libellé').slice(0, 140), c: o.c })).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0),
        ignorees: S.length === 1 ? douteuses : 0, devises: 0, solde: fin ? fin.v : null, quand: fin ? (fin.d && fin.d >= der ? fin.d : der) : null,
        num: S.length === 1 && iban.length === 1 ? iban[0].slice(14, 25).slice(-4) : '', verifie: !!paire, releves: paire ? { [fin.d && fin.d >= der ? fin.d : der]: [paire[0].v, fin.v] } : {}, schema: paire ? null : schema(P), pdf: true
      }
    }).filter(s => s.ops.length)
  }

  // Forme du relevé sans son contenu : lettres et chiffres masqués, seuls les mots de mise en page restent.
  const GARDE = new Set('DATE DATES VALEUR OPERATION OPERATIONS LIBELLE NATURE DETAIL DEBIT CREDIT DEBITS CREDITS EUROS EUR SOLDE SOLDES ANCIEN NOUVEAU PRECEDENT CREDITEUR DEBITEUR AU DU EN LE TOTAL TOTAUX DES MOUVEMENTS MONTANT REPORT PAGE RELEVE COMPTE CARTE CB VIR VIREMENT PRLV PRELEVEMENT SEPA RETRAIT CHEQUE PAIEMENT'.split(' '))
  function schema(P) {
    const L = []
    P.slice(0, 2).forEach((p, i) => { L.push('page ' + (i + 1)); for (const l of p.slice(0, 45)) L.push(l.C.map(c => Math.round(c.x) + '-' + Math.round(c.x2) + ':' + c.s.replace(/[\p{L}\p{M}]+|\d/gu, m => /\d/.test(m) ? '0' : GARDE.has(B.norme(m)) ? m : 'x'.repeat(m.length))).join(' | ')) })
    return L.join('\n')
  }

  // Regroupe plusieurs mois d'un même compte
  function reunir(fichiers) {
    const G = new Map(), vus = new Set()
    for (const R of fichiers) R.forEach((r, i) => {
      const sig = JSON.stringify(r.ops); if (vus.has(sig)) return; vus.add(sig)
      const k = r.pdf ? [r.num, R.length, i].join('/') : 'f' + G.size, g = G.get(k); if (!g) return G.set(k, { ...r, n: 1, aVerifier: r.pdf && !r.verifie ? [r] : [] })
      g.n++; g.ops = g.ops.concat(r.ops).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0); g.ignorees += r.ignorees; g.releves = { ...g.releves, ...r.releves }; if (!r.verifie) g.aVerifier.push(r)
      if (r.solde !== null && (g.solde === null || r.quand > g.quand)) { g.solde = r.solde; g.quand = r.quand }
    })
    return [...G.values()]
  }
  return { lire, reunir, schema, lignes }
})(typeof module !== 'undefined' ? require('./banque') : Banque)
if (typeof module !== 'undefined') module.exports = RelevePdf
