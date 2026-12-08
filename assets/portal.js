'use strict';
(() => {
 const $=s=>document.querySelector(s), prefix=document.body.dataset.prefix||'';
 const path=location.pathname.split('/').pop()||'index.html';
 const roles=['소장','수석연구원','책임연구원','연구원'];
 const courses={literacy:'생성형 AI 첫걸음과 사실 확인',research:'출처를 확인하는 AI 자료 조사',media:'글·이미지·음성으로 만드는 교육 콘텐츠',agents:'사람이 검토하는 AI 에이전트 업무 자동화',teaching:'교사를 위한 AI 수업 설계와 과정 평가'};
 const sessionKey='miraebaeum.portal.session';
 function session(){
  try{const s=JSON.parse(sessionStorage.getItem(sessionKey));return s&&s.expires*1000>Date.now()?s:null;}catch{return null;}
 }
 async function api(op,data={},withSession=true){
  const headers={'Content-Type':'application/json'};
  if(withSession&&session())headers.Authorization='Bearer '+session().token;
  let r;try{r=await fetch(window.MIRAE_API,{method:'POST',headers,body:JSON.stringify({op,data}),signal:AbortSignal.timeout(25000)});}catch{throw Error('서버에 연결하지 못했습니다. 연결 상태를 확인한 뒤 다시 시도해 주세요.');}
  const result=await r.json().catch(()=>({}));
  if(!r.ok||!Object.hasOwn(result,'value'))throw Error(result.error||'응답을 확인할 수 없습니다. 잠시 후 다시 시도해 주세요.');
  return result.value;
 }
 function node(tag,text,cls){const el=document.createElement(tag);if(text!=null)el.textContent=text;if(cls)el.className=cls;return el;}
 function anchor(text,url,cls){const a=node('a',text,cls);a.href=url;return a;}
 function opts(items){return items.map(([id,name])=>new Option(name,id));}
 function personUrl(id){return prefix+(id<=23?'people/'+String(id).padStart(2,'0')+'.html':'profile.html?id='+id);}
 function photoURL(photo){return /^assets\/people\/\d+\.webp$/.test(photo)?prefix+photo:/^data:image\/webp;base64,/.test(photo)?photo:'';}
 function image(p){const url=photoURL(p.photo);if(!url)return node('span',p.name.slice(0,1),'initial');const img=node('img');img.src=url;img.alt=p.name;img.loading='lazy';return img;}
 function tile(p){
  const a=anchor('',personUrl(p.id),'tile');a.dataset.role=p.title;a.dataset.search=p.name+' '+p.title;
  const ph=node('div',null,'photo');ph.append(image(p));const txt=node('div',null,'tile-txt'),name=node('div');name.append(node('strong',p.name,'tile-name'),node('span',p.title,'job'));
  txt.append(name,node('span','↗','round'));a.append(ph,txt);return a;
 }
 function showProfile(el,p){
  el.className='profile';const ph=node('div',null,'portrait');ph.append(image(p));
  const info=node('div');info.append(node('span',p.title,'role'),node('h1',p.name));
  if(p.bio)info.append(node('h2','소개'),node('div',p.bio,'bio'));
  if(p.contact){info.append(node('h2','공개 연락처'));for(const value of p.contact.split('\n')){const line=node('p');const url=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)?'mailto:'+value:/^[+()\d -]{6,24}$/.test(value)?'tel:'+value.replace(/[^+\d]/g,''):'';line.append(url?anchor(value,url):document.createTextNode(value));info.append(line);}}
  el.replaceChildren(ph,info);document.title=p.name+' '+p.title+' | 미래배움연구소';
 }
 let directory;
 function people(){return directory||=api('directory',{},false).catch(e=>{directory=null;throw e;});}
 async function renderPeople(){
  const profileID=document.body.dataset.profile||new URLSearchParams(location.search).get('id');
  if(document.body.dataset.profile||path==='profile.html'){
   const p=await api('profile',{id:Number(profileID)},false);showProfile($('.profile')||$('#new-person'),p);return;
  }
  const all=await people();
  if(path==='index.html'){
   const tiles=$('.tiles');if(tiles)tiles.replaceChildren(...[1,3,4,5].map(n=>all.find(p=>p.id===n)).filter(Boolean).map(tile));
   const a=document.querySelector('.section-head a[href="people.html"]');if(a)a.firstChild.textContent='전체 '+all.length+'명 보기 ';return;
  }
  if(path==='org.html'){
   const groups=roles.map(role=>{const s=node('section',null,'org-group'),list=node('div');for(const p of all.filter(p=>p.title===role))list.append(anchor(p.name,personUrl(p.id)));s.append(node('h2',role),list);return s;});$('.org-chart').replaceChildren(...groups);return;
  }
  if(path==='people.html'){
   $('.people-grid').replaceChildren(...all.map(tile));$('#lookup').dispatchEvent(new Event('input'));return;
  }
 }
 function handler(form,fn){
  if(!form)return;
  form.addEventListener('submit',async e=>{e.preventDefault();const button=form.querySelector('button[type=submit]'),feedback=form.querySelector('.feedback');
   button.disabled=true;feedback.textContent='처리 중입니다.';
   try{const msg=await fn(Object.fromEntries(new FormData(form)),form);feedback.textContent=msg||'';}catch(err){feedback.textContent=err.message;}finally{button.disabled=false;}
  });
 }
 function ticketForm(kind){
  const f=$('#'+kind);if(!f)return;
  if(kind==='enroll'){const slug=new URLSearchParams(location.search).get('course');if(Object.hasOwn(courses,slug))f.elements.course.value=slug;}
  let id=crypto.randomUUID(),lastPayload='';
  handler(f,async data=>{const payload={...data,kind,consent:f.elements.consent.checked};const serialized=JSON.stringify(payload);
   if(lastPayload&&serialized!==lastPayload)id=crypto.randomUUID();lastPayload=serialized;
   const saved=await api('submit',{...payload,id});f.reset();id=crypto.randomUUID();lastPayload='';
   return (kind==='enroll'?'수강 신청':'문의')+'이 접수되었습니다. 접수번호 '+saved.receipt;
  });
 }
 function ticketCard(t){
  const box=node('article',null,'admin-item');
  box.append(node('h3',t.kind==='enroll'?'수강 신청 · '+(courses[t.course]||t.course):'교육 문의'),node('p',new Date(t.created).toLocaleDateString('ko-KR')+' · '+t.state),node('p','접수번호 '+t.id),node('p',t.name+' · '+t.email),node('p',t.body));
  return box;
 }
 const idOptions=list=>[['','새 프로필 만들기'],...list.map(p=>[String(p.id),p.name+' · '+p.title])];
 async function resize(file){
  if(file.size>12*1024*1024)throw Error('12MB 이하 사진을 선택해 주세요.');
  const bitmap=await createImageBitmap(file).catch(()=>{throw Error('사진 파일을 읽을 수 없습니다.');});
  const scale=Math.min(1,560/Math.max(bitmap.width,bitmap.height)),canvas=node('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
  const data=canvas.toDataURL('image/webp',.78);if(!data.startsWith('data:image/webp;')||data.length>220000)throw Error('더 작은 사진을 선택해 주세요.');return data;
 }
 async function account(){
  const sf=$('#signup'),lf=$('#login'),ef=$('#edit-profile'),rf=$('#request-profile');
  handler(sf,async d=>{await api('signup',{...d,research:d.type==='research',requested:Number(d.requested)||null,consent:sf.elements.consent.checked},false);sf.reset();sf.querySelector('.choose-profile').hidden=true;lf.elements.handle.value=d.handle;lf.elements.password.focus();return '가입되었습니다. 같은 아이디와 비밀번호로 로그인하세요.';});
  handler(lf,async d=>{const s=await api('login',d,false);await apiMeBeforeStore(s);location.reload();});
  sf.elements.type.onchange=()=>{sf.querySelector('.choose-profile').hidden=sf.elements.type.value!=='research';};
  $('#logout').onclick=()=>{sessionStorage.removeItem(sessionKey);location.reload();};
  const list=await people();for(const f of [sf,rf])f.elements.requested.replaceChildren(...opts(idOptions(list)));
  if(!session())return;
  const me=await api('me').catch(e=>{sessionStorage.removeItem(sessionKey);throw e;});
  $('#guest').hidden=true;$('#signed').hidden=false;$('#who').textContent=me.name+' 님';
  $('#member-state').textContent=me.profile?'연구원 프로필이 연결되어 있습니다.':me.wants_research?'연구원 승인 대기 중입니다.':'일반 회원';
  $('#admin-link').hidden=!me.admin;$('#setup').hidden=me.admin;rf.hidden=!!me.profile||me.wants_research;ef.hidden=true;
  handler(rf,async d=>{await api('research',{id:Number(d.requested)||null});location.reload();});
  handler($('#bootstrap'),async d=>{await api('bootstrap',d);location.reload();});
  if(me.profile){let current=await api('profile',{id:me.profile});for(const k of ['name','bio','contact'])ef.elements[k].value=current[k];ef.hidden=false;
   handler(ef,async d=>{const patch={name:d.name,bio:d.bio,contact:d.contact,revision:current.revision};
    if(ef.elements.remove.checked)patch.photo='';else if(d.photo?.size)patch.photo=await resize(d.photo);
    current=await api('edit',patch);ef.elements.photo.value='';ef.elements.remove.checked=false;
    return '저장했습니다. 연구원 소개와 조직도에서 확인할 수 있습니다.';});
  }
  const tickets=await api('mytickets');$('#history').replaceChildren(...(tickets.length?tickets.map(ticketCard):[node('p','접수한 내역이 없습니다.')]));
 }
 async function apiMeBeforeStore(s){
  sessionStorage.setItem(sessionKey,JSON.stringify(s));
  try{await api('me');}catch(e){sessionStorage.removeItem(sessionKey);throw e;}
 }
 function actionButton(label,box,run){
  const b=node('button',label,'secondary');b.type='button';b.onclick=async()=>{b.disabled=true;let err=box.querySelector('.feedback');if(!err){err=node('p','','feedback');err.setAttribute('role','status');box.append(err);}
   try{await run();await admin();}catch(e){err.textContent=e.message;}finally{b.disabled=false;}};
  return b;
 }
 async function admin(){
  if(!session()){$('.fatal').textContent='관리자 계정으로 로그인하세요.';return;}
  const [members,tickets,list]=await Promise.all([api('members'),api('tickets'),people()]);
  $('#admin-panel').hidden=false;const assigned=new Set(members.map(m=>m.profile));
  const rows=members.map(m=>{
   const box=node('article',null,'admin-item'),controls=node('div',null,'controls');
   const status=m.admin?'관리자':m.profile?'연구원':m.wants_research?'연구원 승인 대기':'일반 회원';
   box.append(node('h3',m.name+' · '+m.handle),node('p',status+(m.enabled?'':' · 이용 정지')));
   if(m.profile){const target=list.find(p=>p.id===m.profile);if(target)box.append(anchor('연결된 프로필 · '+target.name,personUrl(target.id),'textlink'));}
   if(m.wants_research&&!m.profile&&m.enabled){const s=node('select');s.setAttribute('aria-label',m.name+' 연결할 연구원');s.replaceChildren(...opts(idOptions(list.filter(p=>!assigned.has(p.id)))));s.value=String(m.requested||'');if(s.selectedIndex<0)s.selectedIndex=0;
    if(m.requested){const request=list.find(p=>p.id===m.requested);box.append(node('p','신청한 프로필 · '+(request?.name||m.requested)));}
    controls.append(s,actionButton('본인 확인 후 승인',box,async()=>{if(!confirm(m.name+' 회원을 '+s.selectedOptions[0].text+' 항목으로 승인할까요?'))return;await api('approve',{uid:m.uid,id:Number(s.value)||null});directory=null;}));
   }
   if(m.profile||m.wants_research)controls.append(actionButton(m.profile?'프로필 연결 해제':'신청 반려',box,async()=>{if(confirm('이 회원의 연구원 연결 또는 신청을 해제할까요?'))await api('unlink',{uid:m.uid});}));
   if(!m.admin)controls.append(actionButton(m.enabled?'이용 정지':'이용 재개',box,async()=>{if(confirm('회원 이용 상태를 변경할까요?'))await api('enable',{uid:m.uid,enabled:!m.enabled});}));
   box.append(controls);return box;
  });
  $('#member-list').replaceChildren(...rows);
  $('#ticket-list').replaceChildren(...(tickets.length?tickets.map(t=>{const box=ticketCard(t),s=node('select');s.setAttribute('aria-label','접수 처리 상태');s.replaceChildren(...opts(['접수','검토 중','완료','취소'].map(x=>[x,x])));s.value=t.state;box.append(s,actionButton('처리 상태 저장',box,()=>api('ticket_state',{id:t.id,state:s.value})));return box;}):[node('p','접수 내역이 없습니다.')]));
 }
 async function start(){
  ticketForm('inquiry');ticketForm('enroll');
  if(path==='account.html')await account();
  else if(path==='admin.html')await admin();
  else if(document.body.dataset.profile||['index.html','org.html','people.html','profile.html'].includes(path))await renderPeople();
 }
 start().catch(e=>{let el=$('.fatal');if(!el){el=node('p','','wrap feedback');el.setAttribute('role','status');$('main').append(el);}el.textContent=e.message;});
})();
