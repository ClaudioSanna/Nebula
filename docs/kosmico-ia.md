# «Chiedi a Rigel»: risposte libere con l'IA

Le schede rispondono da sole (gratis, offline). Quando non bastano, o si tocca «Spiegami meglio», l'app chiama due funzioni online nella cartella `api/`:

- `api/ask.js`: testo, Gemini `gemini-3.8-flash`, con i paragrafi della scheda come appunti. 120-200 parole, italiano semplice, dichiara l'incertezza invece di inventare. Se il modello è sovraccarico, ritirato o non risponde, passa da solo a uno di riserva (`gemini-3.7-flash`, poi `gemini-3.5-flash`; si cambiano con la variabile `ASK_RISERVE`), entro 27 secondi. Se il credito è finito si ferma subito. Prova gratuita, con un Google finto: `node tools/kosmico/prova-ia.mjs`.
- `api/speak.js`: la voce della risposta, Gemini TTS `gemini-3.8-flash-tts` con la voce Iapetus, **solo quando si tocca «Ascolta»**.

La chiave di Google sta solo nelle variabili d'ambiente di Vercel; nel sito e nel repository non c'è. Se le funzioni non sono attive l'app torna al «su questo non ho una risposta scritta».

## Cosa deve fare Claudio (una volta, dal telefono)
1. **Chiave**: aistudio.google.com → «Get API key» → crea una chiave. Nelle impostazioni di fatturazione dello stesso progetto metti credito prepagato (5-10 $) e un **tetto di spesa mensile** (per esempio 10 $): è il vero limite, oltre quello Google chiude.
2. **Vercel**: progetto `project-glizt` → Settings → Environment Variables → aggiungi `GEMINI_API_KEY` con la chiave (ambienti Production e Preview) → Redeploy.
3. **Indirizzo**: il sito vero è su GitHub Pages, le funzioni stanno su Vercel. Scrivi l'indirizzo di produzione di Vercel (per esempio `https://project-glizt.vercel.app`, controlla quello giusto in Vercel → Domains) nel tag `<meta name="kosmico-api" content="…">` di `kosmico/index.html`. Se il sito stesso gira su Vercel lascialo vuoto.
4. Se il sito è su un dominio diverso da `claudiosanna.github.io`, aggiungilo in `ALLOWED_ORIGINS` (variabile d'ambiente, separati da virgole).

## Limiti e costi
Tetti modificabili con variabili d'ambiente: `ASK_PER_ORA` (20 per persona), `ASK_AL_GIORNO` (400 in tutto), `SPEAK_PER_ORA` (12), `SPEAK_AL_GIORNO` (150). I contatori stanno in memoria della funzione: sono una barriera, non un conto esatto; il tetto vero è quello di Google.

Stima (prezzi da ricerca web, da ricontrollare su ai.google.dev): testo circa 0,2 centesimi a risposta; voce circa 1,1 centesimi a risposta parlata oggi, il doppio dal 2027 (misurato: circa 25 token audio al secondo). Uso personale (900 domande al mese, un quarto parlate): circa 5 $ al mese.

## Note tecniche
- Il TTS riceve il solo testo: a dicembre 2026 il modello **legge ad alta voce** le «note di regia» che le registrazioni dell'app usavano (provato: 35 secondi per una frase da 10). Con il testo nudo la voce è la stessa (Iapetus) e il lettore dell'app la rallenta a 0,88 come le registrazioni. **Chi rifà le registrazioni con `tools/kosmico/voce/genera.mjs` deve tenerne conto**: il controllo con la ritrascrizione lo avrebbe già segnalato.
- «Rigel» nel testo mandato alla voce diventa «Righel», come nelle registrazioni.
- Non provato a orecchio: timbro e ritmo delle risposte nuove rispetto alle registrazioni.
