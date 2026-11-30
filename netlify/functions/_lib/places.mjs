// Datakilde: Google Places (New) tekstsøgning. Kræver GOOGLE_PLACES_API_KEY i Netlify.
// Adapter-form: enhver kilde har search(env, query) -> [{ source, placeId, name, address, phone, website }]
export async function searchPlaces(env, query, max = 20) {
  if (!env.GOOGLE_PLACES_API_KEY) { const e = new Error('no_key'); e.code = 'no_key'; throw e; }
  const r = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': env.GOOGLE_PLACES_API_KEY, 'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.websiteUri,places.businessStatus' },
    body: JSON.stringify({ textQuery: String(query).slice(0, 120), languageCode: 'da', regionCode: 'DK', pageSize: Math.min(20, max) }),
    signal: AbortSignal.timeout(10000)
  });
  if (!r.ok) { const e = new Error('places ' + r.status); e.code = 'upstream'; throw e; }
  const d = await r.json();
  return (d.places || []).filter(p => !p.businessStatus || p.businessStatus === 'OPERATIONAL').map(p => ({
    source: 'places', placeId: p.id, name: (p.displayName && p.displayName.text || '').slice(0, 160), address: (p.formattedAddress || '').slice(0, 200),
    phone: (p.nationalPhoneNumber || '').slice(0, 40), website: (p.websiteUri || '').slice(0, 300)
  })).filter(p => p.placeId && p.name);
}
// Plads til flere kilder (fx Erhvervsstyrelsens CVR-ElasticSearch, når adgangen er godkendt):
export const SOURCES = { places: searchPlaces };
