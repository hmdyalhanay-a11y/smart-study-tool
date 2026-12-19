(() => {
const $=s=>document.querySelector(s), statusLabels={new:'Nouveau',confirmed:'Confirmé',preparing:'En préparation',shipped:'Expédié',delivered:'Livré',cancelled:'Annulé'};
const configOK=typeof SUPABASE_URL!=='undefined'&&typeof SUPABASE_ANON_KEY!=='undefined'&&/^https?:\/\//.test(SUPABASE_URL)&&!SUPABASE_URL.includes('PASTE_')&&!SUPABASE_ANON_KEY.includes('PASTE_');
let db=null,orders=[],selected=null,channel=null;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=s=>s?new Date(s).toLocaleString('fr-FR'):'—';
const name=o=>o.answers?.['اسم العميل']||'Client sans nom';
const phone=o=>o.answers?.['الهاتف']||'—';
const email=o=>o.answers?.['البريد الإلكتروني']||'—';
function showLogin(msg=''){ $('#login').classList.remove('hidden');$('#app').classList.add('hidden');$('#loginMsg').textContent=msg; }
function showApp(user){$('#login').classList.add('hidden');$('#app').classList.remove('hidden');$('#adminEmail').textContent=user.email||'';}
async function authorize(session){
 if(!session?.user)return false;
 const {data,error}=await db.rpc('is_vexoo_admin');
 if(error||data!==true){await db.auth.signOut();showLogin('Ce compte ne possède pas les droits administrateur.');return false}
 showApp(session.user);await loadOrders();subscribe();return true;
}
async function loadOrders(){
 const {data,error}=await db.from('orders').select('id,order_number,created_at,updated_at,status,answers,admin_note').order('created_at',{ascending:false});
 if(error){showLogin('Erreur de chargement : '+error.message);return}
 orders=data||[];render();
}
function renderTable(rows,host){
 if(!rows.length){host.innerHTML='<div class="empty">Aucune demande pour le moment.</div>';return}
 host.innerHTML=`<table><thead><tr><th>N°</th><th>Client / Projet</th><th>Contact</th><th>Date</th><th>Statut</th><th></th></tr></thead><tbody>${rows.map(o=>`<tr><td>#${esc(o.order_number??String(o.id).slice(0,8))}</td><td><b>${esc(name(o))}</b><br><span class="muted">${esc(o.answers?.['اسم المشروع']||'')}</span></td><td>${esc(phone(o))}<br><span class="muted">${esc(email(o))}</span></td><td>${esc(date(o.created_at))}</td><td><span class="status ${esc(o.status||'new')}">${esc(statusLabels[o.status||'new']||o.status)}</span></td><td><button class="row-btn" data-open="${esc(o.id)}">Détails</button></td></tr>`).join('')}</tbody></table>`;
 host.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>openDetail(b.dataset.open));
}
function render(){
 const count=k=>orders.filter(o=>(o.status||'new')===k).length;
 $('#total').textContent=orders.length;$('#newCount').textContent=count('new');$('#confirmed').textContent=count('confirmed');
 $('#working').textContent=count('preparing')+count('shipped');$('#done').textContent=count('delivered');$('#cancelled').textContent=count('cancelled');
 $('#newBadge').textContent=count('new');
 renderTable(orders.slice(0,8),$('#recent'));applyFilters();
}
function applyFilters(){
 const q=$('#search').value.trim().toLocaleLowerCase(),st=$('#filter').value;
 const rows=orders.filter(o=>{
  const a=o.answers||{},hay=[name(o),phone(o),email(o),o.order_number,...Object.values(a)].join(' ').toLocaleLowerCase();
  return (!q||hay.includes(q))&&(st==='all'||(o.status||'new')===st)
 });
 renderTable(rows,$('#ordersTable'));
}
function openDetail(id){
 selected=orders.find(o=>o.id===id);if(!selected)return;
 const a=selected.answers||{};$('#detailTitle').textContent='Demande #'+(selected.order_number??String(id).slice(0,8));
 $('#detailStatus').value=selected.status||'new';$('#detailMsg').textContent='';
 $('#detailBody').innerHTML=`<p class="muted">Reçue le ${esc(date(selected.created_at))} · Modifiée le ${esc(date(selected.updated_at))}</p><div class="info-grid">${Object.entries(a).map(([k,v])=>`<div class="info"><small>${esc(k)}</small><div>${esc(Array.isArray(v)?v.join(', '):v)}</div></div>`).join('')}</div>${selected.admin_note?`<div class="info" style="margin-top:12px"><small>Note interne</small><div>${esc(selected.admin_note)}</div></div>`:''}`;
 $('#detail').classList.remove('hidden');
}
async function saveStatus(){
 if(!selected)return;const status=$('#detailStatus').value;
 const {error}=await db.from('orders').update({status,updated_at:new Date().toISOString()}).eq('id',selected.id);
 if(error){$('#detailMsg').textContent=error.message;return}
 $('#detailMsg').textContent='Statut enregistré.';await loadOrders();selected=orders.find(o=>o.id===selected?.id)||null;
}
async function deleteSelected(){
 if(!selected||!confirm('Supprimer définitivement cette demande ?'))return;
 const id=selected.id;const {error}=await db.from('orders').delete().eq('id',id);
 if(error){$('#detailMsg').textContent=error.message;return}
 $('#detail').classList.add('hidden');selected=null;await loadOrders();
}
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function exportRows(){
 const q=$('#search').value.trim().toLowerCase(),st=$('#filter').value;
 return orders.filter(o=>{const a=o.answers||{},hay=[name(o),phone(o),email(o),o.order_number,...Object.values(a)].join(' ').toLowerCase();return(!q||hay.includes(q))&&(st==='all'||(o.status||'new')===st)});
}
function csv(){
 const rows=exportRows(),keys=['Numéro','Date','Statut','Nom','Téléphone','Email','Réponses'];
 const quote=v=>'"'+String(v??'').replace(/"/g,'""').replace(/[\r\n]+/g,' ')+'"';
 const lines=[keys.map(quote).join(';'),...rows.map(o=>[o.order_number,date(o.created_at),statusLabels[o.status||'new'],name(o),phone(o),email(o),JSON.stringify(o.answers||{})].map(quote).join(';'))];
 download(new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'}),'vexoo-demandes.csv');
}
function subscribe(){
 if(channel)db.removeChannel(channel);
 channel=db.channel('vexoo-admin-orders').on('postgres_changes',{event:'*',schema:'public',table:'orders'},()=>loadOrders()).subscribe();
}
$('#loginForm').addEventListener('submit',async e=>{
 e.preventDefault();if(!configOK){showLogin('Configurez SUPABASE_URL et SUPABASE_ANON_KEY dans config.js.');return}
 $('#loginMsg').textContent='Connexion…';
 const {data,error}=await db.auth.signInWithPassword({email:$('#email').value.trim(),password:$('#password').value});
 if(error){showLogin('Identifiants incorrects ou connexion impossible.');return}
 await authorize(data.session);
});
$('#logout').onclick=async()=>{if(channel)await db.removeChannel(channel);await db.auth.signOut();orders=[];$('#ordersTable').innerHTML='';$('#recent').innerHTML='';showLogin()};
$('#refresh').onclick=loadOrders;$('#search').oninput=applyFilters;$('#filter').onchange=applyFilters;
$('#csv').onclick=csv;$('#json').onclick=()=>download(new Blob([JSON.stringify(exportRows(),null,2)],{type:'application/json'}),'vexoo-demandes.json');
$('#closeDetail').onclick=()=>$('#detail').classList.add('hidden');$('#saveStatus').onclick=saveStatus;$('#deleteOrder').onclick=deleteSelected;
function route(){const ordersPage=location.hash==='#orders';$('#dashboardView').classList.toggle('hidden',ordersPage);$('#ordersView').classList.toggle('hidden',!ordersPage);$('#pageTitle').textContent=ordersPage?'Demandes':'Vue d’ensemble';document.querySelectorAll('[data-nav]').forEach(a=>a.classList.toggle('active',a.dataset.nav===(ordersPage?'orders':'dashboard')))}
window.addEventListener('hashchange',route);route();
if(configOK&&window.supabase){db=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);db.auth.getSession().then(({data})=>authorize(data.session));db.auth.onAuthStateChange((_event,session)=>{if(!session)showLogin()})}
else showLogin('Supabase n’est pas encore configuré.');
})();