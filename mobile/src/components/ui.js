import React from 'react';
import {Pressable,StyleSheet,View} from 'react-native';
import {Text} from '../../typography';
import NavIcon from '../navigation/NavIcon';
import {BusyLabel} from '../../Loading';
import {tr,isRTL} from '../../localization';
import {colors,radius,size,spacing,type} from '../theme/tokens';
import {styles as base} from '../theme/styles';
import {statusColors} from '../domain/presentation';
export function ActionButton({label,onPress,busy=false,disabled=false,variant='primary',style,textStyle,accessibilityLabel,icon,lang='en'}){
 const secondary=variant==='secondary',blocked=busy||disabled;
 return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel||label} accessibilityState={{busy,disabled:blocked}} disabled={blocked} onPress={onPress} style={({pressed})=>[base.button,secondary&&styles.secondary,style,disabled&&!busy&&styles.disabled,pressed&&!blocked&&styles.pressed]}>
  <BusyLabel leadingIcon={icon?<NavIcon name={icon} size={19} color={secondary?colors.primary:colors.onPrimary}/>:null} rtl={isRTL(lang)} busy={busy} label={accessibilityLabel||label} color={secondary?colors.primary:colors.onPrimary} textStyle={[base.buttonText,styles.buttonText,secondary&&styles.secondaryText,textStyle]}>{label}</BusyLabel>
 </Pressable>
}
export function ChoiceChip({label,selected=false,onPress,disabled=false,role='button',style}){
 return <Pressable accessibilityRole={role} accessibilityLabel={label} accessibilityState={{selected,disabled}} disabled={disabled} onPress={onPress} style={({pressed})=>[base.chip,selected&&base.chipActive,style,disabled&&styles.disabled,pressed&&!disabled&&styles.pressed]}><Text style={[base.chipText,selected&&base.chipTextActive]}>{label}</Text></Pressable>
}
export function StatusBadge({status,archived=false,lang='en'}){
 const tone=statusColors(status,archived);
 return <View style={[styles.badge,{backgroundColor:tone.background}]}><Text style={[styles.badgeText,{color:tone.foreground}]}>{tr(lang,archived?'Archived':status)}</Text></View>
}
export function Card({children,style}){return <View style={[base.card,style]}>{children}</View>}
export function ErrorMessage({message}){return message?<Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>{message}</Text>:null}
export function MetricCard({label,value}){return <View style={base.metric}><Text style={base.metricLabel}>{label}</Text><Text style={base.metricValue}>{value}</Text></View>}
export function EmptyState({title}){return <View style={styles.empty}><Text style={styles.emptyTitle}>{title}</Text></View>}
export function LogicalRow({lang,children,style}){return <View style={[base.row,isRTL(lang)&&styles.reverse,style]}>{children}</View>}
const styles=StyleSheet.create({buttonText:{textAlign:'center',flexShrink:1},secondary:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border},secondaryText:{color:colors.primary},disabled:{opacity:.5},pressed:{opacity:.8},badge:{alignSelf:'flex-start',maxWidth:'100%',flexShrink:1,borderRadius:radius.sm,paddingHorizontal:spacing.sm,paddingVertical:spacing.xs},badgeText:{fontSize:type.caption,fontWeight:'700'},error:{color:colors.danger,backgroundColor:colors.dangerSurface,borderRadius:radius.input,padding:spacing.md,marginVertical:spacing.sm,fontSize:type.small},empty:{padding:spacing.xl,alignItems:'center'},emptyTitle:{fontSize:type.body,color:colors.muted,textAlign:'center'},reverse:{flexDirection:'row-reverse'}});
