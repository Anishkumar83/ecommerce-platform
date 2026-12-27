const CODES =
  'AD AE AF AG AI AL AM AO AR AT AU AW AZ BA BB BD BE BF BG BH BI BJ BM BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FO FR GA GB GD GE GG GH GI GL GM GN GP GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IM IN IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MO MQ MR MT MU MV MW MX MY MZ NA NC NE NG NI NL NO NP NR NZ OM PA PE PF PG PH PK PL PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TC TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VG VI VN VU WS XK YE ZA ZM ZW';
const names = new Intl.DisplayNames(['en'], { type: 'region' });

export const countryName = (code: string): string => (code.length === 2 ? (names.of(code) ?? code) : code);
export const COUNTRIES = CODES.split(' ').map((code) => ({ code, name: countryName(code) })).sort((a, b) => a.name.localeCompare(b.name));
/** The browser's region is a good first guess. */
export const homeCountry = (): string => {
  const region = new Intl.Locale(navigator.language || 'en-US').region;
  return region && CODES.split(' ').includes(region) ? region : 'US';
};
