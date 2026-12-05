import React,{useState,useEffect} from 'react';
import {View} from 'react-native';
import ScreenFrame from './src/components/ScreenFrame';
import {TypographyProvider,useAppFonts} from './typography';
import {Loading} from './Loading';
import {styles} from './src/theme/styles';
import {MotionProvider} from './src/theme/motion';
import FieldOpsApp from './src/app/FieldOpsApp';
export default function App(){
 const [lang,setLang]=useState('en');
 const [fontsLoaded,fontError]=useAppFonts();
 useEffect(()=>{if(fontError)console.warn('FieldOps font loading failed; using system fonts',fontError)},[fontError]);
 return <MotionProvider><ScreenFrame>{!fontsLoaded&&!fontError?<View style={styles.safe}><Loading lang={lang} screen label="Starting FieldOps Suite…"/></View>:<TypographyProvider lang={lang} ready={fontsLoaded}><FieldOpsApp lang={lang} setLang={setLang}/></TypographyProvider>}</ScreenFrame></MotionProvider>;
}
