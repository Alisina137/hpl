import {tr,language,isRTL,formatKabul,formatNumber,localizedFieldValue,localizedCount} from './localization';
import React,{createContext,useContext} from 'react';
import {Text as NativeText,TextInput as NativeInput,StyleSheet} from 'react-native';
import {useFonts} from 'expo-font';
import {compactFontSize} from './src/theme/tokens';
import {Inter_400Regular} from '@expo-google-fonts/inter/400Regular';
import {Inter_500Medium} from '@expo-google-fonts/inter/500Medium';
import {Inter_600SemiBold} from '@expo-google-fonts/inter/600SemiBold';
import {Inter_700Bold} from '@expo-google-fonts/inter/700Bold';
import {Inter_800ExtraBold} from '@expo-google-fonts/inter/800ExtraBold';
import {Vazirmatn_400Regular} from '@expo-google-fonts/vazirmatn/400Regular';
import {Vazirmatn_500Medium} from '@expo-google-fonts/vazirmatn/500Medium';
import {Vazirmatn_600SemiBold} from '@expo-google-fonts/vazirmatn/600SemiBold';
import {Vazirmatn_700Bold} from '@expo-google-fonts/vazirmatn/700Bold';
import {Vazirmatn_800ExtraBold} from '@expo-google-fonts/vazirmatn/800ExtraBold';
import {NotoSansArabic_400Regular} from '@expo-google-fonts/noto-sans-arabic/400Regular';
import {NotoSansArabic_500Medium} from '@expo-google-fonts/noto-sans-arabic/500Medium';
import {NotoSansArabic_600SemiBold} from '@expo-google-fonts/noto-sans-arabic/600SemiBold';
import {NotoSansArabic_700Bold} from '@expo-google-fonts/noto-sans-arabic/700Bold';
import {NotoSansArabic_800ExtraBold} from '@expo-google-fonts/noto-sans-arabic/800ExtraBold';

const assets={Inter_400Regular,Inter_500Medium,Inter_600SemiBold,Inter_700Bold,Inter_800ExtraBold,Vazirmatn_400Regular,Vazirmatn_500Medium,Vazirmatn_600SemiBold,Vazirmatn_700Bold,Vazirmatn_800ExtraBold,NotoSansArabic_400Regular,NotoSansArabic_500Medium,NotoSansArabic_600SemiBold,NotoSansArabic_700Bold,NotoSansArabic_800ExtraBold};
const families={en:'Inter',fa:'Vazirmatn',ps:'NotoSansArabic'};
const availableWeights={400:'Regular',500:'Medium',600:'SemiBold',700:'Bold',800:'ExtraBold'};
const FontContext=createContext({lang:'en',ready:false});
const WeightContext=createContext(400);
// Nested text without an explicit size inherits the compacted parent size.
const TextNestingContext=createContext(false);
const arabic=/[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff]/u;
const pashto=/[ټځڅډړږښڼګېۍ]/u;
function plainText(value){if(typeof value==='string'||typeof value==='number')return String(value);if(Array.isArray(value))return value.map(plainText).join('');if(React.isValidElement(value))return plainText(value.props.children);return ''}
function selectFamily(lang,content){
 if(lang==='fa')return 'Vazirmatn';
 if(lang==='ps')return 'NotoSansArabic';
 if(arabic.test(content))return pashto.test(content)?'NotoSansArabic':'Vazirmatn';
 return families.en;
}
function weightOf(value,fallback=400){const n=value==='bold'?700:value==='normal'?400:Number(value||fallback);return Math.min(800,Math.max(400,Math.round((Number.isFinite(n)?n:400)/100)*100))}
function typography(ready,lang,content,weight,style){
 if(!ready)return {};
 const family=selectFamily(lang,content),rtl=arabic.test(content);
 return {fontFamily:family+'_'+weight+availableWeights[weight],fontWeight:'normal',...(rtl?{letterSpacing:0,...(style?.lineHeight&&style?.fontSize?{lineHeight:Math.max(style.lineHeight,Math.ceil(style.fontSize*1.45))}:{})}:{} )};
}
export function useAppFonts(){return useFonts(assets)}
export function TypographyProvider({lang,ready,children}){return <FontContext.Provider value={{lang,ready}}>{children}</FontContext.Provider>}
export function Text({style,children,ltr=false,...props}){
 const {lang,ready}=useContext(FontContext),inherited=useContext(WeightContext),flat=StyleSheet.flatten(style)||{},weight=weightOf(flat.fontWeight,inherited);
 const nested=useContext(TextNestingContext),fontSize=flat.fontSize??(nested?undefined:14),compact=fontSize===undefined?null:{fontSize:compactFontSize(fontSize)};
 return <WeightContext.Provider value={weight}><TextNestingContext.Provider value={true}><NativeText {...props} style={[style,compact,typography(ready,ltr?'en':lang,plainText(children),weight,{...flat,...compact}),ltr?{writingDirection:'ltr',textAlign:'left'}:isRTL(lang)?{writingDirection:'rtl',textAlign:flat.textAlign||'right'}:null]}>{children}</NativeText></TextNestingContext.Provider></WeightContext.Provider>
}
export function TextInput({style,value,placeholder,keyboardType,secureTextEntry,passwordField,ltr=false,...props}){
 const {lang,ready}=useContext(FontContext),flat=StyleSheet.flatten(style)||{},weight=weightOf(flat.fontWeight),latin=ltr||passwordField||secureTextEntry||['email-address','url','numeric','number-pad','decimal-pad','phone-pad'].includes(keyboardType),content=String(value||placeholder||''),effective=latin?'en':lang;
 const compact={fontSize:compactFontSize(flat.fontSize??16)};
 return <NativeInput {...props} keyboardType={keyboardType} secureTextEntry={secureTextEntry} value={value} placeholder={placeholder} style={[style,compact,typography(ready,effective,latin?'':content,weight,{...flat,...compact}),latin?{textAlign:'left',writingDirection:'ltr'}:isRTL(lang)?{textAlign:'right',writingDirection:'rtl'}:null]}/>
}
