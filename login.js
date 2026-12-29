const SUPABASE_URL='https://nkeqagtgxcmturwjcpxk.supabase.co';
const SUPABASE_KEY='sb_publishable_eqUvm0iq-xqPOydYCX6hUg_mE0qnd1p';
const client=window.supabase?.createClient(SUPABASE_URL,SUPABASE_KEY);
const $=id=>document.getElementById(id);
let signup=false;
const params=new URLSearchParams(location.search);
const requested=params.get('next')||'index.html';
function safeNext(value){
 if(!value||value.startsWith('//')||value.includes('://')||value.startsWith('/')||value.includes('\\\\'))return 'index.html';
 const clean=value.split(/[?#]/)[0];
 return /^[a-z0-9-]+\.html$/i.test(clean)?value:'index.html';
}
const destination=safeNext(requested);
function note(text,error=false){$('message').textContent=text;$('message').classList.toggle('error',error)}
function showVerification(){
 $('loginForm').hidden=true;$('toggle').hidden=true;$('message').hidden=true;
 $('heading').closest('.card').hidden=true;$('verifyCard').hidden=false;
}
$('backToLogin').onclick=()=>location.reload();
if(!client){note('کتابخانه ورود بارگذاری نشد؛ اتصال اینترنت را بررسی و صفحه را دوباره بارگذاری کن.',true)}
else{
 client.auth.getSession().then(({data})=>{if(data.session)location.replace(destination)});
 $('googleLogin').addEventListener('click',async()=>{
  const btn=$('googleLogin');btn.disabled=true;btn.textContent='در حال انتقال به Google...';note('در حال اتصال امن به حساب Google...');
  try{
   const {error}=await client.auth.signInWithOAuth({
    provider:'google',
    options:{redirectTo:new URL(destination,location.href).href}
   });
   if(error)throw error;
  }catch(err){
   note('ورود با Google انجام نشد: '+String(err?.message||err),true);
   btn.disabled=false;btn.innerHTML='<span class="google-g" aria-hidden="true">G</span> ادامه با Google';
  }
 });
 $('toggle').onclick=()=>{
  signup=!signup;
  $('heading').textContent=signup?'ساخت حساب کاربری':'ورود به حساب ZMAX';
  $('intro').textContent=signup?'برای ساخت حساب، نام، نام خانوادگی، ایمیل و رمز عبور را وارد کن. پس از ثبت‌نام، ایمیلت را برای تأیید بررسی کن.':'برای ورود فقط ایمیل و رمز عبور حساب ZMAX را وارد کن.';
  $('firstNameField').hidden=!signup;$('lastNameField').hidden=!signup;
  $('firstName').required=signup;$('lastName').required=signup;
  $('confirmPasswordField').hidden=!signup;$('confirmPassword').required=signup;
  $('password').minLength=signup?8:6;
  $('password').autocomplete=signup?'new-password':'current-password';
  $('submit').textContent=signup?'ایجاد حساب کاربری':'ورود به ZMAX';
  $('toggle').textContent=signup?'قبلاً حساب داری؟ وارد شو':'حساب نداری؟ ثبت‌نام کن';
  $('password').value='';$('confirmPassword').value='';
  note('');
 };
 $('loginForm').onsubmit=async e=>{
  e.preventDefault();
  $('submit').disabled=true;
  try{
   const email=$('email').value.trim().toLowerCase();
   const password=$('password').value;
   if(signup){
    const firstName=$('firstName').value.trim(),lastName=$('lastName').value.trim(),confirm=$('confirmPassword').value;
    if(!firstName||!lastName)throw new Error('نام و نام خانوادگی را کامل وارد کن.');
    if(password.length<8)throw new Error('رمز عبور باید حداقل ۸ کاراکتر باشد.');
    if(password!==confirm)throw new Error('رمز عبور و تکرار آن یکسان نیستند.');
    note('در حال ساخت حساب کاربری...');
    const {data,error}=await client.auth.signUp({
     email,password,
     options:{data:{first_name:firstName,last_name:lastName,full_name:(firstName+' '+lastName).trim()},emailRedirectTo:new URL(destination,location.href).href}
    });
    if(error)throw error;
    if(data.session){note('برای تکمیل ثبت‌نام، تأیید ایمیل لازم است.');showVerification();return;}
    showVerification();
   }else{
    note('در حال ورود...');
    const {data,error}=await client.auth.signInWithPassword({email,password});
    if(error)throw error;
    if(data.session){note('ورود موفق بود؛ در حال انتقال...');location.replace(destination);}
    else note('ورود انجام نشد؛ دوباره تلاش کن.',true);
   }
  }catch(err){
   const m=String(err?.message||err);
   if(/invalid login credentials/i.test(m))note('ایمیل یا رمز عبور صحیح نیست.',true);
   else if(/email not confirmed/i.test(m))note('ایمیل این حساب هنوز تأیید نشده است. ابتدا لینک تأیید ارسال‌شده را باز کن.',true);
   else if(/already registered|user already exists/i.test(m))note('این ایمیل قبلاً حساب دارد؛ حالت ورود را انتخاب کن.',true);
   else note('خطا: '+m,true);
  }finally{$('submit').disabled=false}
 };
}
