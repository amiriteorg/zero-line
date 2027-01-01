import {readFileSync} from 'node:fs';

const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
export function fixtures(file='first.txt'){
  const entries=[];
  for(const block of read(file).trim().split('\n\n')){
    const [group,...lines]=block.split('\n');
    const tables=JSON.parse(read(group+'.json'));
    for(const line of lines){
      const [id,kind,...words]=line.split(' ');
      const reason=words.join(' ');
      if(!Object.hasOwn(tables,id)||!reason.endsWith('.')) throw Error('Check '+line);
      entries.push({name:group+'/'+id,kind,reason,text:tables[id]});
      delete tables[id];
    }
    if(Object.keys(tables).length) throw Error('Missing expectations in '+group);
  }
  return entries;
}
