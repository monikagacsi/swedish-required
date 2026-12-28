/** Finds what an ad says about knowing Swedish, one sentence at a time. */
export type Need = 'required' | 'plus' | 'notNeeded';
export interface Quote { before: string; mark: string; after: string }
export interface Mention { need: Need; quote: Quote }

/** A regular expression for whole words, where å, ä and ö count as letters. */
const words = (source: string, flags = 'iu') => new RegExp(`(?<![\\p{L}\\d])(?:${source})(?![\\p{L}\\d])`, flags);

// Swedish as a language. "svenska" is also an adjective ("svenska kunder"),
// so the next word has to be one that can follow the name of a language.
const AFTER_SVENSKA = 'och|eller|samt|som|i|på|är|både|såväl|språket|språk|språkkunskaper|kunskaper|flytande|obehindrat|väl|bra|men|krävs|krav|vid|med|för|motsvarande|minst|utan|inte|ej|gärna|meriterande|muntligt|skriftligt|tillräckligt|någorlunda|enligt|då|eftersom|om|till|när|så|samtidigt|nivå|helst|respektive|alternativt|ett|en|\\(?[abc][12]';
const AFTER_SWEDISH = 'and|or|is|are|language|languages|skills?|in|on|at|both|speaker|speakers|speaking|proficiency|fluency|with|as|required|preferred|preferably|plus|communication|spoken|written|oral|verbal|to|for|but|would|will|not|isn[’\']t|considered|desirable|mandatory|necessary|needed|a|an|also|since|because|level|knowledge|comprehension|skill|fluently|well|when|if|within|equivalent|corresponding|beneficial|meritorious|other|than|you|we|\\(?[abc][12]';
const LANGUAGE = new RegExp(
  '(?<![\\p{L}\\d])(?:' +
    'svensk(?:talande|språkiga?|kunnig|kunskaper)|svenskakunskaper|svenskspråkig' +
    `|(?<!(?<!\\p{L})(?:den|de|alla|våra|vår|andra|många|flera|största|ledande)\\s)svenska(?=\\s*(?:$|[^\\p{L}\\s-]|\\s(?:${AFTER_SVENSKA})(?![\\p{L}-])))` +
    '|svenska(?=\\s+språk|-\\s)' +
    `|swedish(?=\\s*(?:$|[^\\p{L}\\s-]|\\s(?:${AFTER_SWEDISH})(?![\\p{L}-])))` +
    '|swedish(?=-speaking)' +
  ')(?![\\p{L}\\d])', 'iu');

// Words that show the sentence is about using a language.
const ABOUT_LANGUAGE = words(
  'tal|skrift\\w*|skriv\\w*|läs\\w*|tala\\w*|prat\\w*|\\p{L}*språk\\p{L}*|flytande|behärska\\w*|kommunic\\w*|kommunikat\\p{L}*|uttryck\\w*|utryck\\w*|förstå\\p{L}*|kunskap\\w*|obehindrat|muntlig\\w*|engelska|engelsk|kunna|kan|nivå\\w*|' +
  'fluen\\w*|speak\\w*|spoken|spoke|writ\\w*|read\\w*|languages?|proficien\\w*|communicat\\w*|command|understand\\w*|knowledge|know|skills?|english|verbal\\w*|oral\\w*|native|bilingual|conversational|level|basic|good|teach\\w*|' +
  '\\(?[abc][12]');

// Sentences that mention the language without asking for it.
const NOT_ABOUT_KNOWING = [
  words('ansök\\p{L}*|cv|personligt brev|application|applications|apply|applying|resume|résumé|cover letter|intervju\\p{L}*|interviews?'),
  words('teaching is in (?:both )?(?:swedish|english)'),
  words('översatt\\p{L}*|översätt\\p{L}*|translat\\w*'),
  words('(?:language |intensive )*(?:courses?|lessons?|classes|class|training|tutor\\w*|programme|program|studying|school)|kurs\\w*|språkkurs\\p{L}*|undervisning|språkträning'),
  words('swedish (?:and|or|&) (?:international|global|eu|european|foreign|nordic (?!language)\\w+|local)'),
  words('(?:mer|more|information|version|annons\\p{L}*|ad|text) (?:\\p{L}+ )?(?:på svenska|in swedish)|(?:english|swedish) (?:version|below)|svenska nedan|scroll\\w*'),
];
const ASKS_ANYWAY = words('fluen\\w*|flytande|krav|kräv\\w*|required|must|goda kunskaper|behärska\\w*|(?:tal|skrift)|språkkunskaper|motsvarande');

