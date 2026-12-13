// Fase 7 — Cloudflare Worker de notificações push para a PWA do Hefesto.
// Guarda as inscrições no KV e envia o aviso quando o PC chama POST /enviar.
import { buildPushPayload } from '@block65/webcrypto-web-push'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization'
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS }
  })
}

function autorizado(request, env) {
  const auth = request.headers.get('Authorization') || ''
  const token = auth.replace(/^Bearer\s+/i, '')
  return !!env.HEFESTO_TOKEN && token === env.HEFESTO_TOKEN
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { headers: CORS })

    const url = new URL(request.url)

    // Chave pública que a PWA usa para se inscrever
    if (url.pathname === '/chave') {
      return json({ ok: true, chave: env.VAPID_PUBLIC_KEY || null })
    }

    // A PWA manda a inscrição para cá
    if (url.pathname === '/inscrever' && request.method === 'POST') {
      const corpo = await request.json().catch(() => null)
      if (!corpo || !corpo.endpoint) return json({ ok: false, erro: 'inscrição inválida' }, 400)
      const id = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(corpo.endpoint))
      const chave = [...new Uint8Array(id)].map(b => b.toString(16).padStart(2, '0')).join('')
      await env.SUBS.put(chave, JSON.stringify(corpo))
      return json({ ok: true, id: chave })
    }

    // O PC chama para disparar um aviso
    if (url.pathname === '/enviar' && request.method === 'POST') {
      if (!autorizado(request, env)) return json({ ok: false, erro: 'não autorizado' }, 401)

      const { title = 'Hefesto', body = '', url: link = './' } = await request.json().catch(() => ({}))
      const vapid = {
        subject: env.VAPID_SUBJECT || 'mailto:contato@example.com',
        publicKey: env.VAPID_PUBLIC_KEY,
        privateKey: env.VAPID_PRIVATE_KEY
      }
      const mensagem = { data: JSON.stringify({ title, body, url: link }), options: { ttl: 3600 } }

      const lista = await env.SUBS.list()
      let enviados = 0
      let removidos = 0

      for (const k of lista.keys) {
        const bruto = await env.SUBS.get(k.name)
        if (!bruto) continue
        try {
          const inscricao = JSON.parse(bruto)
          const envio = await buildPushPayload(mensagem, inscricao, vapid)
          const res = await fetch(inscricao.endpoint, envio)
          if (res.status === 404 || res.status === 410) {
            await env.SUBS.delete(k.name)
            removidos++
          } else if (res.ok) {
            enviados++
          }
        } catch (e) {
          // inscrição com erro: ignora e segue com as outras
        }
      }

      return json({ ok: true, enviados, removidos })
    }

    return json({ ok: false, erro: 'rota desconhecida' }, 404)
  }
}
