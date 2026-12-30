// Lecture des relevés, classement et analyse. Fonctions pures : aucune page, aucun réseau. Montants en centimes entiers.
const Banque = (() => {
  // --- Catégories. g : e = essentiel, p = plaisir et confort, x = hors dépenses
  const CATS = {
    logement: ['Logement', 'e'], energie: ['Énergie et eau', 'e'], courses: ['Courses', 'e'], sante: ['Santé', 'e'], transport: ['Transport', 'e'],
    assurance: ['Assurances', 'e'], telecom: ['Téléphone et internet', 'e'], impots: ['Impôts et taxes', 'e'], famille: ['Enfants et famille', 'e'], credit: ['Crédits', 'e'],
    resto: ['Restaurants et cafés', 'p'], abos: ['Abonnements', 'p'], shopping: ['Achats et shopping', 'p'], loisirs: ['Sorties et loisirs', 'p'], voyage: ['Voyages', 'p'],
    beaute: ['Beauté et bien-être', 'p'], animaux: ['Animaux', 'e'], cadeaux: ['Cadeaux et dons', 'p'], especes: ['Espèces retirées', 'p'], frais: ['Frais bancaires', 'e'], autre: ['À classer', 'p'],
    revenu: ['Revenus', 'x'], epargne: ['Épargne', 'x'], interne: ['Virement entre mes comptes', 'x'], ignore: ['Ne pas compter', 'x']
  }
  const sansAccent = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const norme = s => sansAccent(s).toUpperCase().replace(/[^A-Z0-9&]+/g, ' ').trim()

  const DEVINE = [
    ['frais', /\b(COTISATION (CARTE|COMPTE|MENSUELLE|TRIMESTRIELLE|ESPRIT|BOUQUET|JAZZ|VISA|MASTERCARD)|FRAIS (BANC\w*|TENUE|DE TENUE|CB|CARTE|PAIEMENT|RETRAIT|IRREG\w*|REJET|VIR\w*|OPPOSITION|DOSSIER)|COMMISSIONS? (D )?INTERVENTION|AGIOS|INTERETS DEBITEURS|TENUE DE COMPTE|COTIS\w* .*(CARTE|VISA|COMPTE|OFFRE|PACK|MASTERCARD)|FORFAIT COMPTE)\b/],
    ['especes', /\b(RETRAIT|DAB|GAB|RET DAB)\b/],
    ['credit', /\b(ECHEANCE (DE )?PRET|ECH PRET|REMBOURSEMENT (DE )?PRET|PRET (IMMO\w*|PERSO\w*|ETUDIANT)|CREDIT IMMO\w*|COFIDIS|CETELEM|SOFINCO|FRANFINANCE|YOUNITED|ONEY|KLARNA|FLOA)\b/],
    ['assurance', /\b(ASSURANCES?|MAIF|MACIF|MAAF|MATMUT|AXA|ALLIANZ|GROUPAMA|GMF|DIRECT ASSUR\w*|GENERALI(?!STE)|LUKO|ACHEEL|LEOCARE|PACIFICA|APRIL)\b/],
    ['sante', /\b(PHARMACIES?|PHIE|DOCTEUR|DR|CPAM|AMELI|MUTUELLE|HARMONIE|MGEN|ALAN|DOCTOLIB|LABORATOIRE|LABO|DENTISTE|DENTAIRE|OPTIC\w*|OPTIQUE|AFFLELOU|KRYS|HOPITAL|CLINIQUE|KINE\w*|OSTEO\w*|RADIOLOGIE|MEDECIN(?!S? SANS)|CENTRE MEDICAL|MALAKOFF|SWISSLIFE|C P A M|PHARMA\w*|PARAPHARM\w*|MEDICAL\w*|SAGE FEMME|INFIRMI\w*|ORTHO\w*|DERMATO\w*|GYNECO\w*|OPHTALM\w*|PSYCHO\w*|PODOLOG\w*|BIOGROUP|CERBALLIANCE|SYNLAB|OPTICAL\w*|ATOL|AUDIO\w*PROTH\w*|APHP|CHU|AESIO|APICIL)\b/],
    ['impots', /\b(DGFIP|IMPOTS?|TRESOR PUBLIC|FINANCES PUBLIQUES|TAXE FONCIERE|TAXE HABITATION|URSSAF|AMENDE|ANTAI|DIRECTION GENERALE DES FINA\w*)\b/],
    ['energie', /\b(EDF|ENGIE|TOTALENERGIES (ELEC\w*|GAZ)|TOTAL ENERGIES (ELEC\w*|GAZ)|EKWATEUR|OCTOPUS|ILEK|VATTENFALL|ENI|PLANETE OUI|MINT ENERGIE|VEOLIA|SUEZ|SAUR|EAU DE|EAUX DE|REGIE DES EAUX|ELECTRICITE|ENERCOOP|PRIMEO|GAZ DE BORDEAUX|ELECTRICITE DE STRASBOURG)\b/],
    ['telecom', /^(?:PRLV|PRELEV\w*|ORANGE)\b.*\bORANGE\b(?! BLEUE)|^ORANGE\b(?! BLEUE)|\b(SOSH|SFR|RED BY|BOUYGUES TEL\w*|B&YOU|FREE (MOBILE|TELECOM|HAUTDEBIT|HAUT)|PRIXTEL|LA POSTE MOBILE|NRJ MOBILE|LEBARA|LYCAMOBILE)\b/],
    ['logement', /\b(LOYER|FONCIA|NEXITY|CITYA|ORALIA|SYNDIC|COPRO\w*|IMMOBILIER|HLM|OPHLM|AGENCE IMMO|LEROY MERLIN|CASTORAMA|BRICO\w*|MR BRICOLAGE|IKEA|CONFORAMA|MAISONS DU MONDE|LEROYMERLIN|WELDOM|ENTREPOT DU BRICOLAGE|PLOMB\w*|SERRURI\w*|LAVERIE\w*|ALINEA|TRUFFAUT|JARDILAND|GAMM VERT|BOTANIC|HABITAT|BUT)\b/],
    ['abos', /\b(NETFLIX|SPOTIFY|DEEZER|DISNEY ?PLUS|DISNEY|CANAL|MOLOTOV|AMAZON PRIME|PRIME VIDEO|AMZN PRIME|YOUTUBE|APPLE COM BILL|ITUNES|ICLOUD|GOOGLE (ONE|STORAGE|PLAY)|MICROSOFT|ADOBE|OPENAI|CHATGPT|CLAUDE AI|ANTHROPIC|NOTION|DROPBOX|AUDIBLE|KINDLE UNLTD|LE MONDE|MEDIAPART|TELERAMA|CAFEYN|PATREON|HBO|PARAMOUNT|CRUNCHYROLL|OCS|CANVA|GITHUB|NORDVPN|STRAVA|DUOLINGO|TINDER|BUMBLE|HINGE|PLAYSTATION PLUS|TWITCH|SUBSTACK|LE FIGARO|LIBERATION|LEQUIPE|GOOGLE)\b/],
    ['transport', /\b(CARBU\w*|ESSENCE|STATION SERVICE|STATION U|(LECLERC|CARREFOUR|AUCHAN|INTERMARCHE|SUPER U|HYPER U|CASINO) (STATION|DAC|CARBU\w*|ESSENCE))\b/],
    ['telecom', /\bORANGE (SA|MOBILE|INTERNET|FRANCE)\b/],
    ['resto', /\b(UBER ?EATS|DELIVEROO|JUST EAT|RESTAU\w*|RESTO|BRASSERIE|BISTRO\w*|CAFE|PIZZ\w*|SUSHI|BURGER\w*|MC ?DO\w*|MCDONALD\w*|KFC|QUICK|STARBUCKS|SUBWAY|COLUMBUS|TACOS|KEBAB|CREPERIE|BAR|PUB|TRAITEUR|PAUL|BRIOCHE DOREE|PRET A MANGER|BIG MAMMA|FLUNCH|HIPPOPOTAMUS|TOO GOOD TO GO|TGTG|COFFEE|FIVE GUYS|POKE\w*|CROUS|RESTAURATION|SNACK\w*|GRILL\w*|GLACES?|GLACIER\w*|SALON DE THE|BRUNCH|BAGEL\w*|RAMEN|WOK|THAI|SANDWICH\w*|DOMINO\w*|LEON|BUFFALO|COURTEPAILLE|PATAPAIN|VAPIANO|COJEAN|EXKI|SELECTA|TAVERNE|AUBERGE|CANTINA|TRATTORIA|OSTERIA|TAPAS|COCKTAIL\w*|BUBBLE TEA|WAFFLE\w*|GAUFR\w*|CREPE\w*|FOOD\w*|O TACOS|BCHEF|BIG FERNAND|NEW YORK BURGER|BAO|EATS)\b/],
    ['courses', /\b(CARREFOUR|LECLERC|AUCHAN|LIDL|ALDI|MONOPRIX|MONOP|FRANPRIX|INTERMARCHE|ITM|CASINO|SUPER U|HYPER U|U EXPRESS|MAGASINS U|COURSES U|SYSTEME U|CORA|MATCH|NETTO|SPAR|VIVAL|PICARD|BIOCOOP|NATURALIA|LA VIE CLAIRE|BIO C BON|GRAND FRAIS|MARCHE|BOULANG(?!ER\b)\w*|BOUCHERIE|FROMAGERIE|PRIMEUR|POISSONNERIE|EPICERIE|SUPERMARCHE|MARIE BLACHERE|ANGE|NICOLAS|CHRONODRIVE|LA FOURCHE|BOUCHER\w*|PATISSERI\w*|PRIMEURS|HALLES?|PROXI|COCCI\w*|COSTCO|SITIS|CARREF\w*|UTILE|COLRUYT|THIRIET|LA RUCHE|FROMAG\w*|CAVISTE|CAVE A VIN|ALIMENTA\w*|HELLO ?FRESH|QUITOQUE|CHOCOLAT\w*|BIO|SATORIZ|LES COMPTOIRS DE LA BIO|MARCHES|MONOPRI\w*|FOURNIL\w*|MAISON KAYSER|LE PAIN QUOTIDIEN)\b/],
    ['voyage', /\b(BOOKING|AIRBNB|HOTEL|IBIS|MERCURE|ABRITEL|EXPEDIA|AIR FRANCE|EASYJET|RYANAIR|TRANSAVIA|VUELING|VOLOTEA|OPODO|KAYAK|HOSTEL\w*|CAMPING|BELAMBRA|CLUB MED|VOYAGES?|AIRLINES?|AIRWAYS|LUFTHANSA|KLM|LASTMINUTE|HOTELS?|NOVOTEL|KYRIAD|B&B|CAMPANILE|ACCOR\w*|CENTER ?PARCS|PIERRE ET VACANCES|GITES?|TRIPADVISOR|GETYOURGUIDE)\b/],
    ['transport', /\b(SNCF|TRAINLINE|OUIGO|RATP|NAVIGO|IDFM|ILE DE FRANCE MOBILITES|TCL|TBM|TISSEO|STAR|TAN|TRANSDEV|KEOLIS|UBER|BOLT|TAXI|G7|BLABLACAR|FLIXBUS|LIME|VELIB|VELO\w*|TOTAL\w*|ESSO|SHELL|BP|AVIA|STATION|CARBURANT|DAC|PARKING|INDIGO|EFFIA|ONEPARK|PAYBYPHONE|EASYPARK|FLOWBIRD|AUTOROUTES?|APRR|SANEF|COFIROUTE|ASF|ESCOTA|AREA|VINCI|ULYS|PEAGE|NORAUTO|FEU VERT|MIDAS|SPEEDY|EUROMASTER|GARAGE|CONTROLE TECHNIQUE|IONITY|CHARGEMAP|TESLA|PARKINGS?|STATIONN\w*|SAEMES|Q PARK|ZENPARK|DOTT|VOI|CITIZ|GETAROUND|HEETCH|INOUI|TER|EUROSTAR|THALYS|POINT S|CARGLASS|OSCARO|ROADY|LAVAGE|ELEPHANT BLEU|TRANSPORTS?|TRAMWAY|METRO|TAXIS?|AUTO ECOLE)\b/],
    ['famille', /\b(CRECHE|CANTINE|ECOLE|COLLEGE|LYCEE|PERISCOLAIRE|PAJEMPLOI|CESU|OKAIDI|VERTBAUDET|KIABI KIDS|JOUECLUB|JOUE CLUB|KING JOUET|ORCHESTRA|NOUNOU|AUBERT|SCOLAIRE|PETIT BATEAU|JACADI|SERGENT MAJOR|LUDENDO|LA GRANDE RECRE|BABY\w*|BEBE\w*|PERI SCOLAIRE)\b/],
    ['animaux', /\b(VETERINAIRE|VETO|MAXI ZOO|ZOOPLUS|WANIMO|ANIMALIS|TOM & CO|ZOOMALIA|VETERI\w*|TOUTOU\w*|MEDOR\w*|ULTRA PREMIUM DIRECT)\b/],
    ['beaute', /\b(COIFF\w*|SEPHORA|NOCIBE|MARIONNAUD|YVES ROCHER|INSTITUT|SPA|MASSAGE|ESTHETI\w*|PLANITY|TREATWELL|L OCCITANE|RITUALS|AROMA ZONE|BARBER|YOGA|ONGLE\w*|KIKO|BODY ?MINUTE|BODY SHOP|NAILS?|HAIR\w*|DESSANGE|FRANCK PROVOST|JEAN LOUIS DAVID|SAINT ALGUE|TCHIP|MANUCUR\w*|EPIL\w*|BEAUTE|BEAUTY|HAMMAM|TYPOLOGY|NUXE|TATOU\w*|PILATES|COSMETI\w*|PARFUM\w*)\b/],
    ['loisirs', /\b(CINEMA|CINE|UGC|PATHE|GAUMONT|MK2|THEATRE|MUSEE|CONCERT|TICKETMASTER|FNAC SPECTACLES|BILLETREDUC|SHOTGUN|DICE|BASIC FIT|FITNESS\w*|KEEPCOOL|NEONESS|SALLE DE SPORT|PISCINE|ESCALADE|CLIMB UP|ARKOSE|STEAM\w*|PLAYSTATION|NINTENDO|XBOX|LIBRAIRIE|CULTURA|GIBERT|FDJ|PMU|BETCLIC|WINAMAX|PARC|ZOO|DECATHLON|INTERSPORT|GO SPORT|SPECTACLES?|FESTIVAL|BOWLING|KARTING|LASER GAME|ESCAPE\w*|PATINOIRE|EVENTBRITE|WEEZEVENT|BILLETTERIE|RELAY|PRESSE|TABAC\w*|BUREAU DE TABAC|DISNEYLAND|ASTERIX|OPERA|DANSE|EQUITATION|MICROMANIA|KOBO|MOMOX|FURET DU NORD|DECITRE|ON AIR|ORANGE BLEUE|L ORANGE BLEUE|FITNESS PARK|SPORT\w*|GYM\w*|MUSIQUE|THEATRES?)\b/],
    ['cadeaux', /\b(LEETCHI|LYDIA CAGNOTTE|INTERFLORA|FLEURISTE|FLEURS|BERGAMOTTE|DON|DONS|CROIX ROUGE|MSF|MEDECINS SANS|UNICEF|HELLOASSO|ULULE|WWF|GREENPEACE|SECOURS (POPULAIRE|CATHOLIQUE)|RESTOS DU COEUR)\b/],
    ['shopping', /\b(AMAZON|AMZN|CDISCOUNT|FNAC|DARTY|BOULANGER|ZARA|H&M|MANGO|UNIQLO|KIABI|CELIO|JULES|CAMAIEU|PROMOD|ETAM|UNDIZ|SEZANE|VINTED|ZALANDO|ASOS|SHEIN|TEMU|ALIEXPRESS|VEEPEE|LEBONCOIN|LA REDOUTE|GALERIES LAFAYETTE|PRINTEMPS|BHV|ACTION|GIFI|HEMA|FLYING TIGER|NORMAL|PRIMARK|APPLE STORE|ETSY|EBAY|BACK MARKET|RAKUTEN|SHOWROOMPRIVE|NIKE|ADIDAS|ZEEMAN|LUSH|MUJI|PAYPAL|STRADIVARIUS|BERSHKA|PULL&BEAR|PULL & BEAR|MASSIMO DUTTI|C&A|GEMO|LA HALLE|ERAM|MINELLI|COURIR|FOOT LOCKER|JENNYFER|PIMKIE|NAF NAF|GRAIN DE MALICE|BONOBO|LEVIS|STOKOMANI|CENTRAKOR|FOIR FOUILLE|NOZ|MAXI BAZAR|SOSTRENE\w*|LDLC|MANOMANO|PANDORA|HISTOIRE D OR|CLAIRE S|BIJOU\w*|CHAUSS\w*|LINGERIE|CALZEDONIA|INTIMISSIMI|ROUGEGORGE|MONDIAL RELAY|VINTED\w*|APPLE|COS|SANDRO|MAJE|DARJEELING|PARFOIS|SAN MARINA|LA POSTE|BAZAR|FRIPERIE|KILO SHOP|MAISON 123|CACHE CACHE|BREAL|ARMAND THIERY)\b/]
  ]
  // les relevés collent parfois la suite du nom : CARREFOURCITY, INTERMARCHELYON
  for (const d of DEVINE) d[1] = new RegExp(d[1].source.replace(/(?<![\\\w])([A-Z]{7,})(?=[|)])/g, '$1\\w*'))
  const EPARGNE = /\b(LIVRET|LDDS?|LEP|EPARGNE|PEL|CEL|ASSURANCE VIE|PEA|PER|LINXEA|YOMONI|NALO|GOODVEST|TRADE REPUBLIC)\b/
  const REVENU = /\b(SALAIRES?|PAIE|PAYE|REMUNERATION|HONORAIRES|PENSION|RETRAITE|CAF|ALLOCATIONS?|FRANCE TRAVAIL|POLE EMPLOI|BOURSE|INTERETS CREDITEURS|DIVIDENDES?)\b/
  function devine(l, c) {
    const n = norme(l)
    if (c > 0 && REVENU.test(n)) return 'revenu'
    if (EPARGNE.test(n) && !/INTERET/.test(n)) return 'epargne'
    const vir = /^VIR/.test(n) // un virement va souvent à une personne : « Paul » n'est pas une boulangerie
    for (const [k, r] of DEVINE) if (r.test(n) && (!vir || ['frais', 'credit', 'assurance', 'sante', 'impots', 'energie', 'logement', 'telecom'].includes(k))) return k
    return c > 0 ? 'revenu' : 'autre'
  }

  // Nom court du commerçant, pour regrouper « CB CARREFOUR 12/11 » et « CARTE 1234 CARREFOUR 03/12 »
  const BRUIT = new Set('PAIEMENT PAIEMENTS ACHAT ACHATS FACTURE CARTE CB PAR SEPA PRLV PRELEVEMENT PRELEVEMENTS PRLVT VIR VIREMENT VIREMENTS INST INSTANTANE EUROPEEN RECU EMIS RECURRENT PERMANENT WEB DE DU DES LE LA LES VERS FAVEUR POUR EN AU AUX ET MME MR MLLE MONSIEUR MADAME AVOIR REMBOURSEMENT PAYPAL SUMUP ZETTLE SAS SARL EUR FR FRA FRANCE PARIS COM WWW NOM EMETTEUR CREDIT DEBIT ACH'.split(' '))
  function marchand(l) {
    const n = norme(l)
    if (/\b(CHEQUE|CHQ|REMISE)\b/.test(n)) return ''
    if (/\b(RETRAIT|DAB)\b/.test(n)) return 'RETRAIT'
    const mots = n.replace(/\b(REF|MOTIF|MANDAT|RUM|ICS|REFERENCE|IDENTIFIANT)\b.*$/, '').split(' ').filter(w => w.length > 1 && !/\d/.test(w) && !BRUIT.has(w))
    return mots.slice(0, 2).join(' ')
  }

  // --- Lecture
  function texte(octets) {
    const b = octets instanceof Uint8Array ? octets : new Uint8Array(octets)
    if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b)
    try { return new TextDecoder('utf-8', { fatal: true }).decode(b) } catch { return new TextDecoder('windows-1252').decode(b) }
  }
  function date(s) {
    s = String(s ?? '').trim(); let m, a, j, k
    if ((m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T ].*)?$/.exec(s)) || (m = /^(\d{4})(\d\d)(\d\d)/.exec(s))) [, a, k, j] = m
    else if ((m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d\d)(?:\s.*)?$/.exec(s))) { [, j, k, a] = m; if (a.length === 2) a = '20' + a } else return null
    const d = new Date(Date.UTC(+a, k - 1, +j)); if (+a < 1990 || +a > 2100 || d.getUTCMonth() !== k - 1 || d.getUTCDate() !== +j) return null
    return d.toISOString().slice(0, 10)
  }
  function montant(s) {
    s = String(s ?? '').replace(/(€|EUR\b|[\s\u00a0\u202f'])/gi, '').replace(/[−–]/g, '-')
    if (!/^[+-]?[\d.,]+-?$/.test(s) || !/\d/.test(s)) return null
    const neg = s.includes('-'); s = s.replace(/[+-]/g, '')
    const i = Math.max(s.lastIndexOf(','), s.lastIndexOf('.')), dec = i < 0 ? '' : s.slice(i + 1)
    const seul = i >= 0 && s.split(s[i]).length === 2 && !/[.,]/.test(s.slice(0, i))
    let v // séparateur final suivi de 3 chiffres : milliers, sauf « 0,123 »
    if (i < 0 || (dec.length === 3 && (!seul || !/^0/.test(s)))) v = +s.replace(/[.,]/g, '')
    else v = +(s.slice(0, i).replace(/[.,]/g, '') + '.' + dec)
    return Number.isFinite(v) ? Math.round(v * 100) * (neg ? -1 : 1) : null
  }
  function tableau(t, sep) {
    const L = []; let l = [], c = '', q = false
    for (let i = 0; i < t.length; i++) {
      const x = t[i]
      if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++ } else q = false } else c += x }
      else if (x === '"' && !c.trim()) { q = true; c = '' }
      else if (x === sep) { l.push(c); c = '' }
      else if (x === '\n' || x === '\r') { if (x === '\r' && t[i + 1] === '\n') i++; l.push(c); L.push(l); l = []; c = '' }
      else c += x
    }
    l.push(c); L.push(l)
    return L.map(l => l.map(c => c.replace(/\s+/g, ' ').trim())).filter(l => l.some(Boolean))
  }
  const DATE_ = [/^(DATE (DE L |D )?OP\w*|DATEOP)$/, /^(DATE DE COMPTABILISATION|DATE COMPTABLE|BOOKING DATE|COMPLETED DATE|DATE DE FIN)$/, /^DATE$/, /^DATE\b/, /\bDATE\b/]
  const LIB_ = [/^LIBELLE SIMPLIFIE$/, /^LIBELLE (DE L )?OP\w*$/, /^LIBELLE$/, /^(LABEL|DESCRIPTION|PARTNER NAME|PAYEE|BENEFICIAIRE|NOM|TIERS|CONTREPARTIE|INTITULE)$/, /^(LIBELLE|DETAIL|DESCRIPTION|NATURE)\b/]
  const MNT_ = [/^(MONTANT|AMOUNT|SOMME|VALEUR)$/, /^(MONTANT|AMOUNT)\b(?!.*(FRANC|FOREIGN|DEVISE|ORIGIN))/]
  const trouve = (e, liste) => { for (const r of liste) { const i = e.findIndex(x => r.test(x)); if (i >= 0) return i } return -1 }
  function lireLignes(L) {
    let h = -1, col = null
    for (let i = 0; i < Math.min(L.length, 40) && h < 0; i++) {
      const e = L[i].map(norme), d = trouve(e, DATE_), m = trouve(e, MNT_), deb = e.findIndex(x => /^(DEBIT|SORTIE)/.test(x)), cre = e.findIndex(x => /^(CREDIT|ENTREE)/.test(x))
      if (d >= 0 && (m >= 0 || (deb >= 0 && cre >= 0)) && !e.some(x => date(x))) { h = i; col = { d, m: deb >= 0 && cre >= 0 ? -1 : m, deb, cre, l: trouve(e, LIB_), solde: e.findIndex(x => /^ACCOUNTBALANCE$/.test(x)), etat: e.findIndex(x => /^(STATE|ETAT|STATUS|STATUT)$/.test(x)), frais: e.findIndex(x => /^(FEE|FRAIS)$/.test(x)), dev: e.findIndex(x => /^(CURRENCY|DEVISE)$/.test(x)) } }
    }
    const ops = []; let ignorees = 0, devises = 0, solde = null
    for (const l of L.slice(h + 1)) {
      const d = col ? date(l[col.d]) : l.map(date).find(Boolean)
      if (!d) { if (col && l.length > 2 && l.some(c => montant(c) !== null) && !/SOLDE|TOTAL/i.test(l.join(' '))) ignorees++; continue }
      if (col?.etat >= 0 && /REVERT|DECLIN|FAILED|ANNUL|REFUS|PENDING|EN ATTENTE/.test(norme(l[col.etat]))) continue
      if (col?.dev >= 0 && l[col.dev] && !/^(EUR|EUROS?|€)$/i.test(l[col.dev])) { devises++; continue }
      let c
      if (!col) c = l.filter(x => !date(x) && /[.,]\d{1,2}$/.test(x.replace(/\s?€$/, ''))).map(montant).find(x => x !== null) ?? null
      else if (col.m >= 0) c = montant(l[col.m])
      else { const a = montant(l[col.deb]), b = montant(l[col.cre]); c = a === null && b === null ? null : Math.abs(b || 0) - Math.abs(a || 0) }
      if (c !== null && col?.frais >= 0) c -= Math.abs(montant(l[col.frais]) || 0)
      if (c === null) { ignorees++; continue }
      if (!c) continue
      const lib = (col && l[col.l]) || l.filter(x => !date(x) && montant(x) === null).sort((a, b) => b.length - a.length)[0] || 'Sans libellé'
      ops.push({ d, l: lib.slice(0, 140), c })
      if (col?.solde >= 0) { const s = montant(l[col.solde]); solde = solde === null || solde === s ? s : undefined }
    }
    let quand = null
    if (solde == null) { solde = null; for (const l of L.slice(0, Math.max(h, 0))) if (/SOLDE/i.test(l.join(' '))) { // en-tête du type « Solde au 30/12/2026 1 234,56 € »
      const t = l.join(' '), dt = (t.match(/\d{1,2}\/\d{1,2}\/\d{4}/) || [])[0], m = t.replace(dt || '\0', ' ').match(/[+-]?\s?\d[\d\s\u00a0\u202f.]*,\d\d(?!\d)/)
      if (m) { solde = montant(m[0]); quand = date(dt); break }
    } }
    return { ops, ignorees, devises, solde, quand }
  }
  const html = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&(apos|#39);/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&')
  function lireOfx(t) {
    const champ = (b, n) => { const m = new RegExp('<' + n + '>([^<\\r\\n]*)', 'i').exec(b); return m ? html(m[1]).replace(/\s+/g, ' ').trim() : '' }
    const releves = t.split(/<(?:CC)?STMTRS>/i).slice(1)
    if (releves.length > 1) throw Error('Ce fichier contient plusieurs comptes. Téléchargez un fichier par compte.')
    const ops = []; let ignorees = 0
    for (const b of t.split(/<STMTTRN>/i).slice(1).map(x => x.split(/<\/STMTTRN>|<\/BANKTRANLIST>/i)[0])) {
      const d = date(champ(b, 'DTPOSTED')), c = montant(champ(b, 'TRNAMT')), nom = champ(b, 'NAME'), memo = champ(b, 'MEMO')
      if (!d || c === null) { ignorees++; continue }
      if (c) ops.push({ d, c, l: ((/^(VIR\w*|PRLV\w*|PRELEV\w*|CB|CARTE|ACHAT|PAIEMENT)?\b[\s\w]{0,12}$/i.test(nom) && memo ? nom + ' ' + memo : nom || memo) || 'Sans libellé').trim().slice(0, 140) })
    }
    const s = t.split(/<LEDGERBAL>/i)[1]
    return { ops, ignorees, devises: 0, solde: s ? montant(champ(s, 'BALAMT')) : null, quand: s ? date(champ(s, 'DTASOF')) : null, num: champ(t, 'ACCTID').slice(-4) }
  }
  function lire(octets) {
    const b = new Uint8Array(octets)
    if ((b[0] === 0x50 && b[1] === 0x4b) || (b[0] === 0xd0 && b[1] === 0xcf)) throw Error('C’est un fichier Excel. Choisissez le format CSV ou OFX, ou ouvrez-le puis exportez-le en CSV.')
    const t = texte(b).replace(/^\ufeff/, '')
    const r = /<OFX>/i.test(t) ? lireOfx(t) : [';', ',', '\t', '|'].map(s => lireLignes(tableau(t, s))).sort((a, b) => b.ops.length - a.ops.length)[0]
    if (!r.ops.length) throw Error('Aucune opération reconnue dans ce fichier. Essayez un autre format proposé par votre banque (PDF, CSV ou OFX).')
    r.ops.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0)
    if (r.solde !== null && !r.quand) r.quand = r.ops.at(-1).d
    return r
  }
  // Compare avec l'existant : pour un même jour et un même montant, seul le surplus est nouveau.
  function nouvelles(ops, toutes, compte) {
    const deja = {}, pris = new Set(), out = {}; let doublons = 0
    for (const [id, o] of Object.entries(toutes)) if (o.a === compte) { const k = o.d + '/' + o.c; (deja[k] ??= []).push(marchand(o.l)); pris.add(id) }
    const groupes = {}
    for (const o of ops) (groupes[o.d + '/' + o.c] ??= []).push(o)
    for (const [k, g] of Object.entries(groupes)) {
      const e = [...(deja[k] || [])], n = Math.min(e.length, g.length); let reste = []
      for (const o of g) { const i = e.indexOf(marchand(o.l)); if (i >= 0) e.splice(i, 1); else reste.push(o) }
      reste = reste.slice(e.length); doublons += n
      for (const o of reste) { let r = 0, id; do id = [compte, o.d, o.c, r++].join('_'); while (pris.has(id)); pris.add(id); out[id] = { a: compte, d: o.d, l: o.l, c: o.c } }
    }
    return { ajout: out, n: Object.keys(out).length, doublons }
  }

  // --- Classement
  function aClasser(L) { // une seule question par commerçant, les plus gros montants d'abord
    const G = new Map(); for (const o of L) if (o.k === 'autre') { const c = o.m ? (o.c < 0 ? '-' : '+') + o.m : o.id, g = G.get(c) || { ids: [], total: 0, o }; g.ids.push(o.id); g.total += o.c; G.set(c, g) }
    return [...G.values()].sort((a, b) => a.total - b.total)
  }
  const jours = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 864e5
  const premier = m => { const w = m.split(' ')[0]; return w.length > 4 && !['SOCIETE', 'MAISON', 'GRAND', 'GRANDE', 'PETIT', 'PETITE', 'SAINT', 'SAINTE', 'HOTEL', 'CENTRE', 'ATELIER', 'ASSOCIATION', 'CABINET', 'COMPTOIR', 'GROUPE', 'SERVICE', 'BOUTIQUE', 'MARIE'].includes(w) ? w : '' }
  function classer(E) {
    // un choix fait pour « MIRABELLE LYON » sert aussi pour « MIRABELLE NICE », sauf si vos choix se contredisent
    const proches = {}
    for (const [r, k] of Object.entries(E.regles)) if (r[0] === '-') { const w = premier(r.slice(1)); if (w) proches[w] = w in proches && proches[w] !== k ? null : k }
    const L = Object.entries(E.ops).map(([id, o]) => {
      const m = marchand(o.l), R = E.regles, r = m && (R[(o.c < 0 ? '-' : '+') + m] || (o.c > 0 && CATS[R['-' + m]]?.[1] !== 'x' && R['-' + m]))
      let k = o.k || r || devine(o.l, o.c)
      if (k === 'autre' && !o.k && !r && !/^VIR/.test(norme(o.l))) k = proches[premier(m)] || k
      return { id, ...o, m, k, fixe: !!(o.k || r) }
    }).sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : a.id < b.id ? 1 : -1)
    if (Object.keys(E.comptes).length > 1) { // un virement qui sort d'un compte et entre dans l'autre n'est ni une dépense ni un revenu
      const vir = o => /\b(VIR\w*|VERSEMENT|TRANSFER\w*)\b/.test(norme(o.l)), entrees = {}
      for (const o of L) if (o.c > 0 && !o.fixe) (entrees[o.c] ??= []).push(o)
      const ep = o => E.comptes[o.a]?.type === 'epargne'
      for (const s of L) if (s.c < 0 && !s.fixe) {
        const c = (entrees[-s.c] || []).filter(e => !e.lie && e.a !== s.a && jours(e.d, s.d) <= 4 && (vir(e) || vir(s))).sort((a, b) => jours(a.d, s.d) - jours(b.d, s.d))[0]
        if (c) { c.lie = true; s.k = ep(c) && !ep(s) ? 'epargne' : 'interne'; c.k = ep(s) && !ep(c) ? 'epargne' : 'interne' }
      }
    }
    return L
  }
  const depense = k => CATS[k]?.[1] !== 'x'
  function bilan(L, per) {
    const r = { recu: 0, depense: 0, epargne: 0, cats: {}, n: 0 }
    for (const o of L) if (o.d.startsWith(per)) {
      r.n++
      if (o.k === 'revenu') r.recu += o.c
      else if (o.k === 'epargne') r.epargne -= o.c
      else if (depense(o.k)) { r.depense -= o.c; const c = r.cats[o.k] ??= { k: o.k, total: 0, n: 0 }; c.total -= o.c; c.n++ }
    }
    r.reste = r.recu - r.depense - r.epargne
    r.liste = Object.values(r.cats).sort((a, b) => b.total - a.total)
    return r
  }
  const mois = L => [...new Set(L.map(o => o.d.slice(0, 7)))].sort()
  // Mois entièrement couverts : ni le mois en cours, ni un premier ou dernier relevé coupé
  function complets(L, auj) {
    const M = mois(L); if (!M.length) return []
    const prem = L.at(-1).d, der = L[0].d
    return M.filter(m => m < auj.slice(0, 7) && !(m === prem.slice(0, 7) && +prem.slice(8) > 7) && !(m === der.slice(0, 7) && +der.slice(8) < 24))
  }
  function habitude(L, avant, n = 3) { // moyenne des derniers mois complets avant le mois affiché
    const M = avant.slice(-n), r = { n: M.length, cats: {}, depense: 0, recu: 0 }
    for (const m of M) { const b = bilan(L, m); r.depense += b.depense / M.length; r.recu += b.recu / M.length; for (const c of b.liste) r.cats[c.k] = (r.cats[c.k] || 0) + c.total / M.length }
    return r
  }
  function reguliers(L) {
    if (!L.length) return []
    const G = {}, fin = L[0].d, out = []
    for (const o of L) if (o.c < 0 && o.m && o.m !== 'RETRAIT' && depense(o.k)) (G[o.a + '|' + o.m] ??= []).push(o)
    for (const g of Object.values(G)) { // g : du plus récent au plus ancien
      if (g.length < 3 || jours(g[0].d, fin) > 45) continue
      const s = [0, 1].every(i => { const j = jours(g[i].d, g[i + 1].d); return j >= 24 && j <= 38 }), t = g.slice(0, 3).map(o => -o.c), min = Math.min(...t), max = Math.max(...t)
      if (!s || max > min * 1.35) continue
      const ref = g.find((o, i) => i && -o.c !== t[0] && i < 12)
      out.push({ nom: g[0].m, k: g[0].k, mois: t[0], hausse: ref && t[0] + ref.c >= 50 && t[0] >= -ref.c * 1.02 && t[0] <= -ref.c * 1.35 && t[0] === -g[0].c ? { de: -ref.c, date: g[g.indexOf(ref) - 1].d } : null })
    }
    return out.sort((a, b) => b.mois - a.mois)
  }
  // --- Incohérences à vérifier. Rien n'est corrigé sans l'accord de la personne.
  function anomalies(L, E, auj) {
    const out = [], G = {}, add = (type, cle, x) => { cle = type + ':' + cle; if (!E.vus?.[cle]) out.push({ type, cle, ...x }) }
    for (const o of L) if (o.c < 0 && o.m && o.m !== 'RETRAIT' && !['interne', 'ignore'].includes(o.k)) (G[o.a + '|' + o.m] ??= []).push(o)
    const rembourse = o => L.some(r => r.c === -o.c && r.m === o.m && r.a === o.a && r.d >= o.d && jours(r.d, o.d) <= 60)
    for (const g of Object.values(G)) { // du plus récent au plus ancien
      const memes = {}; for (const o of g) (memes[o.c] ??= []).push(o)
      const signales = new Set()
      for (const s of Object.values(memes)) {
        const paires = s.slice(0, -1).map((o, i) => [o, s[i + 1]]), pres = paires.filter(([a, b]) => jours(a.d, b.d) <= 2)
        if (-s[0].c >= 500 && pres.length < 3) for (const [a, b] of pres) if (!rembourse(a)) { signales.add(a.id); add('double', a.id, { op: a.id, autre: b.id, d: a.d }) }
        const M = new Set(s.map(o => o.d.slice(0, 7)))
        if (['abos', 'telecom', 'assurance', 'logement', 'energie'].includes(s[0].k) && M.size >= 3 && s.length - M.size <= 2) for (const [a, b] of paires) if (jours(a.d, b.d) > 2 && jours(a.d, b.d) < 24 && a.d.slice(0, 7) === b.d.slice(0, 7) && !rembourse(a)) { signales.add(a.id); add('abo', a.id, { op: a.id, autre: b.id, d: a.d }) }
      }
      if (g.length >= 5) for (const o of g) { const v = g.filter(x => x !== o).map(x => -x.c).sort((a, b) => a - b), med = v[v.length >> 1]; if (-o.c > med * 3 && -o.c - med > 5000 && !signales.has(o.id)) add('gros', o.id, { op: o.id, med, d: o.d }) }
    }
    for (const o of L) if (o.d > auj) add('futur', o.id, { op: o.id, d: o.d })
    for (const [id, c] of Object.entries(E.comptes)) {
      const M = [...new Set(L.filter(o => o.a === id && o.d <= auj).map(o => o.d.slice(0, 7)))].sort(), T = []
      if (c.type !== 'epargne' && M.length) for (let [a, m] = M[0].split('-').map(Number), k; (k = a + '-' + String(m).padStart(2, '0')) < M.at(-1); m === 12 ? (a++, m = 1) : m++) if (!M.includes(k)) T.push(k)
      if (T.length) add('trou', id + T.join(), { compte: id, mois: T, d: T.at(-1) + '-28' })
      const R = Object.entries(c.releves || {}).sort(([a], [b]) => a < b ? -1 : 1) // le solde final d'un relevé est le solde de départ du suivant
      R.slice(1).forEach(([d, [s0]], i) => { const [p, [, s1]] = R[i]; if (s0 !== s1) add('solde', id + p + d, { compte: id, de: p, au: d, ecart: s0 - s1, d }) })
    }
    return out.sort((a, b) => a.d < b.d ? 1 : -1)
  }
  return { CATS, anomalies, norme, devine, marchand, date, montant, lire, nouvelles, classer, aClasser, bilan, mois, complets, habitude, reguliers, depense, jours }
})()
if (typeof module !== 'undefined') module.exports = Banque
