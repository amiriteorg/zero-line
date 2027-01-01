// One silent, constant-rate AVC track. The encoder supplies length-prefixed
// NAL units in presentation order and its own decoder configuration (avcC).
const u16=n=>Uint8Array.of(n>>>8,n);
const u32=n=>Uint8Array.of(n>>>24,n>>>16,n>>>8,n);
const zero=n=>new Uint8Array(n);
const ascii=s=>new TextEncoder().encode(s);
function box(type,...parts){
  const length=parts.reduce((n,p)=>n+p.length,8);
  const bytes=new Uint8Array(length);
  bytes.set(u32(length));
  bytes.set(ascii(type),4);
  let offset=8;
  for(const p of parts){
    bytes.set(p,offset);
    offset+=p.length;
  }
  return bytes;
}
const full=(name,flags,...parts)=>box(name,u32(flags),...parts);

export function mp4({width,height,framerate},samples,description){
  if(!description?.byteLength) throw Error('Missing AVC configuration.');
  const ftyp=box('ftyp',ascii('isom'),u32(512),ascii('isomiso2avc1mp41'));
  const matrix=[65536,0,0,0,65536,0,0,0,1<<30].map(u32);
  const duration=u32(samples.length);
  const clock=[zero(8),u32(framerate),duration];
  const mvhd=full('mvhd',0,...clock,u32(65536),u16(256),zero(10),...matrix,zero(24),u32(2));
  const tkhd=full('tkhd',7,zero(8),u32(1),zero(4),duration,zero(16),...matrix,u32(width*65536),u32(height*65536));
  const mdhd=full('mdhd',0,...clock,u16(0x55c4),zero(2));
  const hdlr=full('hdlr',0,zero(4),ascii('vide'),zero(12),ascii('Video\0'));
  const vmhd=full('vmhd',1,zero(8));
  const dinf=box('dinf',full('dref',0,u32(1),full('url ',1)));
  const avc=box('avc1',zero(6),u16(1),zero(16),u16(width),u16(height),
    u32(72<<16),u32(72<<16),zero(4),u16(1),zero(32),u16(24),u16(65535),box('avcC',new Uint8Array(description)));
  const sync=[];
  const lengths=new DataView(new ArrayBuffer(samples.length*4));
  let size=8;
  for(const [i,sample] of samples.entries()){
    if(sample.key) sync.push(u32(i+1));
    lengths.setUint32(i*4,sample.bytes.length);
    size+=sample.bytes.length;
  }
  const table=box('stbl',
    full('stsd',0,u32(1),avc),
    full('stts',0,u32(1),duration,u32(1)),
    full('stsc',0,u32(1),u32(1),duration,u32(1)),
    full('stsz',0,u32(0),duration,new Uint8Array(lengths.buffer)),
    full('stco',0,u32(1),u32(ftyp.length+8)),
    full('stss',0,u32(sync.length),...sync));
  const media=box('mdia',mdhd,hdlr,box('minf',vmhd,dinf,table));
  const moov=box('moov',mvhd,box('trak',tkhd,media));
  return new Blob([ftyp,u32(size),ascii('mdat'),...samples.map(s=>s.bytes),moov],{type:'video/mp4'});
}
