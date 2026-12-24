const test=require('node:test'),assert=require('node:assert');
const C=require('../listening-core.js');
const R=16000;
function audio(parts){ // [giây, biên độ]
  const out=[];for(const[s,a]of parts)for(let i=0;i<s*R;i++)out.push(a*Math.sin(i*0.2));
  return Float32Array.from(out);
}
test('đúng hết: bỏ qua hoa thường và dấu câu',()=>{
  const d=C.diffWords("The meeting's at 3, isn’t it?","the meetings at three isnt it");
  assert.equal(d.score,1);assert.ok(d.ops.every(o=>o.t==='ok'));
});
test('thiếu, sai, thừa',()=>{
  const d=C.diffWords('please submit the report today','please send report today now');
  assert.deepEqual(d.ops.map(o=>o.t),['ok','wrong','miss','ok','ok','extra']);
  assert.equal(d.score,3/5);
});
test('để trống thì thiếu hết',()=>{
  const d=C.diffWords('where is it','');
  assert.equal(d.score,0);assert.deepEqual(d.ops.map(o=>o.t),['miss','miss','miss']);
});
test('cắt theo khoảng lặng',()=>{
  const s=C.segment(audio([[0.5,0],[2,0.5],[1,0],[1.5,0.5],[0.5,0]]),R);
  assert.equal(s.length,2);
  assert.ok(Math.abs(s[0].start-0.5)<0.2&&Math.abs(s[0].end-2.5)<0.2);
  assert.ok(Math.abs(s[1].start-3.5)<0.2&&Math.abs(s[1].end-5)<0.2);
});
test('ngắt hơi ngắn không tách câu',()=>{
  assert.equal(C.segment(audio([[1,0.5],[0.15,0],[1,0.5]]),R).length,1);
});
test('không có khoảng lặng vẫn chia không quá 14 giây',()=>{
  const s=C.segment(audio([[40,0.5]]),R);
  assert.ok(s.length>=3);assert.ok(s.every(x=>x.end-x.start<=14.01));
});
test('im lặng hoàn toàn: không có câu',()=>{assert.deepEqual(C.segment(audio([[3,0]]),R),[]);});
test('điểm tách nằm ở chỗ nhỏ tiếng',()=>{
  const p=C.splitPoint(audio([[2,0.5],[0.2,0],[2,0.5]]),R,{start:0,end:4.2});
  assert.ok(p>1.95&&p<2.25);
});
test('lịch ôn 1-3-7 ngày, sai thì làm lại',()=>{
  const D=864e5;let c=C.schedule({},false,0);assert.deepEqual([c.stage,c.due],[0,D]);
  c=C.schedule(c,true,0);assert.deepEqual([c.stage,c.due],[1,3*D]);
  c=C.schedule(c,true,0);assert.deepEqual([c.stage,c.due],[2,7*D]);
  c=C.schedule(c,true,0);assert.equal(c.done,true);
  assert.deepEqual([C.schedule(c,false,0).stage,C.schedule(c,false,0).done],[0,false]);
});
test('WAV 16-bit mono',()=>{
  const b=C.encodeWav(new Float32Array([0,1,-1]),R),v=new DataView(b);
  assert.equal(b.byteLength,50);assert.equal(v.getUint32(24,true),R);
  assert.equal(v.getInt16(46,true),32767);
});
test('báo cáo: chỉ lấy câu đã chép hoặc đánh dấu, chấm theo lần chép đầu',()=>{
  const r=C.reportData([
    {start:0,end:2,text:'a b',first:'a',typed:'a b',score:1},
    {start:2,end:4,text:'chưa đụng tới'},
    {start:4,end:6,text:'c d',marked:true},
    {start:6,end:8,text:'e f',typed:'e f',score:1,edited:true},
  ]);
  assert.deepEqual(r.items.map(i=>i.no),[1,3,4]);
  assert.deepEqual([r.items[0].first.score,r.items[0].latest],[0.5,1]);
  assert.equal(r.items[1].first,null);
  assert.equal(r.items[1].machine,true);assert.equal(r.items[2].machine,false);
  assert.deepEqual([r.attempted,r.marked,r.average],[2,1,0.75]);
});
test('báo cáo rỗng',()=>{assert.deepEqual(C.reportData([{start:0,end:1}]),{items:[],attempted:0,marked:0,average:null});});
test('xếp theo ngày (mới nhất trước), trong ngày theo giờ thêm',()=>{
  const at=(d,h,m)=>new Date(2026,11,d,h,m).getTime();
  const g=C.groupByDay([{id:'c',created:at(12,11,0)},{id:'a',created:at(11,23,59)},{id:'b',created:at(12,0,1)}]);
  assert.deepEqual(g.map(x=>[x.key,x.items.map(i=>i.id).join('')]),[['2026-12-12','bc'],['2026-12-11','a']]);
});
test('báo cáo cả đề cộng dồn các part',()=>{
  const r=C.examReport([
    {name:'p1',segs:[{start:0,end:1,text:'a b',first:'a b',score:1}]},
    {name:'p2',segs:[{start:0,end:1,text:'c d',first:'c',score:.5},{start:1,end:2,text:'e',marked:true}]},
    {name:'p3',segs:[{start:0,end:1}]},
  ]);
  assert.deepEqual([r.attempted,r.marked,r.average,r.count],[2,1,0.75,3]);
  assert.deepEqual(r.parts.map(p=>[p.name,p.items.length]),[['p1',1],['p2',2],['p3',0]]);
});
test('đoán part từ tên hoặc nhãn, không chắc thì để trống',()=>{
  assert.deepEqual(['Part 3 - q1.mp3','test1_part-2.mp3','ETS PART4','q7.mp3','part 12.mp3'].map(C.guessPart),[3,2,4,0,0]);
});
test('xếp theo part 1-4, chưa xếp lên đầu; trong part theo thứ tự đã sắp rồi tới giờ thêm',()=>{
  const g=C.arrange([
    {id:'a',name:'x',part:2,created:1},
    {id:'b',name:'part1.mp3',created:2},
    {id:'c',name:'y',part:2,pos:0,created:3},
    {id:'d',name:'z',created:4},
    {id:'e',name:'part3',part:0,created:5},
  ]);
  assert.deepEqual(g.map(x=>[x.part,x.items.map(i=>i.id).join('')]),[[0,'de'],[1,'b'],[2,'ca']]);
});
test('trang chữa nghe còn đủ định dạng in PDF',()=>{
  const css=require('node:fs').readFileSync(__dirname+'/../listening.html','utf8').split('<style>')[1].split('</style>')[0];
  for(const rule of ['#report{display:none}','@media print','body.printing>*:not(#report){display:none!important}','#report article{','break-inside:avoid'])
    assert.ok(css.includes(rule),'thiếu '+rule);
});
test('sao lưu đầy đủ: đóng gói rồi mở lại giữ nguyên từng file',async()=>{
  const files=[new Blob(['ID3-mot'],{type:'audio/mpeg'}),new Blob([new Uint8Array([0,255,10,13])],{type:'audio/wav'})];
  const pack=C.packBackup({lessons:[{id:'a',name:'Đề số 1'}]},files);
  const r=await C.readBackup(pack);
  assert.equal(r.data.lessons[0].name,'Đề số 1');
  assert.equal(r.files.length,2);
  assert.equal(await r.files[0].text(),'ID3-mot');
  assert.equal(r.files[0].type,'audio/mpeg');
  assert.deepEqual([...new Uint8Array(await r.files[1].arrayBuffer())],[0,255,10,13]);
});
test('sao lưu đầy đủ: file lạ trả về null, file cụt thì báo lỗi',async()=>{
  assert.equal(await C.readBackup(new Blob(['{"app":"toeic-listening"}'])),null);
  const pack=C.packBackup({},[new Blob(['abcdef'])]);
  await assert.rejects(C.readBackup(pack.slice(0,pack.size-2)));
});
test('nhập bản sao lưu không đè bài đã chữa trên máy',()=>{
  const local={id:'a',name:'mới đổi',segs:[{start:0,end:2,text:'x',first:'local',score:1},{start:3,end:5,text:''},{start:6,end:8}]};
  const old={id:'a',name:'cũ',segs:[{start:0,end:2,text:'y',first:'old',score:0},{start:3,end:5,text:'hello',first:'helo',typed:'helo',score:0.5,marked:true},{start:6,end:9,first:'khác đoạn'}]};
  const m=C.mergeLesson(local,old);
  assert.equal(m.name,'mới đổi');
  assert.equal(m.segs[0].first,'local');assert.equal(m.segs[0].text,'x');
  assert.deepEqual([m.segs[1].first,m.segs[1].score,m.segs[1].text,m.segs[1].marked],['helo',0.5,'hello',true]);
  assert.equal(m.segs[2].first,undefined);
});
