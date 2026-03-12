// checkout.js - populates state list and fetches municipality list from Wikipedia
const states = [
  "Adrar","Chlef","Laghouat","Oum El Bouaghi","Batna","Béjaïa","Biskra","Béchar","Blida","Bouïra",
  "Tamanrasset","Tébessa","Tlemcen","Tiaret","Tizi Ouzou","Algiers","Djelfa","Jijel","Sétif","Saïda",
  "Skikda","Sidi Bel Abbès","Annaba","Guelma","Constantine","Médéa","Mostaganem","M'Sila","Mascara","Ouargla",
  "Oran","El Bayadh","Illizi","Bordj Bou Arréridj","Boumerdès","El Tarf","Tindouf","Tissemsilt","El Oued","Khenchela",
  "Souk Ahras","Tipaza","Mila","Aïn Defla","Naâma","Aïn Témouchent","Ghardaïa","Relizane","Timimoun","Bordj Badji Mokhtar",
  "Ouled Djellal","Béni Abbès","Ain Salah","Ain Guezzam","Touggourt","Djanet","El M'Ghair","El Menia"
];

const stateSelect = document.getElementById('stateSelect');
const muniSelect = document.getElementById('municipalitySelect');
const productTitle = document.getElementById('productTitle');
const form = document.getElementById('checkoutForm');
const thankYou = document.getElementById('thankYou');
// create hidden manual inputs (always shown by default in this configuration)
const stateInput = document.createElement('input');
  stateInput.type = 'text'; stateInput.id = 'stateInput'; stateInput.name = 'state'; stateInput.placeholder = 'Type state (wilaya)'; stateInput.required = true; stateInput.style.display = 'none'; stateInput.className = 'manual-input';
const muniInput = document.createElement('input');
muniInput.type = 'text'; muniInput.id = 'municipalityInput'; muniInput.name = 'municipality'; muniInput.placeholder = 'Type municipality'; muniInput.required = true; muniInput.style.display = 'none'; muniInput.className = 'manual-input';

// append manual inputs after their selects
stateSelect.parentNode.appendChild(stateInput);
muniSelect.parentNode.appendChild(muniInput);

let manualMode = true;
function setManualMode(on){
  manualMode = !!on;
  if(manualMode){
    // hide selects, show inputs
    stateSelect.style.display = 'none';
    muniSelect.style.display = 'none';
    stateInput.style.display = 'block';
    muniInput.style.display = 'block';
    // disable selects so native validation won't require them
    stateSelect.disabled = true;
    muniSelect.disabled = true;
    stateInput.disabled = false;
    muniInput.disabled = false;
    // transfer selected values to inputs for convenience
    stateInput.value = stateSelect.value || '';
    muniInput.value = muniSelect.value || '';
    manualToggleBtn.textContent = 'Use dropdowns (restore suggestions)';
  } else {
    // show selects, hide inputs
    stateSelect.style.display = '';
    muniSelect.style.display = '';
    stateInput.style.display = 'none';
    muniInput.style.display = 'none';
    // enable selects and disable manual inputs
    stateSelect.disabled = false;
    muniSelect.disabled = false;
    stateInput.disabled = true;
    muniInput.disabled = true;
    // if inputs had values, try to select matching options
    if(stateInput.value){
      const opt = Array.from(stateSelect.options).find(o=>o.value.toLowerCase()===stateInput.value.toLowerCase());
      if(opt) stateSelect.value = opt.value;
    }
    if(muniInput.value){
      const opt2 = Array.from(muniSelect.options).find(o=>o.value.toLowerCase()===muniInput.value.toLowerCase());
      if(opt2) muniSelect.value = opt2.value;
    }
    manualToggleBtn.textContent = 'Enter manually (remove suggestions)';
  }
}

// start in manual mode so guests write their wilaya and municipality; no option to restore dropdowns
setManualMode(true);

// helper: normalized state set to avoid inserting wilaya names into municipality lists
function normalizeName(n){
  return String(n).replace(/\s+/g,' ').trim().toLowerCase().replace(/[^a-z0-9\u00C0-\u024F\s\-'']/gi,'');
}
const stateSet = new Set(states.map(s=>normalizeName(s)));

// fill states
for(const s of states){
  const opt = document.createElement('option'); opt.value = s; opt.textContent = s; stateSelect.appendChild(opt);
}

