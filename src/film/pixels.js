// VP8 decoders assume limited-range BT.601 even if WebM declares the
// canvas's full range. Convert explicitly so pale grid lines stay visible.
export function videoPixels(canvas){
  const {width,height}=canvas;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const pixels=width*height;
  const bytes=new Uint8Array(pixels*1.5);
  const frame={format:'I420',codedWidth:width,codedHeight:height,
    colorSpace:{matrix:'smpte170m',fullRange:false}};
  return timing=>{
    const rgb=ctx.getImageData(0,0,width,height).data;
    let u=pixels,v=pixels*1.25;
    // Each 2 × 2 block has four luma samples and one pair of chroma samples.
    for(let y=0;y<height;y+=2) for(let x=0;x<width;x+=2){
      let r=0,g=0,b=0;
      const start=y*width+x;
      for(let j=0;j<4;j++){
        const pos=start+(j&1)+(j>1?width:0);
        const i=pos*4;
        const red=rgb[i],green=rgb[i+1],blue=rgb[i+2];
        bytes[pos]=16+((66*red+129*green+25*blue+128)>>8);
        r+=red;
        g+=green;
        b+=blue;
      }
      bytes[u++]=128+((-38*r-74*g+112*b+512)>>10);
      bytes[v++]=128+((112*r-94*g-18*b+512)>>10);
    }
    return new VideoFrame(bytes,{...frame,...timing});
  };
}
