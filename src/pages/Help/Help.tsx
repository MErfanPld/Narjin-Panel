import { Link, Navigate, useLocation } from 'react-router';
import { LuArrowRight, LuBookOpen, LuChevronDown, LuCircleHelp, LuLightbulb } from 'react-icons/lu';
import { useAuth } from '../../context/AuthContext';
import { useUserType } from '../../context/UserTypeContext';
import { useGetProfile } from '../../hooks/profile/useGetProfile';
import { guideRoleLabel, guides, resolveGuideRole } from './guide';
import Loading from '../../components/Loading/Loading';
import { useThemeColor } from '../../context/ThemeColor';
import { themeText, themeBgSoft } from '../../utils/themeClasses';
export default function Help(){
 const {isAuthenticated,isLoading}=useAuth();
 const profile=useGetProfile();
 const location=useLocation();
 const {userType,isReady}=useUserType();
 const {themeColor}=useThemeColor();
 if(isLoading||!isReady)return <Loading/>;
 if(!isAuthenticated)return <Navigate to="/auth" replace/>;
 if(profile.isLoading)return <Loading/>;
 const from=location.state?.from;
 // A prospective owner has not created a Business yet; show their onboarding guide only when they entered from the create-business flow. Actual feature guards are unchanged.
 const role=resolveGuideRole(profile.data,from==='/create-business'&&userType==='owner');
 if(!role||profile.isError)return <main dir="rtl" tabIndex={0} className="mx-auto h-dvh max-w-lg space-y-4 overflow-y-auto overscroll-y-contain p-5 text-gray-900 dark:text-white"><h1 className="text-xl font-bold">آموزش نارژین</h1><p role="alert">راهنمای مربوط به نقش حساب شما در دسترس نیست. اطلاعات حساب را دوباره دریافت کنید.</p><button className="rounded-xl border px-4 py-2" onClick={()=>profile.refetch()}>تلاش مجدد</button><Link className="block underline" to="/">بازگشت</Link></main>;
 const sections=guides[role];
 const back=role==='employee'?'/employee':role==='owner'?(from==='/create-business'||from==='/waiting-room'?from:'/dashboard'):(from==='/join-salon'||from==='/random-code-input'?from:'/home');
 return <main dir="rtl" tabIndex={0} className="h-dvh overflow-y-auto overscroll-y-contain bg-gray-50 px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(3rem,env(safe-area-inset-bottom))] text-gray-900 dark:bg-gray-950 dark:text-gray-100"><div className="mx-auto max-w-4xl space-y-5">
 <Link to={back} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium dark:border-gray-700 dark:bg-gray-900"><LuArrowRight aria-hidden="true"/> بازگشت به پنل</Link>
 <header className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7 dark:border-gray-800 dark:bg-gray-950"><span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold ${themeBgSoft[themeColor]} ${themeText[themeColor]}`}><LuBookOpen aria-hidden="true"/> راهنمای {guideRoleLabel[role]}</span><h1 className="mt-3 text-2xl font-extrabold">آموزش نارژین</h1><p className="mt-2 text-sm leading-7 text-gray-600 dark:text-gray-300">راهنمای قدم‌به‌قدم مخصوص حساب شما؛ برای مشاهده هر بخش آن را باز کنید و مراحل را به ترتیب انجام دهید.</p><span className="mt-3 inline-block rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600 dark:bg-gray-800 dark:text-gray-300">{sections.length.toLocaleString('fa-IR')} بخش آموزشی</span></header>
 <nav aria-label="فهرست آموزش‌ها" className="flex flex-wrap gap-2">{sections.map((s,i)=><a key={s.title} href={`#guide-${i+1}`} onClick={()=>{const item=document.getElementById(`guide-${i+1}`);if(item instanceof HTMLDetailsElement)item.open=true;}} className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-xs font-medium dark:border-gray-700 dark:bg-gray-900">{s.title}</a>)}</nav>
 <section aria-label={`راهنمای ${guideRoleLabel[role]}`} className="space-y-3">{sections.map((s,i)=><details key={s.title} id={`guide-${i+1}`} open={i===0?true:undefined} className="group scroll-mt-4 rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950"><summary className="flex cursor-pointer list-none items-center gap-3 p-4 sm:p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 [&::-webkit-details-marker]:hidden"><span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${themeBgSoft[themeColor]} ${themeText[themeColor]}`}>{(i+1).toLocaleString('fa-IR')}</span><span className="min-w-0 flex-1"><span className="block font-bold">{s.title}</span><span className="mt-1 block text-xs text-gray-500 dark:text-gray-400">{s.description}</span></span><LuChevronDown aria-hidden="true" className="shrink-0 text-gray-500 group-open:rotate-180"/></summary><div className="space-y-4 border-t border-gray-100 p-4 sm:p-5 dark:border-gray-800"><ol className="space-y-3">{s.steps.map((step,n)=><li className="flex items-start gap-3 text-sm leading-7" key={step}><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-bold dark:bg-gray-800">{(n+1).toLocaleString('fa-IR')}</span><span>{step}</span></li>)}</ol>{s.tip&&<div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm leading-6 text-amber-900 dark:bg-amber-900/20 dark:text-amber-200"><LuLightbulb aria-hidden="true" className="mt-1 shrink-0"/><p>{s.tip}</p></div>}</div></details>)}</section>
 <aside className="flex items-start gap-3 rounded-2xl border border-gray-200 bg-gray-100 p-4 dark:border-gray-800 dark:bg-gray-900"><LuCircleHelp aria-hidden="true" className="mt-1 shrink-0"/><div><h2 className="font-bold">اگر گزینه‌ای را نمی‌بینید</h2><p className="mt-1 text-sm leading-7 text-gray-600 dark:text-gray-300">{role==='owner'?"ابتدا وضعیت فعال بودن سالن و امکانات اشتراک خود را بررسی کنید. اگر همچنان مشکلی دارید، با پشتیبانی نارژین هماهنگ شوید.":role==='employee'?"از مدیر سالن بخواهید نقش، مجوز و وضعیت اشتراک سالن را بررسی کند.":"ابتدا اتصال به سالن و وضعیت رزرو را بررسی کنید و در صورت نیاز با مدیر سالن هماهنگ شوید."}</p></div></aside>
 </div></main>;
}
