import {expect,test} from '@playwright/test'

const address='https://vyora-kohl.vercel.app/'

test('respeita a preferência por movimento reduzido sem ocultar o editor',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto(address)
  await expect(page.locator('.poster')).toBeVisible()
  await expect(page.locator('.motionControl')).toHaveCount(0)
  await expect(page.getByText('Começar grátis')).toHaveAttribute('href','/app/')
  expect(await page.locator('h1').evaluate(el=>el.getAnimations().length)).toBe(0)
})

test('interrompe as chamadas de desenho durante a pausa e retoma sem recarregar',async({page})=>{
  await page.addInitScript(()=>{
    const proto=WebGL2RenderingContext.prototype
    const draw=proto.drawElements
    let frames=0
    proto.drawElements=function(...args){
      frames++
      return draw.apply(this,args)
    }
    Object.defineProperty(window,'vyoraDrawCalls',{get:()=>frames})
  })
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.goto(address)
  const count=()=>page.evaluate(()=>Reflect.get(window,'vyoraDrawCalls') as number)
  await expect.poll(count,{timeout:15000}).toBeGreaterThan(4)
  await page.getByRole('button',{name:'Pausar animação'}).click()
  const play=page.getByRole('button',{name:'Retomar animação'})
  await expect(play).toBeVisible()
  const stopped=await count()
  await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  expect(await count()).toBe(stopped)
  await play.click()
  await expect.poll(count,{timeout:15000}).toBeGreaterThan(stopped)
})
