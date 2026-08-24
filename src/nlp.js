export const LANGUAGES = { 'en-IN':'English', 'hi-IN':'हिन्दी (Hindi)', 'bn-IN':'বাংলা (Bengali)', 'as-IN':'অসমীয়া (Assamese)' };
const words = { one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,एक:1,दो:2,तीन:3,चार:4,पांच:5,पाँच:5,এক:1,দুই:2,তিন:3,চার:4,পাঁচ:5,চাৰি:4 };
const aliases = {doodh:'milk',दूध:'milk',पानी:'water',सेब:'apples',ब्रेड:'bread',अंडे:'eggs',चावल:'rice',दুধ:'milk',পানি:'water',আপেল:'apples',রুটি:'bread',ডিম:'eggs',চাল:'rice',গাখীৰ:'milk',পানী:'water',ৰুটি:'bread',কণী:'eggs',চাউল:'rice'};
const digits = {'০':'0','১':'1','২':'2','৩':'3','৪':'4','৫':'5','৬':'6','৭':'7','৮':'8','৯':'9'};
const units = ['bottles?','litres?','liters?','kgs?','kilograms?','packets?','boxes?','pieces?','bottle','packet','box','piece'];
const rules = {CLEAR:[/\b(clear|empty)\b/,/सब साफ|खाली|খালি|সকলো খালী/],SHOW:[/\b(show|list|what'?s on)\b/,/क्या.*लिस्ट|দেখাও|তালিকা দেখাও|তালিকা দেখুৱাও/],SEARCH:[/\b(find|search|look for|show me)\b/,/ढूंढ|खोज|খুঁজ|বিচাৰ/],REMOVE:[/\b(remove|delete|take .* off)\b/,/हटा|निकाल|সরাও|বাদ দাও|আঁতৰাও/],UPDATE:[/\b(change|update|make)\b/,/की मात्रा|পরিমাণ.*বদল|পৰিমাণ.*সলনি/],PURCHASE:[/\b(mark|purchased|bought)\b/,/खरीद लिया|কেনা হয়েছে|কিনা হ'ল/],ADD:[/\b(add|buy|need|want|put)\b/,/जोड़|खरीदना|खरीदो|যোগ|চাই|কিনুন|যোগ কৰক|কিনক/]};
function normalize(input) {return input.toLowerCase().replace(/[০-৯]/g,d=>digits[d]||d).replace(/[₹$,?.!]/g,' ').replace(/\s+/g,' ').trim().split(' ').map(w=>aliases[w]||w).join(' ')}
function intentFor(text) {return Object.entries(rules).find(([,rs])=>rs.some(r=>r.test(text)))?.[0]||'UNKNOWN'}
function strip(text, patterns) {return patterns.reduce((v,p)=>v.replace(p,' '),text)}
export function parseCommand(text,language='en-IN') {
 const raw=(text||'').trim();if(!raw)return {intent:'UNKNOWN',error:'Please say or type a command.'};let s=normalize(raw);s=s.replace(/(^|\s)দুধ(?=\s|$)/g,'$1milk');let intent=intentFor(s);
 const between=s.match(/between\s*(\d+)\s*(?:and|to)\s*(\d+)/),under=s.match(/(?:under|below|less than|₹)\s*(\d+)/);
 const q=s.match(new RegExp('(?:^|\\s)(\\d+|'+Object.keys(words).join('|')+')\\s+('+units.join('|')+')?\\s*(?:of )?')),plain=s.match(/\b(\d+)\b/);
 const quantity=q?(Number(q[1])||words[q[1]]||1):(plain?Number(plain[1]):1),unit=q?.[2]?.replace(/s$/,'')||'';
 const brand=['colgate','dove','tata','amul','nestle','bisleri','britannia','patanjali','suguna','india gate'].find(n=>s.includes(n))||'',attribute=/\borganic\b/.test(s)?'organic':'',size=(s.match(/\b(small|medium|large)\b/)||[])[1]||'';
 const patterns=[/\b(add|buy|i need|i want to buy|need|want|put|on my (shopping )?list|remove|delete|take|off the list|change|update|make|quantity to|mark|as purchased|find|search for|search|look for|show me|organic|under|below|less than|between|and|rupees?|dollars?)\b/g,/जोड़ो?|खरीदना है|खरीदो|हटा दो|हटा|निकालो|ढूंढो|खोजो|की मात्रा/g,/যোগ করুন|যোগ|কিনুন|সরাও|বাদ দাও|খুঁজুন|খুঁজে|দেখাও|পরিমাণ বদল/g,/যোগ কৰক|যোগ|কিনক|আঁতৰাও|বিচাৰক|বিচাৰ|দেখুৱাও|পৰিমাণ সলনি|কৰক/g,new RegExp('\\b(\\d+|'+Object.keys(words).join('|')+')\\b','g'),new RegExp('\\b('+units.join('|')+')\\b','g'),/\b(small|medium|large)\b/g];
 let item=strip(s,patterns).replace(/\bof\b/g,' ').replace(/\s+/g,' ').trim();if(intent==='CLEAR' || (intent==='SHOW' && /\b(list|what'?s on|on my (shopping )?list)\b/.test(s))) item='';if(intent==='SHOW' && item) intent='SEARCH';if(item.endsWith(' to'))item=item.slice(0,-3).trim();
 return {intent,item,quantity,unit,brand,attribute,size,minPrice:between?Number(between[1]):undefined,maxPrice:between?Number(between[2]):under?Number(under[1]):undefined,language,raw};
}
