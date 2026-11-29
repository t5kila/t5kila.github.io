(()=>'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
let platform='TikTok', current=null;
const store={read:k=>JSON.parse(localStorage.getItem(k)||'[]'),write:(k,v)=>localStorage.setItem(k,JSON.stringify(v))};

function cleanTarget(value){return value.trim().replace(/^@/,'').replace(/https?:\/\/[^\/]+\//,'').replace(/[/?#].*$/,'')||'unknown';}
function statusFor(value){if(!value)return 'Unknown';if(/deleted|remove|banned/i.test(value))return 'Confirmed Banned';if(/suspended/i.test(value))return 'Confirmed Suspended';return 'Active';}
function statusClass(status){if(status.includes('Banned')||status.includes('Deleted'))return 'status-ban';if(status.includes('Unknown')||status.includes('Unavailable'))return 'status-unavailable';return 'status-active';}
function timeNow(){return new Date().toLocaleString([],{hour:'2-digit',minute:'2-digit',month:'short',day:'numeric'})}
function initials(name){return name.slice(0,2).toUpperCase()}

function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('show'),2600)}
function escapeText(value){const el=document.createElement('span');el.textContent=value;return el.innerHTML}

function switchView(name){$$('.view').forEach(v=>v.classList.toggle('active',v.id===name+'View'));$$('.nav-item').forEach(n=>n.classList.toggle('active',n.dataset.view===name));const title={dashboard:'Dashboard',monitoring:'Monitoring',history:'History'}[name];$('#pageTitle').textContent=title;$('.sidebar').classList.remove('open')}

function row(item,type){const status=item.status||'Active';return `<div class="${type==='monitor'?'monitor-row':'history-row'}"><div class="avatar">${escapeText(initials(item.target))}</div><div class="row-main"><strong>@${escapeText(item.target)}</strong><small>${escapeText(item.platform)} · ${escapeText(item.time)}</small></div><span class="status-pill ${statusClass(status)}">${statusClass(status)==='status-active'?'●':'○'} ${escapeText(status)}</span>${type==='monitor'?'<div class="row-actions"><button class="stop-button" data-stop="'+escapeText(item.id)+'">Stop</button></div>':''}`+'</div>'}

function render(){const history=store.read('sentinel_history'),monitors=store.read('sentinel_monitors');$('#statMonitors').textContent=monitors.length;$('#statChecks').textContent=history.length;$('#statChanges').textContent=history.filter(h=>h.changed).length;$('#monitorCount').textContent=monitors.length;
 const rh=$('#recentHistory');rh.innerHTML=history.length?history.slice(0,4).map(h=>row(h,'history')).join(''):'<div class="empty"><span>◷</span><p>No checks yet</p><small>Your recent account checks will appear here.</small></div>';
 const dm=$('#dashboardMonitoring');dm.innerHTML=monitors.length?monitors.slice(0,4).map(m=>row(m,'monitor')).join(''):'<div class="empty"><span>◉</span><p>Nothing is monitored</p><small>Add a target to begin tracking.</small></div>';
 const ml=$('#monitoringList');ml.innerHTML=monitors.length?monitors.map(m=>row(m,'monitor')).join(''):'<div class="empty"><span>◉</span><p>No active monitors</p><small>Verify a target and enable monitoring.</small></div>';
 const hl=$('#historyList');hl.innerHTML=history.length?history.map(h=>row(h,'history')).join(''):'<div class="empty"><span>◷</span><p>No history yet</p><small>Account checks are saved locally in this browser.</small></div>';
 $$('[data-stop]').forEach(b=>b.onclick=()=>stopMonitor(b.dataset.stop));}

function stopMonitor(id){const monitors=store.read('sentinel_monitors').filter(m=>m.id!==id);store.write('sentinel_monitors',monitors);render();toast('Monitoring stopped')}

function openModal(item){current=item;const status=item.status||'Active';$('#reportTitle').textContent=`${item.platform} report`;$('#reportContent').innerHTML=`<div class="report-grid"><div class="report-item"><small>USERNAME</small><strong>@${escapeText(item.target)}</strong></div><div class="report-item"><small>STATUS</small><strong>${statusClass(status)} ? '' : ''}${escapeText(status)}</strong></div><div class="report-item"><small>PROFILE URL</small><strong>Public / platform link</strong></div><div class="report-item"><small>LAST CHECKED</small><strong>${escapeText(item.time)}</strong></div><div class="report-item"><small>FOLLOWERS</small><strong>Not available</strong></div><div class="report-item"><small>PUBLIC DATA</small><strong>Limited in demo mode</strong></div></div>`;const modal=$('#resultModal');modal.classList.add('open');modal.setAttribute('aria-hidden','false')}
function closeModal(){const modal=$('#resultModal');modal.classList.remove('open');modal.setAttribute('aria-hidden','true')}

function verify(){const input=$('#targetInput');const target=cleanTarget(input.value);if(!target||target==='unknown'){toast('Enter a username or public URL');input.focus();return}const detected=statusFor(input.value);const item={id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),platform,target,status:detected,time:timeNow(),changed:false};const history=store.read('sentinel_history');history.unshift(item);store.write('sentinel_history',history.slice(0,100));render();openModal(item)}

