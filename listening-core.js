/* Logic thuần cho trang chữa đề nghe: so từ, cắt câu, lịch ôn, WAV. */
(function(root){
'use strict';
const NUM={zero:'0',one:'1',two:'2',three:'3',four:'4',five:'5',six:'6',seven:'7',eight:'8',nine:'9',ten:'10',eleven:'11',twelve:'12'};
function tokenize(text){
  return String(text||'').split(/[\s\-—–]+/).map(raw=>{
    const n=raw.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
    return {raw,norm:NUM[n]||n};
  }).filter(t=>t.norm);
}
/* Khoảng cách sửa theo từ; score = số từ đúng / số từ trong script. */
function diffWords(refText,hypText){
  const a=tokenize(refText),b=tokenize(hypText),n=a.length,m=b.length;
  const d=Array.from({length:n+1},()=>new Array(m+1).fill(0));
  for(let i=n;i>=0;i--)for(let j=m;j>=0;j--){
    if(i===n)d[i][j]=m-j;else if(j===m)d[i][j]=n-i;
    else d[i][j]=Math.min(d[i+1][j+1]+(a[i].norm===b[j].norm?0:1),d[i+1][j]+1,d[i][j+1]+1);
  }
  const ops=[];let i=0,j=0,ok=0;
  while(i<n||j<m){
    if(i<n&&j<m&&a[i].norm===b[j].norm&&d[i][j]===d[i+1][j+1]){ops.push({t:'ok',ref:a[i].raw});i++;j++;ok++;}
    else if(i<n&&j<m&&d[i][j]===d[i+1][j+1]+1){ops.push({t:'wrong',ref:a[i].raw,hyp:b[j].raw});i++;j++;}
    else if(i<n&&d[i][j]===d[i+1][j]+1){ops.push({t:'miss',ref:a[i].raw});i++;}
    else{ops.push({t:'extra',hyp:b[j].raw});j++;}
  }
  return {ops,score:n?ok/n:0};
}
const FRAME=0.02;
function energies(x,rate){
  const f=Math.round(rate*FRAME),out=new Float32Array(Math.ceil(x.length/f));
  for(let k=0;k<out.length;k++){
    let s=0,c=0;for(let i=k*f;i<Math.min(x.length,(k+1)*f);i++){s+=x[i]*x[i];c++;}
    out[k]=Math.sqrt(s/(c||1));
  }
  return out;
}
function quietest(e,from,to){
  let best=from,val=Infinity,mid=(from+to)/2;
  for(let k=from;k<to;k++){
    /* hoà nhau thì lấy chỗ gần giữa hơn */
    const v=e[k]+Math.abs(k-mid)*1e-7;if(v<val){val=v;best=k;}
  }
  return best;
}
function segment(x,rate,opt){
  const o=Object.assign({minSilence:0.4,maxLen:14,minLen:0.3,pad:0.12},opt);
  const e=energies(x,rate);if(!e.length)return [];
  const sorted=Float32Array.from(e).sort();
  const at=p=>sorted[Math.min(sorted.length-1,Math.floor(p*sorted.length))];
  const loud=at(0.95);if(loud<0.005)return [];
  const thr=Math.max(Math.min(at(0.1)*3,loud*0.3),loud*0.08);
  const gap=Math.round(o.minSilence/FRAME),runs=[];
  let start=-1,last=-1;
  for(let k=0;k<e.length;k++){
    if(e[k]<=thr)continue;
    if(start<0)start=k;else if(k-last>gap){runs.push([start,last+1]);start=k;}
    last=k;
  }
  if(start>=0)runs.push([start,last+1]);
  const max=Math.round((o.maxLen-2*o.pad)/FRAME),parts=[];
  const cut=(a,b)=>{
    if(b-a<=max){parts.push([a,b]);return;}
    const q=quietest(e,a+Math.floor((b-a)*0.3),a+Math.ceil((b-a)*0.7));
    cut(a,q);cut(q,b);
  };
  runs.forEach(r=>cut(r[0],r[1]));
  const dur=x.length/rate;
  return parts.filter(p=>(p[1]-p[0])*FRAME>=o.minLen).map(p=>({
    start:Math.max(0,p[0]*FRAME-o.pad),end:Math.min(dur,p[1]*FRAME+o.pad)}));
}
function splitPoint(x,rate,seg){
  const a=Math.floor(seg.start*rate),e=energies(x.subarray(a,Math.floor(seg.end*rate)),rate);
  return seg.start+quietest(e,Math.floor(e.length*0.2),Math.ceil(e.length*0.8))*FRAME;
}
const DAY=864e5,STEPS=[1,3,7];
function schedule(card,passed,now){
  const stage=!passed?0:(card.stage===undefined?0:card.stage+1);
  const done=stage>=STEPS.length;
  return Object.assign({},card,{stage,done,due:done?0:now+STEPS[stage]*DAY});
}
function encodeWav(x,rate){
  const buf=new ArrayBuffer(44+x.length*2),v=new DataView(buf);
  const str=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));};
  str(0,'RIFF');v.setUint32(4,36+x.length*2,true);str(8,'WAVE');str(12,'fmt ');
  v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
  v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);
  str(36,'data');v.setUint32(40,x.length*2,true);
  for(let i=0;i<x.length;i++){const s=Math.max(-1,Math.min(1,x[i]));v.setInt16(44+i*2,s<0?s*32768:s*32767,true);}
  return buf;
}
/* Số liệu cho bản PDF: chấm theo lần chép đầu tiên để thấy đúng chỗ nghe yếu. */
function reportData(segs){
  const items=[];
  segs.forEach((s,i)=>{
    const first=s.first!==undefined?s.first:s.score!==undefined?s.typed||'':undefined;
    if(first===undefined&&!s.marked)return;
    items.push({no:i+1,start:s.start,text:s.text||'',marked:!!s.marked,machine:!s.edited,typed:first,
      first:first!==undefined&&s.text?diffWords(s.text,first):null,latest:s.score===undefined?null:s.score});
  });
  const done=items.filter(i=>i.first);
  return {items,attempted:done.length,marked:items.filter(i=>i.marked).length,
    average:done.length?done.reduce((a,i)=>a+i.first.score,0)/done.length:null};
}
/* Danh sách file: ngày mới nhất lên trước, trong ngày giữ đúng thứ tự thêm vào. */
function groupByDay(lessons){
  const two=n=>String(n).padStart(2,'0'),map=new Map();
  lessons.slice().sort((a,b)=>a.created-b.created).forEach(l=>{
    const d=new Date(l.created),key=d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate());
    if(!map.has(key))map.set(key,{key,items:[]});
    map.get(key).items.push(l);
  });
  return [...map.values()].reverse();
}
/* Part đã chọn (0 = chưa xếp); chưa chọn thì đoán từ tên file / nhãn. */
function guessPart(text){const m=/part[\s_-]*([1-4])(?!\d)/i.exec(text||'');return m?+m[1]:0;}
const partOf=l=>l.part!==undefined?l.part:guessPart(l.name)||guessPart(l.tag);
function arrange(lessons){
  return [0,1,2,3,4].map(part=>({part,items:lessons.filter(l=>partOf(l)===part)
    .sort((a,b)=>(a.pos===undefined?Infinity:a.pos)-(b.pos===undefined?Infinity:b.pos)||a.created-b.created)})).filter(g=>g.items.length);
}
function examReport(lessons){
  const parts=lessons.map(l=>Object.assign({name:l.name,created:l.created},reportData(l.segs)));
  const all=parts.flatMap(p=>p.items),done=all.filter(i=>i.first);
  return {parts,count:all.length,attempted:done.length,marked:all.filter(i=>i.marked).length,
    average:done.length?done.reduce((a,i)=>a+i.first.score,0)/done.length:null};
}
/* Bản sao lưu đầy đủ: 8 byte nhận dạng, 4 byte độ dài phần mô tả, mô tả JSON, rồi nối tiếp các file.
   Không đổi sang base64 nên vài trăm MB file nghe vẫn đóng gói được. */
