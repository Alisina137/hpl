// Shared operational design system. All values are native logical dp, not physical pixels.
export const colors=Object.freeze({
 header:'#12383a',primary:'#175e51',primaryPressed:'#124b40',accent:'#bce46e',
 canvas:'#f5f8f6',surface:'#ffffff',surfaceSoft:'#f1f6f3',border:'#dce8e3',
 text:'#173a38',muted:'#526e65',subtle:'#4e6b62',onPrimary:'#ffffff',
 onHeader:'#e0eee7',onHeaderMuted:'#a2c4b8',skeleton:'#e3ebe7',
 danger:'#9d352d',dangerSurface:'#fff1eb',warning:'#79451d',warningSurface:'#fff6e8',
 focus:'#1b8070',overlay:'#102b31aa'
});
// A readable shared content measure on tablets and landscape screens.
export const pageMaxWidth=760;
export const spacing=Object.freeze({xs:4,sm:8,md:12,screen:20,card:20,section:24,screenTop:20,screenBottom:28,lg:20,xl:24,xxl:32});
export const radius=Object.freeze({sm:6,input:10,card:14,sheet:22,pill:99});
export const type=Object.freeze({caption:12,small:14,body:16,section:19,title:26,hero:32,metric:28});
export const size=Object.freeze({touch:44,button:48,input:52});
export const motion=Object.freeze({reveal:180,spin:780,pulse:750});
export const tones=Object.freeze({
 neutral:Object.freeze({background:'#e9edf0',foreground:'#475963'}),
 assigned:Object.freeze({background:'#e4eefb',foreground:'#285d98'}),
 progress:Object.freeze({background:'#fdf0da',foreground:'#86530f'}),
 success:Object.freeze({background:'#e5f4e9',foreground:'#236b45'}),
 danger:Object.freeze({background:'#fce8e6',foreground:'#a43d31'}),
 archived:Object.freeze({background:'#e9e9e9',foreground:'#545454'})
});

// Compact rendered typography; preserve small labels and OS font scaling.
export function compactFontSize(value){
 if(typeof value!=='number'||!Number.isFinite(value)||value<=12)return value;
 return Math.max(12,Math.round(value*0.88));
}

// Shared responsive layout policy; defaults retain the approved 20dp phone gutter.
export function contentGutter(width){return Number.isFinite(width)&&width>=768?spacing.xxl:spacing.screen}
export const lineHeight=Object.freeze({body:24,caption:18,heading:34});
