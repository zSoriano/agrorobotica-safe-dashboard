// ============================
// ===== Helpers e estado =====
// ============================
function fmtInt(x){const n=Math.round(x||0);return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g,'.')}
function last(a,n){return a.slice(Math.max(0,a.length-n))}
function norm(s){return (s||"").toString().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'')}
function filledVals(a){ return (a||[]).filter(v => v!==null && v!=='' && !(typeof v==='number' && Number.isNaN(v))); }
function showErr(msg){ const box=document.getElementById('err'); if(!box) return; box.style.display='block'; box.innerHTML=msg; }
function clearErr(){ const box=document.getElementById('err'); if(!box) return; box.style.display='none'; box.innerHTML=''; }

let FULL=null, CUR=null; let QUIMICO_NAME="Químico";

// ===========================================
// ===== UI: donut dos cards de resumo =======
// ===========================================
function donut(pct){
  const p=Math.max(0,Math.min(100, pct)); const r=48, C=2*Math.PI*r, d=C*p/100, g=C-d;
  return '<svg width="120" height="120" viewBox="0 0 140 140">'
    + '<circle cx="70" cy="70" r="'+r+'" fill="none" stroke="#e9efe9" stroke-width="12"/>'
    + '<circle class="fg" cx="70" cy="70" r="'+r+'" fill="none" stroke="var(--brand)" stroke-width="12" stroke-linecap="round" transform="rotate(-90 70 70)" stroke-dasharray="'+d.toFixed(2)+' '+g.toFixed(2)+'" stroke-dashoffset="0"/>'
    + '<text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-size="18" font-weight="800">'+Math.round(p)+'%</text>'
    + '</svg>';
}

// ===========================================
// ===== Cards de resumo =====================
// ===========================================
function buildResumoCard(stage,proc,total,isQ,base){
  let pct, desc, rest;
  if(isQ){
    pct = base>0 ? (proc/base*100) : 0;
    desc = base>0 ? (fmtInt(proc)+' / '+fmtInt(base)+' análises') : (fmtInt(proc)+' análises');
    rest = base>0 ? Math.max(0, base - Math.min(proc, base)) : null;
    return '<div class="card card-resumo"><div class="ring">'+donut(pct)+'</div>'
      + '<div><div class="title">'+stage+'</div><div class="desc">'+desc+'</div>'
      + '<div class="rest">'+(base>0? ('Restante: '+fmtInt(rest)+' — <b>'+Math.round(pct)+'%</b>') : 'Defina a base no Index/Excel')+'</div></div></div>';
  } else {
    const procCap = Math.min(proc, total), restV=Math.max(0,total-proc);
    pct = total>0 ? (procCap/total*100) : 0;
    return '<div class="card card-resumo"><div class="ring">'+donut(pct)+'</div>'
      + '<div><div class="title">'+stage+'</div><div class="desc">'+fmtInt(procCap)+' / '+fmtInt(total)+' amostras</div>'
      + '<div class="rest">Restante: '+fmtInt(restV)+' — <b>'+Math.round(pct)+'%</b></div></div></div>';
  }
}

function renderResumo(){
  const grid=document.getElementById('grid-resumo'); if(!grid) return;
  grid.innerHTML='';
  CUR.stages.forEach(st=>{
    const arr=CUR.series[st]||[]; const proc=arr.reduce((a,b)=>a+(+b||0),0);
    const isQ = norm(st) === norm(QUIMICO_NAME);
    const html = buildResumoCard(st,proc,(CUR.total||0),isQ,FULL.base_quimico||0);
    const wrap=document.createElement('div'); wrap.innerHTML=html.trim();
    grid.appendChild(wrap.firstChild);
  });
}

