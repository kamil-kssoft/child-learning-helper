#!/usr/bin/env node

// Builds simplified country silhouettes from Natural Earth 1:10m Admin 0.
// Source: https://www.naturalearthdata.com/ — public domain.

const fs = require('fs');
const path = require('path');
const https = require('https');

const SOURCE_URL = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries.geojson';
const OUTPUT_DIR = path.join(__dirname, '../public/img/country-outlines');
const VIEW = 100;
const PAD = 6;

const COUNTRY_IDS = [
  'FR', 'ES', 'US', 'CN', 'IT', 'TR', 'MX', 'DE', 'TH', 'GB', 'JP', 'AT', 'GR', 'PT', 'NL', 'PL',
  'HR', 'CH', 'EG', 'CZ', 'HU', 'MA', 'BE', 'DK', 'SE', 'NO', 'IS', 'IE', 'FI', 'SK', 'RO', 'BG',
  'EE', 'LV', 'LT', 'UA', 'AL', 'MT', 'IN', 'ID', 'PK', 'NG', 'BR', 'BD', 'RU', 'ET', 'PH', 'CD',
  'VN', 'IR', 'TZ', 'ZA', 'KE', 'MM', 'CO', 'KR', 'SD', 'UG',
];

const ADM0_BY_ISO = {
  FR: 'FRA', ES: 'ESP', US: 'USA', CN: 'CHN', IT: 'ITA', TR: 'TUR', MX: 'MEX', DE: 'DEU',
  TH: 'THA', GB: 'GBR', JP: 'JPN', AT: 'AUT', GR: 'GRC', PT: 'PRT', NL: 'NLD', PL: 'POL',
  HR: 'HRV', CH: 'CHE', EG: 'EGY', CZ: 'CZE', HU: 'HUN', MA: 'MAR', BE: 'BEL', DK: 'DNK',
  SE: 'SWE', NO: 'NOR', IS: 'ISL', IE: 'IRL', FI: 'FIN', SK: 'SVK', RO: 'ROU', BG: 'BGR',
  EE: 'EST', LV: 'LVA', LT: 'LTU', UA: 'UKR', AL: 'ALB', MT: 'MLT', IN: 'IND', ID: 'IDN',
  PK: 'PAK', NG: 'NGA', BR: 'BRA', BD: 'BGD', RU: 'RUS', ET: 'ETH', PH: 'PHL', CD: 'COD',
  VN: 'VNM', IR: 'IRN', TZ: 'TZA', ZA: 'ZAF', KE: 'KEN', MM: 'MMR', CO: 'COL', KR: 'KOR',
  SD: 'SDN', UG: 'UGA',
};

function download(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (response) => {
      if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
        download(response.headers.location).then(resolve, reject);
        return;
      }
      if (response.statusCode !== 200) {
        reject(new Error(`Download failed: ${response.statusCode}`));
        return;
      }
      const chunks = [];
      response.on('data', (chunk) => chunks.push(chunk));
      response.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    }).on('error', reject);
  });
}

function polygonsOf(geometry) {
  if (geometry.type === 'Polygon') return [geometry.coordinates];
  if (geometry.type === 'MultiPolygon') return geometry.coordinates;
  return [];
}

function ringBBox(ring) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  ring.forEach(([x, y]) => {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  });
  return { minX, minY, maxX, maxY };
}

function centroid(ring) {
  const box = ringBBox(ring);
  return [(box.minX + box.maxX) / 2, (box.minY + box.maxY) / 2];
}

function keepPolygon(iso, ring) {
  const [lon, lat] = centroid(ring);
  if (iso === 'FR') return lon >= -6 && lon <= 10 && lat >= 41 && lat <= 52;
  if (iso === 'NL') return lon >= 3 && lon <= 8 && lat >= 50.5 && lat <= 54;
  if (iso === 'NO') return lon >= 4 && lon <= 32 && lat >= 57 && lat <= 72;
  if (iso === 'ES') return lat >= 35;
  if (iso === 'PT') return lon >= -10 && lat >= 36;
  return true;
}

