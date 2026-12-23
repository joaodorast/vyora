import {launchImageLibraryAsync} from 'expo-image-picker'
import {manipulateAsync,SaveFormat,FlipType,type Action} from 'expo-image-manipulator'
export type Photo={uri:string,width:number,height:number}
export async function choosePhoto(logo=false):Promise<Photo|null>{
  const result=await launchImageLibraryAsync({mediaTypes:['images'],allowsMultipleSelection:false,quality:1})
  if(result.canceled)return null
  const image=result.assets[0]
  if((image.fileSize??0)>20000000||image.width*image.height>45000000)throw Error('Imagem muito grande')
  const size=logo?320:1920
  const actions:Action[]=Math.max(image.width,image.height)>size
    ?[{resize:image.width>image.height?{width:size}:{height:size}}]:[]
  const file=await manipulateAsync(image.uri,actions,{format:logo?SaveFormat.PNG:SaveFormat.JPEG,compress:.92,base64:true})
  if(!file.base64||file.base64.length>(logo?640000:5800000))throw Error('Arquivo muito grande')
  return {width:file.width,height:file.height,uri:'data:image/'+(logo?'png':'jpeg')+';base64,'+file.base64}
}
export async function transformPhoto(photo:Photo,op:'rotate'|'mirror'|'square'):Promise<Photo>{
  const size=Math.min(photo.width,photo.height)
  const action:Action=op==='rotate'?{rotate:90}:op==='mirror'?{flip:FlipType.Horizontal}
    :{crop:{originX:Math.floor((photo.width-size)/2),originY:Math.floor((photo.height-size)/2),width:size,height:size}}
  const result=await manipulateAsync(photo.uri,[action],{format:SaveFormat.JPEG,compress:.96,base64:true})
  if(!result.base64)throw Error('Imagem indisponível')
  return {uri:'data:image/jpeg;base64,'+result.base64,width:result.width,height:result.height}
}