const EITHER = [
  words('svenska(?: språket)?(?:, \\p{L}+)*,?\\s*(?:och ?\\/ ?eller|eller)\\s+(?:på |i |\\p{L}+ )?engelska'),
  words('engelska(?: språket)?(?:, \\p{L}+)*,?\\s*(?:och ?\\/ ?eller|eller)\\s+(?:på |i |\\p{L}+ )?svenska'),
  words('swedish(?: language)?(?:, \\w+)*,?\\s*(?:and ?\\/ ?or|or)\\s+(?:in |\\w+ )?english'),
  words('english(?: language)?(?:, \\w+)*,?\\s*(?:and ?\\/ ?or|or)\\s+(?:in |\\w+ )?swedish'),
];
const PLUS = words(
  'merit\\p{L}*|plus|advantage\\w*|advantageous|bonus|asset|nice[ -]to[ -]have|beneficial|benefit|preferred|preferably|prefer|preferable|desirable|desired|appreciated|helpful|useful|optional|good to have|valued|' +
  'gärna (?:\\p{L}+ ){0,3}svenska|svenska gärna|fördel\\p{L}*|önskvärt?|önskvärda|önskemål|uppskattas|värdefullt|willingness to learn|willing to learn|vilja att lära\\p{L}*');
const NEGATED = words(
  "no swedish|not (?:a |an |strictly |necessarily )?(?:required?|requirement|necessary|needed|mandatory|must|obligatory|expected)|(?:don[’']?t|do not|doesn[’']?t|does not|isn[’']?t|is not|needn[’']?t) (?:\\w+ ){0,3}(?:know|need|speak|required?|requirement|necessary|needed|have to)|without (?:\\w+ )?swedish|" +
  'inget krav|inte (?:ett |något )?(?:krav|nödvändig\\p{L}*)|ej (?:ett )?krav|(?:krävs|behövs) (?:inte|ej)|(?:behöver|måste) (?:du )?(?:inte|ej)|inga krav|utan krav|kräver (?:inte|ej|ingen)');
const STRONG = words(
  "fluen\\w*|required?|requires|requirement|must|mandatory|necessary|excellent|strong command|professional|proficien\\w*|flytande|krav|kräv\\w*|måste|mycket god\\p{L}*|god\\p{L}*|obehindrat|behärska\\w*|able|ability|good|communicat\\w*|kommunic\\w*|förmåga|uttryck\\w*|trygg\\w*");
// Said about Swedish, these mean required even in a list of nice-to-haves.
const HARD = words('behöver|need to|krav|kräv\\w*|måste|nödvändig\\p{L}*|required|requires|must|mandatory');
const OTHER_LANGUAGES = words('(?:other|additional|more|further|extra) (?:\\w+ )?languages?|(?:andra|fler|ytterligare|övriga) (?:\\p{L}+ )?språk');

// Headings such as "Nice to have:" or "Krav" change what the lines below them mean.
const PLUS_HEADING = words('merit\\p{L}*|nice[ -]to[ -]have|plus|bonus|preferred|good to have|advantage\\w*|desirable|önskvärt|fördel\\p{L}*|considered an? \\w+|bonus points|optional|(?:would )?(?:also )?value|vi värdesätter');

const clean = (line: string) => line.replace(/^[\s•·●▪◦⦁*–—\-+>o§✓✔]*(?=\S)/u, (lead) => (/o$/.test(lead) ? 'o' : '')).replace(/\s+/g, ' ').trim();
const KNOWN_HEADING = words('krav|requirements?|qualifications?|kvalifikation\\w*|skills|profile?|profil|languages?|språk|about|om|erbjud\\w*|offer|what|övrigt|ansök\\w*|application|arbetsuppgifter|responsibilities|you|du|dig|we|vi');
const isHeading = (raw: string, line: string, afterBlank: boolean) => {
  if (/^\s*[•·●▪◦⦁*–\-]\s*/.test(raw) || line.length > 70) return false;
  if (line.endsWith(':')) return true;
  if (line.split(' ').length > 5 || /[.!?,]$|:\s/.test(line)) return false;
  if (!PLUS_HEADING.test(line) && !afterBlank && !KNOWN_HEADING.test(line)) return false;
  // "Docker is a plus" is a line about Docker, not a heading.
  return !PLUS_HEADING.test(line) || PLUS_HEADING.test(line.split(' ').slice(0, 3).join(' ')) || /(?:to have|value)$/i.test(line);
};
const isPlusHeading = (line: string) => PLUS_HEADING.test(line) && !/(?<!\p{L})(?:krav|requirements?|must)(?!\p{L})/iu.test(line);

