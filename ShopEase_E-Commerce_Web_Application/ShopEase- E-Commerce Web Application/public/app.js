const $ = id => document.getElementById(id);
let products = [], cart = JSON.parse(localStorage.getItem('shopCart') || '[]').map(x => ({...x, id: String(x.id)}));
let category = '', searchTerm = '', token = localStorage.getItem('shopToken') || '';
let user = JSON.parse(localStorage.getItem('shopUser') || 'null');
let registerMode = false;

async function loadProducts() {
  const params = new URLSearchParams({search: searchTerm, category});
  try {
    const res = await fetch('/api/products?' + params);
    products = await res.json();
    $('resultCount').textContent = `${products.length} items`;
    $('products').innerHTML = products.length ? products.map(p => `
      <article class="product">
        <img src="${escapeHtml(p.image_url || '')}" alt="${escapeHtml(p.name)}" onerror="this.src='https://placehold.co/600x400?text=ShopEase'">
        <div class="product-info"><span class="tag">${escapeHtml(p.category)}</span><h3>${escapeHtml(p.name)}</h3>
        <p>${escapeHtml(p.description || '')}</p><div class="product-bottom"><span class="price">₹${Number(p.price).toLocaleString('en-IN')}</span>
        <button class="add" onclick="addToCart('${p.id}')">+ Add</button></div></div>
      </article>`).join('') : '<p>No products found. Try another search.</p>';
  } catch { $('products').innerHTML = '<p>Could not connect to the server. Please start the backend.</p>'; }
}
function escapeHtml(value) { return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function saveCart() { localStorage.setItem('shopCart', JSON.stringify(cart)); renderCart(); }
function addToCart(id) { const item = cart.find(x => x.id === id); if (item) item.quantity++; else cart.push({id, quantity:1}); saveCart(); }
function renderCart() {
  $('cartCount').textContent = cart.reduce((n,x)=>n+x.quantity,0);
  $('cartItems').innerHTML = cart.length ? cart.map(x => {
    const p = products.find(y=>y.id===x.id);
    return p ? `<div class="cart-row"><img src="${escapeHtml(p.image_url)}"><div><b>${escapeHtml(p.name)}</b><small>₹${Number(p.price).toLocaleString('en-IN')}</small><div class="qty"><button onclick="changeQty('${x.id}',-1)">−</button>${x.quantity}<button onclick="changeQty('${x.id}',1)">+</button></div></div></div>` : '';
  }).join('') : '<p class="muted">Your cart is empty.</p>';
  const total = cart.reduce((n,x)=>{const p=products.find(y=>y.id===x.id);return n+(p?Number(p.price)*x.quantity:0)},0);
  $('cartTotal').textContent = '₹' + total.toLocaleString('en-IN');
}
function changeQty(id, delta) { const x=cart.find(i=>i.id===id); if(x){x.quantity+=delta;if(x.quantity<1)cart=cart.filter(i=>i.id!==id);saveCart();} }
function openCart() { $('drawer').classList.add('open'); $('overlay').classList.add('show'); renderCart(); }
function openAuth() { $('authModal').classList.add('show'); $('overlay').classList.add('show'); }
function closePanels() { $('drawer').classList.remove('open'); $('authModal').classList.remove('show'); $('overlay').classList.remove('show'); }
function updateAccount() { $('accountLabel').textContent = user ? user.name.split(' ')[0] : 'Sign in'; }
$('cartBtn').onclick=openCart; $('accountBtn').onclick=()=>user?showOrders():openAuth();
$('overlay').onclick=closePanels; document.querySelectorAll('[data-close]').forEach(b=>b.onclick=closePanels);
$('search').addEventListener('input',e=>{searchTerm=e.target.value;loadProducts()});
document.querySelectorAll('.category').forEach(b=>b.onclick=()=>{document.querySelectorAll('.category').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');category=b.dataset.category;loadProducts()});
$('switchAuth').onclick=()=>{registerMode=!registerMode;$('authTitle').textContent=registerMode?'Create account':'Sign in';$('authSubmit').textContent=registerMode?'Create account':'Sign in';$('nameWrap').classList.toggle('hidden',!registerMode);$('switchText').textContent=registerMode?'Already registered?':'New here?';$('switchAuth').textContent=registerMode?'Sign in':'Create account';$('authMessage').textContent='';};
$('authForm').onsubmit=async e=>{
  e.preventDefault(); const payload={email:$('authEmail').value,password:$('authPassword').value,name:$('authName').value};
  try { const r=await fetch('/api/auth/'+(registerMode?'register':'login'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});const data=await r.json();if(!r.ok)throw new Error(data.message);
    token=data.token;user=data.user;localStorage.setItem('shopToken',token);localStorage.setItem('shopUser',JSON.stringify(user));updateAccount();closePanels();alert('Welcome, '+user.name+'!');
  } catch(err){$('authMessage').textContent=err.message;}
};
$('checkoutBtn').onclick=async()=>{
  if(!cart.length)return alert('Your cart is empty.');
  if(!token){closePanels();openAuth();return alert('Please sign in before checkout.');}
  const address=prompt('Enter your complete delivery address:');if(!address||!address.trim())return;
  try{const r=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({items:cart,address})});const data=await r.json();if(!r.ok)throw new Error(data.message);
    cart=[];saveCart();closePanels();await loadProducts();alert(`Order #${data.orderId} placed successfully! Total: ₹${Number(data.total).toLocaleString('en-IN')}`);
  }catch(err){alert(err.message);}
};
async function showOrders(){
  try{const r=await fetch('/api/orders',{headers:{Authorization:'Bearer '+token}});const orders=await r.json();if(!r.ok)throw new Error(orders.message);
    alert(orders.length?orders.map(o=>`Order #${o.id} | ₹${o.total_amount} | ${o.status} | ${new Date(o.created_at).toLocaleDateString()}`).join('\n'):'You have no orders yet.');
  }catch(e){alert(e.message);}
}
loadProducts().then(renderCart);updateAccount();
