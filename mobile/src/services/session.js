// Existing SecureStore payload shape, retained for already-installed builds.
export function parseStoredSession(raw){
 try{const value=JSON.parse(raw);
  if(typeof value?.server!=='string'||!/^https?:\/\//i.test(value.server)||typeof value.token!=='string'||!/^[a-f0-9]{64}$/.test(value.token))return null;
  return {server:value.server,token:value.token};
 }catch{return null}
}
export const sessionKey='fieldops-auth';
export const languageKey='fieldops-language';
