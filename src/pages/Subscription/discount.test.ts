import {test} from 'node:test';
import assert from 'node:assert/strict';
import {currentQuote,canCreateOrder,canCancelOrder,validQuote,priceBreakdown} from './discount';
const serverQuote={base_amount:590000,discount_amount:59001,discount_percent:'10',amount:530999,referral_code:'NARJIN10'};
const q={planId:2,input:'narjin10',quote:serverQuote};
test('quote bound to exact input and plan, no local amount calculation',()=>{
 assert.equal(currentQuote(q,2,' narjin10 '),serverQuote);
 assert.equal(currentQuote(q,3,'narjin10'),null);
 assert.equal(currentQuote(q,2,'changed'),null);
 assert.equal(canCreateOrder(2,'narjin10',q),true);
 assert.equal(canCreateOrder(2,'bad',q),false);
 assert.equal(canCreateOrder(3,'narjin10',q),false);
 assert.equal(canCreateOrder(2,'',null),true);
 assert.equal(canCreateOrder(null,'',null),false);
 assert.equal(priceBreakdown(serverQuote).amount,530999);
});
test('quote response validation and stored price breakdown preserve zero and legacy values',()=>{
 assert.equal(validQuote(serverQuote),true);
 assert.equal(validQuote({...serverQuote,amount:-1}),false);
 assert.equal(validQuote({...serverQuote,referral_code:''}),false);
 assert.equal(validQuote({...serverQuote,discount_percent:'bad'}),false);
 assert.equal(validQuote({...serverQuote,base_amount:'590000',discount_amount:'590000',discount_percent:100,amount:'0'}),true);
 assert.deepEqual(priceBreakdown({amount:290000}),{amount:290000,base:290000,discount:0,percent:0,code:''});
});
test('only pending order with no receipt can be cancelled',()=>{
 assert.equal(canCancelOrder({status:'pending',receipt_image:null}),true);
 assert.equal(canCancelOrder({status:'pending',receipt_image:'/private/receipt/'}),false);
 assert.equal(canCancelOrder({status:'awaiting_review',receipt_image:null}),false);
 assert.equal(canCancelOrder({status:'approved',receipt_image:null}),false);
 assert.equal(canCancelOrder({status:'cancelled',receipt_image:null}),false);
});

import {readOrderResponse,resumePayload,sameOrderSnapshot,withFreshDestination} from './discount';
import type {SubscriptionOrder} from '../../types/subscription';
test('resume uses nested canonical order, exact plan/code/identity and never reuses inactive card',()=>{
 const old={id:1,plan_id:2,tracking_code:'ORDER-1',status:'pending',amount:531000,base_amount:590000,discount_amount:59000,discount_percent:10,referral_code:'CODE10'} as SubscriptionOrder;
 const fresh={...old,card_number:'1234567890123456'};
 assert.equal(readOrderResponse({id:9,amount:0,order:fresh}),fresh);
 assert.equal(readOrderResponse(fresh),fresh);
 assert.deepEqual(resumePayload(old),{plan_id:2,referral_code:'CODE10',resume_order_id:1});
 assert.equal(resumePayload(fresh),null);
 assert.equal(resumePayload({...old,status:'cancelled'}),null);
 assert.equal(resumePayload({...old,receipt_image:'receipt'}),null);
 assert.equal(sameOrderSnapshot(old,fresh),true);
 assert.equal(sameOrderSnapshot(old,{...fresh,id:9}),false);
 assert.equal(sameOrderSnapshot(old,{...fresh,amount:531001}),false);
 assert.equal(sameOrderSnapshot(old,{...fresh,referral_code:'OTHER'}),false);
 assert.equal(withFreshDestination(old,fresh)?.card_number,fresh.card_number);
 assert.equal(withFreshDestination({...old,card_number:''},fresh)?.card_number,'');
});
