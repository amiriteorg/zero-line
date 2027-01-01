import {checker,save} from '../lib/node-io.mjs';
import {startBrowser,openPage} from '../lib/person.mjs';
import {tags,file} from './tools.mjs';
import {pathToFileURL} from 'node:url';

const {check,done}=checker('Five new chart types');
const b=await startBrowser();
const samples={
  distribution:'Sample,Seconds\nA,0\nB,4\nC,4\nD,8\nE,8\nF,10',
  rank:'Team,2020,2021,2022\nRed,1,7,5\nBlue,8,2,5\nGold,9,3,7',
  waterfall:'Step,Change\nOpening,100\nSales,30\nCosts,-50\nClosing,80',
  pyramid:'Age,Year,Women,Men\n0–9,2020,50,20\n10–19,2020,32,31\n0–9,2021,61,23\n10–19,2021,33,38',
  places:'City,Latitude,Longitude,Count\nHill,30,0,9\nVale,40,50,1'
};
try{
  const p=await openPage(b,{panels:true,width:1280,height:800});
  for(const [kind,text] of Object.entries(samples)){
    await p.click('#start-again');
    await p.type('#paste-data',text);
    await p.click('#import-data');
    check(await p.value('#kind')===kind,'recommended '+kind);
    const svg=await file(p);
    save('out/sixth/'+kind+'.svg',svg);
    const html=await file(p,'html');
    const path=save('out/sixth/'+kind+'.html',html);
    const article=await openPage(b,{url:pathToFileURL(path).href,width:390,height:844});
    check(await article.eval('!!document.querySelector("figure[data-ready=true] canvas")&&document.querySelectorAll("tbody tr").length')===text.split('\n').length-1,kind+' opens offline with all observations');
    await article.close();
    if(kind==='distribution'){
      check(tags(svg,'circle','sample').length===6,'six dots including the maximum');
      check(tags(svg,'text','median')[0]?.text.endsWith('6'),'median midway between 4 and 8');
    }else if(kind==='rank'){
      const [a,b,c]=tags(svg,'circle','rank').sort((a,b)=>a['data-record'].localeCompare(b['data-record']));
      check(+c.cy<+b.cy&&a.cy===b.cy,'ties share second place');
    }else if(kind==='waterfall'){
      const [a,b,c,d]=tags(svg,'rect','bridge');
      check(Math.abs(+b.x-a.x-a.width)<.01&&Math.abs(+c.x-d.x-d.width)<.01&&Math.abs(c.width/d.width-50/80)<.001,'floating steps join, closing at 80');
    }else if(kind==='pyramid'){
      const [m,w]=['male','female'].map(role=>tags(svg,'rect',role)[0]);
      check(+m.x+ +m.width<+w.x&&Math.abs(m.width/w.width-23/61)<.001,'men on the left in 2021');
      await p.eval('document.querySelector("#preview canvas").focus()');
      await p.key('ArrowLeft');
      const earlier=await file(p);
      const widths=['male','female'].map(role=>+tags(earlier,'rect',role)[0].width);
      check(Math.abs(widths[0]/widths[1]-20/50)<.001,'keyboard back to 2020');
    }else{
      const [a,b]=tags(svg,'circle','place-dot');
      check(Math.abs((a.r/b.r)**2-9)<.001&&+a.cx<+b.cx&&+a.cy>+b.cy,'coordinates and nine to one area ratio');
      check(svg.includes('data-region="Italy"')&&!svg.includes('data-region="Canada"')&&
        b.cx-a.cx>180,'regional map crops to the points with relevant borders');
      await p.click('#start-again');
      await p.type('#paste-data',text.replace('30,0','30,-142'));
      await p.click('#import-data');
      check(tags(await file(p),'path').length>100,'world borders');
    }
  }
  check(!p.errors.length,'no editor exceptions',p.errors.join());
}finally{
  await b.close();
}
done();
