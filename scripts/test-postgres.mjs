import {spawnSync} from 'node:child_process';
const result=spawnSync(process.execPath,['--test','api/server.test.mjs','api/phase3-acceptance.test.mjs','api/phase4-acceptance.test.mjs'],{stdio:'inherit',env:{...process.env,DATABASE_URL:'pg-mem://test'}});
process.exit(result.status??1);
