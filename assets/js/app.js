const data = window.STORY_DATA;
const $ = (sel, root=document) => root.querySelector(sel);
const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));

function initNav(){
  const btn = $('.menu-toggle');
  const nav = $('.main-nav');
  if(btn && nav) btn.addEventListener('click',()=>nav.classList.toggle('open'));
  const here = location.pathname.split('/').pop() || 'index.html';
  $$('.main-nav a').forEach(a=>{ if(a.getAttribute('href').startsWith(here)) a.classList.add('active'); });
}
function chapterUrl(id){return `chapter.html?c=${id}`;}
function renderHome(){
  const grid = $('#chapterGrid'); if(!grid) return;
  grid.innerHTML = data.chapters.map(ch=>`<a class="chapter-card" href="${chapterUrl(ch.id)}">
    <img src="${ch.image}" alt="Illustration for Chapter ${ch.id}">
    <div class="content"><span class="num">Chapter ${ch.id}</span><h3>${ch.title}</h3><p>${ch.summary}</p><span class="btn small">Open chapter →</span></div>
  </a>`).join('');
}
function renderChapter(){
  const page = $('#chapterPage'); if(!page) return;
  const params = new URLSearchParams(location.search);
  let id = parseInt(params.get('c') || '1',10); if(!data.chapters.some(c=>c.id===id)) id=1;
  const ch = data.chapters.find(c=>c.id===id);
  document.title = `Chapter ${ch.id}: ${ch.title}`;
  const prev = data.chapters.find(c=>c.id===id-1);
  const next = data.chapters.find(c=>c.id===id+1);
  const words = data.vocabulary.filter(v=>v.chapter===id).slice(0,8);
  page.innerHTML = `<section class="chapter-title-block"><p class="eyebrow">Chapter ${ch.id}</p><h1>${ch.title}</h1><p>${ch.summary}</p></section>
  <section class="chapter-layout">
    <article class="reading-card">
      <figure class="chapter-illustration"><img src="${ch.image}" alt="Illustration for Chapter ${ch.id}"></figure>
      <div class="story-text">${ch.text.split('\n\n').map(p=>`<p>${p}</p>`).join('')}</div>
      <nav class="chapter-nav">
        ${prev?`<a class="btn secondary" href="${chapterUrl(prev.id)}">← Chapter ${prev.id}</a>`:'<span></span>'}
        ${next?`<a class="btn primary" href="${chapterUrl(next.id)}">Chapter ${next.id} →</a>`:'<a class="btn primary" href="exercises.html">Go to exercises →</a>'}
      </nav>
    </article>
    <aside class="side-card">
      <img src="assets/img/cover.jpg" alt="Cover thumbnail">
      <h2>Chapter tools</h2>
      <p>Review key words before or after reading.</p>
      <div class="word-bank">${words.map(w=>`<span>${w.word}</span>`).join('')}</div>
      <a class="btn primary" href="exercises.html#chapter-${id}">Practice this chapter</a>
      <a class="btn secondary" style="margin-top:10px" href="vocabulary.html?c=${id}">Vocabulary</a>
    </aside>
  </section>`;
}
function fillChapterSelect(select){
  if(!select) return;
  data.chapters.forEach(ch=> select.insertAdjacentHTML('beforeend',`<option value="${ch.id}">Chapter ${ch.id}</option>`));
  const params = new URLSearchParams(location.search); const c=params.get('c'); if(c) select.value=c;
}
function renderVocab(){
  const wrap=$('#vocabCards'), filter=$('#vocabFilter'), search=$('#vocabSearch'); if(!wrap) return;
  fillChapterSelect(filter);
  let list=[...data.vocabulary];
  const paint=()=>{
    const f=filter.value, q=search.value.trim().toLowerCase();
    let out=list.filter(v=>(f==='all'||String(v.chapter)===f) && (!q || v.word.toLowerCase().includes(q) || v.definition.toLowerCase().includes(q)));
    wrap.innerHTML = out.map(v=>`<article class="vocab-card"><span class="chapter-tag">Chapter ${v.chapter}</span><h3>${v.word}</h3><div class="ipa">${v.ipa}</div><p class="definition">${v.definition}</p><p class="example">${v.example}</p></article>`).join('') || '<p>No words found.</p>';
  };
  filter.addEventListener('change',paint); search.addEventListener('input',paint);
  const shuffle=$('#shuffleVocab'); if(shuffle) shuffle.addEventListener('click',()=>{list.sort(()=>Math.random()-.5);paint();});
  paint();
}
function esc(s){return String(s).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));}
function renderExerciseCard(ex){
  return `<article id="chapter-${ex.chapter}" class="exercise-card" data-chapter="${ex.chapter}">
    <h2>Chapter ${ex.chapter}: ${data.chapters.find(c=>c.id===ex.chapter).title}</h2>
    <h3>1. Vocabulary</h3><div class="word-bank">${ex.vocabWords.map(w=>`<span>${w}</span>`).join('')}</div>
    ${ex.vocabQuestions.map(([q,a],i)=>`<div class="q-row"><label>${i+1}. ${q}</label><input data-answer="${esc(a)}" autocomplete="off"><span class="feedback"></span></div>`).join('')}
    <h3>2. Grammar</h3><p>${ex.grammarTitle}</p>
    ${ex.grammarQuestions.map(([q,a],i)=>`<div class="q-row"><label>${i+1}. ${q}</label><input data-answer="${esc(a)}" autocomplete="off"><span class="feedback"></span></div>`).join('')}
    <h3>3. Reading comprehension</h3>
    ${ex.comprehension.map((q,i)=>`<div class="open-q"><strong>${i+1}. ${q}</strong><textarea placeholder="Write your answer in English..."></textarea></div>`).join('')}
    <h3>4. Writing</h3><textarea placeholder="${esc(ex.writing)}"></textarea>
    <div class="progress-box"><div><strong>Checked score:</strong> <span class="score">0 / 0</span></div><div class="progress-line"><div class="progress-fill"></div></div></div>
  </article>`;
}
function checkCard(card){
  const inputs=$$('input[data-answer]',card); let ok=0;
  inputs.forEach(inp=>{
    const fb=inp.parentElement.querySelector('.feedback');
    const answer=inp.dataset.answer.trim().toLowerCase();
    const value=inp.value.trim().toLowerCase();
    if(value && value===answer){ok++; inp.classList.remove('wrong'); fb.textContent='Correct'; fb.className='feedback ok';}
    else {fb.textContent=value?'Try again':'Write an answer'; fb.className='feedback bad';}
  });
  $('.score',card).textContent=`${ok} / ${inputs.length}`;
  $('.progress-fill',card).style.width=`${inputs.length? ok/inputs.length*100:0}%`;
}
function renderExercises(){
  const wrap=$('#exerciseList'), filter=$('#exerciseFilter'); if(!wrap) return;
  fillChapterSelect(filter);
  const paint=()=>{const f=filter.value; const items=data.exercises.filter(e=>f==='all'||String(e.chapter)===f); wrap.innerHTML=items.map(renderExerciseCard).join('');};
  filter.addEventListener('change',paint); paint();
  $('#checkAll')?.addEventListener('click',()=>$$('.exercise-card').forEach(checkCard));
  $('#resetAll')?.addEventListener('click',()=>{$$('input,textarea',wrap).forEach(i=>i.value=''); $$('.feedback',wrap).forEach(f=>{f.textContent='';f.className='feedback'}); $$('.score',wrap).forEach(s=>s.textContent='0 / 0'); $$('.progress-fill',wrap).forEach(p=>p.style.width='0');});
}

document.addEventListener('DOMContentLoaded',()=>{initNav(); renderHome(); renderChapter(); renderVocab(); renderExercises();});
