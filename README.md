# Mes comptes

Suivi de dépenses personnelles à partir de relevés bancaires CSV ou OFX. L'application n'a aucun lien avec les banques et n'envoie rien : les données restent sur l'appareil, dans le navigateur.

**Ce dépôt est public. N'y ajoutez jamais de relevé ni de sauvegarde.**

- `index.html` : l'application, fabriquée par `node source/construire.js`
- `source/` : le code. Tests : `node --test source/test.js`, puis `node source/ecran.js` (demande Playwright)
- Polices Nunito et Quicksand : licence SIL OFL, dans `source/polices/`
