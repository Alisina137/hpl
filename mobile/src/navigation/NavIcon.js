import React from 'react';
import {Image} from 'react-native';
import {navIconAssets} from './nav-icon-assets';
// Bundled antialiased original artwork, no native icon package or network request.
function NavIcon({name,color='#526e65',size=24}){
 const uri=Object.hasOwn(navIconAssets,name)?navIconAssets[name]:navIconAssets.records;
 return <Image accessible={false} importantForAccessibility="no" source={{uri,width:72,height:72}} resizeMode="contain" fadeDuration={0} style={{width:size,height:size,tintColor:color}}/>;
}

export default React.memo(NavIcon);
