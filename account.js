(() => {
 const client=window.zmaxSupabase;if(!client)return;
 const first=document.getElementById('firstName'),last=document.getElementById('lastName'),email=document.getElementById('email'),status=document.getElementById('status'),logout=document.getElementById('logout');
 client.auth.getUser().then(({data,error})=>{if(error||!data?.user){location.replace('login.html?next=account.html');return;}const user=data.user,meta=user.user_metadata||{};first.textContent=meta.first_name||'ثبت نشده';last.textContent=meta.last_name||'ثبت نشده';email.textContent=user.email||'—';});
 logout.addEventListener('click',async()=>{logout.disabled=true;logout.textContent='در حال خروج…';const {error}=await client.auth.signOut();if(error){status.textContent='خروج انجام نشد: '+error.message;logout.disabled=false;logout.textContent='خروج از حساب کاربری';}else location.replace('login.html');});
})();