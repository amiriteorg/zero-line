import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
let failed=0;
for(let job=1;job<=10;job++){
  const path='scripts/proof/job'+job+'.mjs';
  if(!existsSync(path)){console.error('FAIL Job '+job+': not implemented; no browser proof available.');failed++;continue;}
  const result=spawnSync(process.execPath,[path],{stdio:'inherit'});
  if(result.status!==0){failed++;console.error('FAIL Job '+job+': proof did not pass.');}
}
console.log((10-failed)+' jobs passed; '+failed+' jobs failed or remain unfinished.');
if(failed)process.exitCode=1;
