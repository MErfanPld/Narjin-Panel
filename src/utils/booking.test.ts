import test from "node:test";
import assert from "node:assert/strict";
import {validCard, duration, schedule, canPay} from "./booking";
test("card and IBAN checksum",()=>{
  assert.equal(validCard("۴۱۱۱-۱۱۱۱ ۱۱۱۱ ۱۱۱۱"),true);
  assert.equal(validCard("0000000000000000"),false);
  assert.equal(validCard("IR062960000000100324200001"),true);
});
test("booking labels",()=>{
  assert.equal(duration("01:30:00"),"۱ ساعت و ۳۰ دقیقه");
  assert.match(schedule({date:"2026-12-19",start_time:"09:00",end_time:"09:30"}),/۲۸ آذر ۱۴۰۵ ساعت ۰۹:۰۰ تا ۰۹:۳۰/);
});
test("payment button",()=>{
  const a={status:"confirmed",remaining_amount:"100",payment_status:"unpaid"};
  assert.ok(canPay(a));
  assert.ok(!canPay({...a,status:"canceled"}));
  assert.ok(!canPay({...a,payment_status:"pending_review"}));
});
