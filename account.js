(() => {
 const client=window.zmaxSupabase;if(!client)return;
 const first=document.getElementById('firstName'),last=document.getElementById('lastName'),email=document.getElementById('email'),status=document.getElementById('status'),logout=document.getElementById('logout');
 client.auth.getUser().then(async ({data,error})=>{if(error||!data?.user){location.replace('login.html?next=account.html');return;}const user=data.user,meta=user.user_metadata||{};const full=(meta.full_name||meta.name||'').trim().split(/\\s+/);first.textContent=meta.first_name||meta.given_name||full[0]||'ثبت نشده';last.textContent=meta.last_name||meta.family_name||full.slice(1).join(' ')||'ثبت نشده';email.textContent=user.email||'—';
  const plan=document.getElementById('memberPlan'),subStatus=document.getElementById('memberStatus'),expiry=document.getElementById('memberExpiry');
  if(plan&&subStatus&&expiry){
   const {data:rows,error:subError}=await client.rpc('get_my_subscription');
   if(subError){plan.textContent='اطلاعات اشتراک در دسترس نیست';subStatus.textContent='نیازمند راه‌اندازی';}
   else{
    const sub=Array.isArray(rows)?rows[0]:null;
    plan.textContent=sub?.plan==='vip'?'VIP':'رایگان';
    const labels={active:'فعال',inactive:'غیرفعال',cancelled:'لغوشده',expired:'منقضی‌شده'};
    subStatus.textContent=labels[sub?.subscription_status]||'غیرفعال';
    expiry.textContent=sub?.expires_at?new Intl.DateTimeFormat('fa-IR',{dateStyle:'medium',timeStyle:'short'}).format(new Date(sub.expires_at)):'بدون تاریخ انقضا';
   }
  }});
 logout.addEventListener('click',async()=>{logout.disabled=true;logout.textContent='در حال خروج…';const {error}=await client.auth.signOut();if(error){status.textContent='خروج انجام نشد: '+error.message;logout.disabled=false;logout.textContent='خروج از حساب کاربری';}else location.replace('login.html');});
})();