// read product name from querystring
const params = new URLSearchParams(window.location.search);
const productName = params.get('product') || 'No product selected';
productTitle.textContent = decodeURIComponent(productName);

// fetch municipalities via MediaWiki API (Communes_of_Algeria page) and populate select
async function loadMunicipalities(){
  try{
    // fetch parsed HTML of the page using origin=* to allow CORS
    const api = 'https://en.wikipedia.org/w/api.php?action=parse&page=Communes_of_Algeria&format=json&prop=text&origin=*';
    const res = await fetch(api);
    const data = await res.json();
    const html = data.parse.text['*'];
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    // collect all table rows and get first cell text content
    const names = new Set();
    doc.querySelectorAll('table.wikitable, table').forEach(table => {
      table.querySelectorAll('tr').forEach(tr => {
        const td = tr.querySelector('td');
        if(td){
          const name = td.textContent.trim();
          // ignore empty or numeric and avoid adding wilaya/state names
          const nn = normalizeName(name);
          if(name && /[A-Za-z\u00C0-\u024F0-9\-\'\s]/.test(name) && !stateSet.has(nn)) names.add(name);
        }
      });
    });
    // fallback: if none found, try to parse plain text pattern
    if(names.size===0){
      // try to extract things that look like lines with pipe separators
      const matches = html.match(/\|\s*([A-Za-z\-\'\s\u00C0-\u024F]+)/g);
      if(matches) matches.forEach(m=>{
        const v = m.replace(/^\|\s*/,'');
        if(!stateSet.has(normalizeName(v))) names.add(v);
      });
    }

    // turn into sorted array
    const arr = Array.from(names).sort((a,b)=>a.localeCompare(b));
    // populate select
    muniSelect.innerHTML = '<option value="">Choose municipality</option>';
    for(const m of arr){
      const opt = document.createElement('option'); opt.value = m; opt.textContent = m; muniSelect.appendChild(opt);
    }
  }catch(err){
    console.error('Failed to load municipalities',err);
    muniSelect.innerHTML = '<option value="">Unable to load municipalities. Please type manually.</option>';
    const fallback = document.createElement('input'); fallback.placeholder='Municipality (type)'; fallback.style.marginTop='8px'; fallback.id='municipalityFallback';
    muniSelect.parentNode.appendChild(fallback);
  }
}

// cache for province -> communes mapping
const provinceCache = new Map();

async function getProvincePageTitle(state){
  // Try several common title variants (English and common forms) then fall back to search
  const candidates = [
    `${state} Province`,
    `${state} Wilaya`,
    `Wilaya of ${state}`,
    `Province of ${state}`,
    `${state} (province)`,
    `Wilaya de ${state}`,
    state
  ];
  for(const t of candidates){
    try{
      const api = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(t)}&format=json&origin=*`;
      const r = await fetch(api);
      const j = await r.json();
      if(j.query && j.query.pages){
        const pages = Object.values(j.query.pages);
        if(pages.length && pages[0].pageid && pages[0].pageid !== -1){
          return pages[0].title;
        }
      }
    }catch(e){
      // ignore and try next
    }
  }

  // fallback: opensearch
  try{
    const searchApi = `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(state + ' Province')}&limit=5&namespace=0&format=json&origin=*`;
    const sr = await fetch(searchApi); const sj = await sr.json();
    if(Array.isArray(sj) && sj[1] && sj[1].length) return sj[1][0];
  }catch(e){}

  return null;
}

async function fetchCommunesForState(state){
  if(!state) return [];
  if(provinceCache.has(state)) return provinceCache.get(state);

  // try to find a province page and parse communes
  const title = await getProvincePageTitle(state);
  if(title){
    try{
      const api = `https://en.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(title)}&format=json&prop=text&origin=*`;
      const res = await fetch(api);
      const data = await res.json();
      const html = data.parse && data.parse.text ? data.parse.text['*'] : '';
      if(html){
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');
        const names = new Set();
        const normTitle = normalizeName(title || '');
        // Look for sections that likely list communes: tables, lists, or links inside a "Communes" section
        // 1) tables with links
        doc.querySelectorAll('table.wikitable, table').forEach(table=>{
          table.querySelectorAll('a').forEach(a=>{
            const txt = a.textContent.trim();
            const n = normalizeName(txt);
            // skip if this is the province title or a wilaya/province heading
            if(txt && txt.length>1 && !stateSet.has(n) && n !== normTitle && !/\b(province|wilaya)\b/.test(n)) names.add(txt);
          });
        });
        // 2) unordered lists
        doc.querySelectorAll('ul').forEach(ul=>{
          // ignore lists that look like navboxes by checking parent classes
          if(ul.closest('.navbox')) return;
          ul.querySelectorAll('a').forEach(a=>{
            const txt = a.textContent.trim(); if(txt && txt.length>1){ const n = normalizeName(txt); if(!stateSet.has(n) && n !== normTitle && !/\b(province|wilaya)\b/.test(n)) names.add(txt); }
          });
          // also consider plain li text
          ul.querySelectorAll('li').forEach(li=>{
            const txt = li.textContent.trim(); if(txt && txt.length>1){ const v = txt.split('\n')[0].trim(); const n = normalizeName(v); if(!stateSet.has(n) && n !== normTitle && !/\b(province|wilaya)\b/.test(n)) names.add(v); }
          });
        });

        const arr = Array.from(names).filter(n=>/^[A-Za-z\u00C0-\u024F\-'\s]+$/.test(n)).sort((a,b)=>a.localeCompare(b));
        if(arr.length>0){ provinceCache.set(state, arr); return arr; }
      }
    }catch(e){
      console.warn('Failed to parse province page for', state, e);
    }
  }

  // If we couldn't get province-specific list, fall back to full list and then filter by substring as a last resort
  try{
    // ensure full list is loaded
    if(!provinceCache.has('__all__')){
      const apiAll = 'https://en.wikipedia.org/w/api.php?action=parse&page=Communes_of_Algeria&format=json&prop=text&origin=*';
      const rAll = await fetch(apiAll); const jAll = await rAll.json(); const htmlAll = jAll.parse && jAll.parse.text ? jAll.parse.text['*'] : '';
      const parser = new DOMParser(); const docAll = parser.parseFromString(htmlAll, 'text/html');
      const big = new Set();
      docAll.querySelectorAll('table.wikitable, table').forEach(table => {
        table.querySelectorAll('tr').forEach(tr => {
          const td = tr.querySelector('td');
          if(td){
            const name = td.textContent.trim();
            if(name && /[A-Za-z\u00C0-\u024F0-9\-\'\s]/.test(name) && !stateSet.has(normalizeName(name))) big.add(name);
          }
        });
      });
      provinceCache.set('__all__', Array.from(big).sort((a,b)=>a.localeCompare(b)));
    }
    const all = provinceCache.get('__all__');
    // try to filter by whether the commune contains tokens from state name
    const tokens = state.toLowerCase().split(/\s+/).filter(t=>t.length>2);
    const filtered = all.filter(m=>{
      const ml = m.toLowerCase();
      return tokens.some(t=>ml.includes(t)) || ml.includes(state.toLowerCase().replace(/[^a-z0-9]/gi,''));
    });
    // if filtered empty, just return all so user still has full options
    const result = filtered.length>0 ? filtered : all;
    provinceCache.set(state, result);
    return result;
  }catch(e){
    console.error('Fallback load failed', e);
    return [];
  }
}

// wire up state change to fetch province-specific communes
stateSelect.addEventListener('change', async ()=>{
  const state = stateSelect.value;
  if(!state){
    // if user cleared selection, show the full list again
    muniSelect.innerHTML = '<option value="">Loading municipalities…</option>';
    await loadMunicipalities();
    return;
  }
  muniSelect.innerHTML = '<option value="">Loading municipalities…</option>';
  const list = await fetchCommunesForState(state);
  if(!list || list.length===0){
    muniSelect.innerHTML = '<option value="">No municipalities found for selected state</option>';
    return;
  }
  muniSelect.innerHTML = '<option value="">Choose municipality</option>';
  for(const m of list){
    const opt = document.createElement('option'); opt.value = m; opt.textContent = m; muniSelect.appendChild(opt);
  }
});

// initial load: populate with full list so the selects have data if user switches back to dropdowns
loadMunicipalities();

form.addEventListener('submit', e=>{
  e.preventDefault();
  // simple validation already handled by required attributes
  form.classList.add('hidden');
  thankYou.classList.remove('hidden');
  // Here you could send the data to a server. For this static demo we simply show the message.
});
