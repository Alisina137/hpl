// Never echo raw subprocess stderr: it can contain connection details.
export function backupFailure(program,result){
 const message=String(result.stderr||'');
 const code=result.error?.code;
 if(code==='ENOENT')return program+' not found; install PostgreSQL 18 client tools and check PATH';
 if(code==='ETIMEDOUT')return program+' timed out; check network and retry';
 if(code==='ENOBUFS')return program+' exceeded the 64 MiB backup/output limit';
 if(/certificate|root\.crt|ssl error|tls error|sslrootcert/i.test(message))return program+' TLS certificate verification failed; check trusted CA certificates, system clock and network TLS interception';
 if(/password authentication failed|no password supplied|authentication failed|channel binding/i.test(message))return program+' authentication failed; check the direct Neon connection string and role';
 if(/could not translate host|name or service not known|host not found/i.test(message))return program+' DNS lookup failed; check the direct Neon hostname and network';
 if(/timeout|timed out|connection refused|could not connect|connection reset|network is unreachable|server closed the connection/i.test(message))return program+' connection failed; check network access to Neon and retry';
 if(/server version mismatch|aborting because of server version/i.test(message))return program+' client version does not support the server; use PostgreSQL 18 tools';
 if(/permission denied|must be owner|insufficient privilege/i.test(message))return program+' database permission denied; use the authorized backup role';
 return program+' failed (exit '+(Number.isInteger(result.status)?result.status:'unknown')+'); verify client tools, connection and archive format';
}
