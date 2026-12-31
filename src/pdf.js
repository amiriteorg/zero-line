// Standard PDF Helvetica with a small custom encoding and an explicit
// ToUnicode table. All streams are ASCII so string offsets are byte offsets.
const extra=[
  ['ł','lslash'],['Ł','Lslash'],['–','endash'],['—','emdash'],['’','quoteright'],
  ['“','quotedblleft'],['”','quotedblright'],['‘','quoteleft'],['€','Euro'],
  ['…','ellipsis'],['→','arrowright'],['≥','greaterequal'],['−','minus'],
  ['Š','Scaron'],['š','scaron'],['Ž','Zcaron'],['ž','zcaron'],['œ','oe'],['Œ','OE'],['₂','two']
];

export function fontBytes(text){
  return [...text].map(c=>{
    const i=extra.findIndex(([letter])=>letter===c);
    const n=i<0?c.codePointAt(0):128+i;
    if(n>255) throw Error('Unsupported print character “'+c+'”. Save SVG to keep this lettering.');
    if(n<32||n>=127) return '\\'+n.toString(8).padStart(3,'0');
    return '()\\'.includes(c)?'\\'+c:c;
  }).join('');
}
function cmap(){
  const rows=[];
  for(let i=32;i<256;i++){
    const char=extra[i-128]?.[0].codePointAt(0)??i;
    rows.push('<'+i.toString(16)+'> <'+char.toString(16).padStart(4,'0')+'>');
  }
  const blocks=[];
  while(rows.length){
    const block=rows.splice(0,90);
    blocks.push(block.length+' beginbfchar\n'+block.join('\n')+'\nendbfchar');
  }
  return `/CIDInit /ProcSet findresource begin
12 dict begin
begincmap
/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def
/CMapName /ZeroLine def
/CMapType 2 def
1 begincodespacerange
<00> <ff>
endcodespacerange
${blocks.join('\n')}
endcmap
CMapName currentdict /CMap defineresource pop
end
end`;
}

export function documentPDF(content,w,h,serif){
  const encoding='/Encoding << /Type /Encoding /BaseEncoding /WinAnsiEncoding /Differences [128 '+extra.map(e=>'/'+e[1]).join(' ')+'] >>';
  const font=name=>`<< /Type /Font /Subtype /Type1 /BaseFont /${name} ${encoding} /ToUnicode 7 0 R >>`;
  const stream=data=>`<< /Length ${data.length} >>\nstream\n${data}\nendstream`;
  const opacities=new Set([...content.matchAll(/\/Opacity(\d+) gs/g)].map(m=>m[1]));
  const states=[...opacities].map(n=>'/Opacity'+n+' << /ca '+n/100+' /CA '+n/100+' >>').join(' ');
  const objects=[
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /Font << /Regular 5 0 R /Bold 6 0 R >> /ExtGState << ${states} >> >> /Contents 4 0 R >>`,
    stream(content),font(serif?'Times-Roman':'Helvetica'),font(serif?'Times-Bold':'Helvetica-Bold'),stream(cmap())
  ];
  let pdf='%PDF-1.4\n';
  const offsets=['0000000000 65535 f '];
  objects.forEach((object,i)=>{
    offsets.push(String(pdf.length).padStart(10,'0')+' 00000 n ');
    pdf+=(i+1)+' 0 obj\n'+object+'\nendobj\n';
  });
  const start=pdf.length;
  pdf+=`xref\n0 ${offsets.length}\n${offsets.join('\n')}\ntrailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`;
  return pdf;
}
