import React,{useState,useEffect} from 'react';
import {SafeAreaView} from 'react-native';
import {TypographyProvider,useAppFonts} from './typography';
import {Loading} from './Loading';
import {styles} from './src/theme/styles';
import {MotionProvider} from './src/theme/motion';
import FieldOpsApp from './src/app/FieldOpsApp';
export default function App(){
 const [lang,setLang]=useState('en');
 const [fontsLoaded,fontError]=useAppFonts();
 useEffect(()=>{if(fontError)console.warn('FieldOps font loading failed; using system fonts',fontError)},[fontError]);
 return <MotionProvider>{!fontsLoaded&&!fontError?<SafeAreaView style={styles.safe}><Loading lang={lang} screen label="Starting FieldOps Suite…"/></SafeAreaView>:<TypographyProvider lang={lang} ready={fontsLoaded}><FieldOpsApp lang={lang} setLang={setLang}/></TypographyProvider>}</MotionProvider>;
}
