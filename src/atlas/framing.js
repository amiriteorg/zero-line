import {camera,route,vector,wrap} from './sphere.js';

// The empty interval between adjacent longitudes belongs outside the frame.
// Include the bowed great circles, not just their endpoints.
export function extent(series){
  const lons=[];
  let south=90,north=-90;
  for(const s of series){
    for(const [lon,lat] of s.arc||[s.coords]){
      lons.push(lon);
      south=Math.min(south,lat);
      north=Math.max(north,lat);
    }
  }
  lons.sort((a,b)=>a-b);
  let gap=0,west;
  for(const [i,lon] of lons.entries()){
    const size=lon-(i?lons[i-1]:lons.at(-1)-360);
    if(size>gap){
      gap=size;
      west=lon;
    }
  }
  const span=360-gap;
  return {centre:[wrap(west+span/2),(south+north)/2],span,height:north-south};
}

// A shortest arc is visible in full when both ends face the viewer.
// Prefer the greatest total, then the most clearance from the horizon.
export function tour(series){
  let home,best=-1,margin=-1;
  function score(centre){
    const view=camera(centre);
    let amount=0,edge=1;
    for(const s of series){
      const depth=Math.min(view(s.xyz)[2],view(s.finish)[2]);
      if(depth<0) continue;
      amount+=Math.abs(s.values[0]);
      edge=Math.min(edge,depth);
    }
    if(amount>best||amount===best&&edge>margin){
      best=amount;
      margin=edge;
      home=centre;
    }
  }
  for(const s of series.slice(0,100)) score(s.arc[48]);
  for(let lat=-90;lat<=90;lat+=5){
    for(let lon=-180;lon<180;lon+=5) score([lon,lat]);
  }
  const [x,y]=home;
  for(let i=-10;i<=10;i++){
    for(let j=-10;j<=10;j++) if(Math.abs(y+j/2)<=90) score([wrap(x+i/2),y+j/2]);
  }
  return home;
}

export function hidden(s,view){
  return view(s.xyz)[2]<0||view(s.finish)[2]<0;
}

export function facing({home,stops},time){
  const i=Math.floor(time);
  if(!stops?.[i+1]) return home;
  return route(stops[i],stops[i+1],Math.min(1,(time-i)*1.6));
}
