import React,{useEffect,useState} from 'react';
import {View,Pressable,StyleSheet} from 'react-native';
import {TextInput} from './typography';
const labels={en:['Show password','Hide password'],fa:['نمایش رمز عبور','پنهان کردن رمز عبور'],ps:['پټنوم ښکاره کړئ','پټنوم پټ کړئ']};
export default function PasswordField({lang='en',style,value,editable=true,...props}){
 const [visible,setVisible]=useState(false);
 useEffect(()=>{if(!value||!editable)setVisible(false)},[value,editable]);
 const label=(labels[lang]||labels.en)[visible?1:0];
 return <View style={styles.wrap}><TextInput {...props} value={value} editable={editable} passwordField secureTextEntry={!visible} autoCapitalize="none" autoCorrect={false} spellCheck={false} style={[style,styles.input]} /><Pressable disabled={!editable} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{selected:visible,disabled:!editable}} onPress={()=>setVisible(v=>!v)} style={({pressed})=>[styles.button,pressed&&styles.pressed]}><View style={styles.icon}><View style={styles.eye}/><View style={styles.pupil}/>{visible&&<View style={styles.slash}/>}</View></Pressable></View>;
}
const styles=StyleSheet.create({wrap:{position:'relative',marginBottom:18},input:{marginBottom:0,paddingRight:54,textAlign:'left'},button:{position:'absolute',right:1,top:1,bottom:1,width:48,alignItems:'center',justifyContent:'center',borderRadius:8},pressed:{backgroundColor:'#e8f3ee'},icon:{width:24,height:24,alignItems:'center',justifyContent:'center'},eye:{width:17,height:17,borderWidth:1.7,borderColor:'#52776e',borderTopLeftRadius:12,borderBottomRightRadius:12,transform:[{rotate:'45deg'}]},pupil:{position:'absolute',width:6,height:6,borderWidth:1.5,borderColor:'#52776e',borderRadius:4},slash:{position:'absolute',height:1.8,width:23,backgroundColor:'#52776e',transform:[{rotate:'45deg'}]}}); 
