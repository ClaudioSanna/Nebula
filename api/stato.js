// Controllo da telefono: apri <indirizzo Vercel>/api/stato nel browser. Dice se la funzione c'è e se vede la chiave (solo sì/no: la chiave non si mostra mai).
const { cors } = require('./_comune');
module.exports = (req, res) => {
  cors(req, res);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.statusCode = 200;
  res.end(JSON.stringify({ funzioni: 'attive', chiave_GEMINI_API_KEY: process.env.GEMINI_API_KEY ? 'trovata' : 'MANCA', ambiente: process.env.VERCEL_ENV || 'locale' }));
};
