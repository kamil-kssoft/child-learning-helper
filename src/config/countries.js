import { shuffleArray } from '../utils/arrayUtils';

export const CAPITALS_PROGRESS = 'capitals';
export const OUTLINES_PROGRESS = 'country-outlines';

export const countryItems = [
  { id: 'FR', flag: '🇫🇷', labels: { pl: 'Francja', en: 'France', it: 'Francia' }, capital: { pl: 'Paryż', en: 'Paris', it: 'Parigi' }, outline: 'country-outlines/fr.svg' },
  { id: 'ES', flag: '🇪🇸', labels: { pl: 'Hiszpania', en: 'Spain', it: 'Spagna' }, capital: { pl: 'Madryt', en: 'Madrid', it: 'Madrid' }, outline: 'country-outlines/es.svg' },
  { id: 'US', flag: '🇺🇸', labels: { pl: 'Stany Zjednoczone', en: 'United States', it: 'Stati Uniti' }, capital: { pl: 'Waszyngton', en: 'Washington', it: 'Washington' }, outline: 'country-outlines/us.svg' },
  { id: 'CN', flag: '🇨🇳', labels: { pl: 'Chiny', en: 'China', it: 'Cina' }, capital: { pl: 'Pekin', en: 'Beijing', it: 'Pechino' }, outline: 'country-outlines/cn.svg' },
  { id: 'IT', flag: '🇮🇹', labels: { pl: 'Włochy', en: 'Italy', it: 'Italia' }, capital: { pl: 'Rzym', en: 'Rome', it: 'Roma' }, outline: 'country-outlines/it.svg' },
  { id: 'TR', flag: '🇹🇷', labels: { pl: 'Turcja', en: 'Turkey', it: 'Turchia' }, capital: { pl: 'Ankara', en: 'Ankara', it: 'Ankara' }, outline: 'country-outlines/tr.svg' },
  { id: 'MX', flag: '🇲🇽', labels: { pl: 'Meksyk', en: 'Mexico', it: 'Messico' }, capital: { pl: 'Meksyk', en: 'Mexico City', it: 'Città del Messico' }, outline: 'country-outlines/mx.svg' },
  { id: 'DE', flag: '🇩🇪', labels: { pl: 'Niemcy', en: 'Germany', it: 'Germania' }, capital: { pl: 'Berlin', en: 'Berlin', it: 'Berlino' }, outline: 'country-outlines/de.svg' },
  { id: 'TH', flag: '🇹🇭', labels: { pl: 'Tajlandia', en: 'Thailand', it: 'Tailandia' }, capital: { pl: 'Bangkok', en: 'Bangkok', it: 'Bangkok' }, outline: 'country-outlines/th.svg' },
  { id: 'GB', flag: '🇬🇧', labels: { pl: 'Wielka Brytania', en: 'United Kingdom', it: 'Regno Unito' }, capital: { pl: 'Londyn', en: 'London', it: 'Londra' }, outline: 'country-outlines/gb.svg' },
  { id: 'JP', flag: '🇯🇵', labels: { pl: 'Japonia', en: 'Japan', it: 'Giappone' }, capital: { pl: 'Tokio', en: 'Tokyo', it: 'Tokyo' }, outline: 'country-outlines/jp.svg' },
  { id: 'AT', flag: '🇦🇹', labels: { pl: 'Austria', en: 'Austria', it: 'Austria' }, capital: { pl: 'Wiedeń', en: 'Vienna', it: 'Vienna' }, outline: 'country-outlines/at.svg' },
  { id: 'GR', flag: '🇬🇷', labels: { pl: 'Grecja', en: 'Greece', it: 'Grecia' }, capital: { pl: 'Ateny', en: 'Athens', it: 'Atene' }, outline: 'country-outlines/gr.svg' },
  { id: 'PT', flag: '🇵🇹', labels: { pl: 'Portugalia', en: 'Portugal', it: 'Portogallo' }, capital: { pl: 'Lizbona', en: 'Lisbon', it: 'Lisbona' }, outline: 'country-outlines/pt.svg' },
  { id: 'NL', flag: '🇳🇱', labels: { pl: 'Holandia', en: 'Netherlands', it: 'Paesi Bassi' }, capital: { pl: 'Amsterdam', en: 'Amsterdam', it: 'Amsterdam' }, outline: 'country-outlines/nl.svg' },
  { id: 'PL', flag: '🇵🇱', labels: { pl: 'Polska', en: 'Poland', it: 'Polonia' }, capital: { pl: 'Warszawa', en: 'Warsaw', it: 'Varsavia' }, outline: 'country-outlines/pl.svg' },
  { id: 'HR', flag: '🇭🇷', labels: { pl: 'Chorwacja', en: 'Croatia', it: 'Croazia' }, capital: { pl: 'Zagrzeb', en: 'Zagreb', it: 'Zagabria' }, outline: 'country-outlines/hr.svg' },
  { id: 'CH', flag: '🇨🇭', labels: { pl: 'Szwajcaria', en: 'Switzerland', it: 'Svizzera' }, capital: { pl: 'Berno', en: 'Bern', it: 'Berna' }, outline: 'country-outlines/ch.svg' },
  { id: 'EG', flag: '🇪🇬', labels: { pl: 'Egipt', en: 'Egypt', it: 'Egitto' }, capital: { pl: 'Kair', en: 'Cairo', it: 'Il Cairo' }, outline: 'country-outlines/eg.svg' },
  { id: 'CZ', flag: '🇨🇿', labels: { pl: 'Czechy', en: 'Czech Republic', it: 'Repubblica Ceca' }, capital: { pl: 'Praga', en: 'Prague', it: 'Praga' }, outline: 'country-outlines/cz.svg' },
  { id: 'HU', flag: '🇭🇺', labels: { pl: 'Węgry', en: 'Hungary', it: 'Ungheria' }, capital: { pl: 'Budapeszt', en: 'Budapest', it: 'Budapest' }, outline: 'country-outlines/hu.svg' },
  { id: 'MA', flag: '🇲🇦', labels: { pl: 'Maroko', en: 'Morocco', it: 'Marocco' }, capital: { pl: 'Rabat', en: 'Rabat', it: 'Rabat' }, outline: 'country-outlines/ma.svg' },
  { id: 'BE', flag: '🇧🇪', labels: { pl: 'Belgia', en: 'Belgium', it: 'Belgio' }, capital: { pl: 'Bruksela', en: 'Brussels', it: 'Bruxelles' }, outline: 'country-outlines/be.svg' },
  { id: 'DK', flag: '🇩🇰', labels: { pl: 'Dania', en: 'Denmark', it: 'Danimarca' }, capital: { pl: 'Kopenhaga', en: 'Copenhagen', it: 'Copenaghen' }, outline: 'country-outlines/dk.svg' },
  { id: 'SE', flag: '🇸🇪', labels: { pl: 'Szwecja', en: 'Sweden', it: 'Svezia' }, capital: { pl: 'Sztokholm', en: 'Stockholm', it: 'Stoccolma' }, outline: 'country-outlines/se.svg' },
  { id: 'NO', flag: '🇳🇴', labels: { pl: 'Norwegia', en: 'Norway', it: 'Norvegia' }, capital: { pl: 'Oslo', en: 'Oslo', it: 'Oslo' }, outline: 'country-outlines/no.svg' },
  { id: 'IS', flag: '🇮🇸', labels: { pl: 'Islandia', en: 'Iceland', it: 'Islanda' }, capital: { pl: 'Reykjavík', en: 'Reykjavik', it: 'Reykjavík' }, outline: 'country-outlines/is.svg' },
  { id: 'IE', flag: '🇮🇪', labels: { pl: 'Irlandia', en: 'Ireland', it: 'Irlanda' }, capital: { pl: 'Dublin', en: 'Dublin', it: 'Dublino' }, outline: 'country-outlines/ie.svg' },
  { id: 'FI', flag: '🇫🇮', labels: { pl: 'Finlandia', en: 'Finland', it: 'Finlandia' }, capital: { pl: 'Helsinki', en: 'Helsinki', it: 'Helsinki' }, outline: 'country-outlines/fi.svg' },
  { id: 'SK', flag: '🇸🇰', labels: { pl: 'Słowacja', en: 'Slovakia', it: 'Slovacchia' }, capital: { pl: 'Bratysława', en: 'Bratislava', it: 'Bratislava' }, outline: 'country-outlines/sk.svg' },
  { id: 'RO', flag: '🇷🇴', labels: { pl: 'Rumunia', en: 'Romania', it: 'Romania' }, capital: { pl: 'Bukareszt', en: 'Bucharest', it: 'Bucarest' }, outline: 'country-outlines/ro.svg' },
  { id: 'BG', flag: '🇧🇬', labels: { pl: 'Bułgaria', en: 'Bulgaria', it: 'Bulgaria' }, capital: { pl: 'Sofia', en: 'Sofia', it: 'Sofia' }, outline: 'country-outlines/bg.svg' },
  { id: 'EE', flag: '🇪🇪', labels: { pl: 'Estonia', en: 'Estonia', it: 'Estonia' }, capital: { pl: 'Tallinn', en: 'Tallinn', it: 'Tallinn' }, outline: 'country-outlines/ee.svg' },
  { id: 'LV', flag: '🇱🇻', labels: { pl: 'Łotwa', en: 'Latvia', it: 'Lettonia' }, capital: { pl: 'Ryga', en: 'Riga', it: 'Riga' }, outline: 'country-outlines/lv.svg' },
  { id: 'LT', flag: '🇱🇹', labels: { pl: 'Litwa', en: 'Lithuania', it: 'Lituania' }, capital: { pl: 'Wilno', en: 'Vilnius', it: 'Vilnius' }, outline: 'country-outlines/lt.svg' },
  { id: 'UA', flag: '🇺🇦', labels: { pl: 'Ukraina', en: 'Ukraine', it: 'Ucraina' }, capital: { pl: 'Kijów', en: 'Kyiv', it: 'Kiev' }, outline: 'country-outlines/ua.svg' },
  { id: 'AL', flag: '🇦🇱', labels: { pl: 'Albania', en: 'Albania', it: 'Albania' }, capital: { pl: 'Tirana', en: 'Tirana', it: 'Tirana' }, outline: 'country-outlines/al.svg' },
  { id: 'MT', flag: '🇲🇹', labels: { pl: 'Malta', en: 'Malta', it: 'Malta' }, capital: { pl: 'Valletta', en: 'Valletta', it: 'La Valletta' }, outline: 'country-outlines/mt.svg' },
  { id: 'IN', flag: '🇮🇳', labels: { pl: 'Indie', en: 'India', it: 'India' }, capital: { pl: 'Nowe Delhi', en: 'New Delhi', it: 'Nuova Delhi' }, outline: 'country-outlines/in.svg' },
  { id: 'ID', flag: '🇮🇩', labels: { pl: 'Indonezja', en: 'Indonesia', it: 'Indonesia' }, capital: { pl: 'Dżakarta', en: 'Jakarta', it: 'Giacarta' }, outline: 'country-outlines/id.svg' },
  { id: 'PK', flag: '🇵🇰', labels: { pl: 'Pakistan', en: 'Pakistan', it: 'Pakistan' }, capital: { pl: 'Islamabad', en: 'Islamabad', it: 'Islamabad' }, outline: 'country-outlines/pk.svg' },
  { id: 'NG', flag: '🇳🇬', labels: { pl: 'Nigeria', en: 'Nigeria', it: 'Nigeria' }, capital: { pl: 'Abudża', en: 'Abuja', it: 'Abuja' }, outline: 'country-outlines/ng.svg' },
  { id: 'BR', flag: '🇧🇷', labels: { pl: 'Brazylia', en: 'Brazil', it: 'Brasile' }, capital: { pl: 'Brasília', en: 'Brasilia', it: 'Brasilia' }, outline: 'country-outlines/br.svg' },
  { id: 'BD', flag: '🇧🇩', labels: { pl: 'Bangladesz', en: 'Bangladesh', it: 'Bangladesh' }, capital: { pl: 'Dhaka', en: 'Dhaka', it: 'Dacca' }, outline: 'country-outlines/bd.svg' },
  { id: 'RU', flag: '🇷🇺', labels: { pl: 'Rosja', en: 'Russia', it: 'Russia' }, capital: { pl: 'Moskwa', en: 'Moscow', it: 'Mosca' }, outline: 'country-outlines/ru.svg' },
  { id: 'ET', flag: '🇪🇹', labels: { pl: 'Etiopia', en: 'Ethiopia', it: 'Etiopia' }, capital: { pl: 'Addis Abeba', en: 'Addis Ababa', it: 'Addis Abeba' }, outline: 'country-outlines/et.svg' },
  { id: 'PH', flag: '🇵🇭', labels: { pl: 'Filipiny', en: 'Philippines', it: 'Filippine' }, capital: { pl: 'Manila', en: 'Manila', it: 'Manila' }, outline: 'country-outlines/ph.svg' },
  { id: 'CD', flag: '🇨🇩', labels: { pl: 'Demokratyczna Republika Konga', en: 'Democratic Republic of the Congo', it: 'Repubblica Democratica del Congo' }, capital: { pl: 'Kinszasa', en: 'Kinshasa', it: 'Kinshasa' }, outline: 'country-outlines/cd.svg' },
  { id: 'VN', flag: '🇻🇳', labels: { pl: 'Wietnam', en: 'Vietnam', it: 'Vietnam' }, capital: { pl: 'Hanoi', en: 'Hanoi', it: 'Hanoi' }, outline: 'country-outlines/vn.svg' },
  { id: 'IR', flag: '🇮🇷', labels: { pl: 'Iran', en: 'Iran', it: 'Iran' }, capital: { pl: 'Teheran', en: 'Tehran', it: 'Teheran' }, outline: 'country-outlines/ir.svg' },
  { id: 'TZ', flag: '🇹🇿', labels: { pl: 'Tanzania', en: 'Tanzania', it: 'Tanzania' }, capital: { pl: 'Dodoma', en: 'Dodoma', it: 'Dodoma' }, outline: 'country-outlines/tz.svg' },
  { id: 'ZA', flag: '🇿🇦', labels: { pl: 'Republika Południowej Afryki', en: 'South Africa', it: 'Sudafrica' }, capital: { pl: 'Pretoria', en: 'Pretoria', it: 'Pretoria' }, outline: 'country-outlines/za.svg' },
  { id: 'KE', flag: '🇰🇪', labels: { pl: 'Kenia', en: 'Kenya', it: 'Kenya' }, capital: { pl: 'Nairobi', en: 'Nairobi', it: 'Nairobi' }, outline: 'country-outlines/ke.svg' },
  { id: 'MM', flag: '🇲🇲', labels: { pl: 'Mjanma', en: 'Myanmar', it: 'Myanmar' }, capital: { pl: 'Naypyidaw', en: 'Naypyidaw', it: 'Naypyidaw' }, outline: 'country-outlines/mm.svg' },
  { id: 'CO', flag: '🇨🇴', labels: { pl: 'Kolumbia', en: 'Colombia', it: 'Colombia' }, capital: { pl: 'Bogota', en: 'Bogotá', it: 'Bogotá' }, outline: 'country-outlines/co.svg' },
  { id: 'KR', flag: '🇰🇷', labels: { pl: 'Korea Południowa', en: 'South Korea', it: 'Corea del Sud' }, capital: { pl: 'Seul', en: 'Seoul', it: 'Seul' }, outline: 'country-outlines/kr.svg' },
  { id: 'SD', flag: '🇸🇩', labels: { pl: 'Sudan', en: 'Sudan', it: 'Sudan' }, capital: { pl: 'Chartum', en: 'Khartoum', it: 'Khartoum' }, outline: 'country-outlines/sd.svg' },
  { id: 'UG', flag: '🇺🇬', labels: { pl: 'Uganda', en: 'Uganda', it: 'Uganda' }, capital: { pl: 'Kampala', en: 'Kampala', it: 'Kampala' }, outline: 'country-outlines/ug.svg' },
];

