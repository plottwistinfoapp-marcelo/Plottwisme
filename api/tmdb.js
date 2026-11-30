// Plottwistme: intermediario para TMDB (pósters y cartelera). La clave queda guardada en Vercel (variable TMDB_KEY), no en la app.
// Uso: /api/tmdb?path=now_playing&region=AR&lang=es-AR | path=search&q=parasite | path=videos&id=496243
const KEY = (process.env.TMDB_KEY || '').trim();
const pick = (m) => ({
  id: m.id, title: m.title, release_date: m.release_date || '', poster_path: m.poster_path || '',
  vote_average: m.vote_average || 0, overview: (m.overview || '').slice(0, 600),
});
async function call(url) {
  const bearer = KEY.startsWith('eyJ');
  const full = bearer ? url : url + (url.includes('?') ? '&' : '?') + 'api_key=' + encodeURIComponent(KEY);
  const r = await fetch(full, { headers: bearer ? { Authorization: 'Bearer ' + KEY, accept: 'application/json' } : { accept: 'application/json' } });
  if (!r.ok) throw new Error('tmdb ' + r.status);
  return r.json();
}
module.exports = async (req, res) => {
  const send = (code, obj, cache) => {
    res.statusCode = code;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', cache || 'no-store');
    res.end(JSON.stringify(obj));
  };
  if (!KEY) return send(503, { error: 'missing TMDB_KEY' });
  const q = req.query || {};
  const lang = /^[a-z]{2}(-[A-Z]{2})?$/.test(q.lang || '') ? q.lang : 'es-AR';
  const base = 'https://api.themoviedb.org/3';
  try {
    if (q.path === 'now_playing') {
      const region = /^[A-Z]{2}$/.test(q.region || '') ? '&region=' + q.region : '';
      const d = await call(`${base}/movie/now_playing?language=${lang}&page=1${region}`);
      return send(200, { results: (d.results || []).map(pick) }, 'public, s-maxage=21600, stale-while-revalidate=86400');
    }
    if (q.path === 'search') {
      const text = String(q.q || '').trim().slice(0, 80);
      if (!text) return send(400, { error: 'q' });
      const d = await call(`${base}/search/movie?language=${lang}&include_adult=false&page=1&query=${encodeURIComponent(text)}`);
      return send(200, { results: (d.results || []).slice(0, 12).map(pick) }, 'public, s-maxage=86400');
    }
    if (q.path === 'videos' && /^\d+$/.test(q.id || '')) {
      const find = (d) => (d.results || []).find((v) => v.site === 'YouTube' && v.type === 'Trailer') || (d.results || []).find((v) => v.site === 'YouTube');
      let v = find(await call(`${base}/movie/${q.id}/videos?language=${lang}`));
      if (!v) v = find(await call(`${base}/movie/${q.id}/videos?language=en-US`));
      return send(200, { youtube: v ? v.key : '' }, 'public, s-maxage=86400');
    }
    return send(400, { error: 'path' });
  } catch (e) {
    return send(502, { error: 'tmdb' });
  }
};
