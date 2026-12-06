// Compact bottom tabs; system safe-area clearance is owned by ScreenFrame.
export const bottomNavLayout=Object.freeze({verticalPadding:4,itemMinHeight:48,iconSize:23,indicatorWidth:40,indicatorHeight:28,itemGap:2,labelSize:11,labelLineHeight:15});

// Keep the normal 56dp bar on standard phones; permit wrapped labels and
// additional height at large system text sizes instead of shrinking text.
export function responsiveBottomNav(width,tabCount,fontScale=1){
 const w=Number.isFinite(width)&&width>0?width:360,n=Number.isInteger(tabCount)&&tabCount>0?tabCount:5,s=Number.isFinite(fontScale)&&fontScale>0?fontScale:1;
 const slot=Math.max(0,(w-16-2*(n-1))/n),indicatorWidth=Math.min(bottomNavLayout.indicatorWidth,Math.max(24,Math.floor(slot-4)));
 const wrapped=slot<60||s>1.3;
 return {...bottomNavLayout,indicatorWidth,itemMinHeight:wrapped?Math.max(bottomNavLayout.itemMinHeight,Math.ceil(bottomNavLayout.indicatorHeight+bottomNavLayout.itemGap+2*bottomNavLayout.labelLineHeight*s)):bottomNavLayout.itemMinHeight};
}
