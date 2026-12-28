import { describe, expect, it } from 'vitest';
import { labelAd, type Label } from '../../src/labels';

// Long enough for the page to tell which language the ad is written in.
const ENGLISH = 'We are looking for a colleague to join our team. You will work with the product and you are part of a friendly group in the city. ';
const SWEDISH = 'Vi söker en kollega till vårt team. Du kommer att arbeta med produkten och är en del av en trevlig grupp i staden. ';

const label = (text: string, fields = {}) => labelAd({ text, ...fields }).label;
const each = (expected: Label, intro: string, sentences: string[]) =>
  it.each(sentences)(`${expected}: %s`, (sentence) => expect(label(intro + '\n' + sentence)).toBe(expected));

// Every sentence below is from a real ad on Platsbanken, or a small variation of one.
describe('ads in English', () => {
  each('go', ENGLISH, [
    'Fluent in English.',
    'No Swedish is required',
    "You don't have to know Swedish.",
    'The whole kitchen works in English, so Swedish is not required.',
    'Fluent in English (Swedish is not required).',
    'You can communicate in Swedish or English.',
    'Speak good Swedish or English (Please note that Swedish is NOT a requirement)',
    'Basic communication skills in Swedish and/or English',
    'You have basic Swedish or basic English (you are able to understand instructions)',
    'Know basic Swedish or English is sufficient',
  ]);
  each('plus', ENGLISH, [
    'Fluent in English (Swedish is a plus)',
    'English, Swedish is a plus',
    'Swedish is an advantage but not a requirement.',
    'Good communication skills in English; Swedish language skills are an advantage.',
    'Fluency in English, both written and spoken; Swedish is considered a plus',
    'Fluent in English and preferably Swedish.',
    'Knowledge of Swedish is considered a merit.',
    'Swedish, Spanish or other languages are also a plus.',
    'Turkish and/or Swedish are considered strong advantages',
    'Swedish or German proficiency is appreciated besides English.',
    'Basic Swedish and other language skills are a plus.',
  ]);
  each('must', ENGLISH, [
    'Fluent Swedish required.',
    'Fluency in Swedish and English',
    'Professional Swedish and English.',
    'Language: Fluent English and intermediary Swedish',
    'Fluent in English, and at least moderate in Swedish',
    'Fluency in spoken and written English and Swedish; additional languages are an advantage.',
    'Fluent in Swedish and English, other languages are a plus.',
    'You must be able to communicate confidently in Swedish, both spoken and written, to work with us.',
    'A strong command of the Swedish language at CEFR level C1 is also required.',
    'Able to communicate verbally in Swedish and English, additional languages is a plus.',
    'Is fluent in Danish, Norwegian or Swedish (preferably)',
    'Swedish language skills.',
    'Good Swedish and English communication skills are required.',
    'Excellent communication skills in Swedish and English, both written and spoken',
    'You understand Swedish and can answer simple questions and follow simple instructions',
  ]);
});

describe('ads in Swedish', () => {
  each('quiet', SWEDISH, [
    'Du har erfarenhet av test.',
    'Goda kunskaper i engelska.',
  ]);
  each('go', SWEDISH, [
    'Talar svenska eller engelska',
    'Förstår och pratar grundläggande svenska eller engelska',
    'kan kommunicera på svenska eller engelska',
    'Behärskar antingen svenska eller engelska språket någorlunda',
    'Svenska är inget krav.',
    'Du behöver inte kunna svenska.',
  ]);
  each('plus', SWEDISH, [
    'Svenska är meriterande.',
    'Grundläggande kunskaper i svenska eller engelska är meriterande.',
    'Flytande engelska, svenska är ett plus',
    'Du talar engelska och gärna svenska.',
    'Kunskaper i svenska är en fördel men inget krav.',
  ]);
  each('must', SWEDISH, [
    'Flytande svenska i tal och skrift',
    'Goda kunskaper i svenska och engelska.',
    'God kommunikativ förmåga på både svenska och engelska',
    'Tjänsten kräver att du är svensktalande.',
    'Du behärskar svenska språket i tal och skrift, motsvarande C1-nivå.',
    'har god kommunikativ förmåga i svenska, i tal och skrift.',
    'Språk: krav på svenska och engelska.',
    'B-körkort och goda kunskaper i svenska, i tal och skrift, krävs.',
    'Flytande svenska och engelska, andra språk är meriterande.',
    'Flytande i svenska eller norska samt engelska.',
    'Svenska/engelska i tal och skrift',
    'Du har svensk läkarlegitimation (bifogas ansökan) samt svenska språkkunskaper motsvarande nivå Svenska C1.',
    'Du ska även ha goda kunskaper i svenska- både i tal och skrift.',
    'Du har mycket god förmåga att uttrycka dig i tal och skrift på svenska samtidigt som du kan engelska.',
    'Vårt koncernspråk är svenska och vi är verksamma i Stockholmsområdet.',
    'Du kommunicerar väl på svenska i tal och skrift, och har du även kunskaper i juridik är det meriterande.',
    'Du ska ha goda kunskaper i omvårdnad samt det svenska språket och det är meriterande om du har kunskaper i PMO.',
    'Har truckkort för skjutstativtruck, god datorvana och god svenska i tal och skrift.',
  ]);
});