// ===========================================
// ===== KPIs (recompute) ====================
// ===========================================
function recompute(stage){
  const total=CUR.total||0; const arr=CUR.series[stage]?CUR.series[stage].slice():[];
  const proc=arr.reduce((a,b)=>a+(+b||0),0);
  const isQ = norm(stage) === norm(QUIMICO_NAME);

  const lblPT = document.getElementById('label-pt');
  const lblPct = document.getElementById('label-pct');
  if(lblPT) lblPT.textContent = isQ ? "Análises / Base (análises)" : "Processadas / Total";
  if(lblPct) lblPct.textContent = isQ ? "% (análises ÷ base)" : "% concluído";

  let pct, displayPT, restDisplay;
  if(isQ){
    const base = FULL.base_quimico || 0;
    pct = base>0 ? (proc/base*100) : 0;
    displayPT = base>0 ? (fmtInt(proc)+" / "+fmtInt(base)) : (fmtInt(proc)+" análises");
    restDisplay = base>0 ? fmtInt(Math.max(0, base - Math.min(proc, base))) : "—";
  } else {
    const procCap=Math.min(proc,total);
    pct= total>0 ? (procCap/total*100) : 0;
    displayPT = fmtInt(procCap)+" / "+fmtInt(total);
    restDisplay = fmtInt(Math.max(0,total - proc));
  }

  const fg=document.getElementById('kpi-fg');
  if(fg){
    const r=parseFloat(fg.getAttribute('r')); const C=2*Math.PI*r;
    const ringPct=Math.max(0,Math.min(100,pct)); const dash=C*ringPct/100; const gap=C-dash;
    fg.setAttribute('stroke-dasharray', dash.toFixed(2)+' '+gap.toFixed(2));
    fg.setAttribute('stroke-dashoffset','0');
  }
  const t=document.getElementById('kpi-pct-txt'); if(t) t.textContent=Math.round(pct)+'%';
  const title=document.getElementById('title-atividade'); if(title) title.textContent='KPIs — '+stage;
  const vp=document.getElementById('kpi-pct'); if(vp) vp.textContent=Math.round(pct)+'%';
  const vpt=document.getElementById('kpi-pt'); if(vpt) vpt.textContent=displayPT;
  const vrest=document.getElementById('kpi-rest'); if(vrest) vrest.textContent=restDisplay;

  const l7=last(arr,7); const l7f = filledVals(l7);
  const avg7 = l7f.length ? l7f.reduce((a,b)=>a+(+b||0),0)/l7f.length : 0;
  const p7=last(arr.slice(0,Math.max(0,arr.length-7)),7); const p7f = filledVals(p7);
  const avgp = p7f.length ? p7f.reduce((a,b)=>a+(+b||0),0)/p7f.length : 0;
  const varSem=avgp>0?((avg7-avgp)/avgp*100):0;
  const eta=avg7>0
    ? Math.ceil((isQ
        ? (FULL.base_quimico ? Math.max(0,FULL.base_quimico-Math.min(proc,FULL.base_quimico)) : 0)
        : Math.max(0,total-Math.min(proc,total))
      )/avg7)
    : null;

  const vavg=document.getElementById('kpi-media7'); if(vavg) vavg.textContent=avg7>0?fmtInt(avg7):'—';
  const vvar=document.getElementById('kpi-var'); if(vvar) vvar.textContent=avgp>0?(varSem.toFixed(1)+'%'):'—';
  const veta=document.getElementById('kpi-eta'); if(veta) veta.textContent=(eta!=null?eta+' d':'—');
}

// ===========================================
// ===== Filtro por data =====================
// ===========================================
function applyFilterRange(s,e){
  const min=new Date(FULL.dates[0]), max=new Date(FULL.dates[FULL.dates.length-1]);
  let S=s?new Date(s):min, E=e?new Date(e):max; if(S&&E&&E<S){const t=S;S=E;E=t}
  const keep=[]; for(let i=0;i<FULL.dates.length;i++){const d=new Date(FULL.dates[i]); if((!S||d>=S)&&(!E||d<=E)) keep.push(i) }
  const fDates=keep.map(i=>FULL.dates[i]); const fSeries={}; FULL.stages.forEach(st=>{fSeries[st]=keep.map(i=>FULL.series[st][i])});
  CUR={total:FULL.total,dates:fDates,stages:FULL.stages.slice(),series:fSeries,period_ini:(fDates[0]||null),period_fim:(fDates.length?fDates[fDates.length-1]:null)};
}

