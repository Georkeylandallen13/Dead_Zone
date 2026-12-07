// Unpacks tx.zip, vo.zip and md.zip into their folders on each Render build
const fs=require('fs'),path=require('path');const AdmZip=require('adm-zip');
for(const z of ['tx.zip','vo.zip','md.zip','au.zip']){const p=path.join(__dirname,z);if(!fs.existsSync(p))continue;
 const zip=new AdmZip(p);let n=0;for(const e of zip.getEntries()){if(e.isDirectory||e.entryName.startsWith('__MACOSX'))continue;
  const out=path.join(__dirname,e.entryName);fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,e.getData());n++}
 console.log('extracted',n,'files from',z)}// Unpacks tx.zip, vo.zip and md.zip into their folders on each Render build
const fs=require('fs'),path=require('path');const AdmZip=require('adm-zip');
for(const z of ['tx.zip','vo.zip','md.zip','au.zip']){const p=path.join(__dirname,z);if(!fs.existsSync(p))continue;
 const zip=new AdmZip(p);let n=0;for(const e of zip.getEntries()){if(e.isDirectory||e.entryName.startsWith('__MACOSX'))continue;
  const out=path.join(__dirname,e.entryName);fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,e.getData());n++}
 console.log('extracted',n,'files from',z)}// Unpacks tx.zip, vo.zip and md.zip into their folders on each Render build
const fs=require('fs'),path=require('path');const AdmZip=require('adm-zip');
for(const z of ['tx.zip','vo.zip','md.zip','au.zip']){const p=path.join(__dirname,z);if(!fs.existsSync(p))continue;
 const zip=new AdmZip(p);let n=0;for(const e of zip.getEntries()){if(e.isDirectory||e.entryName.startsWith('__MACOSX'))continue;
  const out=path.join(__dirname,e.entryName);fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,e.getData());n++}
 console.log('extracted',n,'files from',z)}
