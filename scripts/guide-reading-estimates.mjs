/** Build-time reading estimates for public guide cards. No inference from user data. */
const cardPattern=/<a\b[^>]*\bclass="hub-card(?:\s[^"]*)?"[^>]*>[\s\S]*?<\/a>/g;
const wordSegments=new Intl.Segmenter("pl",{granularity:"word"});

export function guideReadingMinutes(markup){
 const article=markup.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1];
 if(!article)return 0;
 const text=article
  .replace(/<(script|style|svg|form|nav|aside)\b[^>]*>[\s\S]*?<\/\1>/gi," ")
  .replace(/<[^>]*>|&(?:#\d+|#x[0-9a-f]+|[a-z]+);/gi," ");
 const words=[...wordSegments.segment(text)].filter(word=>word.isWordLike).length;
 return words?Math.ceil(words/200):0;
}

export async function addGuideReadingEstimates(html,readGuide){
 const entries=[...html.matchAll(cardPattern)];
 const updates=await Promise.all(entries.map(async ([card])=>{
  if(card.includes('class="hub-reading-time"'))return card;
  const path=card.match(/^[^>]*\bhref="\/v2\/((?:wiedza|poradniki)\/[a-z0-9-]+\.html)"/)?.[1];
  if(!path)return card;
  const minutes=guideReadingMinutes(await readGuide(path));
  if(!minutes)return card;
  return card.replace('<span class="hub-read">','<span class="hub-reading-time">Około '+minutes+' min czytania</span><span class="hub-read">');
 }));
 let out=html;
 for(let i=entries.length-1;i>=0;i--){
  const start=entries[i].index;
  out=out.slice(0,start)+updates[i]+out.slice(start+entries[i][0].length);
 }
 return out;
}
