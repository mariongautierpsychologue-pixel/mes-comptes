// Assemble source/ dans ../index.html : node source/construire.js
const fs = require('node:fs'), path = require('node:path'), l = f => fs.readFileSync(path.join(__dirname, f), 'utf8')
const police = (f, n, g) => `@font-face{font-family:${f};font-weight:${g};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(__dirname, 'polices', n)).toString('base64')})}`
const css = police('Nunito', 'nunito-latin-400-normal.woff2', 400) + police('Nunito', 'nunito-latin-700-normal.woff2', 700) + police('Quicksand', 'quicksand-latin-700-normal.woff2', 700) + '\n' + l('style.css')
fs.writeFileSync(path.join(__dirname, '..', 'index.html'), l('page.html').replace('</title>', '</title><link rel="manifest" href="application.webmanifest">').replace('/*STYLE*/', () => css).replace('/*BANQUE*/', () => l('banque.js')).replace('/*APP*/', () => l('app.js')))
