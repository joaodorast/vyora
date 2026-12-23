import {Library} from './Library'
import {useRef,useState} from 'react'
import {View,Image,Text,TextInput,Pressable,StyleSheet} from 'react-native'
import {type Brand,s} from './BrandEditor'
import {type Photo,choosePhoto,transformPhoto} from './photos'
import {exportArt} from './exportArt'

export default function Art({brand,body,close,scope}:{scope:string,brand:Brand,body:string,close:()=>void}){
  const [title,setTitle]=useState(Array.from(body.trim()||brand.slogan).slice(0,88).join(''))
  const [height,resize]=useState(1080)
  const [photo,select]=useState<Photo|null>(null)
  const [history,remember]=useState<(Photo|null)[]>([])
  const [tint,paint]=useState(brand.color)
  const [bright,invert]=useState(true)
  const [alignment,align]=useState<'left'|'center'>('left')
  const [width,measure]=useState(280)
  const [busy,lock]=useState(false)
  const [feedback,tell]=useState('')
  const [loaded,ready]=useState(true)
  const ref=useRef<React.ComponentRef<typeof View>>(null)
  const fg=bright?'#ffffff':'#171327'
  const size=width*(title.length>65?.070:title.length>34?.085:.102)
  async function work(op:'pick'|'rotate'|'square'|'mirror'|'export'){
    if(busy)return
    lock(true);tell('')
    try{
      if(op==='export'){
        if(!ref.current||!loaded)return
        await exportArt(ref.current,height)
        tell('PNG preparado em 1.080 × '+height+' pixels.')
        return
      }
      const result=op==='pick'?await choosePhoto():photo?await transformPhoto(photo,op):null
      if(result){
        remember([...history.slice(-3),photo])
        ready(false)
        select(result)
      }
    }catch{tell(op==='export'?'Não foi possível exportar a arte neste dispositivo.':'Não foi possível editar a imagem. Tente outra foto.')}
    finally{lock(false)}
  }
  function button(label:string,run:()=>void,selected=false,off=false){
    return <Pressable accessibilityRole="button" key={label} disabled={busy||off} onPress={run}
      style={[s.btn,selected&&s.selected,(off||busy)&&{opacity:.45}]}><Text style={selected?s.white:s.label}>{label}</Text></Pressable>
  }
  return <View style={s.card}>
    <Text style={s.title}>Criar arte</Text>
    <Text style={s.note}>Use o texto do rascunho ou personalize a chamada. A composição não altera o texto original.</Text>
    <View style={s.row}>{[1080,1350,1920].map((h,i)=>button(['Quadrado','Retrato','Story'][i],()=>resize(h),height===h))}</View>
    <View ref={ref} collapsable={false} onLayout={event=>measure(event.nativeEvent.layout.width)}
      style={{width:'100%',overflow:'hidden',backgroundColor:tint,aspectRatio:1080/height,padding:width*.075,justifyContent:'space-between'}}>
      {photo&&<Image key={photo.uri.slice(-32)} source={{uri:photo.uri}} resizeMode="cover" style={StyleSheet.absoluteFill}
        onLoad={()=>ready(true)} onError={()=>{ready(false);tell('Foto indisponível. Remova ou escolha outra imagem.')}}/>}
      {photo&&<View style={[StyleSheet.absoluteFill,{backgroundColor:tint,opacity:.48}]}/>}
      <View style={{flexDirection:'row',alignItems:'center',gap:9}}>
        {!!brand.logo&&<Image source={{uri:brand.logo}} style={{width:width*.15,height:width*.12}} resizeMode="contain"/>}
        <Text numberOfLines={1} style={{flex:1,fontSize:width*.046,color:fg,fontWeight:'700'}}>{brand.name}</Text>
      </View>
      <Text numberOfLines={6} adjustsFontSizeToFit style={{color:fg,fontSize:size,lineHeight:size*1.13,letterSpacing:-size*.04,fontWeight:'900',textAlign:alignment}}>{title}</Text>
      <Text numberOfLines={1} style={{fontSize:width*.04,color:fg,fontWeight:'600',textAlign:alignment}}>{brand.website||brand.slogan}</Text>
    </View>
    <TextInput accessibilityLabel="Chamada da arte" placeholder="Escreva uma chamada" editable={!busy} multiline maxLength={100} value={title} onChangeText={setTitle} style={s.input}/>
    <View style={s.row}>{Array.from(new Set([brand.color,brand.secondary,'#7047EF','#202439','#CC436F','#146958','#FFF2D6'])).map(c=>
      <Pressable key={c} accessibilityLabel={'Cor '+c} accessibilityRole="button" accessibilityState={{selected:c===tint}}
        onPress={()=>{paint(c);invert(c!=='#FFF2D6')}} style={{width:36,height:36,borderRadius:18,borderWidth:c===tint?3:1,borderColor:c===tint?'#1e1436':'#ebe5fb',backgroundColor:c}}/>)}</View>
    <View style={s.row}>
      {button('Escolher foto',()=>void work('pick'))}
      {button('Cor do texto',()=>invert(!bright))}
      {button(alignment==='left'?'Centralizar':'Alinhar à esquerda',()=>align(alignment==='left'?'center':'left'))}
    </View>
    {photo&&<View style={s.row}>
      {button('Girar 90°',()=>void work('rotate'))}
      {button('Espelhar',()=>void work('mirror'))}
      {button('Recortar 1:1',()=>void work('square'))}
      {button('Desfazer',()=>{select(history.at(-1)??null);ready(true);remember(history.slice(0,-1))},false,!history.length)}
      {button('Remover foto',()=>{select(null);remember([]);ready(true)})}
    </View>}
    {!!feedback&&<Text accessibilityLiveRegion="polite" style={s.note}>{feedback}</Text>}
    <View style={s.row}>{button('Exportar PNG',()=>void work('export'),true,!loaded||(!title.trim()&&!photo))}
      {button('Fechar arte',close)}</View>
    <Library scope={scope} disabled={busy} design={{title,height,tint,bright,alignment,photo}} apply={p=>{
      setTitle(p.title);resize(p.height);paint(p.tint);invert(p.bright);align(p.alignment)
      remember([]);ready(!p.photo||photo?.uri===p.photo.uri);select(p.photo);tell('Projeto aberto.')
    }}/>
  </View>
}
