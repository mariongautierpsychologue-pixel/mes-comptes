// Fabrique les icônes à partir de icone.svg : node source/icones.js (demande Playwright)
const { chromium } = require('playwright'), fs = require('node:fs'), path = require('node:path')
;(async () => { const b = await chromium.launch(); for (const n of [180, 192, 512]) { const p = await b.newPage({ viewport: { width: n, height: n } }); await p.setContent('<style>body{margin:0}svg{display:block;width:100vw}</style>' + fs.readFileSync(path.join(__dirname, 'icone.svg'))); await p.screenshot({ path: path.join(__dirname, '..', `icone-${n}.png`) }) } await b.close() })()
