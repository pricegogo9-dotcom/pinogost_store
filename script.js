// script.js - creates product cards and modal behavior
const products = [
  {id: 'p1', name: 'Cordless Drill', price: 59.99, desc: 'Powerful cordless drill for home and pro use.'},
  {id: 'p2', name: 'Angle Grinder', price: 39.99, desc: '1200W angle grinder for cutting and grinding.'},
  {id: 'p3', name: 'Impact Driver', price: 49.99, desc: 'High-torque impact driver for fast fastening.'},
  {id: 'p4', name: 'Jigsaw', price: 45.00, desc: 'Precision jigsaw for curves and detailed cuts.'},
  {id: 'p5', name: 'Circular Saw', price: 69.00, desc: 'Compact circular saw with safety blade guard.'},
  {id: 'p6', name: 'Workbench', price: 89.99, desc: 'Sturdy foldable workbench with clamp.'}
];

const productGrid = document.getElementById('productGrid');
const modal = document.getElementById('modal');
const modalBody = document.getElementById('modalBody');
const closeModal = document.getElementById('closeModal');

function currency(v){return '$' + v.toFixed(2)}

function renderProducts(){
  for(const p of products){
    const card = document.createElement('div');card.className='card';
    card.innerHTML = `
      <div class="thumb">🔧</div>
      <h3>${p.name}</h3>
      <p>${p.desc}</p>
      <div class="actions">
        <button class="btn" data-id="${p.id}" data-action="view">View Details</button>
        <button class="btn primary" data-id="${p.id}" data-action="buy">Add to Cart — ${currency(p.price)}</button>
      </div>
    `;
    productGrid.appendChild(card);
  }
}

productGrid.addEventListener('click', e=>{
  const btn = e.target.closest('button'); if(!btn) return;
  const id = btn.dataset.id; const action = btn.dataset.action;
  const p = products.find(x=>x.id===id);
  if(!p) return;
  if(action==='view') showModal(p);
  if(action==='buy') goToCheckout(p);
});

function showModal(product){
  modalBody.innerHTML = `<h2>${product.name}</h2><p>${product.desc}</p><p><strong>Price: ${currency(product.price)}</strong></p><div style="margin-top:12px"><button id="buyNow" class="btn primary">Add to Cart</button></div>`;
  modal.classList.remove('hidden'); modal.setAttribute('aria-hidden','false');
  document.getElementById('buyNow').onclick = ()=> goToCheckout(product);
}
closeModal.addEventListener('click', ()=>{modal.classList.add('hidden'); modal.setAttribute('aria-hidden','true');});
modal.addEventListener('click', e=>{ if(e.target===modal) { modal.classList.add('hidden'); modal.setAttribute('aria-hidden','true'); } });

function goToCheckout(product){
  // send product name via query string
  const url = new URL(window.location.href);
  const base = url.pathname.replace(/index\.html$/,'') + 'checkout.html';
  const dest = `checkout.html?product=${encodeURIComponent(product.name)}`;
  window.location.href = dest;
}

// init
renderProducts();