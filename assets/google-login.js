'use strict';
(() => {
 const base='https://ezonnjbpmprxjagqlusu.supabase.co/auth/v1';
 const publicKey='sb_publishable_ggE36-T5XNk6O4gvrEen9g_TtxTBZTn';
 const callback='https://mintorain.github.io/mirae-baeum/account.html';
 const pendingKey='miraebaeum.google.pkce';
 const button=document.querySelector('#google-login');
 const notice=document.querySelector('#google-status');
 const encode=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
 async function begin(){
  button.disabled=true;
  try{
   const verifier=encode(crypto.getRandomValues(new Uint8Array(48)));
   const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier));
   sessionStorage.setItem(pendingKey,JSON.stringify({verifier,time:Date.now()}));
   const url=new URL(base+'/authorize');
   url.search=new URLSearchParams({provider:'google',redirect_to:callback,code_challenge:encode(new Uint8Array(digest)),code_challenge_method:'s256',prompt:'select_account'}).toString();
   location.assign(url);
  }catch{notice.textContent='Google 로그인을 시작할 수 없습니다. 브라우저의 저장 공간 설정을 확인해 주세요.';button.disabled=false;}
 }
 async function complete(){
  const url=new URL(location.href),params=url.searchParams;
  const error=params.get('error')||new URLSearchParams(url.hash.slice(1)).get('error');
  const code=params.get('code');
  if(!code&&!error)return;
  const raw=sessionStorage.getItem(pendingKey);
  sessionStorage.removeItem(pendingKey);
  history.replaceState(null,'',url.pathname);
  if(error||!raw){notice.textContent='Google 로그인이 완료되지 않았습니다. 이 페이지에서 다시 시작해 주세요.';return;}
  try{
   const pending=JSON.parse(raw);
   if(!pending.verifier||Date.now()-pending.time>15*60*1000)throw Error();
   const response=await fetch(base+'/token?grant_type=pkce',{method:'POST',headers:{apikey:publicKey,'Content-Type':'application/json'},body:JSON.stringify({auth_code:code,code_verifier:pending.verifier})});
   if(!response.ok)throw Error();
   const data=await response.json();
   const check=await fetch(window.MIRAE_API,{method:'POST',headers:{Authorization:'Bearer '+data.access_token,'Content-Type':'application/json'},body:JSON.stringify({op:'me'})});
   if(!check.ok||!(await check.json()).value?.enabled){notice.textContent='이 Google 계정에 연결된 연구소 회원을 찾을 수 없습니다. 연결된 계정을 선택해 주세요.';return;}
   sessionStorage.setItem('miraebaeum.portal.session',JSON.stringify({token:data.access_token,expires:data.expires_at}));
   location.replace(callback);
  }catch{notice.textContent='Google 로그인 유효 시간이 지났거나 인증에 실패했습니다. 다시 로그인해 주세요.';}
 }
 async function init(){
  await complete();
  if(location.origin!==new URL(callback).origin)return;
  try{
   const r=await fetch(base+'/settings',{headers:{apikey:publicKey},cache:'no-store'});
   if(r.ok&&(await r.json()).external?.google){button.hidden=false;button.addEventListener('click',begin);}
  }catch{/* The existing password form remains available when settings are unavailable. */}
 }
 init();
})();
