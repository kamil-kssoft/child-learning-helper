import { flagItems, getItemLabel } from './content';

describe('flag content', () => {
  it('preserves the original flags, labels and order', () => {
    expect(flagItems.slice(0, 39).map(({ value, labels }) =>
      [value, labels.pl, labels.en, labels.it].join('|')
    )).toEqual([
      '🇫🇷|Francja|France|Francia', '🇪🇸|Hiszpania|Spain|Spagna',
      '🇺🇸|Stany Zjednoczone|United States|Stati Uniti', '🇨🇳|Chiny|China|Cina',
      '🇮🇹|Włochy|Italy|Italia', '🇹🇷|Turcja|Turkey|Turchia',
      '🇲🇽|Meksyk|Mexico|Messico', '🇩🇪|Niemcy|Germany|Germania',
      '🇹🇭|Tajlandia|Thailand|Tailandia', '🇬🇧|Wielka Brytania|United Kingdom|Regno Unito',
      '🇯🇵|Japonia|Japan|Giappone', '🇦🇹|Austria|Austria|Austria',
      '🇬🇷|Grecja|Greece|Grecia', '🇵🇹|Portugalia|Portugal|Portogallo',
      '🇳🇱|Holandia|Netherlands|Paesi Bassi', '🇵🇱|Polska|Poland|Polonia',
      '🇭🇷|Chorwacja|Croatia|Croazia', '🇨🇭|Szwajcaria|Switzerland|Svizzera',
      '🇪🇬|Egipt|Egypt|Egitto', '🇨🇿|Czechy|Czech Republic|Repubblica Ceca',
      '🇭🇺|Węgry|Hungary|Ungheria', '🇲🇦|Maroko|Morocco|Marocco',
      '🇧🇪|Belgia|Belgium|Belgio', '🇩🇰|Dania|Denmark|Danimarca',
      '🇸🇪|Szwecja|Sweden|Svezia', '🇳🇴|Norwegia|Norway|Norvegia',
      '🇮🇸|Islandia|Iceland|Islanda', '🇮🇪|Irlandia|Ireland|Irlanda',
      '🇫🇮|Finlandia|Finland|Finlandia', '🇸🇰|Słowacja|Slovakia|Slovacchia',
      '🇷🇴|Rumunia|Romania|Romania', '🇧🇬|Bułgaria|Bulgaria|Bulgaria',
      '🇪🇪|Estonia|Estonia|Estonia', '🇱🇻|Łotwa|Latvia|Lettonia',
      '🇱🇹|Litwa|Lithuania|Lituania', '🇺🇦|Ukraina|Ukraine|Ucraina',
      '🇦🇱|Albania|Albania|Albania', '🇪🇺|Europa|Europe|Europa',
      '🇲🇹|Malta|Malta|Malta',
    ]);
  });

  it('appends the 20 most populous missing countries in population order', () => {
    expect(flagItems).toHaveLength(59);
    expect(flagItems.slice(39).map((item) => item.value)).toEqual([
      '🇮🇳', '🇮🇩', '🇵🇰', '🇳🇬', '🇧🇷', '🇧🇩', '🇷🇺', '🇪🇹', '🇵🇭', '🇨🇩',
      '🇻🇳', '🇮🇷', '🇹🇿', '🇿🇦', '🇰🇪', '🇲🇲', '🇨🇴', '🇰🇷', '🇸🇩', '🇺🇬',
    ]);
    expect(new Set(flagItems.map((item) => item.value)).size).toBe(flagItems.length);
    flagItems.forEach((item) => {
      expect(item.value).toMatch(/^\p{Regional_Indicator}{2}$/u);
      ['pl', 'en', 'it'].forEach((locale) => {
        expect(typeof item.labels[locale]).toBe('string');
        expect(item.labels[locale].trim()).not.toBe('');
        expect(getItemLabel(item, locale)).toBe(item.labels[locale]);
      });
    });
  });
});
