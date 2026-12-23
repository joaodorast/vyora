import {useState} from 'react'
import {Modal,Pressable,StyleSheet,Text,View} from 'react-native'
import {dayKey,displayDay} from './Calendar'
import {s} from './BrandEditor'
import type {Draft} from './drafts'

export type Destination='Início'|'Calendário'|'Criar'|'Publicações'|'Perfil'
const tabs:Destination[]=['Início','Calendário','Criar','Publicações','Perfil']

export function Dock({current,go,create,disabled,dirty}:{current:Destination,go:(v:Destination)=>void,
  create:(art:boolean)=>void,disabled:boolean,dirty:boolean}){
  const [open,show]=useState(false)
  return <View style={styles.dock}>
    {tabs.map(label=><Pressable key={label} accessibilityRole="tab" disabled={disabled}
      accessibilityState={{selected:current===label,disabled}} accessibilityLabel={label}
      style={[styles.tab,label==='Criar'&&styles.create,disabled&&{opacity:.5}]}
      onPress={()=>label==='Criar'?show(true):go(label)}>
      <Text adjustsFontSizeToFit numberOfLines={1} style={[styles.label,current===label&&{color:'#5625dc'},
        label==='Criar'&&{color:'white',fontSize:14}]}>{label==='Criar'?'+ Criar':label}</Text>
      {current===label&&label!=='Criar'&&<View style={styles.line}/>}
    </Pressable>)}
    <Modal visible={open} transparent animationType="slide" onRequestClose={()=>show(false)}>
      <View style={{flex:1,justifyContent:'flex-end',backgroundColor:'#17093466'}}>
        <Pressable accessibilityLabel="Fechar menu" style={{flex:1}} onPress={()=>show(false)}/>
        <View style={[s.card,{padding:22,paddingBottom:38}]}>
          <Text style={s.title}>O que você vai criar?</Text>
          {dirty&&<Text style={s.note}>Salve o texto atual antes de começar outro.</Text>}
          <Pressable accessibilityRole="button" disabled={dirty} style={[s.btn,s.selected,dirty&&{opacity:.5}]}
            onPress={()=>{show(false);create(false)}}><Text style={s.white}>Nova publicação</Text></Pressable>
          <Pressable accessibilityRole="button" style={s.btn} onPress={()=>{show(false);create(true)}}><Text style={s.label}>Criar arte</Text></Pressable>
          <Pressable accessibilityRole="button" style={s.btn} onPress={()=>{show(false);go('Criar')}}><Text style={s.label}>Voltar ao editor</Text></Pressable>
        </View>
      </View>
    </Modal>
  </View>
}

export function Overview({items,select,brand}:{items:Draft[],select:(day:string)=>void,brand:string}){
  const today=dayKey(new Date())
  const upcoming=items.filter(d=>d.day&&d.day>=today).sort((a,b)=>a.day!.localeCompare(b.day!))
  const undated=items.filter(d=>!d.day).length
  return <View style={{gap:15}}>
    <Text style={s.title}>{brand||'Minha pauta'}</Text>
    <View style={[s.card,{backgroundColor:'#321975',borderWidth:0,padding:22}]}>
      <Text style={{color:'#ded4ff',fontWeight:'700'}}>{displayDay(today)}</Text>
      <Text style={{color:'white',fontSize:35,fontWeight:'800'}}>{items.length} {items.length===1?'rascunho':'rascunhos'}</Text>
      <Text style={{color:'#f0ebff'}}>{undated} sem data · {items.length-undated-upcoming.length} com data passada</Text>
    </View>
    <Text style={s.title}>Próximos textos</Text>
    <Text style={s.note}>O calendário mostra seu planejamento. As datas não confirmam publicação.</Text>
    {!upcoming.length&&<Text style={s.note}>Escolha uma data ao salvar um texto para vê-lo aqui.</Text>}
    {upcoming.slice(0,5).map(item=><Pressable key={item.id} accessibilityRole="button" style={s.card}
      onPress={()=>select(item.day!)}>
      <Text style={s.label}>{displayDay(item.day!)}</Text>
      <Text numberOfLines={2}>{item.body}</Text>
    </Pressable>)}
  </View>
}
const styles=StyleSheet.create({
  dock:{flexDirection:'row',alignItems:'center',alignSelf:'center',width:'100%',maxWidth:680,paddingVertical:9,
    backgroundColor:'white',borderTopWidth:1,borderColor:'#eee8fa',paddingHorizontal:4},
  tab:{flex:1,minHeight:48,alignItems:'center',justifyContent:'center'},
  create:{borderRadius:18,backgroundColor:'#6036d9'},
  label:{fontWeight:'700',fontSize:11,color:'#68617a',letterSpacing:-.35},
  line:{position:'absolute',bottom:4,width:18,height:3,borderRadius:4,backgroundColor:'#6535dc'}
})
