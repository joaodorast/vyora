import {useEffect,useRef,useState} from 'react'
import {Pause,Play} from 'lucide-react'
import {createSilk} from './silk'

export function Wave(){
  const ref=useRef<HTMLCanvasElement>(null)
  const [paused,pause]=useState(false)
  const [ready,show]=useState(false)
  const stopped=useRef(false)
  const wake=useRef<()=>void>(()=>{})
  useEffect(()=>{
    const canvas=ref.current!
    const area=canvas.closest('section')!
    const reduce=matchMedia('(prefers-reduced-motion: reduce)')
    let scene:ReturnType<typeof createSilk>=null
    let frame=0,last=0,seconds=0,x=0,y=0,tx=0,ty=0,visible=true
    function schedule(){
      cancelAnimationFrame(frame)
      last=0
      if(scene&&visible&&!stopped.current&&!document.hidden&&!reduce.matches) frame=requestAnimationFrame(tick)
    }
    function tick(now:number){
      if(!scene) return
      const delta=last?Math.min(.065,(now-last)/1000):0
      if(last&&delta<.016){frame=requestAnimationFrame(tick);return}
      last=now
      seconds+=delta
      const damping=1-Math.exp(-delta*4)
      x+=(tx-x)*damping
      y+=(ty-y)*damping
      scene.draw(seconds,x,y)
      frame=requestAnimationFrame(tick)
    }
    function resize(){
      scene?.resize()
      scene?.draw(seconds,x,y)
    }
    function start(){
      scene?.destroy()
      scene=null
      if(!reduce.matches){
        try{scene=createSilk(canvas);resize()}catch(err){console.warn('Arte estática ativada',err)}
      }
      show(Boolean(scene))
      schedule()
    }
    function lost(event:Event){
      event.preventDefault()
      scene=null
      show(false)
      schedule()
    }
    function move(e:PointerEvent){
      const rect=area.getBoundingClientRect()
      tx=(e.clientX-rect.left)/rect.width*2-1
      ty=1-2*(e.clientY-rect.top)/rect.height
    }
    function center(){tx=0;ty=0}
    const viewport=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()})
    viewport.observe(canvas)
    const observer=new ResizeObserver(resize)
    observer.observe(canvas)
    area.addEventListener('pointermove',move,{passive:true})
    area.addEventListener('pointerleave',center)
    canvas.addEventListener('webglcontextlost',lost)
    canvas.addEventListener('webglcontextrestored',start)
    document.addEventListener('visibilitychange',schedule)
    reduce.addEventListener('change',start)
    wake.current=schedule
    start()
    return ()=>{
      cancelAnimationFrame(frame)
      scene?.destroy()
      observer.disconnect()
      viewport.disconnect()
      area.removeEventListener('pointermove',move)
      area.removeEventListener('pointerleave',center)
      canvas.removeEventListener('webglcontextlost',lost)
      canvas.removeEventListener('webglcontextrestored',start)
      document.removeEventListener('visibilitychange',schedule)
      reduce.removeEventListener('change',start)
    }
  },[])
  return <>
    <div className="wave" aria-hidden="true">
      <img className={ready?'poster hiddenPoster':'poster'} src="/onda.webp" alt="" fetchPriority="high"/>
      <canvas ref={ref} className={ready?'silk active':'silk'}/>
    </div>
    {ready&&<button className="motionControl" aria-label={paused?'Retomar animação':'Pausar animação'} onClick={()=>{
      stopped.current=!paused
      pause(!paused)
      wake.current()
    }}>{paused?<Play size={16}/>:<Pause size={16}/>}</button>}
  </>
}
