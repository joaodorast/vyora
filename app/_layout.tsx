import { useEffect } from 'react'
import { Stack } from 'expo-router'
import { SafeAreaProvider } from 'react-native-safe-area-context'

export default function Layout() {
  useEffect(()=>{
    if(typeof window!=='undefined' && typeof navigator!=='undefined' && 'serviceWorker' in navigator){
      navigator.serviceWorker.register('./sw.js').catch(()=>console.warn('Modo offline indisponível'))
    }
  },[])
  return <SafeAreaProvider><Stack screenOptions={{headerShown:false}} /></SafeAreaProvider>
}

