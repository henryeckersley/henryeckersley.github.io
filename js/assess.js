import {CRITERIA,analyzeText,totalScore} from './optics.js?v=12';
import {inspect} from './audit-engine.js';
export function assess(raw,opts={}){
 const report=inspect(raw,opts);
 let text=raw,structure=null,imageCount=0,fieldCount=0;
 if(report.html){const doc=opts.document||globalThis.document,t=doc.createElement('template');t.innerHTML=raw;const root=t.content;root.querySelectorAll('script,style,template,noscript,iframe,svg,canvas,head,meta,link,base,[hidden],[aria-hidden="true"],nav,footer').forEach(e=>e.remove());const main=root.querySelector('main,[role=main],article')||root;
 const blocks=Array.from(main.querySelectorAll('p,li,dd,td,blockquote,h1,h2,h3,h4,h5,h6')).filter(e=>!e.querySelector('p,li,dd,td,blockquote,h1,h2,h3,h4,h5,h6')).map(e=>e.textContent.trim()).filter(Boolean);text=blocks.join('\n\n');if(text.length<main.textContent.trim().length*.3)text=main.textContent;
 imageCount=main.querySelectorAll('img').length;fieldCount=main.querySelectorAll('input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=reset]):not([type=image]),select,textarea').length;structure={kind:'html',headings:main.querySelectorAll('h1,h2,h3,h4,h5,h6').length,links:main.querySelectorAll('a[href]').length,listItems:main.querySelectorAll('li').length,buttons:main.querySelectorAll('button').length,forms:main.querySelectorAll('form').length};
 }
 const result=analyzeText(text,structure);
 const flag=(id)=>report.issues.some(x=>x.id===id);
 const check=(name,pass,evidence)=>({name,status:pass==null?'unknown':pass?'pass':'flag',evidence});
 const words=result.metrics.wordCount;
 const checks={
 legibility:[
  check('Short paragraphs',!flag('long-paragraphs'),flag('long-paragraphs')?'A paragraph exceeds 100 words.':'No paragraph over 100 words was detected.'),
  check('Main heading',report.html?!flag('missing-h1'):null,report.html?'Inspect the source heading.':'Plain text does not preserve page headings.'),
  check('Alternative text',report.html&&imageCount>0?report.missingAlt===0:null,imageCount?report.missingAlt+' of '+imageCount+' images lack an alt attribute.':'No applicable image check.'),
  check('Rendered text size and contrast',null,'Requires viewing the live page.')
 ],
 understandability:[
  check('Short sentences',result.metrics.averageSentence<=25,'Approximate average: '+result.metrics.averageSentence+' words per sentence; target 25 or fewer.'),
  check('Reading ease',result.metrics.readingEase==null?null:result.metrics.readingEase>=60,result.metrics.readingEase==null?'Too little text for an estimate.':'Approximate Flesch ease: '+result.metrics.readingEase+'; target 60 or higher.'),
  check('Common language',!flag('formal-terms'),flag('formal-terms')?'Selected formal terms were detected.':'No selected formal terms were detected.'),
  check('Reader understanding',null,'Requires a reader to explain the information.')
 ],
 navigability:[
  check('Logical headings',report.html&&report.headings?.length>1?!flag('heading-jump'):null,report.html?'Source heading sequence; a single heading is not enough to test hierarchy.':'Plain text does not preserve hierarchy.'),
  check('Descriptive link labels',report.html&&report.links.length>0?!flag('generic-links'):null,report.links.length?report.links.length+' source links inspected.':'No applicable link check.'),
  check('Content structure',report.html?words<250||structure.headings>=2:null,'Longer pages should have more than one heading; this is a structural check.'),
  check('Find the right page or step',null,'Requires a real navigation task.')
 ],
 currency:[
  check('Current dates, rules and procedures',null,report.dates.length?'Date mentions found: '+report.dates.slice(0,2).join(' | '):'No recognized date mention.'),
  check('Accuracy against authoritative sources',null,'Requires independent comparison with current official guidance.')
 ],
 actionability:[
  check('Action instructions',report.steps.length>0,report.steps.length?'Action phrases were found; inspect whether they form usable instructions.':'No recognizable action phrase was found.'),
  check('Named action links',report.html&&report.links.length>0?report.actionLinks.length>0:null,report.actionLinks.length?report.actionLinks.length+' task-related links detected.':'No recognizable action link; may not be applicable.'),
  check('Form field labels',report.html&&fieldCount>0?report.unlabeled===0:null,fieldCount?report.unlabeled+' of '+fieldCount+' fields lack an obvious label.':'No applicable form-field check.'),
  check('Contact information',report.contact.length>0,report.contact.length?'Phone or email strings detected.':'No phone or email strings detected; may not be necessary for every task.'),
  check('Complete the task',null,'Requires testing the actual instructions.')
 ]};
 const suggestions={};for(const [id,items] of Object.entries(checks)){const known=items.filter(x=>x.status!=='unknown');suggestions[id]=known.length>=2?Math.round(10*known.filter(x=>x.status==='pass').length/known.length):null;}
 return {...report,suggestions,checks,signals:result.evidence,metrics:result.metrics};
}
export function range(scores){let lo=0,hi=0,unknown=[];for(const c of CRITERIA){const n=scores?.[c.id];if(n===null||n===undefined){hi+=c.weight*100;unknown.push(c.id)}else{if(typeof n!=='number'||!Number.isFinite(n)||n<0||n>10)throw Error('Invalid rating');lo+=c.weight*n*10;hi+=c.weight*n*10}}return {low:Math.round(lo*10)/10,high:Math.round(hi*10)/10,unknown}}
export function reportData(report,scores,reviewed,notes){const complete=CRITERIA.every(c=>reviewed[c.id]===true&&typeof scores[c.id]==='number');return {schema:complete?'cop-audit/2':'cop-inspection/3',page:report.title,url:report.url,createdAt:report.at,task:report.task||'Understand and act on the information on this page',notes,sourceKind:report.kind,scores:{...scores},reviewed:{...reviewed},estimate:range(scores),reviewedScore:complete?totalScore(scores):null,metrics:report.metrics,checks:report.checks,evidence:report.signals,issues:report.issues,sha256:report.sha256||null}}
export function toMarkdown(r){const out=['# Civic Optics Protocol',r.page,'Task: '+r.task,'Source: '+(r.url||'Pasted or example content'),'Inspected: '+r.createdAt,'Source type: '+r.sourceKind,'SHA-256: '+(r.sha256||'Unavailable'),'','Score: '+(r.reviewedScore!==null?r.reviewedScore+'/100 (all criteria marked reviewed)':r.estimate.low+'–'+r.estimate.high+'/100 (provisional heuristic; not a validated usability rating)'),''];for(const c of CRITERIA){out.push('## '+c.name+' ('+Math.round(c.weight*100)+'%)',r.scores[c.id]==null?'Not assessed':r.scores[c.id]+'/10'+(r.reviewed[c.id]?' — reviewed':' — estimate'),...((r.checks||{})[c.id]||[]).map(x=>'- '+x.name+': '+x.status+' — '+x.evidence),...r.issues.filter(x=>x.dimension===c.id).flatMap(x=>['- '+x.title,...x.evidence.map(y=>'  > '+y),'  Suggested fix: '+x.fix]),'')}return [...out,'## Reviewer notes',r.notes||'None recorded.','Heuristics do not establish accessibility, legal currency, or actual user outcomes.'].join('\n')+'\n'}
