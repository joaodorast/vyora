import { useEffect } from 'react'
import { Stack } from 'expo-router'
import { SafeAreaProvider } from 'react-native-safe-area-context'

export default function Layout() {
  useEffect(()=>{
    if(typeof window!=='undefined' && typeof navigator!=='undefined' && 'serviceWorker' in navigator){
      const entry=document.querySelector<HTMLScriptElement>('script[src*="/_expo/static/"][src*="entry-"]')
      const version=entry?.src.split('/').pop()?.match(/^entry-([a-f0-9]+)\.js$/)?.[1]??'base'
      navigator.serviceWorker.register('./sw.js?v='+version).catch(()=>console.warn('Modo offline indisponível'))
    }
  },[])
  return <SafeAreaProvider><Stack screenOptions={{headerShown:false}} /></SafeAreaProvider>
}