describe('phrases that are not about knowing Swedish', () => {
  each('go', ENGLISH, [
    'Symcel is a Swedish life science company.',
    "Swedish driver's licence (B).",
    'Strong knowledge of Swedish labor law.',
    'You will work with our Swedish and international clients to design data pipelines.',
    'Ensure compliance with Swedish and EU regulations, such as GDPR.',
    'Free Swedish language training with a private tutor',
    'The opportunity to take Swedish language lessons.',
    'You must hold a Swedish passport or permanent residency.',
    'Write your application in Swedish or English.',
    'The Swedish University of Agricultural Sciences (SLU).',
  ]);
  each('quiet', SWEDISH, [
    'Tjänsten har krav på svenskt medborgarskap.',
    'Företaget är ett svenskt teknikkonsultbolag.',
    'Bearbeta den svenska och norska marknaden och hitta nya kunder',
    'Nu söker Svenska kyrkan en ekonom i Umeå.',
    'Arbeta med svenska vilt- och skogsråvaror.',
    'Erfarenhet av att laga svensk husmanskost.',
    'Din ansökan ska skrivas på svenska eller engelska.',
    'Kopior av examensbevis (översatta till engelska eller svenska vid behov)',
    'Som alla svenska arbetsgivare betalar vi sociala avgifter.',
  ]);
});

describe('headings above a list', () => {
  it('treats a line under "nice to have" as a plus', () => {
    expect(label(ENGLISH + '\nRequirements:\n- Java\n\nNice to have:\n- Docker\n- Swedish')).toBe('plus');
    expect(label(SWEDISH + '\nKrav:\n- Java\n\nMeriterande:\n- Docker\n- Goda kunskaper i svenska')).toBe('plus');
  });
  it('does not mistake a line in a list for a heading', () => {
    expect(label(ENGLISH + '\nDocker is a plus\nBonus: Experience in crane automation\nFluent in Swedish and English')).toBe('must');
    expect(label(SWEDISH + '\nKrav och meriter:\nHar goda kunskaper i svenska')).toBe('must');
    expect(label(SWEDISH + '\nDu förklarar gärna komplex teknik för andra på svenska och engelska')).toBe('must');
  });
  it('still says required when the line itself does', () => {
    expect(label(SWEDISH + '\nMeriterande:\n- Docker\nFör tjänsten krävs goda kunskaper i svenska.')).toBe('must');
  });
  it.each(['Good to Have', 'We would also value', 'Meritorious qualifications', 'Meriterande'])('knows the heading "%s"', (heading) => {
    expect(label(ENGLISH + `\nRequirements\nJava\n\n${heading}\nDocker\nSwedish language skills.`)).toBe('plus');
  });
  it('ends a nice-to-have list at the next full sentence', () => {
    expect(label('Det är meriterande om du har erfarenhet av:\nWinForms\nMolnet\n\nDu behärskar svenska flytande i tal och skrift. Tjänsten är placerad i Skellefteå.')).toBe('must');
  });
  it('does not count a heading above the Swedish version of an ad', () => {
    expect(label(ENGLISH + '\nWe look forward to your application!\n\n\nSvenska\nRestaurang Lilla Lee i Ed drivs av Gröne Backe Restaurang AB. Vi serverar lunch och à la carte varje dag.')).toBe('go');
    expect(label(ENGLISH + '\nLanguages\n\nSwedish\nEnglish')).toBe('must');
  });
  it('does not count the language a school teaches in', () => {
    expect(label(ENGLISH + '\nCommunicates confidently in Swedish and/or English.\nTeaching is in both Swedish and English, and the hallways are bilingual.')).toBe('go');
  });
  it('goes back to required after a new heading', () => {
    expect(label(ENGLISH + '\nNice to have:\n- Docker\n\nLanguages:\n- Fluent Swedish')).toBe('must');
    expect(label(SWEDISH + '\nMeriterande:\n- Docker\n\nKrav:\n- Goda kunskaper i svenska')).toBe('must');
  });
});

describe('several signals at once', () => {
  it('lets the strictest one win', () => {
    expect(label(ENGLISH + '\nSwedish is a plus.\nFluent Swedish required.')).toBe('must');
    expect(label(ENGLISH, { mustHave: ['Svenska'] })).toBe('must');
    expect(label(ENGLISH, { niceToHave: ['Svenska'] })).toBe('plus');
    expect(label(ENGLISH + '\nSwedish is a plus.', { mustHave: ['Svenska'] })).toBe('must');
    expect(label(ENGLISH + '\nFluent Swedish required.', { niceToHave: ['Svenska'] })).toBe('must');
  });
  it('never turns red for another language, and lists it separately', () => {
    const result = labelAd({ text: ENGLISH + '\nFluent German.', mustHave: ['Engelska', 'Tyska'] });
    expect(result.label).toBe('go');
    expect(result.otherLanguages).toEqual(['German']);
  });
  it('treats an ad written in both languages as readable in English', () => {
    expect(label(SWEDISH.repeat(3) + '\n\n' + ENGLISH.repeat(3))).toBe('go');
  });
});

describe('the reason shown to people', () => {
  it('quotes the words that decided the label', () => {
    const { quote } = labelAd({ text: ENGLISH + '\n• Fluent in English (Swedish is a plus)\nApply now.' });
    expect(quote).toEqual({ before: 'Fluent in English (', mark: 'Swedish is a plus', after: ')' });
  });
  it('names the field when the text says nothing', () => {
    expect(labelAd({ text: ENGLISH, mustHave: ['Svenska'] }).reason).toBe('The employer listed Swedish as a must-have.');
    expect(labelAd({ text: ENGLISH, niceToHave: ['Svenska'] }).reason).toBe('The employer listed Swedish as nice to have.');
  });
  it('keeps long quotes short', () => {
    const { quote } = labelAd({ text: ENGLISH + '\nYou have ' + 'many great skills and '.repeat(20) + 'fluent Swedish and ' + 'much more besides '.repeat(20) });
    expect((quote!.before + quote!.mark + quote!.after).length).toBeLessThanOrEqual(170);
    expect(quote!.mark).toContain('Swedish');
  });
  it('copes with an empty ad', () => {
    expect(labelAd({ text: '' }).label).toBe('quiet');
  });
});
