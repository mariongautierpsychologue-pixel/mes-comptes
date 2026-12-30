const test = require('node:test'), assert = require('node:assert'), B = require('./banque')
const u = s => new TextEncoder().encode(s), l1 = s => Uint8Array.from(s, c => c.charCodeAt()), ops = b => B.lire(b).ops.map(o => [o.d, o.l, o.c])
test('montants et dates', () => {
  for (const [s, v] of [['1 234,56', 123456], ['-1.234,56 €', -123456], ['1,234.56', 123456], ['+12', 1200], ['−3,5', -350], ['12,34-', -1234], ['1 000', 100000], ['1.234', 123400], ['-0.99', -99], ['abc', null], ['', null], ['1.234.567,8', 123456780]]) assert.equal(B.montant(s), v, s)
  for (const [s, v] of [['31/12/2026', '2026-12-31'], ['1/2/26', '2026-02-01'], ['20261230120000[+1:CET]', '2026-12-30'], ['2026-12-30 10:11:12', '2026-12-30'], ['31/02/2026', null], ['12', null]]) assert.equal(B.date(s), v, s)
})
test('Boursorama', () => { const r = B.lire(u('\ufeffdateOp;dateVal;label;category;categoryParent;supplierFound;amount;comment;accountNum;accountLabel;accountbalance\n2026-12-01;2026-12-01;"CARTE 30/11/26 CARREFOUR CB*1234";Alim;Vie;carrefour;-1 012,50;;0001;BOURSO;1500.20\n2026-12-02;2026-12-02;"VIR SALAIRE";x;y;z;2 000,00;;0001;BOURSO;1500.20\n')); assert.deepEqual(r.ops.map(o => o.c), [-101250, 200000]); assert.equal(r.solde, 150020) })
test('Crédit Agricole : préambule, débit et crédit, libellé sur deux lignes, latin1', () => { const r = B.lire(l1('T\xe9l\xe9chargement du 30/12/2026;\n\nCompte de D\xe9p\xf4t n\xb0 123;\nSolde au 30/12/2026 1 234,56 \x80\n\nDate;Libell\xe9;D\xe9bit euros;Cr\xe9dit euros;\n29/12/2026;"PAIEMENT PAR CARTE\n  LECLERC 28/12";45,30;;\n28/12/2026;"VIREMENT EN VOTRE FAVEUR";;100,00;\n'.replace('\x80', '\x80'))); assert.deepEqual(r.ops.map(o => [o.d, o.l, o.c]), [['2026-12-28', 'VIREMENT EN VOTRE FAVEUR', 10000], ['2026-12-29', 'PAIEMENT PAR CARTE LECLERC 28/12', -4530]]); assert.equal(r.solde, 123456); assert.equal(r.quand, '2026-12-30') })
test('Caisse d’Épargne, BNP, LCL sans en-tête, Banque Postale', () => {
  assert.deepEqual(ops(u('Date de comptabilisation;Libelle simplifie;Libelle operation;Reference;Informations complementaires;Type operation;Categorie;Sous categorie;Debit;Credit;Date operation;Date de valeur;Pointage operation\n05/12/2026;LIDL;CB LIDL 0123;AB1;;Carte;A;B;-12,30;;04/12/2026;05/12/2026;0')), [['2026-12-04', 'LIDL', -1230]].map(x => x))
  assert.deepEqual(ops(u('Compte de chèques;****1234;30/12/2026;;1 200,00\nDate operation;Libelle court;Type operation;Libelle operation;Montant operation en euro\n04-12-2026;PAIEMENT CB;FACTURE CARTE;FACTURE CARTE DU 031226 FNAC;-20,00')), [['2026-12-04', 'FACTURE CARTE DU 031226 FNAC', -2000]])
  assert.deepEqual(ops(u('04/12/2026;-20,00;Carte;;CB  FNAC PARIS 03/12/26;;0;Divers\n05/12/2026;-1500,00;Virement;;VIR LOYER;;0;Divers')), [['2026-12-04', 'CB FNAC PARIS 03/12/26', -2000], ['2026-12-05', 'VIR LOYER', -150000]])
  const r = B.lire(u('Numéro Compte;123\nType;CCP\nCompte tenu en;euros\nDate;30/12/2026\nSolde (EUROS);-1234,56\n\nDate;Libellé;Montant(EUROS);Montant(FRANCS)\n29/12/2026;"ACHAT CB SNCF";-20,00;-131,19')); assert.equal(r.ops[0].c, -2000); assert.equal(r.solde, -123456)
})
test('Revolut, devises et opérations annulées', () => { const r = B.lire(u('Type,Product,Started Date,Completed Date,Description,Amount,Fee,Currency,State,Balance\nCARD_PAYMENT,Current,2026-12-01 10:00:00,2026-12-02 10:00:00,"Paul, Lyon",-5.40,0.10,EUR,COMPLETED,10.00\nCARD_PAYMENT,Current,2026-12-01 10:00:00,2026-12-02 10:00:00,X,-9.00,0.00,EUR,REVERTED,10.00\nCARD_PAYMENT,Current,2026-12-01 10:00:00,2026-12-02 10:00:00,Y,-9.00,0.00,USD,COMPLETED,1.00')); assert.deepEqual(r.ops, [{ d: '2026-12-02', l: 'Paul, Lyon', c: -550 }]); assert.equal(r.devises, 1); assert.equal(r.solde, null) })
test('OFX', () => { const r = B.lire(u('OFXHEADER:100\n<OFX><STMTRS><BANKACCTFROM><ACCTID>00012345678\n</BANKACCTFROM><BANKTRANLIST><STMTTRN><TRNTYPE>DEBIT\n<DTPOSTED>20261203\n<TRNAMT>-12.50\n<FITID>1\n<NAME>H&amp;M LILLE\n</STMTTRN><STMTTRN><DTPOSTED>20261202<TRNAMT>+20,00<NAME>VIREMENT<MEMO>MARIE</STMTTRN></BANKTRANLIST><LEDGERBAL><BALAMT>99.10\n<DTASOF>20261230</LEDGERBAL></STMTRS></OFX>')); assert.deepEqual(r.ops, [{ d: '2026-12-02', c: 2000, l: 'VIREMENT MARIE' }, { d: '2026-12-03', c: -1250, l: 'H&M LILLE' }]); assert.deepEqual([r.solde, r.quand, r.num], [9910, '2026-12-30', '5678']) })
test('fichiers inadaptés', () => { assert.throws(() => B.lire(u('PK..')), /Excel/); assert.throws(() => B.lire(u('bonjour')), /Aucune/) })
test('pas de doublon entre relevés qui se chevauchent', () => {
  const a = { d: '2026-12-01', l: 'CB CAFE', c: -200 }, x = B.nouvelles([a, a], {}, 'c'); assert.equal(x.n, 2)
  const y = B.nouvelles([a, a, a, { d: '2026-12-02', l: 'CB AUTRE', c: -200 }], x.ajout, 'c'); assert.equal(y.n, 2); assert.equal(y.doublons, 2); assert(!Object.keys(y.ajout).some(k => k in x.ajout))
  assert.equal(B.nouvelles([{ ...a, l: 'Café du coin' }], x.ajout, 'c').n, 0); assert.equal(B.nouvelles([a], x.ajout, 'autre').n, 1)
})
test('classement', () => {
  for (const [l, k, c = -1] of [['CARTE 30/11 E.LECLERC', 'courses'], ['CB UBER EATS', 'resto'], ['UBER *TRIP', 'transport'], ['PRLV SEPA FREE MOBILE', 'telecom'], ['VIR PAUL MARTIN', 'autre'], ['VIR INST LOYER DECEMBRE', 'logement'], ['VIR LIVRET A', 'epargne'], ['RETRAIT DAB LYON', 'especes'], ['VIR CPAM DU RHONE', 'sante', 1], ['VIR SALAIRE', 'revenu', 1], ['INTERETS LIVRET A', 'revenu', 1], ['MACHIN', 'autre']]) assert.equal(B.devine(l, c), k, l)
  assert.equal(B.marchand('CARTE 30/11/26 CARREFOUR CITY CB*1234'), B.marchand('PAIEMENT CB CARREFOUR CITY 0212')); assert.equal(B.marchand('CHEQUE 123456'), '')
})
test('règles, remboursements et virements internes', () => {
  const E = { comptes: { a: { type: 'courant' }, b: { type: 'courant' }, l: { type: 'epargne' } }, budgets: {}, regles: { '-MIRABELLE': 'loisirs' }, ops: {
    1: { a: 'a', d: '2026-12-01', l: 'VIR VERS B', c: -5000 }, 2: { a: 'b', d: '2026-12-02', l: 'VIR DE A', c: 5000 }, 3: { a: 'a', d: '2026-12-03', l: 'VIR XY', c: -7000 }, 4: { a: 'l', d: '2026-12-03', l: 'VERSEMENT', c: 7000 },
    5: { a: 'a', d: '2026-12-04', l: 'CB MIRABELLE', c: -3000 }, 6: { a: 'a', d: '2026-12-05', l: 'AVOIR MIRABELLE', c: 1000 }, 7: { a: 'a', d: '2026-12-06', l: 'VIR SALAIRE', c: 200000 } } }
  const L = B.classer(E), k = Object.fromEntries(L.map(o => [o.id, o.k])); assert.deepEqual(k, { 1: 'interne', 2: 'interne', 3: 'epargne', 4: 'interne', 5: 'loisirs', 6: 'loisirs', 7: 'revenu' })
  const b = B.bilan(L, '2026-12'); assert.deepEqual([b.recu, b.depense, b.epargne, b.reste], [200000, 2000, 7000, 191000])
})
test('paiements réguliers et hausse, mois complets', () => {
  const ops = {}; for (let i = 1; i <= 6; i++) { ops['n' + i] = { a: 'a', d: `2026-0${i}-09`, l: 'NETFLIX', c: i < 5 ? -1399 : -1599 }; ops['c' + i] = { a: 'a', d: `2026-0${i}-${9 + i * 3}`, l: 'CB LIDL', c: -1000 * i } }
  const L = B.classer({ comptes: { a: {} }, regles: {}, ops }), r = B.reguliers(L); assert.deepEqual(r, [{ nom: 'NETFLIX', k: 'abos', mois: 1599, hausse: { de: 1399, date: '2026-05-09' } }])
  assert.deepEqual(B.complets(L, '2026-06-28'), ['2026-02', '2026-03', '2026-04', '2026-05'])
})
test('reconnaissance élargie', () => {
  for (const [l, k] of [['CB CARREFOURCITY LYON', 'courses'], ['CB LECLERC CARBURANT', 'transport'], ['CB BOULANGER LILLE', 'shopping'], ['CB BOULANGERIE LILLE', 'courses'], ['CB CARREFOUR ORANGE', 'courses'], ['PRLV SEPA ORANGE', 'telecom'], ['CB L ORANGE BLEUE', 'loisirs'], ['CB STATIONNEMENT NICE', 'transport'], ['CB PHARMACIEDELAGARE', 'sante'], ['DR MARTIN GENERALISTE', 'sante'], ['MEDECINS SANS FRONTIERES', 'cadeaux'], ['PRLV GENERALI', 'assurance'], ['CB PULL&BEAR', 'shopping'], ['CB TABAC DU PORT', 'loisirs'], ['CB SNCF', 'transport'], ['VIR LEON MARTIN', 'autre'], ['CB MIRABELLE', 'autre'], ['COTIS TRIM CARTE VISA', 'frais'], ['CB DECATHLON', 'loisirs'], ['CB LIDL', 'courses'], ['NETFLIX.COM', 'abos'], ['CB AMAZON EU', 'shopping'], ['CB AMAZON PRIME', 'abos']]) assert.equal(B.devine(l, -1), k, l)
})
test('noms proches et liste à classer', () => {
  const op = (l, c = -1000) => ({ a: 'a', d: '2026-12-01', l, c }), E = { comptes: { a: {} }, budgets: {}, regles: { '-MIRABELLE LYON': 'loisirs', '-TOURNESOL NICE': 'resto', '-TOURNESOL LILLE': 'shopping' }, ops: { 1: op('CB MIRABELLE NICE'), 2: op('CB TOURNESOL METZ'), 3: op('CB TOURNESOL METZ', -500), 4: op('VIR MIRABELLE DURAND', -1200), 5: op('CHEQUE 12'), 6: op('CHEQUE 13', -9000) } }
  const L = B.classer(E), k = Object.fromEntries(L.map(o => [o.id, o.k])); assert.deepEqual(k, { 1: 'loisirs', 2: 'autre', 3: 'autre', 4: 'autre', 5: 'autre', 6: 'autre' })
  assert.deepEqual(B.aClasser(L).map(g => g.ids.sort()), [['6'], ['2', '3'], ['4'], ['5']])
})
test('anomalies', () => {
  let n = 0; const ops = {}, op = (d, l, c, a = 'a') => { ops['o' + ++n] = { a, d, l, c }; return 'o' + n }
  const d1 = op('2026-11-03', 'CB MIRABELLE', -4500), d2 = op('2026-11-04', 'CB MIRABELLE', -4500)
  op('2026-11-03', 'CB CAFE', -200); op('2026-11-03', 'CB CAFE', -200) // petits montants : normal
  op('2026-11-10', 'CB TOURNESOL', -3000); op('2026-11-10', 'CB TOURNESOL', -3000); op('2026-11-15', 'AVOIR TOURNESOL', 3000) // déjà remboursé
  for (const j of ['05', '06', '12', '13', '19', '20']) op('2026-11-' + j, 'CB CANTINE', -1200) // habitude
  for (const m of ['08', '09', '10']) op(`2026-${m}-02`, 'NETFLIX', -1399); op('2026-11-02', 'NETFLIX', -1399); const ab = op('2026-11-16', 'NETFLIX', -1399)
  for (const m of ['07', '08', '09', '10']) op(`2026-${m}-20`, 'PRLV EDF', -6000); const gros = op('2026-11-20', 'PRLV EDF', -24000)
  op('2026-08-05', 'CB LIDL', -900, 'b'); op('2026-10-05', 'CB LIDL', -900, 'b'); const fut = op('2027-03-01', 'CB LIDL', -900, 'b')
  const E = { comptes: { a: { nom: 'A', releves: { '2026-10-31': [100, 200], '2026-11-30': [250, 300] } }, b: { nom: 'B' } }, regles: {}, budgets: {}, ops }, A = B.anomalies(B.classer(E), E, '2026-12-01')
  const de = t => A.filter(x => x.type === t); assert.deepEqual(de('double').map(x => x.op), [d2]); assert.deepEqual(de('abo').map(x => x.op), [ab]); assert.deepEqual(de('gros').map(x => x.op), [gros]); assert.deepEqual(de('futur').map(x => x.op), [fut])
  assert.deepEqual(de('trou').map(x => [x.compte, x.mois]), [['b', ['2026-09']]]); assert.deepEqual(de('solde').map(x => [x.de, x.au, x.ecart]), [['2026-10-31', '2026-11-30', 50]]); assert.equal(A.length, 6)
  E.vus = { [A[0].cle]: 1 }; assert.equal(B.anomalies(B.classer(E), E, '2026-12-01').length, 5); assert(d1)
})
