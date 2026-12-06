import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import {Platform} from 'react-native';
export const channelId='fieldops-activity';
export async function registerPush(){
 if(Platform.OS!=='android')throw Error('Push registration failed. Check Android permissions and configuration.');
 await Notifications.setNotificationChannelAsync(channelId,{name:'FieldOps activity',importance:Notifications.AndroidImportance.DEFAULT});
 let permission=await Notifications.getPermissionsAsync();if(!permission.granted)permission=await Notifications.requestPermissionsAsync();
 if(!permission.granted)throw Error('Notification permission was not granted.');
 const projectId=Constants.expoConfig?.extra?.eas?.projectId??Constants.easConfig?.projectId;if(!projectId)throw Error('Push registration failed. Check Android permissions and configuration.');
 return (await Notifications.getExpoPushTokenAsync({projectId})).data;
}
export function subscribeNotifications(onReceive,onOpen){
 const a=Notifications.addNotificationReceivedListener(onReceive),b=Notifications.addNotificationResponseReceivedListener(r=>{if(r.notification.request.content.data?.screen==='notifications')onOpen()});
 return ()=>{a.remove();b.remove()};
}
export async function consumeNotificationOpen(){const r=await Notifications.getLastNotificationResponseAsync();if(!r)return false;await Notifications.clearLastNotificationResponseAsync();return r.notification.request.content.data?.screen==='notifications'}
