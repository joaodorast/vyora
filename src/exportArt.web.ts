import type {View} from 'react-native'
import {toBlob} from 'html-to-image'
import {download} from './transfer'

export async function exportArt(view:React.ComponentRef<typeof View>,height:number){
  const element=view as unknown as HTMLElement
  await document.fonts.ready
  const blob=await toBlob(element,{pixelRatio:1,canvasWidth:1080,canvasHeight:height,skipFonts:true})
  if(!blob||!blob.size)throw Error('Exportação indisponível')
  const url=URL.createObjectURL(blob)
  download(url,'vyora-1080x'+height+'.png')
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
