// Plottwistme: ubicación aproximada por internet (sin pedir permiso), usando los datos que Vercel agrega a cada pedido.
// Se usa solo cuando el GPS no está disponible. Devuelve coordenadas redondeadas (~1 km).
module.exports = (req, res) => {
  const h = req.headers || {};
  const lat = parseFloat(h['x-vercel-ip-latitude']);
  const lon = parseFloat(h['x-vercel-ip-longitude']);
  res.setHeader('Cache-Control', 'private, no-store');
  if (!isFinite(lat) || !isFinite(lon)) { res.statusCode = 204; return res.end(); }
  let city = '';
  try { city = decodeURIComponent(h['x-vercel-ip-city'] || ''); } catch (e) { city = ''; }
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({
    lat: Math.round(lat * 100) / 100,
    lon: Math.round(lon * 100) / 100,
    city,
    country: String(h['x-vercel-ip-country'] || '').slice(0, 2).toUpperCase(),
  }));
};
