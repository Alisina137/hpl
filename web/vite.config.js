import {defineConfig} from 'vite';

// Default local frontend preview shares the existing hosted API and accounts.
// Set FIELDOPS_API_PROXY=http://127.0.0.1:4000 for isolated local API development.
const target=process.env.FIELDOPS_API_PROXY||'https://hpl-review.onrender.com';
const origin=new URL(target);
if(!['http:','https:'].includes(origin.protocol)||origin.username||origin.password)throw Error('FIELDOPS_API_PROXY must be an HTTP(S) API origin without credentials');
export default defineConfig({
 root:'web',
 server:{host:'127.0.0.1',port:5173,strictPort:true,proxy:{'/api':{target:origin.origin,changeOrigin:true}}},
 build:{outDir:'dist'}
});
