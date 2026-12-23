import {test,expect} from '@playwright/test'

test('atualiza a cópia offline do editor e recupera o texto sem rede',async({page,context})=>{
  test.setTimeout(90000)
  await page.goto('https://vyora-kohl.vercel.app/app/')
  await page.getByLabel('Texto da publicação').fill('Projeto para o próximo mês')
  await page.getByRole('button',{name:'Salvar rascunho',exact:true}).click()
  await expect(page.getByText('Salvo neste dispositivo.',{exact:true})).toBeVisible()
  const version=await page.evaluate(async()=>{
    const registration=await navigator.serviceWorker.ready
    return new URL(registration.active!.scriptURL).searchParams.get('v')
  })
  expect(version).toMatch(/^[a-f0-9]{32}$/)
  await context.setOffline(true)
  await page.reload({waitUntil:'domcontentloaded'})
  await page.getByText('Projeto para o próximo mês',{exact:true}).click()
  await expect(page.getByLabel('Texto da publicação')).toHaveValue('Projeto para o próximo mês')
})
