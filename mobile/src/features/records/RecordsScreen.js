import React from 'react';
import MyWorkScreen from './MyWorkScreen';
// One shared list layout; the Records view retains role-specific management,
// department browsing, read-only records and archive controls.
export default function RecordsScreen(props){
 return <MyWorkScreen key={props.user.id+'-'+props.workspace+'-'+props.tab} {...props} recordMode/>;
}
