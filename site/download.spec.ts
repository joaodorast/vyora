import {expect,test} from '@playwright/test'

const url='https://vyora-kohl.vercel.app/'
const download='https://github.com/joaodorast/vyora/releases/download/v0.2.0/vyora-0.2.0.apk'

for(const enabled of [true,false]){
  test('oferece o APK correto com JavaScript '+(enabled?'ativo':'inativo'),async({browser})=>{
    const page=await browser.newPage({javaScriptEnabled:enabled,viewport:{width:360,height:800}})
    try {
      await page.goto(url)
      const link=page.getByRole('link',{name:/Baixar APK/})
      await expect(link).toBeVisible()
      await expect(link).toHaveAttribute('href',download)
      await expect(page.getByText(/46,9 MB/)).toBeVisible()
      if(!enabled) await expect(page.getByRole('link',{name:/SHA-256/})).toBeVisible()
    }finally{await page.close()}
  })
}
