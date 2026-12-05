import React from 'react';
import {View} from 'react-native';
// Outline icons built from native views; no new native dependency.
export default function NavIcon({name,color='#526e65'}){
 const r=(key,left,top,width,height,borderRadius=2)=><View key={key} style={{position:'absolute',left,top,width,height,borderRadius,borderWidth:1.7,borderColor:color}}/>;
 const line=(key,left,top,width,angle=0)=><View key={key} style={{position:'absolute',left,top,width,height:1.8,backgroundColor:color,transform:[{rotate:angle+'deg'}]}}/>;
 const art={home:()=>[line('r1',2,7,12,-42),line('r2',10,7,12,42),r('h',5,10,14,12),r('d',10,15,5,7)],records:()=>[r('p',4,2,16,20),line('a',7,8,10),line('b',7,12,10),line('c',7,16,7)],work:()=>[r('p',4,4,16,18),r('c',8,1,8,6),line('a',8,13,4,45),line('b',10,12,7,-45)],profile:()=>[r('h',8,2,8,8,4),r('b',4,12,16,10,5)],team:()=>[r('h',3,3,7,7,4),r('j',14,5,6,6,3),r('b',1,12,13,9,4),r('c',15,13,8,8,3)],activity:()=>[line('a',1,13,6),line('b',5,10,9,-62),line('c',11,12,9,62),line('d',17,13,6)],workspaces:()=>[r('a',2,2,9,9),r('b',13,2,9,9),r('c',2,13,9,9),r('d',13,13,9,9)]};
 return <View accessible={false} importantForAccessibility="no" style={{width:24,height:24}}>{(art[name]||art.records)()}</View>;
}
