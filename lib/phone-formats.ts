/* Local phone display formats per country. The placeholder and the
   as-you-type formatting follow the selected country's convention;
   storage is always normalized to +<dial><digits> regardless.
   Countries without an entry fall back to simple digit grouping. */

type PhoneFormat = { pattern: string; example: string };

const formats: Record<string, PhoneFormat> = {
  US: { pattern: "(###) ###-####", example: "(555) 123-4567" },
  CA: { pattern: "(###) ###-####", example: "(555) 123-4567" },
  GB: { pattern: "#### ######", example: "7700 900123" },
  IN: { pattern: "##### #####", example: "98765 43210" },
  AU: { pattern: "### ### ###", example: "412 345 678" },
  NZ: { pattern: "## ### ####", example: "21 123 4567" },
  DE: { pattern: "#### #######", example: "1512 3456789" },
  FR: { pattern: "# ## ## ## ##", example: "6 12 34 56 78" },
  IT: { pattern: "### ### ####", example: "312 345 6789" },
  ES: { pattern: "### ## ## ##", example: "612 34 56 78" },
  PT: { pattern: "### ### ###", example: "912 345 678" },
  NL: { pattern: "# ########", example: "6 12345678" },
  BE: { pattern: "### ## ## ##", example: "470 12 34 56" },
  CH: { pattern: "## ### ## ##", example: "78 123 45 67" },
  AT: { pattern: "### ######", example: "664 123456" },
  IE: { pattern: "## ### ####", example: "85 123 4567" },
  SE: { pattern: "##-### ## ##", example: "70-123 45 67" },
  NO: { pattern: "### ## ###", example: "406 12 345" },
  DK: { pattern: "## ## ## ##", example: "32 12 34 56" },
  FI: { pattern: "## ### ## ##", example: "41 234 56 78" },
  PL: { pattern: "### ### ###", example: "512 345 678" },
  UA: { pattern: "## ### ####", example: "50 123 4567" },
  RU: { pattern: "### ###-##-##", example: "912 345-67-89" },
  TR: { pattern: "### ### ## ##", example: "532 123 45 67" },
  GR: { pattern: "### ### ####", example: "691 234 5678" },
  BR: { pattern: "(##) #####-####", example: "(11) 91234-5678" },
  MX: { pattern: "## #### ####", example: "55 1234 5678" },
  AR: { pattern: "## ####-####", example: "11 1234-5678" },
  CL: { pattern: "# #### ####", example: "9 1234 5678" },
  CO: { pattern: "### ### ####", example: "301 234 5678" },
  JP: { pattern: "##-####-####", example: "90-1234-5678" },
  KR: { pattern: "##-####-####", example: "10-1234-5678" },
  CN: { pattern: "### #### ####", example: "138 1234 5678" },
  TW: { pattern: "### ### ###", example: "912 345 678" },
  HK: { pattern: "#### ####", example: "9123 4567" },
  SG: { pattern: "#### ####", example: "8123 4567" },
  MY: { pattern: "##-### ####", example: "12-345 6789" },
  TH: { pattern: "## ### ####", example: "81 234 5678" },
  VN: { pattern: "## ### ## ##", example: "91 234 56 78" },
  PH: { pattern: "### ### ####", example: "917 123 4567" },
  ID: { pattern: "###-###-###", example: "812-345-678" },
  PK: { pattern: "### #######", example: "301 2345678" },
  BD: { pattern: "####-######", example: "1712-345678" },
  LK: { pattern: "## ### ####", example: "71 234 5678" },
  NP: { pattern: "###-#######", example: "984-1234567" },
  AE: { pattern: "## ### ####", example: "50 123 4567" },
  SA: { pattern: "## ### ####", example: "50 123 4567" },
  QA: { pattern: "#### ####", example: "3312 3456" },
  IL: { pattern: "##-###-####", example: "50-123-4567" },
  EG: { pattern: "### ### ####", example: "100 123 4567" },
  ZA: { pattern: "## ### ####", example: "71 123 4567" },
  NG: { pattern: "### ### ####", example: "802 123 4567" },
  KE: { pattern: "### ######", example: "712 345678" },
  GH: { pattern: "## ### ####", example: "24 123 4567" },
};

export function getPhoneExample(countryCode: string): string {
  return formats[countryCode]?.example ?? "555 000 000";
}

/** Format raw digits in the selected country's local style as the user
    types. Digits beyond the pattern are appended unformatted. */
export function formatLocalPhone(raw: string, countryCode: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";

  const pattern = formats[countryCode]?.pattern;
  if (!pattern) {
    // generic grouping: 3-3-rest
    return digits.replace(/(\d{3})(?=\d)/g, "$1 ").trim();
  }

  let out = "";
  let i = 0;
  for (const ch of pattern) {
    if (i >= digits.length) break;
    if (ch === "#") {
      out += digits[i];
      i += 1;
    } else {
      out += ch;
    }
  }
  if (i < digits.length) out += " " + digits.slice(i);
  return out;
}
