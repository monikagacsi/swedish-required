/** Works out whether an ad is written in Swedish, English or both, by counting common words. */
export type AdLanguage = 'swedish' | 'english' | 'both';

const SWEDISH = /(?<!\p{L})(och|att|är|för|som|med|av|du|vi|på|till|det|ett|har|dig|oss)(?!\p{L})/giu;
const ENGLISH = /(?<!\p{L})(the|and|to|of|you|we|with|for|is|are|our|your|have|this|will)(?!\p{L})/giu;

const count = (text: string, words: RegExp) => text.match(words)?.length ?? 0;

export function detectLanguage(text: string): AdLanguage {
  const swedish = count(text, SWEDISH);
  const english = count(text, ENGLISH);
  // A Swedish ad often holds a few English words, so "both" needs a real English part.
  if (english >= 12 && swedish >= 12 && Math.min(swedish, english) / (swedish + english) >= 0.25) return 'both';
  return english > swedish ? 'english' : 'swedish';
}
