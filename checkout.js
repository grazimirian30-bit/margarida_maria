/* Carrinho público. O pagamento é criado somente pela Edge Function do Supabase. */
(() => {
  const key = 'mm_cart_v1';
  const $ = s => document.querySelector(s);
  const money = value => Number(value || 0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
  const escape = value => String(value ?? '').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
  const read = () => { try { return JSON.parse(localStorage.getItem(key) || '[]') } catch { return [] } };
  const write = items => { localStorage.setItem(key,JSON.stringify(items)); updateBadge(); };
  const products = () => window.MM?.getProducts?.() || [];
  const open = () => { render(); $('#cartModal').classList.add('open'); document.body.classList.add('modal-open'); };
  const close = () => { $('#cartModal').classList.remove('open'); document.body.classList.remove('modal-open'); };
  const updateBadge = () => { const count = read().reduce((sum,item)=>sum + item.quantity,0); $('#cartCount').textContent=count; $('#cartTop').classList.toggle('has-items',count>0); };
  function add(id){
    const product = products().find(p=>String(p.id)===String(id));
    if(!product || Number(product.stock)<1) return window.MM?.toast?.('Produto indisponível.');
    const cart = read(), item = cart.find(x=>x.id===String(id));
    if(item){ if(item.quantity >= Number(product.stock)) return window.MM?.toast?.('Quantidade máxima em estoque.'); item.quantity++; }
    else cart.push({id:String(id),quantity:1});
    write(cart); window.MM?.toast?.('Produto adicionado ao carrinho.');
  }
  function change(id, delta){
    const cart=read(), item=cart.find(x=>x.id===id), product=products().find(p=>String(p.id)===id); if(!item) return;
    item.quantity += delta;
    if(item.quantity < 1) return remove(id);
    if(product && item.quantity > Number(product.stock)) return window.MM?.toast?.('Quantidade máxima em estoque.');
    write(cart); render();
  }
  function remove(id){ write(read().filter(x=>x.id!==id)); render(); }
  function cartDetails(){ return read().map(item=>({item,product:products().find(p=>String(p.id)===item.id)})).filter(x=>x.product); }
  function render(){
    const list=cartDetails(), root=$('#cartContent');
    if(!list.length){root.innerHTML='<div class="cart-empty"><span>🛒</span><h2>Seu carrinho está vazio</h2><p>Escolha suas peças favoritas no catálogo.</p><button class="btn primary" id="continueShopping">Ver catálogo</button></div>'; $('#continueShopping').onclick=()=>{close();$('#catalogo').scrollIntoView({behavior:'smooth'})};return;}
    const total=list.reduce((sum,{item,product})=>sum+Number(product.price)*item.quantity,0);
    root.innerHTML=`<div class="cart-head"><span class="eyebrow">Compra segura</span><h2>Seu carrinho</h2><p>Frete será combinado após a confirmação do pedido.</p></div><div class="cart-items">${list.map(({item,product})=>`<div class="cart-item"><img src="${escape(product.image)}" alt=""><div><strong>${escape(product.name)}</strong><span>${money(product.price)}</span><div class="cart-quantity"><button data-less="${escape(item.id)}" aria-label="Diminuir">−</button><b>${item.quantity}</b><button data-more="${escape(item.id)}" aria-label="Aumentar">+</button><button class="cart-remove" data-remove="${escape(item.id)}">Remover</button></div></div><strong>${money(Number(product.price)*item.quantity)}</strong></div>`).join('')}</div><div class="cart-total"><span>Subtotal</span><strong>${money(total)}</strong></div><form id="checkoutForm" class="checkout-form"><h3>Seus dados para o pedido</h3><div class="form-grid"><div class="field"><label>Nome completo</label><input id="orderName" required autocomplete="name"></div><div class="field"><label>WhatsApp</label><input id="orderPhone" required inputmode="tel" placeholder="(24) 99999-9999"></div><div class="field full"><label>E-mail</label><input id="orderEmail" required type="email" autocomplete="email"></div></div><p class="small muted">Ao continuar, você será direcionada ao Mercado Pago para pagar com Pix, cartão ou boleto.</p><button class="btn primary full-btn" id="checkoutButton" type="submit">Ir para pagamento seguro</button></form>`;
    root.querySelectorAll('[data-less]').forEach(b=>b.onclick=()=>change(b.dataset.less,-1)); root.querySelectorAll('[data-more]').forEach(b=>b.onclick=()=>change(b.dataset.more,1)); root.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>remove(b.dataset.remove)); $('#checkoutForm').onsubmit=createPayment;
  }
  async function createPayment(event){
    event.preventDefault(); const button=$('#checkoutButton');
    const customer={name:$('#orderName').value.trim(),phone:$('#orderPhone').value.trim(),email:$('#orderEmail').value.trim()};
    const items=cartDetails().map(({item})=>({product_id:item.id,quantity:item.quantity}));
    if(!items.length) return;
    if(!window.MM_SUPABASE?.url || !window.MM_SUPABASE?.key) return window.MM?.toast?.('Pagamento ainda não configurado.');
    button.disabled=true; button.textContent='Criando pagamento…';
    try {
      const response=await fetch(`${window.MM_SUPABASE.url}/functions/v1/create-payment`,{method:'POST',headers:{'Content-Type':'application/json',apikey:window.MM_SUPABASE.key,Authorization:`Bearer ${window.MM_SUPABASE.key}`},body:JSON.stringify({items,customer})});
      const data=await response.json().catch(()=>({})); if(!response.ok) throw new Error(data.error||'Não foi possível iniciar o pagamento.');
      if(!data.init_point) throw new Error('Link de pagamento não recebido.');
      window.location.assign(data.init_point);
    } catch(error) { window.MM?.toast?.(error.message||'Tente novamente.'); button.disabled=false; button.textContent='Ir para pagamento seguro'; }
  }
  $('#cartTop').onclick=open; $('#cartClose').onclick=close; $('#cartModal').onclick=e=>{if(e.target.id==='cartModal')close()};
  window.MMCheckout={add,open,clear:()=>write([])}; updateBadge();
})();
