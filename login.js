const SUPABASE_URL='https://nkeqagtgxcmturwjcpxk.supabase.co';
const SUPABASE_KEY='sb_publishable_eqUvm0iq-xqPOydYCX6hUg_mE0qnd1p';
const client=window.supabase?.createClient(SUPABASE_URL,SUPABASE_KEY);
const $=id=>document.getElementById(id);
let signup=false;
const params=new URLSearchParams(location.search);
const requested=params.get('next')||'index.html';
function safeNext(value){
  if(!value||value.startsWith('//')||value.includes('://')||value.startsWith('/')||value.includes('\\'))return 'index.html';
  const clean=value.split(/[?#]/)[0];
  return /^[a-z0-9-]+\.html$/i.test(clean)?value:'index.html';
}
const destination=safeNext(requested);
function note(text,error=false){$('message').textContent=text;$('message').classList.toggle('error',error)}
if(!client){note('کتابخانه ورود بارگذاری نشد؛ اتصال اینترنت را بررسی و صفحه را دوباره بارگذاری کن.',true)}
else{
 client.auth.getSession().then(({data})=>{if(data.session)location.replace(destination)});
 $('toggle').onclick=()=>{signup=!signup;
  $('heading').textContent=signup?'ساخت حساب کاربری':'ورود به حساب ZMAX';
  $('intro').textContent=signup?'برای ساخت حساب، نام و نام خانوادگی، ایمیل و رمز عبور را وارد کن.':'برای ورود فقط ایمیل و رمز عبور حساب ZMAX را وارد کن.';
  $('firstNameField').hidden=!signup;$('lastNameField').hidden=!signup;
  $('firstName').required=signup;$('lastName').required=signup;
  $('submit').textContent=signup?'ثبت‌نام و ورود':'ورود به ZMAX';
  $('toggle').textContent=signup?'قبلاً حساب داری؟ وارد شو':'حساب نداری؟ ثبت‌نام کن';
  $('password').autocomplete=signup?'new-password':'current-password';note('')
};
 $('loginForm').onsubmit=async e=>{
  e.preventDefault();$('submit').disabled=true;note(signup?'در حال ساخت حساب...':'در حال ورود...');
  try{
   const email=$('email').value.trim(),password=$('password').value;
   const firstName=$('firstName').value.trim(),lastName=$('lastName').value.trim();
   const result=signup?await client.auth.signUp({email,password,options:{emailRedirectTo:new URL(destination,location.href).href,data:{first_name:firstName,last_name:lastName,full_name:(firstName+' '+lastName).trim()}}}):await client.auth.signInWithPassword({email,password});
   if(result.error)throw result.error;
   if(result.data.session){note('ورود موفق بود؛ در حال انتقال...');location.replace(destination)}
   else if(signup)note('حساب ساخته شد. لینک تأیید ارسال‌شده به ایمیلت را باز کن؛ سپس به این صفحه برگرد و وارد شو.');
   else note('برای این حساب نشست فعالی ایجاد نشد. وضعیت تأیید ایمیل را بررسی کن.',true);
  }catch(err){
   const m=String(err?.message||err);
   if(/invalid login credentials/i.test(m))note('ایمیل یا رمز عبور صحیح نیست.',true);
   else if(/email not confirmed/i.test(m))note('ابتدا ایمیلت را از طریق لینک تأیید Supabase تأیید کن.',true);
   else if(/already registered|user already exists/i.test(m))note('این ایمیل قبلاً حساب دارد؛ حالت ورود را انتخاب کن.',true);
   else note('خطا: '+m,true);
  }finally{$('submit').disabled=false}
 };
}