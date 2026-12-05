import {spawnSync} from 'node:child_process';
const result=spawnSync(process.execPath,['--test','api/server.test.mjs'],{stdio:'inherit',env:{...process.env,DATABASE_URL:'pg-mem://test'}});
process.exit(result.status??1);