// ===========================================
// ===== Parsing de datas (Excel/strings) ====
// ===========================================
function tryParseDate(v){
  if(typeof v==="number"){
    const serial=v; const utc_days = Math.floor(serial - 25569); const utc_value = utc_days * 86400; const date_info = new Date(utc_value * 1000);
    return new Date(date_info.getUTCFullYear(), date_info.getUTCMonth(), date_info.getUTCDate());
  }
  const s=String(v||"").trim();
  const m = s.match(/^(\d{1,2})[\/\.\-](\d{1,2})[\/\.\-](\d{2,4})$/);
  if(m){ const dd=+m[1], mm=+m[2], yyyy=(m[3].length===2 ? (2000+ +m[3]) : +m[3]); return new Date(yyyy,mm-1,dd); }
  const d=new Date(s); if(!isNaN(d)) return d;
  return null;
}

// =====================================================
// ===== Parse do Workbook (XLSX) — séries + fallback ==
// =====================================================
function parseUpload(wb){
  // escolhe "Dados" se existir; caso contrário, primeira aba
  let sh = wb.SheetNames.find(n=> n && String(n).toLowerCase()==="dados") || wb.SheetNames[0];
  const ws = wb.Sheets[sh];
  const A = XLSX.utils.sheet_to_json(ws, {header:1, defval:""});
  if(A.length===0) throw new Error("Planilha vazia");

  // header
  let headerRow = 0;
  while(headerRow < A.length && A[headerRow].filter(x=>String(x).trim()!=="").length==0) headerRow++;
  const headers = (A[headerRow]||[]).map(x=>String(x).trim());
  const headersNorm = headers.map(h=>norm(h));

  // coluna Data
  let idxData = headersNorm.findIndex(h=> h.startsWith('data') || ['dia','date','dt'].includes(h));
  if(idxData<0) throw new Error("Coluna 'Data' não encontrada. Renomeie a coluna de datas para 'Data'.");

  // mapear colunas
  const stagesIdx = [];
  let idxAbertura = -1, idxQuimico = -1;
  headers.forEach((h,i)=>{
    if(i===idxData) return;
    const k = norm(h);
    if(k==='abertura') idxAbertura = i;
    if(k==='quimico')  idxQuimico  = i;
    if(k) stagesIdx.push(i);
  });

  const rows = A.slice(headerRow+1);
  const dataRows = [];
  let total_amostras=0, base_quimico=0;

  // helper p/ pegar números em uma linha
  function numericCellsFromRow(r){
    return stagesIdx.map(i => Number(r[i]))
      .filter(v => Number.isFinite(v) && v >= 0);
  }

  for(const r of rows){
    const raw = r[idxData];
    const key = norm(String(raw||"").trim());

    // Linhas de controle:
    if(key === 'total' || key === 'totais'){
      let val = 0;
      if (idxAbertura >= 0) {
        const cand = Number(r[idxAbertura]);
        if (Number.isFinite(cand) && cand > 0) val = cand;
      }
      if (val <= 0) { // pega maior número da linha
        const nums = numericCellsFromRow(r);
        if (nums.length) val = Math.max(...nums);
      }
      if (val > 0) total_amostras = val;
      continue;
    }
    if(key.startsWith('base')){
      let base = 0;
      if (idxQuimico >= 0) {
        const cand = Number(r[idxQuimico]);
        if (Number.isFinite(cand) && cand > 0) base = cand;
      }
      if (base <= 0) {
        const nums = numericCellsFromRow(r);
        if (nums.length) base = Math.max(...nums);
      }
      base_quimico = base || 0;
      continue;
    }
    if(key==='percentual' || key==='percentuais' || key==='porcentagem'){ continue; }

    // Dados diários
    const dt = tryParseDate(raw);
    if(!dt) continue;
    const obj = {"Data": dt};
    stagesIdx.forEach(i=>{
      const cell = r[i];
      const isBlank = (cell === "" || cell === null || typeof cell === "undefined");
      obj[headers[i]] = isBlank ? null : (Number(cell) || 0);
    });
    dataRows.push(obj);
  }

  if(dataRows.length===0) throw new Error("Nenhuma linha de dados válida após o cabeçalho.");

  // ordenar e montar séries
  dataRows.sort((a,b)=> a.Data - b.Data);
  const dates = dataRows.map(o=> o.Data.toISOString().slice(0,10));
  const stages = stagesIdx.map(i=> headers[i]);
  const series = {};
  stages.forEach(s=> {
    series[s] = dataRows.map(o=> (o[s]===null || typeof o[s]==="undefined") ? null : (Number(o[s])||0));
  });

  // se não achou TOTAL, faz fallback coerente
  if(total_amostras<=0){
    if(idxAbertura>=0) total_amostras = (series[headers[idxAbertura]]||[]).reduce((a,b)=>a+(+b||0),0);
    else if(stages.length) total_amostras = (series[stages[0]]||[]).reduce((a,b)=>a+(+b||0),0);
  }

  // sanity
  const hasAnyNumber = stages.some(s => (series[s]||[]).some(v => typeof v === 'number' && !Number.isNaN(v)));
  if (!hasAnyNumber) throw new Error("Aba carregada, mas sem valores numéricos abaixo do cabeçalho.");

  return { total: total_amostras||0, dates, stages, series,
           period_ini: dates[0]||null, period_fim: dates[dates.length-1]||null,
           base_quimico: base_quimico||0 };
}

