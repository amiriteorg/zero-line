// Minimal WebM with one VP8 track. Timestamps are absolute frame numbers
// rounded to milliseconds, so rounding never accumulates across clusters.
function bytes(n,length=1){
  while(n>=256**length) length++;
  const b=new Uint8Array(length);
  for(let i=length-1;i>=0;i--){
    b[i]=n%256;
    n=Math.floor(n/256);
  }
  return b;
}
function element(id,...parts){
  const data=new Blob(parts.map(p=>{
    if(typeof p==='number') return bytes(p);
    return p;
  }));
  let n=1;
  while(data.size>=128**n-1) n++;
  return new Blob([bytes(id),bytes(128**n+data.size,n),data]);
}

export function webm({width,height,framerate},samples){
  const e=element;
  const header=e(0x1a45dfa3,e(0x4286,1),e(0x42f7,1),e(0x42f2,4),e(0x42f3,8),
    e(0x4282,'webm'),e(0x4287,2),e(0x4285,2));
  const ms=i=>Math.round(i*1000/framerate);
  const length=new DataView(new ArrayBuffer(8));
  length.setFloat64(0,samples.length*1000/framerate);
  const info=e(0x1549a966,e(0x2ad7b1,1000000),e(0x4489,length),e(0x4d80,'Zero Line'),e(0x5741,'Zero Line'));
  const video=e(0xe0,e(0xb0,width),e(0xba,height));
  const tracks=e(0x1654ae6b,e(0xae,e(0xd7,1),e(0x73c5,1),e(0x83,1),e(0x86,'V_VP8'),
    e(0x23e383,Math.round(1e9/framerate)),video));
  const clusters=[];
  for(let i=0;i<samples.length;i+=framerate){
    const blocks=samples.slice(i,i+framerate).map((s,j)=>
      e(0xa3,0x81,bytes(ms(i+j)-ms(i),2),s.key?128:0,s.bytes));
    clusters.push(e(0x1f43b675,e(0xe7,ms(i)),...blocks));
  }
  return new Blob([header,e(0x18538067,info,tracks,...clusters)],{type:'video/webm'});
}
