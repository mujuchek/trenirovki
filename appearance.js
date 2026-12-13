// Палитра задаёт цвет элементов управления, надписей и контрастного текста на кнопках.
const PALETTES = [
  {id:'red',name:'Красный',light:['#D22B1F','#D22B1F','#fff'],dark:['#D0382D','#F0625A','#fff']},
  {id:'mint',name:'Мятный',light:['#13724e','#13724e','#fff'],dark:['#8befbb','#8befbb','#10271c']},
  {id:'blue',name:'Синий',light:['#235ebd','#235ebd','#fff'],dark:['#82b5ff','#82b5ff','#11243e']},
  {id:'yellow',name:'Жёлтый',light:['#edb827','#785400','#261b00'],dark:['#fac650','#fac650','#261b00']},
  {id:'graphite',name:'Графит',light:['#35383d','#35383d','#fff'],dark:['#e1e4e9','#e1e4e9','#16181b']}
];
const PLAN_VIEWS = [
  ['01','Классика'],
  ['02','История весов'],
  ['07','Объём тренировки']
];
function applyAppearance(root,s,dark){
  const palette=PALETTES.find(p=>p.id===s.accent)||PALETTES[0];
  const [fill,text,ink]=palette[dark?'dark':'light'];
  root.dataset.design=s.planView;
  root.dataset.tone=dark?'dark':'light';
  root.style.setProperty('--acc',fill);
  root.style.setProperty('--acc-hi',text);
  root.style.setProperty('--acc-text',text);
  root.style.setProperty('--acc-ink',ink);
}
function appearanceControls(s){
  const tone=document.documentElement.dataset.tone;
  return `<div class="section-title">Цвет интерфейса</div>
    <div class="palette" role="group" aria-label="Цвет интерфейса">
      ${PALETTES.map(p=>`<button data-act="setAccent" data-v="${p.id}" style="--chip:${p[tone][0]};--ink:${p[tone][2]}" aria-pressed="${s.accent===p.id}"><i>${s.accent===p.id?IC.check:''}</i>${p.name}</button>`).join('')}
    </div>
    <div class="section-title">Вид плана</div>
    <div class="layout-options" role="group" aria-label="Вид плана">
      ${PLAN_VIEWS.map(([key,title])=>`<button data-act="setPlanView" data-v="${key}" aria-pressed="${s.planView===key}">
        <b>${title}</b><i></i>
      </button>`).join('')}
    </div>
    <button class="open-plan" data-tab="plan">Посмотреть план <span aria-hidden="true">→</span></button>`;
}

const expandedExercises=new Set();
const hiddenCharts=new Set();
function volumeHeader(day,stats){
  let volume=0,reps=0;
  for(const e of day.exercises){
    const count=e.reps*e.done.filter(Boolean).length;
    reps+=count;
    volume+=(e.weight??0)*count;
  }
  return `<div class="day-head">
    <div class="ring" style="--pct:${stats.total?100*stats.done/stats.total:0}%">
      <strong>${stats.done}<small>/${stats.total}</small></strong><span>подходов</span>
    </div>
    <div><h2>${esc(day.title)}</h2><div class="totals">
      <div><b>${volume.toLocaleString('ru-RU')}</b> кг<small>Тоннаж</small></div>
      <div><b>${reps}</b><small>Повторения</small></div>
    </div></div></div>`;
}
function exerciseKey(name){
  return name.trim().toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ');
}
// Планы сохраняются от нового к старому. Метки времени выполнения в 1.36 нет.
// Одна точка — наибольший вес в отмеченных подходах за день плана.
function weightHistory(plan,di){
  const history=new Map();
  for(const p of [...state.plans].reverse()){
    const last=p===plan?di:p.sessions.length-1;
    for(let i=0;i<=last;i++){
      const byName=new Map();
      for(const ex of p.sessions[i].exercises){
        if(!Number.isFinite(ex.weight)||!ex.done.some(Boolean))continue;
        const key=exerciseKey(ex.name);
        byName.set(key,Math.max(ex.weight,byName.get(key)??-Infinity));
      }
      for(const [name,weight] of byName){
        if(!history.has(name))history.set(name,[]);
        const list=history.get(name);
        list.push({weight,day:i+1,plan:p.name});
        if(list.length>5)list.shift();
      }
    }
    if(p===plan)break;
  }
  return history;
}
function renderHistory(ex,history){
  const list=history.get(exerciseKey(ex.name))||[];
  const values=list.map(item=>item.weight);
  const delta=values.length>1?+(values.at(-1)-values[0]).toFixed(3):0;
  const title=list.length>1?(delta===0?'Без изменений':(delta>0?'+':'')+fmtW(delta)+' кг'):list.length?fmtW(values[0])+' кг':'';
  let content='<p class="muted small">Отметьте подход с весом, чтобы начать историю.</p>';
  if(list.length===1) content='<p class="muted small">Первая отметка сохранена. График появится после следующей тренировки с этим упражнением.</p>';
  if(list.length>1){
    const low=Math.min(...values),range=Math.max(...values)-low;
    const points=values.map((v,i)=>[26+252*i/(values.length-1),range?76-50*(v-low)/range:51]);
    const labels=list.map(p=>esc(p.plan)+' · день '+p.day+' · '+fmtW(p.weight)+' кг');
    content=`<svg viewBox="0 0 304 110" role="img" aria-label="${labels.join(', ')}">
      <path d="M26 26H278 M26 51H278 M26 76H278" stroke="var(--line-strong)" stroke-dasharray="3 4"/>
      <polygon points="26,88 ${points.join(' ')} 278,88" fill="var(--acc-soft)"/>
      <polyline fill="none" stroke="var(--acc-text)" stroke-width="2.3" points="${points.join(' ')}"/>
      ${points.map(([x,y],i)=>`<g><title>${labels[i]}</title>
        <circle cx="${x}" cy="${y}" r="3.6" stroke="var(--acc-text)" stroke-width="2" fill="${i===points.length-1?'var(--acc-text)':'var(--surface)'}"/>
        <text x="${x}" y="${y-10}" fill="var(--text)">${fmtW(values[i])}</text>
        <text x="${x}" y="104" fill="var(--muted)">День ${list[i].day}</text></g>`).join('')}
      </svg><div class="history-caption">Максимальный вес за тренировку, кг</div>`;
  }
  return `<details class="trend" data-ex="${esc(ex.id)}" ${hiddenCharts.has(ex.id)?'':'open'}>
    <summary>История веса<span>${title}</span></summary>${content}</details>`;
}
document.addEventListener('toggle',event=>{
  const el=event.target;
  if(!el.matches?.('details.trend')||!el.isConnected)return;
  if(el.open)hiddenCharts.delete(el.dataset.ex);
  else hiddenCharts.add(el.dataset.ex);
},true);
