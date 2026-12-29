import test from "node:test";
import assert from "node:assert/strict";
import { menuItems, resolveMenuItems, matchesMenuSearch, targetFor } from "./navigationModel";
test("owner menu retains every operational route and uses only valid owner destinations",()=>{
 const items=resolveMenuItems("owner",true,()=>true,()=>false);
 for(const path of ["/dashboard","/manage-appointments","/available-times","/customers-list","/manage-services","/manage-employees","/packages","/working-time","/sliders","/business-logo","/booking-qr","/bank-cards","/manual-payments","/plans","/user-profile","/settings","/help"]) assert.ok(items.some(i=>i.path===path),path);
 assert.ok(!items.some(i=>["/home","/reserve","/employee","/submit-manual-payment"].includes(i.path)));
 assert.equal(new Set(menuItems.map(i=>i.path)).size,menuItems.length);
});
test("customer and employee menus contain no owner controls and unresolved role fails closed",()=>{
 const cust=resolveMenuItems("customer",false,()=>false,()=>true);
 assert.deepEqual(cust.map(i=>i.path).sort(),["/dashboard","/home","/reserve","/appointments-list","/submit-manual-payment","/user-profile","/settings","/help"].sort());
 assert.ok(cust.every(i=>!i.locked));
 assert.deepEqual(resolveMenuItems("employee",false,()=>false,()=>true).map(i=>i.path).sort(),["/employee","/help"]);
 assert.deepEqual(resolveMenuItems(null,true,()=>true,()=>false),[]);
});
test("owner plan locks consistently route to plans with origin, while help/profile remain usable",()=>{
 const items=resolveMenuItems("owner",true,key=>key!=="services",key=>key==="services");
 const slot=items.find(i=>i.path==="/available-times")!;
 assert.ok(slot.locked);assert.deepEqual(targetFor(slot),{path:"/plans",state:{from:"/available-times",reason:"feature_locked"}});
 const blocked=resolveMenuItems("owner",false,()=>true,()=>false);
 assert.ok(blocked.find(i=>i.path==="/manage-appointments")?.locked);
 for(const path of ["/plans","/help","/settings","/user-profile","/dashboard"])assert.equal(blocked.find(i=>i.path===path)?.locked,false);
});
test("Persian search handles Arabic keyboard variants, whitespace and aliases",()=>{
 const items=resolveMenuItems("owner",true,()=>true,()=>false);
 assert.ok(matchesMenuSearch(items.find(i=>i.path==="/bank-cards")!,"كارت هاي بانكي"));
 assert.ok(matchesMenuSearch(items.find(i=>i.path==="/available-times")!,"زمانهای آزاد"));
 assert.ok(matchesMenuSearch(items.find(i=>i.path==="/manage-employees")!,"کارمند"));
 assert.ok(!matchesMenuSearch(items.find(i=>i.path==="/available-times")!,"اشتراک"));
});
