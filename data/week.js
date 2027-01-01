/* The last 7 days of tornado warnings, kept in this browser so the archive opens straight away.
   Iowa State's feed can't be asked for tornado warnings alone, and a whole week of every warning is over 1 MB.
   So only the tornado ones are saved, and after the first time only what's new is fetched.
   Used by the front page (which gets it ready in the background) and by archive/. */
const tornadoWeek = (() => {
  const KEY = 'dsm-week', WEEK = 7 * 864e5, OVERLAP = 3 * 36e5;   // the overlap catches upgrades to recent warnings
  const URL_ = 'https://mesonet.agron.iastate.edu/geojson/sbw.geojson';
  const PROPS = ['wfo', 'eventid', 'issue', 'expire', 'polygon_begin', 'polygon_end', 'product_id', 'is_emergency', 'max_is_emergency', 'is_pds', 'max_is_pds', 'damagetag', 'tornadotag'];
  const iso = t => new Date(t).toISOString().slice(0, 19) + 'Z';
  const start = f => Date.parse(f.properties.issue);
  const id = f => [f.properties.wfo, f.properties.eventid, f.properties.issue].join('.');
  let mem = null;
  function saved(){
    if (!mem) try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.list) && Date.now() - s.at < WEEK && s.at <= Date.now()) mem = s; } catch(e){}
    return mem && {at: mem.at, list: mem.list.filter(f => start(f) >= Date.now() - WEEK)};
  }
  // Fetch what's new since last time (or the whole week), unless it was done within maxAge
  async function refresh(maxAge = 0){
    const old = saved(), now = Date.now();
    if (old && now - old.at < maxAge) return old.list;
    const from = old ? Math.max(old.at - OVERLAP, now - WEEK) : now - WEEK;
    const r = await iemFetch(`${URL_}?sts=${iso(from)}&ets=${iso(now)}`);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const got = ((await r.json()).features || []).filter(f => {
      const p = f.properties || {}, t = Date.parse(p.issue);
      return p.phenomena === 'TO' && p.significance === 'W' && f.geometry && /Polygon/.test(f.geometry.type) && t >= now - WEEK && t <= now;
    }).map(f => ({geometry: f.geometry, properties: Object.fromEntries(PROPS.map(k => [k, f.properties[k]]))}));
    const fresh = new Set(got.map(id));
    mem = {at: now, list: [...(old ? old.list : []).filter(f => !fresh.has(id(f))), ...got]};
    try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch(e){}
    return mem.list;
  }
  return {saved, refresh};
})();
