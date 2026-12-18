// ISO 3166-1 alpha-2 admin catalogue, not a list of supported markets.
export const LEGAL_COUNTRIES = Object.freeze("AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(" "));
const countries = new Set(LEGAL_COUNTRIES);
export const LEGAL_LOCALES = Object.freeze(["fi", "en", "ru"]);
const locales = new Set(LEGAL_LOCALES);

export function legalDocumentScope(country, locale) {
  if (typeof country !== "string" || !countries.has(country)
    || typeof locale !== "string" || !locales.has(locale)) return null;
  return Object.freeze({country, locale});
}

// Input must come from the trusted, server-owned approved-package repository.
export function resolveRegistrationPackage(packages, country, locale, requiredKeys) {
  const scope = legalDocumentScope(country, locale);
  if (!scope || !Array.isArray(requiredKeys) || !requiredKeys.includes("terms")
    || !requiredKeys.includes("privacy")) return null;
  const matching = (Array.isArray(packages) ? packages : []).filter(p => p.status === "approved" && p.country === country && p.locale === locale);
  if (matching.length !== 1) return null;
  const {revision, documents} = matching[0];
  if (typeof revision !== "string" || !revision.trim() || !documents
    || !requiredKeys.every(k => Object.hasOwn(documents, k)
      && typeof documents[k] === "string" && documents[k].trim())) return null;
  return Object.freeze({...scope, revision, documents:Object.freeze(Object.fromEntries(requiredKeys.map(k => [k, documents[k]])))});
}

export function registrationAcceptance(packages, input, requiredKeys) {
  if (!isRegistrationMarketReady(packages, input?.country, requiredKeys)) return null;
  const resolved = resolveRegistrationPackage(packages, input?.country, input?.locale, requiredKeys);
  if (!resolved || input.revision !== resolved.revision
    || input.termsAccepted !== true || input.privacyAcknowledged !== true) return null;
  const {country, locale, revision} = resolved;
  return Object.freeze({country, locale, revision});
}

export function isRegistrationMarketReady(packages, country, requiredKeys) {
  return LEGAL_LOCALES.every(locale => resolveRegistrationPackage(packages, country, locale, requiredKeys) !== null);
}

export function registrationMarkets(packages, locale, requiredKeys) {
  if (!locales.has(locale)) return [];
  return LEGAL_COUNTRIES.filter(country => isRegistrationMarketReady(packages, country, requiredKeys));
}
