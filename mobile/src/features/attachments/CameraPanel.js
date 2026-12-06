import React,{useEffect,useRef,useState} from 'react';
import {AppState,View,StyleSheet} from 'react-native';
import {CameraView,useCameraPermissions} from 'expo-camera';
import {Text} from '../../../typography';
import {tr} from '../../../localization';
import {ActionButton,ErrorMessage} from '../../components/ui';
import {colors,spacing,radius} from '../../theme/tokens';
import {attachmentText,barcodeTypes} from './model';
import {readAttachment} from './files';
export default function CameraPanel({lang,mode,onResult,onClose}){const tt=k=>attachmentText(lang,k,tr),[permission,requestPermission]=useCameraPermissions(),[ready,setReady]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false),[active,setActive]=useState(AppState.currentState==='active');const ref=useRef(null),locked=useRef(false),alive=useRef(true);
 useEffect(()=>{alive.current=true;const sub=AppState.addEventListener('change',s=>{setActive(s==='active');setReady(false)});return()=>{alive.current=false;sub.remove()}},[]);
 const capture=async()=>{if(!ready||locked.current)return;locked.current=true;setBusy(true);setError('');try{const p=await ref.current?.takePictureAsync({quality:.45,exif:false,skipProcessing:false});if(!p?.uri)throw Error('Camera unavailable');const file=await readAttachment(p.uri,'photo-'+Date.now()+'.jpg','image/jpeg');if(alive.current&&AppState.currentState==='active')onResult(file)}catch(e){if(alive.current)setError(e.message||'Camera unavailable')}finally{locked.current=false;if(alive.current)setBusy(false)}};
 const scan=result=>{if(locked.current)return;locked.current=true;onResult(String(result.data??''))};
 return <View style={styles.stack}>{error?<ErrorMessage message={tt(error)}/>:null}{permission?.granted&&active?<><CameraView ref={ref} style={styles.camera} facing="back" mode="picture" onCameraReady={()=>setReady(true)} onMountError={()=>{setReady(false);setError('Camera unavailable')}} barcodeScannerSettings={mode==='scan'?{barcodeTypes}:undefined} onBarcodeScanned={mode==='scan'?scan:undefined}/>{mode==='photo'&&<ActionButton label={tt('Capture')} busy={busy} disabled={!ready} onPress={capture}/>}</>:<><Text>{tt('Camera access is required.')}</Text><ActionButton label={tt('Enable camera')} onPress={()=>requestPermission().catch(()=>setError('Camera unavailable'))}/></>}<ActionButton label={tt('Cancel')} variant="secondary" disabled={busy} onPress={onClose}/></View>
}
const styles=StyleSheet.create({stack:{gap:spacing.md},camera:{height:280,width:'100%',backgroundColor:colors.text,borderRadius:radius.card,overflow:'hidden'}});
