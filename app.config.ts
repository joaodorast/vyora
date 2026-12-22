import type {ConfigContext, ExpoConfig} from 'expo/config'

export default function configForTarget({config}:ConfigContext):ExpoConfig {
  const app={...config,name:config.name??'VYORA',slug:config.slug??'vyora'}
  const baseUrl=process.env.VYORA_WEB_BASE
  if (!baseUrl) return app
  if (!/^\/[a-z\d_-]+(?:\/[a-z\d_-]+)*$/i.test(baseUrl)){
    throw new Error('A base web precisa ser um caminho relativo à raiz sem barra final.')
  }
  return {...app,experiments:{...config.experiments,baseUrl}}
}