function localized(map, locale) {
  return map[locale] || map.pl || '';
}

export function getCountryLabel(country, locale = 'pl') {
  return country ? localized(country.labels, locale) : '';
}

export function getCapitalLabel(country, locale = 'pl') {
  return country ? localized(country.capital, locale) : '';
}

export function buildCountrySequence(randomize) {
  return randomize ? shuffleArray(countryItems) : [...countryItems];
}

export function getFirstUnfinishedCountry(sequence, completed) {
  const index = sequence.findIndex((item) => !completed.includes(item.id));
  return index === -1 ? 0 : index;
}

function choiceLabel(country, kind, locale) {
  return kind === 'capital' ? getCapitalLabel(country, locale) : getCountryLabel(country, locale);
}

export function buildQuizRound(target, choiceCount, kind, locale = 'pl') {
  const count = Math.max(2, Math.min(choiceCount, countryItems.length));
  const used = new Set([choiceLabel(target, kind, locale)]);
  const distractors = [];
  shuffleArray(countryItems.filter((item) => item.id !== target.id)).forEach((item) => {
    const label = choiceLabel(item, kind, locale);
    if (distractors.length >= count - 1 || used.has(label)) return;
    used.add(label);
    distractors.push(item);
  });
  const options = shuffleArray([target, ...distractors]);
  return { target, options, correctIndex: options.indexOf(target) };
}
