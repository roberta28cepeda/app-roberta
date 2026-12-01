import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles.css'
import { applyTheme, readCachedProfile } from './theme'

// Atualização automática: procura versão nova ao abrir, a cada 15 minutos e quando o app volta para a tela.
// Quando uma versão nova assume, a página recarrega na próxima vez que você volta ao app (nunca no meio de um lançamento).
if ('serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller)
  let updated = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) updated = true
  })
  const check = () => { void navigator.serviceWorker.getRegistration().then((registration) => registration?.update()).catch(() => undefined) }
  window.setInterval(check, 15 * 60 * 1000)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return
    if (updated) window.location.reload()
    else check()
  })
}

// Aplica as cores salvas neste aparelho antes de desenhar a tela, para não piscar a cor padrão.
applyTheme(readCachedProfile())

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
