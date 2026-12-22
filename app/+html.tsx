import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html'
import type { PropsWithChildren } from 'react'

export default function Html({children}: PropsWithChildren) {
  const {htmlAttributes,bodyAttributes,headNodes,bodyNodes}=useServerDocumentContext()
  return <html {...htmlAttributes} lang="pt-BR"><head>
    <meta charSet="utf-8"/>
    <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"/>
    <meta name="theme-color" content="#f7f6fb"/>
    <meta name="apple-mobile-web-app-capable" content="yes"/>
    <link rel="manifest" href="./manifest.webmanifest"/>
    <link rel="apple-touch-icon" href="./icone.png"/><ScrollViewStyleReset/>
  {headNodes}</head><body {...bodyAttributes}>{children}{bodyNodes}</body></html>
}


