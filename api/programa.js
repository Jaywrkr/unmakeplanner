// Cola de contenido de Unmake (fuente/programa.json en GitHub). Una pieza por día en Instagram. Las reglas están en reglas.js.
// Cada pieza guarda su estado por red: redes.ig / redes.li = { estado: 'elegida'|'publicada', fecha }.
// Necesita en Vercel: GITHUB_TOKEN (token fine-grained con Contents: Read and write sobre Jaywrkr/unmake-contenido).
const URL = 'https://api.github.com/repos/Jaywrkr/unmake-contenido/contents/fuente/programa.json';
const H = () => ({ authorization: 'Bearer ' + process.env.GITHUB_TOKEN, accept: 'application/vnd.github+json', 'user-agent': 'unmake-contenido' });
async function leer() {
  const r = await fetch(URL + '?ref=main', { headers: H(), cache: 'no-store' });
  if (!r.ok) throw new Error('github ' + r.status);
  const j = await r.json();
  return { data: JSON.parse(Buffer.from(j.content, 'base64').toString('utf8')), sha: j.sha };
}
const { aplicar } = require('../reglas.js');
function ahoraGye() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guayaquil', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()).map(x => [x.type, x.value]));
  return { fecha: `${p.year}-${p.month}-${p.day}`, h: (+p.hour % 24) + p.minute / 60 };
}

module.exports = async (req, res) => {
  res.setHeader('cache-control', 'no-store');
  if (!process.env.GITHUB_TOKEN) return res.status(503).json({ error: 'falta GITHUB_TOKEN en Vercel' });
  try {
    if (req.method === 'GET') return res.status(200).json((await leer()).data);
    if (req.method !== 'POST') return res.status(405).end();
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    for (let i = 0; i < 3; i++) {
      const { data, sha } = await leer();
      const err = aplicar(data, body, ahoraGye());
      if (err) return res.status(400).json({ error: err });
      const content = Buffer.from(JSON.stringify(data, null, 1) + '\n').toString('base64');
      const r = await fetch(URL, { method: 'PUT', headers: H(), body: JSON.stringify({ message: `programa: ${body.accion} ${body.id}`, content, sha, branch: 'main' }) });
      if (r.ok) return res.status(200).json(data);
      if (r.status !== 409 && r.status !== 422) return res.status(502).json({ error: 'github ' + r.status });
    }
    return res.status(409).json({ error: 'cambió mientras guardaba, intenta otra vez' });
  } catch (e) { return res.status(502).json({ error: String(e.message || e) }); }
};
