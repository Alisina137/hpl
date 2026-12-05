// OTA-safe conservative fallback for the existing APK without native WindowInsets.
// StatusBar.currentHeight includes Android status bar/cutout; 56 dp covers the usual
// 48 dp three-button navigation bar with extra clearance. Gesture mode has more space.
// Actual native insets require a future approved APK with a safe-area native module.
export const ANDROID_NAV_CLEARANCE=56;
export function androidBarPadding(statusHeight,keyboardVisible=false){
 const top=typeof statusHeight==='number'&&Number.isFinite(statusHeight)&&statusHeight>0?Math.max(24,Math.ceil(statusHeight)):24;
 return {top,bottom:keyboardVisible?0:ANDROID_NAV_CLEARANCE};
}
