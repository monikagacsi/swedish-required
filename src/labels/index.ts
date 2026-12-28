/**
 * Decides whether a job ad needs Swedish. No page or network code here,
 * so something else, such as a browser extension, could reuse it.
 */
import { detectLanguage } from './language';
import { findMentions, type Quote } from './mentions';

export type { Quote } from './mentions';
/** go: no Swedish needed. quiet: not mentioned. plus: nice to have. must: required. */
export type Label = 'go' | 'quiet' | 'plus' | 'must';

export interface AdText {
  text: string;
  /** Languages from the employer's must-have field, as named in Swedish. */
  mustHave?: string[];
  niceToHave?: string[];
}
export interface LabelResult {
  label: Label;
  reason: string;
  quote?: Quote;
  /** Other languages the employer requires, in English. English itself is left out. */
  otherLanguages: string[];
}

const IN_ENGLISH: Record<string, string> = {
  Arabiska: 'Arabic', Danska: 'Danish', Finska: 'Finnish', Franska: 'French', Italienska: 'Italian', Japanska: 'Japanese',
  Kinesiska: 'Chinese', 'Mandarin/Rikskinesiska': 'Mandarin', Nederländska: 'Dutch', Norska: 'Norwegian', Polska: 'Polish',
  Portugisiska: 'Portuguese', Ryska: 'Russian', Spanska: 'Spanish', Turkiska: 'Turkish', Tyska: 'German', Ukrainska: 'Ukrainian',
};
const isSwedish = (language: string) => /^svenska$/i.test(language.trim());

export function labelAd({ text, mustHave = [], niceToHave = [] }: AdText): LabelResult {
  const mentions = findMentions(text);
  const quoteFor = (need: string) => mentions.find((mention) => mention.need === need)?.quote;
  const otherLanguages = mustHave.filter((name) => !isSwedish(name) && !/^engelska$/i.test(name)).map((name) => IN_ENGLISH[name] ?? name);
  const result = (label: Label, reason: string, quote?: Quote): LabelResult => ({ label, reason, quote, otherLanguages });

  // The strictest signal wins, so an ad that asks for Swedish is never shown as green.
  const required = quoteFor('required');
  if (required) return result('must', 'The ad asks for Swedish.', required);
  if (mustHave.some(isSwedish)) return result('must', 'The employer listed Swedish as a must-have.');

  const plus = quoteFor('plus');
  if (plus) return result('plus', 'Swedish is nice to have.', plus);
  if (niceToHave.some(isSwedish)) return result('plus', 'The employer listed Swedish as nice to have.');

  const notNeeded = quoteFor('notNeeded');
  if (notNeeded) return result('go', 'The ad says you don’t need Swedish.', notNeeded);

  const language = detectLanguage(text);
  if (language === 'english') return result('go', 'The ad is in English and never asks for Swedish.');
  if (language === 'both') return result('go', 'The ad is also in English and never asks for Swedish.');
  return result('quiet', 'The ad is in Swedish but never asks for it. Check with the employer.');
}