const LIMIT = 170;
function makeQuote(sentence: string, start: number, end: number): Quote {
  let before = sentence.slice(0, start);
  let mark = sentence.slice(start, end);
  let after = sentence.slice(end);
  if (mark.length > 100) {
    // Keep the part of a very long clause that names the language.
    const at = LANGUAGE.exec(mark)?.index ?? 0;
    const from = Math.max(0, mark.lastIndexOf(' ', Math.max(0, at - 30)) + 1);
    const to = mark.indexOf(' ', at + 40);
    before += mark.slice(0, from);
    after = (to < 0 ? '' : mark.slice(to)) + after;
    mark = mark.slice(from, to < 0 ? undefined : to);
  }
  const room = Math.floor((LIMIT - mark.length - 2) / 2);
  if (before.length > room) before = '…' + before.slice(before.length - room).replace(/^\S*\s/, '');
  if (after.length > room) after = after.slice(0, room).replace(/\s\S*$/, '') + '…';
  return { before, mark, after };
}

/** Splits a sentence into clauses and says where each one starts. */
function clauses(sentence: string) {
  const found: { text: string; start: number; end: number }[] = [];
  const divider = /[,;()–—]|\s-\s|(?<!\p{L})(?:men|but)(?!\p{L})|(?<!\p{L})(?:och|and)(?=\s(?:det är (?:en |ett )?(?:merit|fördel|plus)|it(?:['’]s| is) an? ))/giu;
  let start = 0;
  const add = (end: number) => {
    const text = sentence.slice(start, end);
    const lead = text.length - text.trimStart().length;
    if (text.trim()) found.push({ text: text.trim(), start: start + lead, end: start + lead + text.trim().length });
  };
  for (const match of sentence.matchAll(divider)) { add(match.index); start = match.index + match[0].length; }
  add(sentence.length);
  return found;
}

function read(sentence: string, underPlusHeading: boolean): Mention | undefined {
  const language = LANGUAGE.exec(sentence);
  if (!language) return;
  const short = sentence.split(' ').length <= 6;
  if (!short && !ABOUT_LANGUAGE.test(sentence.replace(language[0], ' ')) && !/talande|språkig|speaking|kunnig|kunskaper/i.test(language[0]) && !PLUS.test(sentence) && !NEGATED.test(sentence)) return;
  if (NOT_ABOUT_KNOWING.some((pattern) => pattern.test(sentence)) && !ASKS_ANYWAY.test(sentence)) return;

  const parts = clauses(sentence);
  const own = parts.find((part) => LANGUAGE.test(part.text) && (PLUS.test(part.text) || NEGATED.test(part.text)))
    ?? parts.find((part) => language.index >= part.start && language.index < part.end)
    ?? { text: sentence, start: 0, end: sentence.length };
  const quote = makeQuote(sentence, own.start, own.end);
  const mention = (need: Need): Mention => ({ need, quote });

  // In "Danish, Norwegian or Swedish" the words that matter are in the part before.
  const bare = own.text.split(' ').length <= 4;
  const strong = STRONG.test(own.text) || (bare && STRONG.test(parts[parts.indexOf(own) - 1]?.text ?? ''));
  const plusElsewhere = parts.some((part) => part !== own && PLUS.test(part.text) && (bare || !OTHER_LANGUAGES.test(part.text)));

  if (PLUS.test(own.text)) return mention('plus');
  if (NEGATED.test(own.text) || (NEGATED.test(sentence) && !strong)) return mention(plusElsewhere ? 'plus' : 'notNeeded');
  if (plusElsewhere && !strong) return mention('plus');
  if (EITHER.some((pattern) => pattern.test(sentence))) return mention('notNeeded');
  return mention(underPlusHeading && !HARD.test(sentence) ? 'plus' : 'required');
}

export function findMentions(text: string): Mention[] {
  const mentions: Mention[] = [];
  let underPlusHeading = false;
  let afterBlank = true;
  const lines = text.split(/\r?\n/);
  for (const [index, raw] of lines.entries()) {
    const line = clean(raw);
    if (!line) { afterBlank = true; continue; }
    // "Svenska" alone above a long line starts the Swedish version of the ad.
    if (/^(?:svenska|swedish):?$/i.test(line) && afterBlank && (lines[index + 1] ?? '').length > 80) { underPlusHeading = false; continue; }
    const heading = isHeading(raw, line, afterBlank);
    // A full sentence after an empty line, such as "Du behärskar svenska.", ends a list.
    if (afterBlank && /^(?:du|you|vi|we)\s.*[.!]$/i.test(line)) underPlusHeading = false;
    afterBlank = false;
    if (heading && !LANGUAGE.test(line)) { underPlusHeading = isPlusHeading(line); continue; }
    for (const sentence of line.split(/(?<=[.!?])\s+(?=\p{Lu}|[•·●\-])|\s[•·●]\s/u)) {
      const mention = read(clean(sentence), underPlusHeading);
      if (mention) mentions.push(mention);
    }
  }
  return mentions;
}
