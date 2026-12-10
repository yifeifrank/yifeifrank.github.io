import {api} from './api.js';
import {escapeHtml as esc} from './components/badges.js';
import {renderMarkdown} from './components/markdown.js';
import {renderExamplesView} from './views/examplesView.js';
import {renderHistoricalExampleView} from './views/historicalExampleView.js';

const main=document.querySelector('#main-content');
const catalog=await fetch('./catalog.json').then(r=>r.json());
const savedKey='biography-workbench.saved';
const inviteKey='biography-workbench.invitation';
const token=new URLSearchParams(location.hash.slice(1)).get('invite');
if(token){sessionStorage.setItem(inviteKey,token);history.replaceState(null,'',location.pathname+location.search)}
const saved=()=>JSON.parse(localStorage.getItem(savedKey)||'[]');
const routeUrl=p=>p==='/examples'?'./':'?view='+encodeURIComponent(p);
const ctx={navigate:p=>{history.pushState(null,'',routeUrl(p));render()},toast:msg=>{const el=document.querySelector('#toast-root');el.textContent=msg;setTimeout(()=>{el.textContent=''},1800)}};
api.getWorkflows=async()=>({workflows:catalog.workflows});
api.getExamples=async()=>({examples:[]});
api.getHistoricalExamples=async()=>({historical_examples:catalog.cases});
const fullCases = new Map();
api.getHistoricalExample=async slug=>{
  if(!catalog.cases.some(c=>c.slug===slug))throw Error('Unknown example');
  if(sessionStorage.getItem(inviteKey)){
    try{
      if(!fullCases.has(slug)){
        const data=await pilot('/case/'+slug);
        const urls={};
        for(const [format,value] of Object.entries({markdown:data.markdown,csv:data.csv,json:JSON.stringify(data.historical_example,null,2)})){
          urls[format]=URL.createObjectURL(new Blob([value],{type:'application/octet-stream'}));
        }
        fullCases.set(slug,{item:data.historical_example,urls});
      }
      return {historical_example:fullCases.get(slug).item};
    }catch{/* The published career excerpt remains available when the relay is offline. */}
  }
  return {historical_example:await fetch('./cases/'+slug+'.json').then(r=>r.json())};
};
async function pilot(path,opts={}){
  const r=await fetch(catalog.relay+path,{...opts,headers:{Authorization:'Bearer '+(sessionStorage.getItem(inviteKey)||''),...(opts.body?{'Content-Type':'application/json'}:{})}});
  const body=await r.json();
  if(!r.ok)throw Error(body.error||'The live researcher is unavailable.');
  return body;
}
let timer;
async function render(){
  clearTimeout(timer);
  const route=new URL(location.href).searchParams.get('view')||'/examples';
  const section=route.split('/')[1];
  document.querySelectorAll('[data-section]').forEach(a=>a.classList.toggle('active',a.dataset.section===section));
  const count=document.querySelector('#nav-run-count');if(count)count.textContent=saved().length;
  if(route==='/examples'){
    await renderExamplesView(main,ctx);
    main.querySelector('[aria-label="Example collection"]')?.remove();
    main.querySelectorAll('[data-filter]').forEach(b=>b.remove());
    const panel=main.querySelector('.workflow-panel');
    if(panel){if(panel.previousElementSibling?.classList.contains('section-header'))panel.previousElementSibling.remove();panel.remove()}
    const note=main.querySelector('.collection-note');if(note)note.textContent='Elite Search · Grok v6 archive. Explore recorded career rows and sources. The invitation opens the full case dossiers.';
    const title=main.querySelector('h1');if(title)title.textContent='Biography search';
    const lead=main.querySelector('.page-lead');if(lead)lead.textContent='Inspect archived career research or submit a public figure to S² Searcher.';
    const cta=main.querySelector('#btn-start-chat');if(cta)cta.textContent='Research a public figure';
    main.querySelectorAll('a[data-nav="/runs"]').forEach(a=>a.textContent='My searches');
  }else if(route.startsWith('/examples/')){
    await renderHistoricalExampleView(main,ctx,route.split('/')[2]);
  }else if(route==='/chat'){
    main.innerHTML='<h1>Research a public figure</h1><section class="card card-padded"><form><label for="subject">Name and office</label><input id="subject" name="subject" maxlength="240" required placeholder="Gina McCarthy, U.S. EPA administrator" style="display:block;width:100%;padding:.8rem;margin:.8rem 0"><p class="muted">S² Searcher checks sources and returns a career report and structured biography. You can close this tab after submission.</p><button class="btn btn-primary">Start research</button><p role="status"></p></form></section>';
    const f=main.querySelector('form'),status=f.querySelector('[role=status]'),button=f.querySelector('button');
    if(!sessionStorage.getItem(inviteKey)){button.disabled=true;status.textContent='Open your invitation link to submit a live search.'}
    f.onsubmit=async e=>{e.preventDefault();button.disabled=true;status.textContent='Submitting…';
      const subject=f.elements.subject.value.trim();
      try{const job=await pilot('/runs',{method:'POST',body:JSON.stringify({subject})});localStorage.setItem(savedKey,JSON.stringify([{id:job.id,subject},...saved()].slice(0,100)));ctx.navigate('/runs/'+job.id)}
      catch(e){status.textContent=e.message;button.disabled=false}
    };
  }else if(route==='/runs'){
    main.innerHTML='<h1>My searches</h1>'+(saved().map(r=>`<p><a class="btn" data-nav="/runs/${esc(r.id)}" href="${routeUrl('/runs/'+r.id)}">${esc(r.subject)}</a></p>`).join('')||'<p>Your submitted biographies will appear here on this browser.</p>')+'<a class="btn" href="?view=/chat" data-nav="/chat">New biography</a>';
  }else if(/^\/runs\/[a-f0-9]{32}$/.test(route)){
    main.innerHTML='<p role="status">Loading saved search…</p>';
    try{const job=await pilot(route);
      if((new URL(location.href).searchParams.get('view')||'/examples')!==route)return;
      main.innerHTML=`<h1>${esc(job.subject)}</h1><p>${esc(job.engine)} · ${esc(job.status)}</p>`;
      if(job.result?.report){main.insertAdjacentHTML('beforeend','<article class="card card-padded">'+renderMarkdown(job.result.report)+'</article><details class="card card-padded"><summary>Structured biography</summary><pre style="white-space:pre-wrap">'+esc(JSON.stringify(job.result.structured,null,2))+'</pre></details>')}
      else if(job.result?.error)main.insertAdjacentHTML('beforeend','<p>'+esc(job.result.error)+'</p>');
      else{main.insertAdjacentHTML('beforeend','<p>This link will update when the report is ready.</p>');timer=setTimeout(render,7000)}
    }catch(e){main.textContent=e.message}
  }else{ctx.navigate('/examples')}
  fixLinks();
}
function fixLinks(){
  document.querySelectorAll('a[data-nav]').forEach(a=>a.href=routeUrl(a.dataset.nav));
  main.querySelectorAll('a[href^="/history/"]').forEach(a=>a.href='.'+a.getAttribute('href'));
  main.querySelectorAll('a[href^="/api/historical-examples/"]').forEach(a=>{
    const u=new URL(a.href);const ext={markdown:'md',csv:'csv',json:'json'}[u.searchParams.get('format')];
    const slug=u.pathname.split('/')[3];if(ext){a.href=fullCases.get(slug)?.urls[u.searchParams.get('format')]||'./cases/'+slug+'.'+ext;a.download=slug+'.'+ext}
  });
}
new MutationObserver(fixLinks).observe(main,{childList:true,subtree:true});
document.addEventListener('click',e=>{const a=e.target.closest('a[data-nav]');if(a&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();ctx.navigate(a.dataset.nav)}});
const badge=document.querySelector('#runtime-status-btn');
if(badge){badge.replaceWith(Object.assign(document.createElement('span'),{className:'runtime-pill',textContent:'S² Searcher · 6597b40'}))}
addEventListener('popstate',render);
await render();
