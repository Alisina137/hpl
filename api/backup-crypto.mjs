import {randomBytes,scryptSync,createCipheriv,createDecipheriv} from 'node:crypto';
const magic=Buffer.from('FIELDOPS-BACKUP-V1\n'),LIMIT=64*1024*1024;
function key(passphrase,salt){if(typeof passphrase!=='string'||passphrase.length<20)throw Error('Use a backup passphrase of at least 20 characters');return scryptSync(passphrase,salt,32,{N:32768,r:8,p:1,maxmem:64*1024*1024})}
export function seal(plain,passphrase){
 if(!Buffer.isBuffer(plain)||plain.length>LIMIT)throw Error('Backup exceeds local tool 64 MiB limit');
 const salt=randomBytes(16),iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key(passphrase,salt),iv);
 const header=Buffer.concat([magic,salt,iv]);cipher.setAAD(header);
 const encrypted=Buffer.concat([cipher.update(plain),cipher.final()]);return Buffer.concat([header,cipher.getAuthTag(),encrypted]);
}
export function openBackup(data,passphrase){
 const n=magic.length;
 if(!Buffer.isBuffer(data)||data.length<n+44||data.length>LIMIT+n+44||!data.subarray(0,n).equals(magic))throw Error('Invalid encrypted backup format');
 const salt=data.subarray(n,n+16),iv=data.subarray(n+16,n+28),tag=data.subarray(n+28,n+44),decipher=createDecipheriv('aes-256-gcm',key(passphrase,salt),iv);
 decipher.setAAD(data.subarray(0,n+28));decipher.setAuthTag(tag);
 return Buffer.concat([decipher.update(data.subarray(n+44)),decipher.final()]);
}
