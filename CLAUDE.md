# Note per Claude

- Claudio usa **Android**, nello specifico un **Samsung Galaxy S24 FE**. Non ha un iPhone. Ogni istruzione per il telefono va data per Android (Chrome o Samsung Internet), senza passaggi per iOS/Safari.
- Ogni modifica a `kosmico/` deve cambiare **insieme** `VERSION` in `kosmico/sw.js` e `BUILD` in `kosmico/js/util.js` (stesso valore): se sono diversi l'aggiornamento non si installa sui telefoni. Prima di aprire la PR: `node tools/kosmico/prova-aggiornamento.mjs`.
