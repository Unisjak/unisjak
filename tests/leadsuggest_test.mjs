import assert from 'node:assert';
const { buildQuery, mapHit } = await import('../netlify/functions/crm-leadsuggest.mjs');
const q = buildQuery('432200', 'trekant', 0); assert.equal(q.query.bool.must.length, 3);
assert.equal(buildQuery('432200', 'hele', 0).query.bool.must.length, 2);
const ok = { _source: { Vrvirksomhed: { cvrNummer: 1234567, reklamebeskyttet: false, elektroniskPost: [{ kontaktoplysning: 'A@B.dk' }], virksomhedMetadata: { nyesteNavn: { navn: 'Rør ApS' }, nyesteBeliggenhedsadresse: { postdistrikt: 'Kolding' }, nyesteAarsbeskaeftigelse: { antalAnsatte: 6 } } } } };
assert.deepEqual(mapHit(ok), { cvr: '01234567', name: 'Rør ApS', city: 'Kolding', employees: 6, email: 'a@b.dk', phone: '' });
ok._source.Vrvirksomhed.reklamebeskyttet = true; assert.equal(mapHit(ok), null);
assert.equal(mapHit({ _source: { Vrvirksomhed: { cvrNummer: 1, elektroniskPost: [] } } }), null);
console.log('SUGGEST OK');
