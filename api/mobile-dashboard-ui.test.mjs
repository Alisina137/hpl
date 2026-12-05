import test from 'node:test';
import assert from 'node:assert/strict';
import {dashboardKeys,metricLabels,percent} from '../mobile/src/features/dashboard/metrics.js';
import {recordListPath} from '../mobile/src/services/api.js';
import {dashboardFilters} from './mobile-dashboard.mjs';
import {tr} from '../mobile/localization.js';
test('dashboard cards have canonical drilldown filters and locale labels',()=>{
 for(const role of ['employee','manager','admin'])for(const key of dashboardKeys(role,true)){assert.ok(dashboardFilters.includes(key));assert.ok(metricLabels[key]);for(const lang of ['fa','ps'])assert.notEqual(tr(lang,metricLabels[key]),metricLabels[key]);}
 for(const key of ['Assigned records','Assignment coverage','Dashboard filter','Recently updated records','Employee workload','Active staff'])for(const lang of ['fa','ps'])assert.notEqual(tr(lang,key),key);
 assert.ok(!dashboardKeys('employee',false).includes('overdue'));assert.equal(percent(0,0),0);assert.equal(percent(2,3),67);
 const u=new URL(recordListPath('operations',{metric:'overdue',tab:'mine',search:'A&B',status:'Assigned',page:2}),'https://example.test');assert.equal(u.pathname,'/operations/dashboard-records');assert.equal(u.searchParams.get('metric'),'overdue');assert.equal(u.searchParams.get('q'),'A&B');assert.equal(u.searchParams.get('page'),'2');
 assert.equal(new URL(recordListPath('operations'),'https://example.test').pathname,'/operations/records');
});
