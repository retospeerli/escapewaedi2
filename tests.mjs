import assert from 'node:assert/strict';
import {normalizeName,validateName,levelFromCode,codeForLevel,LEVEL_COUNT} from './crypto.js';
assert.equal(normalizeName('äÖü'),'AEOEUE');
assert.equal(validateName('müller'),'MUELLER');
for(const bad of ['',' MAXXX','MAX','abc123','TEST-USER','MUSTER '])assert.throws(()=>validateName(bad));
const codes=['YYJBHZMH','IUDWVRZX','MYINEKAL','XOXMFZXX'];
for(const [i,c] of codes.entries()){
  assert.equal(codeForLevel(i+1,'Muster'),c);
  assert.equal(levelFromCode(' '+c.toLowerCase()+' ','muster'),i+1);
  assert.equal(levelFromCode(c,'ANDERS'),null);
}
for(const c of ['','WUJMSXDUXBI','SYEXMEPYF','A B','00000000'])assert.equal(levelFromCode(c,'MUSTER'),null);
assert.throws(()=>codeForLevel(0,'MUSTER'));
assert.throws(()=>codeForLevel(LEVEL_COUNT+1,'MUSTER'));
console.log('Namensprüfung und persönliche Wiedereinstiegscodes OK.');