// ===========================================
// ===== Hidratar UI =========================
// ===========================================
function hydrate(parsed){
  FULL = parsed; CUR = JSON.parse(JSON.stringify(parsed));
  const dS=document.getElementById('dateStart'), dE=document.getElementById('dateEnd');
  if(dS&&dE){
    dS.min=FULL.period_ini||''; dS.max=FULL.period_fim||''; dE.min=FULL.period_ini||''; dE.max=FULL.period_fim||'';
    dS.value=FULL.period_ini||''; dE.value=FULL.period_fim||'';
  }
  const sel=document.getElementById('sel'); if(sel){ sel.innerHTML='';
    FULL.stages.forEach(s=>{const o=document.createElement('option'); o.value=s; o.textContent=s; sel.appendChild(o)});
    sel.value = FULL.stages.includes('Abertura') ? 'Abertura' : FULL.stages[0];
    sel.onchange = (e)=> recompute(e.target.value);
  }
  const btnApply=document.getElementById('apply'), btnClear=document.getElementById('clear');
  if(btnApply) btnApply.onclick = ()=>{ applyFilterRange(dS?.value,dE?.value); renderResumo(); if(sel) recompute(sel.value); };
  if(btnClear) btnClear.onclick = ()=>{ if(dS) dS.value=FULL.period_ini||''; if(dE) dE.value=FULL.period_fim||''; applyFilterRange(dS?.value,dE?.value); renderResumo(); if(sel) recompute(sel.value); };
  clearErr(); applyFilterRange(dS?.value,dE?.value); renderResumo(); if(sel) recompute(sel.value);
}

// ===========================================
// ===== Upload local (opcional) =============
// ===========================================
document.addEventListener('DOMContentLoaded', () => {
  const fileEl = document.getElementById('fileInput');
  if (!fileEl) return;
  fileEl.addEventListener('change', async (e)=>{
    const f=e.target.files[0]; if(!f) return;
    try{
      const buf = await f.arrayBuffer();
      const wb = XLSX.read(buf, {type:"array"});
      const parsed = parseUpload(wb);
      hydrate(parsed);
    }catch(err){
      showErr("Erro ao processar o arquivo: "+(err.message||err));
    }
  });
});

// =====================================================================
// ============== Google Sheets: Catálogo (Index) + Polling ============
// =====================================================================

// ---- CONFIG ----
const SPREADSHEET_ID = '1kX4mCRQtNgX5-TaWBkzUvkI7i2-IgnRG'; // ID da planilha
const INDEX_SHEET   = 'Index';                                // colunas: Fazenda | Aba | Total | Analise
const REFRESH_MS    = 5000;                                   // intervalo de atualização