function addMonitor(kind){if(!current){toast('Verify a target first');return}const monitors=store.read('sentinel_monitors');if(monitors.some(m=>m.target===current.target&&m.platform===current.platform&&m.kind===kind)){toast('This monitor already exists');return}monitors.unshift({...current,id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),kind});store.write('sentinel_monitors',monitors.slice(0,100));render();toast(`${kind[0].toUpperCase()+kind.slice(1)} monitoring enabled`)}

$$('.nav-item').forEach(n=>n.onclick=()=>switchView(n.dataset.view));$$('[data-go]').forEach(b=>b.onclick=()=>switchView(b.dataset.go));$$('.platform').forEach(b=>b.onclick=()=>{$$('.platform').forEach(p=>{p.classList.remove('active');p.setAttribute('aria-checked','false')});b.classList.add('active');b.setAttribute('aria-checked','true');platform=b.dataset.platform});
$('#verifyButton').onclick=verify;$('#targetInput').onkeydown=e=>{if(e.key==='Enter')verify()};$('#openCheck').onclick=()=>{$('#targetInput').scrollIntoView({behavior:'smooth'});$('#targetInput').focus()};$('#openCheckFromMonitor').onclick=()=>switchView('dashboard');
$('#closeModal').onclick=closeModal;$('#resultModal').onclick=e=>{if(e.target.id==='resultModal')closeModal()};$('#monitorButton').onclick=()=>addMonitor('monitor');$('#banWatchButton').onclick=()=>addMonitor('ban');$('#unbanWatchButton').onclick=()=>addMonitor('unban');
$('#clearHistory').onclick=()=>{store.write('sentinel_history',[]);render();toast('History cleared')};$('#menuButton').onclick=()=>$('.sidebar').classList.toggle('open');$('#themeButton').onclick=()=>{document.body.classList.toggle('light');toast(document.body.classList.contains('light')?'Light theme':'Dark theme')};
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});

function ambient(){const canvas=$('#ambient'),ctx=canvas.getContext('2d');let dots=[];function resize(){canvas.width=innerWidth*devicePixelRatio;canvas.height=innerHeight*devicePixelRatio;ctx.scale(devicePixelRatio,devicePixelRatio);dots=Array.from({length:Math.min(45,Math.floor(innerWidth/28))},()=>({x:Math.random()*innerWidth,y:Math.random()*innerHeight,vx:(Math.random()-.5)*.12,vy:(Math.random()-.5)*.12,r:Math.random()*1.2+.3}))}function draw(){ctx.clearRect(0,0,innerWidth,innerHeight);ctx.fillStyle='rgba(185,255,102,.35)';for(const d of dots){d.x+=d.vx;d.y+=d.vy;if(d.x<0||d.x>innerWidth)d.vx*=-1;if(d.y<0||d.y>innerHeight)d.vy*=-1;ctx.beginPath();ctx.arc(d.x,d.y,d.r,0,Math.PI*2);ctx.fill()}requestAnimationFrame(draw)}resize();addEventListener('resize',resize);draw()}ambient();render();
})();