function wrapLongitude(iso, lon) {
  if (iso === 'US' && lon > 0) return lon - 360;
  if (iso === 'RU' && lon < 0) return lon + 360;
  return lon;
}

function simplifyRing(ring, tolerance) {
  if (ring.length <= 8) return ring;
  const simplified = [ring[0]];
  for (let i = 1; i < ring.length - 1; i += 1) {
    const [x, y] = ring[i];
    const [px, py] = simplified[simplified.length - 1];
    if (Math.hypot(x - px, y - py) >= tolerance) simplified.push(ring[i]);
  }
  simplified.push(ring[ring.length - 1]);
  return simplified.length >= 4 ? simplified : ring;
}

function ringArea(ring) {
  const box = ringBBox(ring);
  return Math.max(box.maxX - box.minX, 0) * Math.max(box.maxY - box.minY, 0);
}

function projectPolygons(iso, polygons) {
  const filtered = polygons
    .map((polygon) => polygon[0])
    .filter((ring) => keepPolygon(iso, ring))
    .map((ring) => ring.map(([lon, lat]) => [wrapLongitude(iso, lon), lat]));
  const largest = Math.max(...filtered.map(ringArea), 0);
  // Tiny islets stretch the frame and shrink the mainland children need to recognise.
  // Hawaii is small next to the mainland, but it is part of the agreed US silhouette.
  const kept = filtered.filter((ring) => {
    if (iso === 'US') {
      const box = ringBBox(ring);
      const lon = (box.minX + box.maxX) / 2;
      const lat = (box.minY + box.maxY) / 2;
      if (lon >= -161 && lon <= -154 && lat >= 18 && lat <= 23) return true;
    }
    return ringArea(ring) >= largest * 0.004 || filtered.length <= 3;
  });

  const lats = kept.flatMap((ring) => ring.map(([, lat]) => lat));
  const midLat = (Math.min(...lats) + Math.max(...lats)) / 2;
  const lonScale = Math.cos((midLat * Math.PI) / 180);

  return kept.map((ring) => ring.map(([lon, lat]) => [lon * lonScale, -lat]));
}

function toSvg(iso, polygons) {
  const projected = projectPolygons(iso, polygons);
  const xs = projected.flatMap((ring) => ring.map(([x]) => x));
  const ys = projected.flatMap((ring) => ring.map(([, y]) => y));
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const width = Math.max(maxX - minX, 0.0001);
  const height = Math.max(maxY - minY, 0.0001);
  const scale = (VIEW - PAD * 2) / Math.max(width, height);
  const offsetX = (VIEW - width * scale) / 2;
  const offsetY = (VIEW - height * scale) / 2;
  const tolerance = Math.max(width, height) / 90;

  const paths = projected.map((ring) => {
    const points = simplifyRing(ring, tolerance).map(([x, y]) => {
      const sx = offsetX + (x - minX) * scale;
      const sy = offsetY + (y - minY) * scale;
      return `${sx.toFixed(2)} ${sy.toFixed(2)}`;
    });
    return `M ${points.join(' L ')} Z`;
  });

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW} ${VIEW}" role="img">`,
    `<path fill="#2f6fed" d="${paths.join(' ')}"/>`,
    '</svg>',
    '',
  ].join('');
}

async function main() {
  const cachePath = process.argv[2];
  const raw = cachePath && fs.existsSync(cachePath)
    ? fs.readFileSync(cachePath, 'utf8')
    : await download(SOURCE_URL);
  const data = JSON.parse(raw);
  const byAdm0 = new Map(data.features.map((feature) => [feature.properties.ADM0_A3, feature]));

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  COUNTRY_IDS.forEach((iso) => {
    const feature = byAdm0.get(ADM0_BY_ISO[iso]);
    if (!feature) throw new Error(`Missing Natural Earth feature for ${iso}`);
    const svg = toSvg(iso, polygonsOf(feature.geometry));
    fs.writeFileSync(path.join(OUTPUT_DIR, `${iso.toLowerCase()}.svg`), svg);
  });
  fs.writeFileSync(
    path.join(OUTPUT_DIR, 'SOURCE.txt'),
    'Made with Natural Earth. Free vector and raster map data @ naturalearthdata.com.\n'
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