// ---- Helpers GViz (JSONP) ----
function gvizURL_forSheet(sheetName){
  const base = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/gviz/tq`;
  const params = `tqx=out:json&headers=1&sheet=${encodeURIComponent(sheetName)}`;
  return `${base}?${params}`;
}

function gvizFetch(sheetName){
  return new Promise((resolve, reject) => {
    try {
      window.google = window.google || {};
      window.google.visualization = window.google.visualization || {};
      window.google.visualization.Query = window.google.visualization.Query || {};
      const cbName = 'setResponse';
      window.google.visualization.Query[cbName] = function(payload){
        try{
          if(!payload || payload.status !== 'ok') throw new Error('Resposta inválida do GViz');
          resolve(payload);
        }catch(e){ reject(e); }
        finally{
          if(scriptEl && scriptEl.parentNode) scriptEl.parentNode.removeChild(scriptEl);
          delete window.google.visualization.Query[cbName];
        }
      };
      const scriptEl = document.createElement('script');
      scriptEl.src = gvizURL_forSheet(sheetName);
      scriptEl.onerror = () => reject(new Error('Falha de rede ao baixar GViz'));
      document.head.appendChild(scriptEl);
    } catch(e){ reject(e); }
  });
}

function gvizToAOA(gviz){
  const t = gviz.table;
  const headers = t.cols.map(c => c.label || c.id || '');

  // Prioriza valor bruto numérico; usa .f apenas quando não-numérico
  function fmt(cell) {
    if (!cell) return null;
    if (cell.v instanceof Date) {
      const d = cell.v; const dd=String(d.getDate()).padStart(2,'0'); const mm=String(d.getMonth()+1).padStart(2,'0'); const yy=d.getFullYear();
      return `${dd}/${mm}/${yy}`;
    }
    if (typeof cell.v === 'number' && Number.isFinite(cell.v)) return cell.v;
    if (cell.f != null && cell.f !== '') return cell.f;
    return cell.v;
  }

  const rows = t.rows.map(r => (r.c || []).map(fmt));
  const rowsClean = rows.filter(r => r.some(x => x !== null && x !== ''));
  return [headers, ...rowsClean];
}

// ---- Catálogo: lê Index e popula o seletor ----
async function loadCatalog(){
  const payload = await gvizFetch(INDEX_SHEET);
  const aoa = gvizToAOA(payload);
  const headersRaw = (aoa[0]||[]);
  const H = headersRaw.map(h => norm(String(h||''))); // cabeçalhos normalizados

  // acha índice do cabeçalho por vários sinônimos
  function findCol(cands){
    for(const c of cands){
      const nc = norm(c);
      const i = H.findIndex(h => h===nc || h.startsWith(nc));
      if(i>=0) return i;
    }
    return -1;
  }

  const iFaz   = findCol(['fazenda','farm','cliente','unidade']);
  const iAba   = findCol(['aba','sheet','planilha','guia','tab']);
  const iTotal = findCol(['total','totalamostras','total_amostras','total_amostra','totalgeral']);
  // >>> importante: ler "Analise"/"Análise" (e variações) para a base do Químico
  const iBase  = findCol(['analise','análise','analises','análises','base_analise','base análise','base_analises','base análises','base_quimico','base_química','base']);

  if(iFaz<0 || iAba<0) {
    throw new Error("Aba 'Index' precisa ter colunas de fazenda e aba (ex.: 'Fazenda' e 'Aba').");
    }

  // Parser tolerante a milhar/decimal
  function toNumberLoose(x){
    if (typeof x === 'number') return x;
    if (x == null) return NaN;
    let s = String(x).trim();
    if (s === '') return NaN;
    s = s.replace(/\s+/g,'');
    if (s.includes(',') && s.includes('.')) s = s.replace(/\./g,'').replace(',', '.');
    else s = s.replace(',', '.');
    const n = Number(s);
    return Number.isFinite(n) ? n : NaN;
  }

  const items = aoa.slice(1).map(r => {
    const faz = String(r[iFaz] ?? '').trim();
    const aba = String(r[iAba] ?? '').trim();
    const tot = (iTotal>=0 ? toNumberLoose(r[iTotal]) : NaN);
    const bas = (iBase >=0 ? toNumberLoose(r[iBase])  : NaN);
    return { fazenda:faz, aba, total: Number.isFinite(tot)?tot:undefined, base: Number.isFinite(bas)?bas:undefined };
  }).filter(x => x.fazenda && x.aba);

  if(!items.length) throw new Error("Aba 'Index' sem linhas de dados.");
  return items;
}

function fillFarmSelector(items){
  const sel = document.getElementById('sheetSel');
  if(!sel) return;
  sel.innerHTML = '';
  items.forEach(it => {
    const opt = document.createElement('option');
    opt.value = it.aba;
    opt.textContent = it.fazenda;
    if (typeof it.total === 'number') opt.dataset.total = String(it.total);
    if (typeof it.base  === 'number') opt.dataset.base  = String(it.base);
    sel.appendChild(opt);
  });
}

// ---- Carrega uma aba e aplica override de total/base do Index ----
async function loadAndHydrateFor(meta){
  const payload = await gvizFetch(meta.sheet);
  const aoa = gvizToAOA(payload);
  if(!aoa || aoa.length<2) throw new Error(`Aba "${meta.sheet}" sem dados ou cabeçalho.`);

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, meta.sheet);
  const parsed = parseUpload(wb);

  // prioridade: valores vindos do Index
  if (typeof meta.total === 'number' && Number.isFinite(meta.total) && meta.total>0) {
    parsed.total = meta.total;
  }
  if (typeof meta.base === 'number' && Number.isFinite(meta.base) && meta.base>0) {
    parsed.base_quimico = meta.base; // <- usado apenas quando atividade = Químico
  }

  hydrate(parsed);
  const selAtv = document.getElementById('sel');
  if (selAtv) recompute(selAtv.value);
}

// ---- Polling por fazenda selecionada ----
let POLL = null;
let CURRENT_META = null;

function startPolling(meta){
  if(POLL) { clearInterval(POLL); POLL = null; }
  CURRENT_META = meta;
  const tick = async () => {
    try{
      clearErr();
      await loadAndHydrateFor(CURRENT_META);
    }catch(e){ showErr(e.message || e); }
  };
  tick(); // roda imediatamente
  POLL = setInterval(tick, REFRESH_MS);
}

// ---- Inicialização: catálogo + eventos ----
document.addEventListener('DOMContentLoaded', async function() {
  try {
    // esconder uploader quando usando Google Sheets
    const up = document.querySelector('.uploader'); if (up) up.style.display = 'none';

    const items = await loadCatalog();
    fillFarmSelector(items);

    const farmSel   = document.getElementById('sheetSel');
    const farmNameEl= document.getElementById('farmName');

    function getCurrentMeta(){
      const opt = farmSel.options[farmSel.selectedIndex];
      const tAttr = opt?.dataset?.total;
      const bAttr = opt?.dataset?.base;
      return {
          sheet: opt.value,
          total: (tAttr !== undefined) ? Number(tAttr) : undefined,
          base:  (bAttr !== undefined) ? Number(bAttr) : undefined,
      };
    }

    function updateFarmName(){
      const opt = farmSel ? farmSel.options[farmSel.selectedIndex] : null;
      if(farmNameEl && opt) farmNameEl.textContent = opt.textContent;
    }

    if(farmSel && farmSel.options.length){
      updateFarmName();
      startPolling(getCurrentMeta());
      farmSel.onchange = () => { updateFarmName(); startPolling(getCurrentMeta()); };
    } else {
      // fallback: usa a 1ª linha do Index
      const first = items[0];
      const meta = { sheet:first.aba, total:first.total, base:first.base };
      startPolling(meta);
      if(farmNameEl) farmNameEl.textContent = first.fazenda;
    }
  } catch(e) {
    showErr("Erro ao carregar catálogo (Index): " + (e.message || e));
  }
});
