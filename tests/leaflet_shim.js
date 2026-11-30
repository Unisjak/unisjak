(function () {
  const reg = { maps: [], markers: [], circles: [], overlays: [], tiles: [] }; window.__L = reg;
  const ll = (a, b) => Array.isArray(a) ? { lat: a[0], lng: a[1] } : (a && a.lat != null ? { lat: a.lat, lng: a.lng } : { lat: a, lng: b });
  class Layer { addTo(g) { if (g.__add) g.__add(this); this.__p = g; return this; } bindTooltip(t) { this.tip = t; return this; } bindPopup() { return this; } openPopup() { return this; } on(e, f) { (this.h = this.h || {})[e] = f; return this; } fire(e, d) { if (this.h && this.h[e]) this.h[e](d || {}); } }
  class Marker extends Layer { constructor(p, o) { super(); this.ll = ll(p); this.o = o || {}; reg.markers.push(this); } setLatLng(p) { this.ll = ll(p); return this; } }
  class Circ extends Layer { constructor(p, o, k) { super(); this.ll = ll(p); this.o = o || {}; this.kind = k; reg.circles.push(this); } }
  class Group extends Layer { constructor() { super(); this.items = []; } __add(l) { this.items.push(l); } clearLayers() { this.items.forEach(i => { i.dead = true; }); this.items = []; return this; } addTo(m) { m.__add && m.__add(this); return this; } }
  class MapC {
    constructor(el, o) { this.el = typeof el === 'string' ? document.getElementById(el) : el; this.options = o || {}; this.h = {}; this.items = []; this.zoom = 0; reg.maps.push(this); }
    __add(l) { this.items.push(l); if (l.url) reg.overlays.push(l); }
    on(e, f) { this.h[e] = f; return this; } fire(e, d) { if (this.h[e]) this.h[e](d); }
    fitBounds() { return this; } setMaxBounds() { return this; } setView(c, z) { this.view = { c: ll(c), z }; this.zoom = z; return this; } flyTo() { return this; }
    getZoom() { return this.zoom; } invalidateSize() { return this; } remove() { this.removed = true; return this; }
  }
  window.L = {
    CRS: { Simple: { simple: true } }, map: (e, o) => new MapC(e, o), marker: (p, o) => new Marker(p, o), divIcon: o => o,
    layerGroup: () => new Group(), imageOverlay: (u, b) => { const l = new Layer(); l.url = u; l.bounds = b; return l; },
    circle: (p, o) => new Circ(p, o, 'circle'), circleMarker: (p, o) => new Circ(p, o, 'marker'),
    GridLayer: { extend(proto) { return class extends Layer { constructor(o) { super(); this.o = o; reg.grids = reg.grids || []; reg.grids.push(this); } createTile(c, d) { return proto.createTile.call(this, c, d); } }; } },
    tileLayer: (u) => { const l = new Layer(); l.tile = u; reg.tiles.push(l); return l; },
    latLngBounds: b => ({ pad() { return this; } }), latLng: ll
  };
  const geo = { watchPosition(ok, err) { window.__geoOk = ok; window.__geoErr = err; window.__watching = true; return 7; }, clearWatch() { window.__watching = false; },
    getCurrentPosition(ok) { ok({ coords: { latitude: 56.46, longitude: 10.03, accuracy: 6 } }); } };
  Object.defineProperty(navigator, 'geolocation', { value: geo, configurable: true });
  window.__fetches = []; const of = window.fetch; window.fetch = function () { window.__fetches.push(String(arguments[0])); return of.apply(this, arguments); };
})();
