import {Wave} from './Wave'
import wordmark from '../brand/principal.svg'
import {useState} from 'react'
import {createRoot} from 'react-dom/client'
import {ArrowUpRight, ArrowDown, Download, ArrowRight, CalendarDays, PenLine, Plus, Menu, X, Smartphone, Share2, Palette} from 'lucide-react'
import '@fontsource/manrope/latin-500.css'
import '@fontsource/manrope/latin-700.css'
import '@fontsource/manrope/latin-800.css'
import './style.css'

const links=[['Recursos','recursos'],['Como usar','instalar'],['Plano','plano'],['Dúvidas','duvidas']]
const features=[
  {name:'Escreva no seu ritmo',icon:PenLine,image:'editor',text:'Comece com uma frase e volte quando quiser. Encontre cada rascunho por uma palavra, mesmo sem lembrar dos acentos.'},
  {name:'Veja o mês inteiro',icon:CalendarDays,image:'agenda',text:'Escolha uma data para cada ideia. Os pontos no calendário mostram os dias com conteúdo planejado. Toque em um deles para ver os textos.'},
  {name:'Crie com a sua marca',icon:Palette,image:'arte',text:'Escolha a foto, aplique o logotipo e ajuste a chamada. Exporte um PNG quadrado, em retrato ou no formato de story.'},
  {name:'Compartilhe quando quiser',icon:Share2,image:'editor',text:'Revise o texto e abra o menu de compartilhamento do celular. Se o navegador não tiver esse recurso, copie o texto e cole na rede de sua escolha.'}
]
const faq=[
  ['Onde ficam meus rascunhos?','No navegador ou no aplicativo que você usou para escrever. Eles ainda não sincronizam entre aparelhos. Limpar os dados do navegador ou desinstalar o app apaga os textos. Use Cópia de segurança para exportar os rascunhos e importar o arquivo em outro aparelho.'],
  ['A data no calendário publica meu texto?','A data serve para organizar a sua pauta. Hoje você confirma o envio manualmente. A publicação automática no LinkedIn ainda depende da validação com uma conta autorizada.'],
  ['Preciso de cartão para começar?','Não. O editor local está aberto para testes sem cadastro ou cobrança. O plano comercial ainda não está disponível.'],
  ['Como vai funcionar a criação com IA?','A proposta é partir de um objetivo, como divulgar uma coleção, e sugerir pautas, legendas e datas para sua revisão. Essa função ainda está em desenvolvimento.'],
  ['Posso usar sem internet?','Abra o editor online primeiro e aguarde o carregamento. Em navegadores compatíveis, você poderá reabrir o editor e escrever offline. Compartilhar em redes sociais exige conexão.']
]
const logo=<a className="brand" href="#inicio" aria-label="Vyora, início"><img src={wordmark} width="110" height="35" alt="vyora."/></a>
function Site(){
  const [menu,toggle]=useState(false)
  const [choice,choose]=useState(0)
  return <>
    <header id="inicio" className="wrap flex items-center justify-between">
      {logo}
      <nav className={menu?'open':''}>{links.map(([label,id])=><a key={id} onClick={()=>toggle(false)} href={'#'+id}>{label}</a>)}</nav>
      <div className="flex items-center gap-3"><a className="button dark" href="/app/">Abrir estúdio <ArrowUpRight size={17}/></a>
      <button className="md:hidden" onClick={()=>toggle(!menu)} aria-label="Menu" aria-expanded={menu}>{menu?<X/>:<Menu/>}</button></div>
    </header>
    <main>
      <section className="hero text-center">
        <div className="relative z-10 flex flex-col items-center px-4">
          <a href="#recursos" className="chip"><span/> Calendário editorial disponível <ArrowRight size={14}/></a>
          <h1>Seu marketing.<br/><em>Outra dimensão.</em></h1>
          <p>Escreva, planeje e compartilhe suas publicações em um só lugar. Direto do celular.</p>
          <div className="flex items-center justify-center gap-6 mt-7 flex-wrap"><a className="button violet" href="/app/">Começar grátis <ArrowUpRight size={20}/></a>
          <a className="flex items-center gap-2 font-bold text-sm" href="#recursos">Ver recursos <ArrowDown size={16}/></a></div>
        </div>
        <Wave/>
      </section>
      <section className="wrap feature grid md:grid-cols-2 items-center gap-10" id="recursos">
        <div><small>01 / Estúdio</small><h2>Da primeira ideia à publicação.</h2>
          {features.map(({name,icon:Icon,text},i)=><button key={name} className="featureButton" aria-expanded={i===choice} onClick={()=>choose(i)}>
            <span className="flex gap-4 items-center"><Icon size={21}/>{name}<ArrowUpRight className="ml-auto" size={18}/></span>
            {i===choice&&<span className="description">{text}</span>}</button>)}
        </div>
        <div className="stage"><img loading="lazy" width="390" height="844" src={'/'+features[choice].image+'.png'} alt={'Tela do VYORA — '+features[choice].name}/></div>
      </section>
      <section id="instalar" className="wrap devices">
        <small>02 / Acesso</small><h2>Seu estúdio de bolso.</h2>
        <div className="grid md:grid-cols-2 gap-5">
          <article><Smartphone/><h3>iPhone</h3><p>Abra o estúdio no Safari. Toque em Compartilhar e escolha “Adicionar à Tela de Início”.</p><a className="button dark" href="/app/">Abrir no navegador <ArrowUpRight size={17}/></a></article>
          <article><Smartphone/><h3>Android</h3>
            <p>Instale a versão de testes em celulares ARM com Android 7 ou superior. O editor funciona sem Expo Go.</p>
            <a className="button dark" href="https://github.com/joaodorast/vyora/releases/download/v0.1.0/vyora-0.1.0.apk">Baixar APK <Download size={17}/></a>
            <span className="block text-sm mt-4 text-slate-600">Versão 0.1.0 · 45,9 MB · Assinado</span>
            <details className="mt-4"><summary>Como instalar? <Plus size={18}/></summary>
              <p>Abra o arquivo baixado. Se o Android solicitar permissão para instalar pelo navegador, autorize apenas a fonte usada para este download e desative a permissão depois. Confira o nome VYORA e o pacote com.vyora.mobile.</p>
              <a className="underline underline-offset-4" href="https://github.com/joaodorast/vyora/releases/tag/v0.1.0">Conferir integridade e notas da versão</a>
            </details>
          </article>
        </div>
      </section>
      <section id="plano" className="wrap plan grid md:grid-cols-2 gap-8">
        <div><small>03 / Plano</small><h2>Comece com uma ideia.</h2><p>O editor local é gratuito nesta fase. Sem cartão ou cobrança automática.</p></div>
        <div><strong>R$ 50</strong> / mês<p>Plano previsto para o lançamento, com sete dias grátis e cancelamento pelo aplicativo. Assinaturas ainda indisponíveis.</p><a className="button violet" href="/app/">Testar o editor <ArrowUpRight size={19}/></a></div>
      </section>
      <section id="duvidas" className="wrap questions grid md:grid-cols-[2fr_3fr] gap-10">
        <div><small>04 / Perguntas frequentes</small><h2>Ficou alguma dúvida?</h2></div>
        <div>{faq.map(([q,a])=><details key={q}><summary>{q}<Plus size={21}/></summary><p>{a}</p></details>)}</div>
      </section>
    </main>
    <footer className="wrap py-10 border-t border-black/10">{logo}
      <details><summary>Privacidade <Plus size={18}/></summary><p>O editor salva os rascunhos no dispositivo. Textos do navegador e do APK ficam separados, mesmo no mesmo celular. A marca fica no aparelho. O arquivo de backup contém os textos em formato legível. Guarde-o em local seguro. Compartilhar um texto o envia ao destino que você escolher. A hospedagem processa dados técnicos de acesso. Para apagar um rascunho, abra o texto e confirme a exclusão.</p></details>
      <details><summary>Termos de uso <Plus size={18}/></summary><p>Esta versão de testes é gratuita. Use apenas conteúdo que você tenha direito de publicar. Revise o material antes de compartilhá-lo e mantenha cópias dos rascunhos. Os recursos em desenvolvimento podem mudar.</p></details>
    </footer>
  </>
}
createRoot(document.getElementById('root')!).render(<Site/>)

