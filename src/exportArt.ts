import {type View} from 'react-native'
import {captureRef,releaseCapture} from 'react-native-view-shot'
import {shareAsync,isAvailableAsync} from 'expo-sharing'

export async function exportArt(view:React.ComponentRef<typeof View>,height:number){
  if(!await isAvailableAsync())throw Error('Compartilhamento indisponível')
  const uri=await captureRef(view,{format:'png',result:'tmpfile',width:1080,height})
  try{await shareAsync(uri,{mimeType:'image/png',dialogTitle:'Salvar ou enviar arte'})}
  finally{releaseCapture(uri)}
}
