/* Iowa State's weather site (IEM) has had server trouble since 21 December 2026 and sends people to
   iem.weather.im, its own backup address. A redirect like that can stop a web page reading the data,
   so this asks the backup directly and falls back to the usual address if that fails. */
async function iemFetch(url, options){
  const main = 'https://mesonet.agron.iastate.edu/', backup = 'https://iem.weather.im/';
  try {
    const r = await fetch(url.replace(main, backup), options);
    if (r.ok) return r;
  } catch(e){}
  return fetch(url, options);
}
