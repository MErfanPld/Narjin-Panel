import { useEffect, useRef, useState } from "react";
import { FiChevronLeft, FiLogOut, FiSearch, FiX } from "react-icons/fi";
import { MdLockOutline } from "react-icons/md";
import { useLocation, useNavigate } from "react-router";
import { useAuth } from "../../context/AuthContext";
import { useSidebar } from "../../context/SidebarContext";
import { useThemeColor } from "../../context/ThemeColor";
import { logoMap } from "../../utils/logoMap";
import { themeBgSoft, themeText } from "../../utils/themeClasses";
import { activePath, groupLabels, matchesMenuSearch, targetFor, type MenuItem, type MenuRole } from "./navigationModel";
import { useNavigationItems } from "./useNavigationItems";

export function MenuLauncher({items,role,loading=false,onLogout}:{items:MenuItem[];role:MenuRole|null;loading?:boolean;onLogout?:()=>void}) {
  const {user}=useAuth();
  const {isSidebarOpen,setIsSidebarOpen}=useSidebar();
  const {themeColor}=useThemeColor();
  const {pathname}=useLocation();const navigate=useNavigate();
  const [query,setQuery]=useState("");
  const ref=useRef<HTMLElement>(null), close=useRef<HTMLButtonElement>(null);
  const previousPath=useRef(pathname);
  useEffect(()=>{if(previousPath.current!==pathname){previousPath.current=pathname;setIsSidebarOpen(false);}},[pathname,setIsSidebarOpen]);
  useEffect(()=>{
    if(!isSidebarOpen)return;
    const previous=document.activeElement as HTMLElement|null;
    const previousOverflow=document.body.style.overflow;
    const background=document.getElementById("mainPageForScroll");
    const previousInert=background?.inert;
    if(background)background.inert=true;
    document.body.style.overflow="hidden";
    close.current?.focus();
    const key=(e:KeyboardEvent)=>{
      if(e.key==="Escape"){e.preventDefault();setIsSidebarOpen(false);}
      if(e.key==="Tab"&&ref.current){
        const elements=Array.from(ref.current.querySelectorAll<HTMLElement>("button:not([disabled]),input:not([disabled]),a[href]"));
        const first=elements[0],last=elements[elements.length-1];
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
      }
    };
    document.addEventListener("keydown",key);
    return()=>{document.body.style.overflow=previousOverflow;if(background)background.inert=previousInert??false;document.removeEventListener("keydown",key);requestAnimationFrame(()=>previous?.focus());};
  },[isSidebarOpen,setIsSidebarOpen]);
  const handleClose=()=>{setQuery("");setIsSidebarOpen(false);};
  const go=(item:MenuItem)=>{const target=targetFor(item);handleClose();navigate(target.path,{state:target.state});};
  // Keep the search on one open session only (also reset after route/escape).
  if(!isSidebarOpen)return null;
  const filtered=items.filter(item=>matchesMenuSearch(item,query));
  const quick=filtered.filter(item=>item.group==="daily").sort((a,b)=>(a.priority||99)-(b.priority||99));
  const logo=logoMap[themeColor]||"/images/logo-main.jpg";
  const roleLabel=role==="owner"?"مدیر سالن":role==="employee"?"کارمند و آرایشگر":"مشتری سالن";
  const Lock=()=> <MdLockOutline title="نیاز به ارتقای پلن" size={15} className="shrink-0 text-amber-600 dark:text-amber-400"/>;
  return <aside ref={ref} dir="rtl" id="sidebar" role="dialog" aria-modal="true" aria-labelledby="launcher-title" className="fixed inset-0 z-[70] flex h-[100dvh] flex-col bg-[#f5f4f0] text-gray-900 dark:bg-gray-950 dark:text-gray-100">
    <header className="shrink-0 border-b border-gray-200 bg-white pt-[env(safe-area-inset-top)] dark:border-gray-700 dark:bg-gray-900">
      <div className="mx-auto flex max-w-lg items-center justify-between gap-2 px-4 py-3"><div className="flex items-center gap-2"><img src={logo} className="size-10 rounded-full border border-gray-200 object-cover dark:border-gray-700" alt="نارژین"/><span className={"text-lg font-extrabold "+themeText[themeColor]}>نارژین</span></div><button ref={close} type="button" aria-label="بستن منو" className={"grid size-11 place-items-center rounded-xl focus-visible:ring-2 focus-visible:ring-emerald-500 "+themeBgSoft[themeColor]+" "+themeText[themeColor]} onClick={handleClose}><FiX size={23}/></button></div>
    </header>
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain" data-menu-scroll>
      <div className="mx-auto max-w-lg space-y-4 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5">
        <h1 id="launcher-title" className="text-xl font-extrabold">همه امکانات</h1>
        <div className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900">
          <img src={logo} alt="" className="size-11 shrink-0 rounded-full border border-gray-200 object-cover dark:border-gray-700"/>
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{user?.first_name||roleLabel}</p><p className="mt-1 truncate text-xs text-gray-500 dark:text-gray-400">{roleLabel} {user?.phone_number&&<span dir="ltr">· {user.phone_number}</span>}</p></div>
          <span className={"shrink-0 rounded-full px-2 py-1 text-[10px] font-medium "+themeBgSoft[themeColor]+" "+themeText[themeColor]}>{role==="owner"?"مدیر":role==="employee"?"کارمند":"مشتری"}</span>
        </div>
        <div className="flex min-h-12 items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 focus-within:ring-2 focus-within:ring-emerald-500 dark:border-gray-700 dark:bg-gray-900"><FiSearch size={19} className="shrink-0 text-gray-500 dark:text-gray-400"/><input type="search" aria-label="جست‌وجوی امکانات" placeholder="جست‌وجوی امکانات" value={query} onChange={e=>setQuery(e.target.value)} className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none placeholder:text-gray-400 dark:placeholder:text-gray-500"/>{query&&<button type="button" aria-label="پاک کردن جست‌وجو" className="grid size-9 place-items-center text-gray-500" onClick={()=>setQuery("")}><FiX/></button>}</div>
        {loading?<p role="status" className="py-8 text-center text-sm text-gray-500">در حال بارگذاری منو...</p>:<>
          {!!quick.length&&<section aria-labelledby="daily-links"><h2 id="daily-links" className="mb-2 text-xs font-semibold text-gray-500 dark:text-gray-400">عملیات روزانه</h2><div className="grid grid-cols-3 gap-2">{quick.map(item=>{const Icon=item.icon;const active=activePath(pathname,item.path)&&!item.locked;return <button key={item.path} aria-current={active?"page":undefined} aria-label={item.label+(item.locked?"، نیاز به ارتقای پلن":"")} type="button" className={"relative flex min-h-24 min-w-0 flex-col items-center justify-center gap-2 rounded-2xl border bg-white p-2 text-center outline-none transition-colors hover:border-emerald-500 focus-visible:ring-2 focus-visible:ring-emerald-500 dark:bg-gray-900 "+(active?"border-emerald-600 dark:border-emerald-400":"border-gray-200 dark:border-gray-700")} onClick={()=>go(item)}><span className={"grid size-10 place-items-center rounded-xl "+themeBgSoft[themeColor]+" "+themeText[themeColor]}><Icon size={22}/></span><span className="text-xs font-semibold leading-5">{item.short||item.label}</span>{item.locked&&<span className="absolute left-2 top-2"><Lock/></span>}</button>;})}</div></section>}
          {(["management","payments","account"] as const).map(group=>{const links=filtered.filter(item=>item.group===group);if(!links.length)return null;return <section key={group} aria-labelledby={"group-"+group}><h2 id={"group-"+group} className="mb-2 text-xs font-semibold text-gray-500 dark:text-gray-400">{groupLabels[group]}</h2><div className="divide-y divide-gray-100 rounded-2xl border border-gray-200 bg-white dark:divide-gray-800 dark:border-gray-700 dark:bg-gray-900">{links.map(item=>{const Icon=item.icon;const active=activePath(pathname,item.path)&&!item.locked;return <button key={item.path} type="button" aria-current={active?"page":undefined} aria-label={item.label+(item.locked?"، نیاز به ارتقای پلن":"")} className={"flex min-h-12 w-full items-center gap-3 px-3 py-2 text-start text-sm outline-none first:rounded-t-2xl last:rounded-b-2xl hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-emerald-500 dark:hover:bg-gray-800 "+(active?themeText[themeColor]:"")} onClick={()=>go(item)}><Icon size={20} className="shrink-0 text-gray-500 dark:text-gray-400"/><span className="min-w-0 flex-1 font-medium">{item.label}</span>{item.locked?<Lock/>:<FiChevronLeft className="shrink-0 text-gray-400"/>}</button>;})}</div></section>;})}
          {!filtered.length&&<p role="status" className="rounded-2xl border border-dashed border-gray-300 py-8 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">امکانی با این عبارت پیدا نشد.</p>}
        </>}
        {!query&&<button type="button" className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 text-sm font-bold text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300" onClick={()=>{handleClose();if(onLogout)onLogout();else navigate("/logout");}}><FiLogOut/> خروج از حساب</button>}
      </div>
    </div>

  </aside>;
}
export default function Sidebar(){
  const {isSidebarOpen}=useSidebar();
  const {items,role,loading}=useNavigationItems();
  return isSidebarOpen?<MenuLauncher items={items} role={role} loading={loading}/>:null;
}
