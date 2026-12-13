# Push no celular (Fase 7)

A PWA já mostra avisos **com o app aberto**. Para o aviso chegar com o app fechado
(no iPhone e no Android), precisa deste Worker.

## 1. Chaves VAPID

```bash
cd hefesto-web/push-worker
npx web-push generate-vapid-keys
```

Guarde as duas chaves.

## 2. Criar o KV e publicar

```bash
npx wrangler kv namespace create SUBS
# copie o id que aparece e cole em wrangler.toml

npx wrangler secret put VAPID_PRIVATE_KEY
npx wrangler secret put VAPID_PUBLIC_KEY
npx wrangler secret put HEFESTO_TOKEN   # invente uma senha longa

npx wrangler deploy
```

Anote a URL final, algo como `https://hefesto-push.SEU-USUARIO.workers.dev`.

## 3. Ligar na PWA

Em `hefesto-web/index.html`, no bloco `HefestoPush` do final do arquivo, preencha:

```js
const PUSH = { url: 'https://hefesto-push.SEU-USUARIO.workers.dev', ativo: true }
```

Abra a PWA **instalada na tela de início** (Safari → Compartilhar → Adicionar à Tela de Início)
e toque em "Ativar avisos". No iPhone é obrigatório estar instalada e ser iOS 16.4+.

## 4. Testar do PC

```bash
curl -X POST "https://hefesto-push.SEU-USUARIO.workers.dev/enviar" \
  -H "Authorization: Bearer SUA_SENHA" \
  -H "Content-Type: application/json" \
  -d '{"title":"Hefesto","body":"teste de push"}'
```

## Limite conhecido

O iOS entrega push só para PWA instalada e pode atrasar avisos em modo de economia de bateria.
