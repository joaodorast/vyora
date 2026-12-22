import {useState} from 'react'
import {Pressable,StyleSheet,Text,View} from 'react-native'

export function dayKey(date: Date){
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')
}
export function displayDay(key:string){
  const [y,m,d]=key.split('-').map(Number)
  return new Intl.DateTimeFormat('pt-BR',{day:'numeric',month:'long',year:'numeric'}).format(new Date(y,m-1,d))
}

export function Calendar({value,dates,onChange}:{value:string,dates:string[],onChange:(key:string)=>void}){
  const today=new Date()
  const [cursor,move]=useState(()=>{
    const [y,m]=(value||dayKey(today)).split('-').map(Number)
    return new Date(y,m-1,1)
  })
  const year=cursor.getFullYear(),month=cursor.getMonth()
  const start=cursor.getDay()
  const last=new Date(year,month+1,0).getDate()
  const label=cursor.toLocaleString('pt-BR',{month:'long',year:'numeric'})
  return <View style={s.panel}>
    <View style={s.bar}>
      <Pressable accessibilityRole="button" accessibilityLabel="Mês anterior" style={s.nav} onPress={()=>move(new Date(year,month-1,1))}><Text style={s.arrow}>‹</Text></Pressable>
      <Text style={s.heading}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Próximo mês" style={s.nav} onPress={()=>move(new Date(year,month+1,1))}><Text style={s.arrow}>›</Text></Pressable>
    </View>
    <View style={s.grid}>
      {['D','S','T','Q','Q','S','S'].map((day,i)=><Text key={i} style={s.week}>{day}</Text>)}
      {Array.from({length:start},(_,i)=><View key={'blank'+i} style={s.cell}/>)}
      {Array.from({length:last},(_,i)=>{
        const key=dayKey(new Date(year,month,i+1))
        const selected=key===value
        const marked=dates.includes(key)
        return <Pressable key={key} accessibilityRole="button" accessibilityState={{selected}}
          accessibilityLabel={displayDay(key)+(marked?', com rascunhos':'')} style={s.cell} onPress={()=>onChange(key)}>
          <View style={[s.day,key===dayKey(today)&&s.today,selected&&s.selected]}>
            <Text style={{color:selected?'white':'#342c4a',fontWeight:'600'}}>{i+1}</Text>
            {marked&&<View style={[s.dot,selected&&{backgroundColor:'white'}]}/>}
          </View>
        </Pressable>
      })}
    </View>
    <Pressable accessibilityRole="button" onPress={()=>onChange('')} style={s.clear}><Text style={s.link}>Limpar data</Text></Pressable>
  </View>
}
const s=StyleSheet.create({
  panel:{padding:8,backgroundColor:'white',borderRadius:18},
  bar:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  nav:{width:44,height:44,alignItems:'center',justifyContent:'center'},
  arrow:{fontSize:28,color:'#5636b5'},heading:{fontWeight:'700',color:'#241e35',fontSize:17,textTransform:'capitalize'},
  grid:{flexDirection:'row',flexWrap:'wrap'},week:{width:'14.2857%',textAlign:'center',color:'#726682',paddingVertical:8},
  cell:{width:'14.2857%',height:44,alignItems:'center',justifyContent:'center'},
  day:{width:34,height:36,borderRadius:12,alignItems:'center',justifyContent:'center'},
  today:{backgroundColor:'#eee9ff'},selected:{backgroundColor:'#613cda'},
  dot:{width:4,height:4,borderRadius:2,backgroundColor:'#7957f5',position:'absolute',bottom:3},
  clear:{minHeight:44,alignItems:'center',justifyContent:'center'},link:{fontWeight:'700',color:'#5436b6'}
})
