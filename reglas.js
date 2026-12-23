// Reglas de la cola de Unmake (iguales a las de core-contenido). Las usan api/programa.js (servidor) y la app en modo prueba: un solo lugar.
// Máximo UNA pieza por día, sea de Instagram o de LinkedIn. redes.ig / redes.li = { estado: 'elegida'|'publicada', fecha }.
// cambio = { motivos, nota, fecha }: Jay pidió rehacerla; lo lee Claude con «node fuente/pedidos.js».
(function (g) {
  const DIA = /^\d{4}-\d{2}-\d{2}$/;
  const texto = v => String(v || '').trim().slice(0, 600);
  const lista = v => (Array.isArray(v) ? v.map(x => String(x).slice(0, 60)).slice(0, 8) : []);
  function aplicar(data, { id, accion, fecha, motivos, nota, valor }, ya) {
    const p = data.piezas.find(x => x.id === id);
    if (!p) return 'no existe esa pieza';
    p.redes = p.redes || {};
    const red = p.para || 'ig', r = p.redes[red];
    const en = f => data.piezas.find(x => x !== p && Object.values(x.redes || {}).some(y => y.fecha === f));
    if (accion === 'elegir') {
      if (p.descartada || p.cambio) return 'esa pieza no está lista en el banco';
      if (r) return 'esa pieza ya se usó';
      if (!DIA.test(fecha || '')) return 'fecha inválida';
      if (fecha < ya.fecha) return 'ese día ya pasó';
      if (en(fecha)) return 'ese día ya tiene una pieza';
      p.redes[red] = { estado: 'elegida', fecha };
    } else if (accion === 'mover') {
      if (!r || r.estado !== 'elegida') return 'esa pieza no tiene día';
      if (!DIA.test(fecha || '')) return 'fecha inválida';
      if (fecha < ya.fecha) return 'ese día ya pasó';
      const q = en(fecha);
      if (q) {                                             // dos piezas por subir cambian de día entre ellas
        const rq = Object.values(q.redes).find(y => y.fecha === fecha);
        if (rq.estado !== 'elegida' || r.fecha < ya.fecha) return 'ese día ya tiene una pieza';
        rq.fecha = r.fecha;
      }
      r.fecha = fecha;
    } else if (accion === 'cancelar') {
      if (!r || r.estado !== 'elegida') return 'no se puede quitar';
      delete p.redes[red];
    } else if (accion === 'publique') {
      if (!r) return 'primero ponle día';
      if (r.estado === 'publicada') return 'ya está publicada';
      p.redes[red] = { estado: 'publicada', fecha: r.fecha <= ya.fecha ? r.fecha : ya.fecha };
    } else if (accion === 'gusta') {
      if (valor) p.gusta = true; else delete p.gusta;
    } else if (accion === 'cambio') {
      if (p.descartada || (r && r.estado === 'publicada')) return 'a esa pieza ya no se le pide cambio';
      const m = lista(motivos), t = texto(nota);
      if (!m.length && !t) return 'escribe qué cambiar';
      delete p.redes[red]; p.cambio = { motivos: m, nota: t, fecha: ya.fecha };
    } else if (accion === 'descartar') {
      if (r && r.estado === 'publicada') return 'esa pieza ya se publicó';
      delete p.redes[red]; delete p.cambio; delete p.gusta;
      p.descartada = true; p.descarte = { motivos: lista(motivos), nota: texto(nota), fecha: ya.fecha };
    } else if (accion === 'recuperar') {
      p.descartada = false; delete p.descarte; delete p.cambio;
    } else return 'acción desconocida';
    return null;
  }
  if (typeof module === 'object' && module.exports) module.exports = { aplicar }; else g.REGLAS = { aplicar };
})(this);
