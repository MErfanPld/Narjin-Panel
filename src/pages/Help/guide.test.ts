import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolveGuideRole,employeePathAllowed,guides} from './guide';
test('help uses server role, employee signal takes precedence, unknown/admin fails closed',()=>{
 assert.equal(resolveGuideRole({application_role:'employee',is_owner:true},true),'employee');
 assert.equal(resolveGuideRole({application_role:'customer',is_owner:false},true),'owner');
 assert.equal(resolveGuideRole({application_role:'owner'}),'owner');
 assert.equal(resolveGuideRole({application_role:'customer',is_owner:true}),'customer');
 assert.equal(resolveGuideRole({is_owner:true}),'owner');
 assert.equal(resolveGuideRole({application_role:'admin'}),null);
 assert.equal(resolveGuideRole({application_role:'unknown',is_owner:true}),null);
 assert.equal(resolveGuideRole(null),null);
});
test('employee help path exception does not open owner/customer pages or arbitrary path',()=>{
 assert.equal(employeePathAllowed('/help'),true);
 assert.equal(employeePathAllowed('/employee'),true);
 for(const path of ['/manage-employees','/user-profile','/plans','/subscriptions','/help/owner','/home','/dashboard'])assert.equal(employeePathAllowed(path),false);
});
test('each role has separate detailed step-by-step copy with relevant latest workflows',()=>{
 for(const role of ['owner','customer','employee'] as const){assert.ok(guides[role].length>=4);assert.ok(guides[role].every(s=>s.title&&s.steps.length>=3));}
 assert.match(JSON.stringify(guides.owner),/کد معرف/);
 assert.match(JSON.stringify(guides.customer),/یک روز/);
 assert.match(JSON.stringify(guides.employee),/مجوز/);
 assert.ok(!guides.employee.some(s=>s.title==='خرید یا تمدید اشتراک'));
});
