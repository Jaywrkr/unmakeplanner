// Pedidos de cambio (de Jay o Luna) («Por rehacer» en la app).
//   node fuente/pedidos.js               lista qué rehacer y por qué
//   node fuente/pedidos.js rehecha ID    ya se rehízo: vuelve al banco
const fs = require('fs'), path = require('path'), F = path.join(__dirname, 'programa.json');
const d = JSON.parse(fs.readFileSync(F, 'utf8')), [a, id] = process.argv.slice(2);
if (a === 'rehecha') {
  const p = d.piezas.find(x => x.id === id && x.cambio); if (!p) { console.error('sin pedido: ' + id); process.exit(1); }
  delete p.cambio; fs.writeFileSync(F, JSON.stringify(d, null, 1) + '\n'); console.log('de vuelta al banco', id);
} else console.log(JSON.stringify(d.piezas.filter(p => p.cambio).map(p => ({ id: p.id, tipo: p.tipo, idea: p.idea, cap: p.cap, ...p.cambio })), null, 1));