const MAGIC='LEVANG01';
function packBackup(data,files){
  const head=new TextEncoder().encode(JSON.stringify({data,files:files.map(f=>({size:f.size,type:f.type}))}));
  const len=new Uint8Array(4);new DataView(len.buffer).setUint32(0,head.length,true);
  return new Blob([MAGIC,len,head,...files],{type:'application/octet-stream'});
}
async function readBackup(blob){
  if(await blob.slice(0,8).text()!==MAGIC)return null;
  const n=new DataView(await blob.slice(8,12).arrayBuffer()).getUint32(0,true);
  const head=JSON.parse(await blob.slice(12,12+n).text());
  let at=12+n;
  const files=head.files.map(f=>{const part=blob.slice(at,at+f.size,f.type);at+=f.size;return part;});
  if(at!==blob.size)throw new Error('file sao lưu bị thiếu');
  return {data:head.data,files};
}
/* Gộp bài trong bản sao lưu vào bài đang có: chỉ lấp chỗ trống, việc đã làm trên máy được giữ. */
function mergeLesson(local,backup){
  const key=s=>s.start.toFixed(2)+'-'+s.end.toFixed(2),old=new Map(backup.segs.map(s=>[key(s),s]));
  return Object.assign({},local,{segs:local.segs.map(s=>{
    const b=old.get(key(s));if(!b)return s;
    const m=Object.assign({},s);
    if(!m.text&&b.text){m.text=b.text;m.edited=b.edited;}
    if(m.first===undefined&&m.score===undefined)['first','score','typed'].forEach(k=>{if(b[k]!==undefined)m[k]=b[k];});
    if(b.marked)m.marked=true;
    return m;
  })});
}
const api={packBackup,readBackup,mergeLesson,guessPart,partOf,arrange,groupByDay,examReport,tokenize,diffWords,segment,splitPoint,schedule,encodeWav,reportData};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.LC=api;
})(this);
