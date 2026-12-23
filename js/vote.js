export const POINTS=Object.freeze({named:1,general:.5,missing:0});
export const LABELS={named:'Clearly labeled',general:'Broader route',missing:'Not found'};
function official(value){
 const url=new URL(value)
 return url.protocol==='https:' && url.hostname.endsWith('.gov') &&
   !url.username && !url.password && !url.port
}
export function validate(d){
 if(!Array.isArray(d?.tasks)||d.tasks.length!==12||!Array.isArray(d.groups)||
    d.groups.length!==4||!Array.isArray(d.counties)||!d.counties.length)
   throw Error('Invalid index data')
 for(const rows of [d.groups,d.tasks,d.counties]){
   if(new Set(rows.map(row=>row.id)).size!==rows.length||
      rows.some(row=>typeof row.id!=='string'||!/^[a-z][a-z0-9-]*$/.test(row.id)))
     throw Error('Invalid or duplicate identifier')
 }
 for(const g of d.groups)
   if(d.tasks.filter(t=>t.group===g.id).length!==3)throw Error('Unbalanced rubric')
 for(const c of d.counties){
   if(!Array.isArray(c.items)||c.items.length!==12||!official(c.entry))
     throw Error('Invalid county record')
   for(const x of c.items){
     if(!Object.hasOwn(POINTS,x.status)||typeof x.label!=='string'||(x.support&&!official(x.support)))
       throw Error('Invalid finding')
   }
 }
 return d
}
const round=n=>Math.round(n*10)/10;
export function score(c){return round(c.items.reduce((n,x)=>n+POINTS[x.status],0)/12*100)}
export function groupScore(d,c,id){return round(d.tasks.reduce((n,t,i)=>n+(t.group===id?POINTS[c.items[i].status]:0),0)/3*25)}
export function ranked(d,query='',order='score'){const q=query.trim().toLowerCase();return d.counties.filter(c=>c.name.toLowerCase().includes(q)).sort((a,b)=>order==='name'?a.name.localeCompare(b.name):score(b)-score(a)||a.name.localeCompare(b.name))}
export function csv(d){const safe=v=>{let s=String(v??'');if(/^[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};return [['county','state','entry_page_score','category','task','credit','observed_label','entry_source','supporting_source','review_date','version'],...d.counties.flatMap(c=>d.tasks.map((t,i)=>[c.name,d.state,score(c),t.group,t.label,POINTS[c.items[i].status],c.items[i].label,c.entry,c.items[i].support||'',d.date,d.version]))].map(row=>row.map(safe).join(',')).join('\r\n')+'\r\n'}
