(function(){
const AUTH='qmatrik_auth_v2', DATA='qmatrik_data_v2', LIMITS='qmatrik_limits_v1';
const USERS=[{u:'admin',p:'admin123',role:'Administrator'},{u:'operator',p:'operator123',role:'Operator'},{u:'viewer',p:'viewer123',role:'Viewer'}];
const $=id=>document.getElementById(id); const nowDate=()=>new Date().toISOString().slice(0,10);
let session=null;
function getData(){return JSON.parse(localStorage.getItem(DATA)||'[]')}
function setData(x){localStorage.setItem(DATA,JSON.stringify(x))}
function getLimits(){return JSON.parse(localStorage.getItem(LIMITS)||JSON.stringify({steam:40,power:10,yield:93}))}
function setToast(t){$('toast').textContent=t;$('toast').style.display='block';setTimeout(()=>$('toast').style.display='none',2200)}
function status(d){const l=getLimits();let bad=[];if(Number(d.steam)>l.steam)bad.push('Steam');if(Number(d.power)>l.power)bad.push('Power');if(Number(d.yield)<l.yield)bad.push('Yield');return bad.length?'ALARM':'NORMAL'}
function boot(){
 $('date').value=nowDate(); session=JSON.parse(localStorage.getItem(AUTH)||'null'); session?showApp():showLogin();
 $('loginForm').onsubmit=e=>{e.preventDefault();const u=$('username').value.trim(),p=$('password').value;const f=USERS.find(x=>x.u===u&&x.p===p);if(!f){$('loginError').textContent='Username atau password salah.';return}session={u:f.u,role:f.role,loginAt:new Date().toISOString()};localStorage.setItem(AUTH,JSON.stringify(session));showApp()};
 $('logout').onclick=()=>{localStorage.removeItem(AUTH);location.reload()};
 document.querySelectorAll('.nav button').forEach(b=>b.onclick=()=>switchView(b.dataset.view));
 $('saveData').onclick=saveData; $('clearForm').onclick=clearForm; $('clearHistory').onclick=()=>{if(confirm('Hapus seluruh data lokal?')){setData([]);renderHistory();renderAlarms();setToast('Data lokal dihapus')}};
 $('sync').onclick=syncToSheets; $('sync2').onclick=syncToSheets; $('notify').onclick=requestNotifications; $('notifyTest').onclick=()=>notify('Quality Matrik PT.WPS','Notifikasi berhasil.'); $('saveLimits').onclick=saveLimits;
 loadLimits(); renderHistory(); renderAlarms();
}
function showLogin(){$('login').style.display='flex';$('shell').style.display='none'}
function showApp(){$('login').style.display='none';$('shell').style.display='flex';$('userBadge').textContent=session.u+' • '+session.role;if(session.role==='Viewer')$('view-input')?.querySelectorAll('input,select,button').forEach(x=>x.disabled=true)}
function switchView(v){document.querySelectorAll('.view').forEach(x=>x.classList.remove('active'));$('view-'+v).classList.add('active');document.querySelectorAll('.nav button').forEach(x=>x.classList.toggle('active',x.dataset.view===v));if(v==='history')renderHistory();if(v==='alarms')renderAlarms()}
function saveData(){if(session.role==='Viewer')return;const d={id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),timestamp:new Date().toISOString(),user:session.u,role:session.role,module:$('module').value,date:$('date').value,shift:$('shift').value,grade:$('grade').value.trim(),flowrate:num('flowrate'),steam:num('steam'),power:num('power'),water:num('water'),yield:num('yield'),be:num('be'),waste:num('waste'),note:$('note').value.trim()};if(!d.grade){setToast('Grade wajib diisi');return}const all=getData();all.unshift(d);setData(all);renderHistory();renderAlarms();checkAlarm(d);setToast('Data berhasil disimpan');clearForm()}
function num(id){const v=$(id).value;return v===''?null:Number(v)}
function clearForm(){$('grade').value='';['flowrate','steam','power','water','yield','be','waste','note'].forEach(x=>$(x).value='')}
function renderHistory(){const rows=getData().slice(0,100);$('historyBody').innerHTML=rows.length?rows.map(d=>`<tr><td>${new Date(d.timestamp).toLocaleString('id-ID')}</td><td>${d.module}</td><td>${d.shift}</td><td>${d.grade}</td><td>${fmt(d.flowrate)}</td><td>${fmt(d.steam)}</td><td>${fmt(d.power)}</td><td>${fmt(d.yield)}</td><td class="status ${status(d)==='ALARM'?'bad':'good'}">${status(d)}</td></tr>`).join(''):'<tr><td colspan="9">Belum ada data.</td></tr>'}
function renderAlarms(){const d=getData()[0];const l=getLimits();if(!d){$('alarmSummary').innerHTML='<p class="small">Belum ada data untuk diperiksa.</p>';$('alarmBody').innerHTML='';return}const arr=[['Steam',d.steam,l.steam,d.steam>l.steam],['Power',d.power,l.power,d.power>l.power],['Yield',d.yield,l.yield,d.yield<l.yield]];$('alarmBody').innerHTML=arr.map(x=>`<tr><td>${x[0]}</td><td>${fmt(x[1])}</td><td>${x[0]==='Yield'?'< '+x[2]:'> '+x[2]}</td><td class="status ${x[3]?'bad':'good'}">${x[3]?'ALARM':'NORMAL'}</td></tr>`).join('');const n=arr.filter(x=>x[3]).length;$('alarmSummary').innerHTML=n?`<p class="bad"><b>🔴 ${n} alarm aktif</b> pada data terbaru (${d.module} / ${d.grade}).</p>`:'<p class="good"><b>🟢 Semua parameter terbaru normal.</b></p>'}
function fmt(v){return v===null||v===undefined||Number.isNaN(Number(v))?'-':Number(v).toLocaleString('id-ID',{maximumFractionDigits:2})}
function loadLimits(){const l=getLimits();$('limitSteam').value=l.steam;$('limitPower').value=l.power;$('limitYield').value=l.yield}
function saveLimits(){const l={steam:Number($('limitSteam').value),power:Number($('limitPower').value),yield:Number($('limitYield').value)};localStorage.setItem(LIMITS,JSON.stringify(l));renderHistory();renderAlarms();setToast('Batas alarm disimpan')}
async function requestNotifications(){if(!('Notification'in window)){setToast('Browser tidak mendukung notifikasi');return}const p=await Notification.requestPermission();setToast(p==='granted'?'Notifikasi aktif':'Notifikasi tidak diizinkan')}
function notify(title,body){if('Notification'in window&&Notification.permission==='granted')new Notification(title,{body,icon:'icon-192.png'});else setToast(body)}
function checkAlarm(d){if(status(d)==='ALARM')notify('🔴 Quality Matrik Alarm',`${d.module} ${d.grade}: parameter melewati batas.`)}
async function syncToSheets(){const url=APP_CONFIG.googleSheetsWebAppUrl;if(!url){setToast('URL Google Sheets belum diisi di config.js');return}const payload={action:'bulk_sync',app:APP_CONFIG.appName,user:session,data:getData()};try{const r=await fetch(url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload)});const t=await r.text();setToast('Sync: '+t)}catch(e){setToast('Sync gagal: '+e.message)}}
window.addEventListener('DOMContentLoaded',boot);
})();
