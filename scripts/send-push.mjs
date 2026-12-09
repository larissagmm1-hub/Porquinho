// Envia as notificações do Porquinho. Roda todo dia pelo GitHub Actions.
// Dia 15: mesada · Dia 17: fatura · Dia 1: backup
import webpush from 'web-push';

const raw = process.env.PUSH_CONFIG;
const DRY = process.env.DRY_RUN === '1';

// data de hoje no fuso de São Paulo (ou TEST_DATE=AAAA-MM-DD para testar)
const today = process.env.TEST_DATE || new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
const day = Number(today.slice(8, 10));
const force = process.env.FORCE_MESSAGE; // para testar pelo botão "Run workflow"

const MESSAGES = {
  15: { title: '💖 Dia da mesada!', body: 'Sua mesada de R$ 350,00 caiu? Toque para confirmar no Porquinho.', tag: 'mesada', hash: '#mesada' },
  17: { title: '💳 Conferir e pagar fatura do cartão de crédito', body: 'Hoje vence a fatura. Informe o valor, confira com seus gastos e marque como paga.', tag: 'fatura', hash: '#fatura' },
  1: { title: '💾 Backup do mês', body: 'Novo mês começando! Que tal fazer o backup do Porquinho? Leva 5 segundos.', tag: 'backup', hash: '#backup' },
  test: { title: 'Porquinho 🐷', body: 'Teste: as notificações estão funcionando! ✨', tag: 'teste', hash: '' }
};

const msg = force ? MESSAGES[force] : MESSAGES[day];
console.log(`Hoje (São Paulo): ${today}`);
if (!msg) { console.log('Nenhuma notificação para hoje.'); process.exit(0); }
console.log(`Notificação do dia: ${msg.title}`);

if (!raw) { console.error('Segredo PUSH_CONFIG não configurado. Veja o guia.'); process.exit(DRY ? 0 : 1); }
const cfg = JSON.parse(Buffer.from(raw.trim(), 'base64').toString('utf8'));
webpush.setVapidDetails(cfg.subject, cfg.publicKey, cfg.privateKey);
const payload = JSON.stringify({ title: msg.title, body: msg.body, tag: msg.tag, url: (cfg.url || './') + msg.hash });

if (DRY) {
  const headers = webpush.getVapidHeaders(new URL(cfg.subscription.endpoint).origin, cfg.subject, cfg.publicKey, cfg.privateKey, 'aes128gcm');
  console.log('DRY RUN ok — cabeçalhos VAPID gerados:', Object.keys(headers).join(', '));
  console.log('Payload:', payload);
  process.exit(0);
}

try {
  const res = await webpush.sendNotification(cfg.subscription, payload, { TTL: 60 * 60 * 12, urgency: 'high' });
  console.log('Enviada ✓ status', res.statusCode);
} catch (e) {
  console.error('Falhou:', e.statusCode, e.body || e.message);
  if (e.statusCode === 404 || e.statusCode === 410) console.error('A inscrição expirou. Abra o Porquinho > Contas > Notificações > Gerar novo código e atualize o segredo PUSH_CONFIG.');
  process.exit(1);
}
