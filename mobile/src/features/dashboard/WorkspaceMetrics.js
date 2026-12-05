import React from 'react';
import {Reveal} from '../../../Loading';
import {MetricSkeleton} from '../../../Skeleton';
import {tr,formatNumber} from '../../../localization';
import {styles} from '../../theme/styles';
import {MetricCard} from '../../components/ui';
export default function WorkspaceMetrics({lang,loading,summary}){const tt=value=>tr(lang,value);
 return loading&&!summary?<MetricSkeleton lang={lang} styles={styles}/>:<Reveal loading={loading} revision={summary} style={styles.metrics}><MetricCard label={tt('TOTAL RECORDS')} value={formatNumber(lang,summary?.total)}/><MetricCard label={tt('MY ASSIGNMENTS')} value={formatNumber(lang,summary?.myAssignments)}/></Reveal>;
}
