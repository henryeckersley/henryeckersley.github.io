import {CRITERIA,totalScore} from './optics.js?v=12';
export const VERSION='cop-page-inspection/1';
export const DIMENSIONS=[['legibility','Readable layout','Can a reader see and scan the information?'],['understandability','Clear language','Can a reader understand the instructions?'],['navigability','Easy to find','Can a reader find the right information or link?'],['currency','Up to date','Does the guidance match current rules?'],['actionability','Clear next steps','Can a reader work out what to do next?']];
const clean=s=>String(s??'').replace(/\s+/g,' ').trim(),words=s=>clean(s).match(/[A-Za-z]+(?:['’][A-Za-z]+)?|\d+/g)||[];
function excerpt(s){s=clean(s);return s.length>240?s.slice(0,237)+'…':s}
function urlOf(s,base){try{const u=new URL(s,base||undefined);return /^https?:$/.test(u.protocol)&&!u.username&&!u.password?u.href:null}catch{return null}}
export function inspect(raw,{url='',document:doc=globalThis.document,at=new Date().toISOString(),kind='Pasted source'}={}){
 if(typeof raw!=='string'||raw.length>750000)throw Error('Use a source under 750,000 characters.');
 let html=/<(?:html|body|main|article|section|h[1-6]|p|div|a|ul|ol|li|table|form)\b/i.test(raw)&&!!doc?.createElement;
 let title='',paragraphs=[],links=[],headings=[],missingAlt=null,unlabeled=null,unlabeledExamples=[],headingJumps=0;
 if(html){
  const t=doc.createElement('template');t.innerHTML=raw;const root=t.content;
  title=clean(root.querySelector('title')?.textContent||root.querySelector('h1')?.textContent||'');
  root.querySelectorAll('script,style,template,noscript,iframe,svg,canvas,head,meta,link,base,[hidden],[aria-hidden="true"],nav,footer').forEach(e=>e.remove());
  const main=root.querySelector('main,[role=main],article')||root;
  const selector='p,li,dd,td,blockquote,summary';
  paragraphs=Array.from(main.querySelectorAll(selector)).filter(e=>!e.querySelector(selector)).map(e=>clean(e.textContent)).filter(Boolean);
  const allText=clean(main.textContent);if(!paragraphs.length||paragraphs.join(' ').length<allText.length*.3)paragraphs=[allText];
  headings=Array.from(main.querySelectorAll('h1,h2,h3,h4,h5,h6')).map(e=>({level:Number(e.tagName[1]),text:clean(e.textContent)}));
  headingJumps=headings.slice(1).filter((h,i)=>h.level>headings[i].level+1).length;
  missingAlt=main.querySelectorAll('img:not([alt])').length;
  const labels=new Set(Array.from(root.querySelectorAll('label[for]')).map(e=>e.getAttribute('for')));
  const fields=Array.from(main.querySelectorAll('input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=reset]):not([type=image]),select,textarea'));
  const unl=fields.filter(e=>!e.getAttribute('aria-label')&&!e.getAttribute('aria-labelledby')&&!e.closest('label')&&!labels.has(e.id));
  unlabeled=unl.length;unlabeledExamples=unl.slice(0,3).map(e=>e.getAttribute('name')||e.id||e.tagName.toLowerCase());
  links=Array.from(main.querySelectorAll('a[href]')).map(e=>({label:clean(e.getAttribute('aria-label')||e.textContent),url:urlOf(e.getAttribute('href'),url)})).filter(x=>x.url).slice(0,200);
 }else paragraphs=raw.split(/\n\s*\n|\n/).map(clean).filter(Boolean);
 const text=paragraphs.join('\n\n'),count=words(text).length;if(count<10)throw Error('Not enough readable text. Try a full page or a longer passage.');
 const sentences=paragraphs.flatMap(p=>p.split(/(?<=[.!?])\s+/)).filter(s=>words(s).length>0);
 const longP=paragraphs.filter(p=>words(p).length>100).sort((a,b)=>words(b).length-words(a).length);
 const longS=sentences.filter(s=>words(s).length>30).sort((a,b)=>words(b).length-words(a).length);
 const jargon=['pursuant','herein','thereof','notwithstanding','aforementioned','promulgated','thereunder','hereby','heretofore'];
 const terms=jargon.filter(w=>new RegExp('\\b'+w+'\\b','i').test(text));
 const vague=links.filter(l=>/^(?:click here|here|read more|learn more|more|details)$/i.test(l.label)||!l.label);
 const dates=sentences.filter(s=>/\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2}(?:,\s*\d{4})?\b|\b\d{4}-\d{2}-\d{2}\b/i.test(s)).slice(0,6).map(excerpt);
 const contact=sentences.filter(s=>/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}|\b\(?\d{3}\)?[- .]\d{3}[- .]\d{4}\b/i.test(s)).slice(0,3).map(excerpt);
 const actionLinks=links.filter(l=>/\b(?:apply|register|request|renew|submit|download|application|form|contact|find|check|schedule|pay)\b/i.test(l.label)).slice(0,8);
 const steps=sentences.filter(s=>/\b(?:apply|submit|complete|register|bring|request|renew|visit|call|download|pay|sign|mail|contact|check)\b/i.test(s)).slice(0,5).map(excerpt);
 const issues=[];
 const add=(id,dimension,title,evidence,fix)=>issues.push({id,dimension,title,evidence,fix});
 if(longP.length)add('long-paragraphs','legibility',longP.length+' paragraph'+(longP.length===1?' is':'s are')+' over 100 words',[excerpt(longP[0])],'Break long blocks into short paragraphs, headings or numbered steps.');
 if(html&&missingAlt)add('missing-alt','legibility',missingAlt+' image'+(missingAlt===1?' has':'s have')+' no alt attribute',[], 'Add useful alternative text for informative images; mark decorative images with empty alt text.');
 if(longS.length)add('long-sentences','understandability',longS.length+' sentence'+(longS.length===1?' is':'s are')+' over 30 words',[excerpt(longS[0])],'Split complicated sentences and put the action or condition first.');
 if(terms.length)add('formal-terms','understandability','Formal language may need explanation',terms,'Replace unnecessary legal phrasing with everyday words, or explain terms that must remain.');
 if(html&&headings.filter(h=>h.level===1).length===0)add('missing-h1','navigability','No main heading found',[],'Use a descriptive H1 for the page or main content.');
 if(html&&headingJumps)add('heading-jump','navigability','Heading levels skip a level',headings.map(h=>'H'+h.level+' '+h.text).slice(0,8),'Use a logical hierarchy without skipping levels where possible.');
 if(html&&vague.length)add('generic-links','navigability',vague.length+' generic or unlabeled link'+(vague.length===1?'':'s'),vague.slice(0,5).map(l=>l.label||'(no link text)'),'Name the destination or task instead of “click here” or “learn more”. Check context in the live page.');
 if(html&&unlabeled)add('form-labels','actionability',unlabeled+' form field'+(unlabeled===1?' has':'s have')+' no obvious label',unlabeledExamples,'Give each field a programmatically associated label; verify the rendered form.');
 const dimension=DIMENSIONS.map(([id,label,question])=>({id,label,question,weight:CRITERIA.find(c=>c.id===id).weight,issues:issues.filter(x=>x.dimension===id).map(x=>x.id),review:({legibility:'Check actual text size, contrast and mobile layout.',understandability:'Ask a new reader to explain the requirements in their own words.',navigability:'Open the live page and test finding the task on desktop and mobile.',currency:'Compare the dates and instructions with the current official requirements.',actionability:'Try the steps without submitting a real application; confirm forms and contacts work.'})[id]}));
 return {schema:VERSION,url:urlOf(url)||'',at,kind,title:title||'Untitled source',html,wordCount:count,paragraphs:paragraphs.length,avgSentence:Math.round(count/Math.max(1,sentences.length)*10)/10,headings:html?headings:null,links,missingAlt,unlabeled,issues,dimension,dates,contact,actionLinks,steps};
}
export function reviewedTotal(scores){
 const keys=CRITERIA.map(c=>c.id);
 if(keys.some(k=>typeof scores?.[k]!=='number'||!Number.isFinite(scores[k])||scores[k]<0||scores[k]>10))return null;
 return totalScore(scores);
}
export function markdown(r,review=null){const lines=['# Civic Optics page inspection','Source: '+(r.url||'Pasted source'), 'Title: '+r.title,'Captured: '+r.at,'Method: '+r.schema+'; '+r.kind,'SHA-256: '+(r.sha256||'Unavailable'),'','## Automated findings',r.issues.length+' selected flags; this is not an accessibility or legal certification.',''];for(const x of r.issues)lines.push('### '+x.title,...x.evidence.map(e=>'> '+e),'Suggested fix: '+x.fix,'');lines.push('## Manual checks',...r.dimension.map(d=>'- '+d.label+': '+d.review),'','## Date mentions (not verified deadlines)',...r.dates,'','## Official action links',...r.actionLinks.map(l=>'- '+l.label+': '+l.url));if(review&&reviewedTotal(review.scores)!==null)lines.push('','## Independently reviewed COP-1 assessment','Task: '+review.task,'Score: '+reviewedTotal(review.scores).toFixed(1)+'/100',...CRITERIA.map(c=>'- '+c.name+': '+review.scores[c.id]+'/10'),'Findings: '+review.notes);else lines.push('','No independently reviewed COP-1 score.');return lines.join('\n')+'\n'}
