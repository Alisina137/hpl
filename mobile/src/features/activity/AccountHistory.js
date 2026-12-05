import React,{useState} from 'react';
import {View} from 'react-native';
import {Text} from '../../../typography';
import {tr} from '../../../localization';
import {useRemote} from '../../services/useRemote';
import {RouteResult,Pagination} from '../../components/RoutePage';
import {ActionButton,EmptyState} from '../../components/ui';
import AuditEventCard from './AuditEventCard';
import {auditText} from './model';
export default function AccountHistory({lang,id,call}){const [page,setPage]=useState(1),[rev,setRev]=useState(0),tt=k=>auditText(lang,k,tr),state=useRemote('/users/'+id+'/history?page='+page,call,rev,{retainOnError:false}),retry=()=>setRev(v=>v+1);return <View style={{gap:12}}><Text>{tt('Account history includes events recorded for this account across workspaces.')}</Text><ActionButton label={tt('Refresh')} variant="secondary" disabled={state.loading} onPress={retry}/><RouteResult lang={lang} state={state} retry={retry}>{state.data?.events?.length?state.data.events.map(event=><AuditEventCard key={event.id} {...{lang,event}} showWorkspace/>):<EmptyState title={tt('No recorded activity yet.')}/>}<Pagination lang={lang} data={state.data} loading={state.loading} onPage={setPage}/></RouteResult></View>}
