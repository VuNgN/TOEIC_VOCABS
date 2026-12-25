const test=require('node:test'),assert=require('node:assert');
const R=require('../redo.js');
const D=864e5,T=1000*D;
test('làm sai thì hẹn lại sau 1 ngày, đúng liên tiếp 3 lần (1, 3, 7 ngày) thì xong',()=>{
  const r={};
  R.wrong(r,'a',T);assert.deepEqual(r.a,{stage:0,due:T+D,done:false});
  R.answer(r,'a',true,T+D);assert.equal(r.a.due,T+D+3*D);
  R.answer(r,'a',true,T+4*D);assert.equal(r.a.due,T+4*D+7*D);
  R.answer(r,'a',true,T+11*D);assert.equal(r.a.done,true);
});
test('sai lại giữa chừng thì về đầu',()=>{
  const r={a:{stage:2,due:T,done:false}};
  R.answer(r,'a',false,T);assert.deepEqual(r.a,{stage:0,due:T+D,done:false});
});
test('hàng đợi: chỉ câu đến hạn, cũ nhất trước; câu sai từ trước khi có tính năng được tính là đến hạn',()=>{
  const stats={cu:{c:0,x:1,last:false},daSuaDung:{c:1,x:1,last:true},chuaSai:{c:2,x:0,last:true},mat:{c:0,x:1,last:false}};
  const redo={hen:{stage:0,due:T+D,done:false},den:{stage:1,due:T-D,done:false},xong:{stage:3,due:0,done:true}};
  const has=k=>k!=='mat';
  assert.deepEqual(R.queue(stats,redo,has,T),['den','cu']);
  assert.equal(R.next({hen:redo.hen,xong:redo.xong},has),T+D);
});
