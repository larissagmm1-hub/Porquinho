# 🐷 Porquinho: como instalar

Leva uns 15 minutos e só precisa ser feito uma vez. Tudo é gratuito.

---

## Parte 1: Colocar o app no ar (GitHub Pages)

1. Crie uma conta gratuita em **github.com** (ou use uma que já exista).
2. Toque em **+ → New repository**.
   - Nome: `porquinho`
   - Marque **Public**
   - Toque em **Create repository**
3. Na página do repositório, toque em **uploading an existing file**. Arraste todos os arquivos e pastas deste pacote: `index.html`, `app.js`, `styles.css`, `sw.js`, `manifest.webmanifest`, `package.json`, `icons/`, `scripts/` e o próprio `COMO-INSTALAR.md`. Depois toque em **Commit changes**.
4. A pasta `.github` costuma ficar escondida no computador. Por isso, crie esse arquivo à mão:
   - Toque em **Add file → Create new file**.
   - No nome do arquivo, digite exatamente: `.github/workflows/notificacoes.yml`
   - Cole o conteúdo do arquivo `notificacoes.yml`, que está na pasta `.github/workflows` deste pacote (abra no Bloco de Notas ou TextEdit e copie tudo).
   - Toque em **Commit changes**.
5. Vá em **Settings → Pages**.
   - Em *Branch*, escolha `main` e a pasta `/ (root)`.
   - Toque em **Save**.
6. Espere 1 ou 2 minutos e recarregue a página. Vai aparecer o endereço do app, algo como:
   **`https://SEU-USUARIO.github.io/porquinho/`**

## Parte 2: Instalar no iPhone

1. Abra esse endereço no **Safari**. Precisa ser o Safari, não o Chrome nem o Instagram.
2. Toque em **Compartilhar** (o quadrado com a seta ↑).
3. Escolha **Adicionar à Tela de Início → Adicionar**.
4. Abra o Porquinho pelo ícone 🐷 e preencha seu nome.

## Parte 3: Ativar as notificações (dias 15 e 17)

Exige iOS 16.4 ou mais recente (Ajustes → Geral → Sobre).

1. Abra o Porquinho **pelo ícone da Tela de Início**.
2. Vá em **Contas → Notificações → Ativar notificações**, e toque em **Permitir**.
3. Toque em **Testar aqui** para ver se a notificação aparece.
4. Toque em **Copiar código**.
5. No Safari, abra o repositório no GitHub e vá em **Settings → Secrets and variables → Actions → New repository secret**.
   - Name: `PUSH_CONFIG`
   - Secret: cole o código
   - Toque em **Add secret**
6. Vá na aba **Actions**. Se o GitHub perguntar, toque em **I understand… enable workflows**.
7. Ainda em Actions, abra **Notificações do Porquinho → Run workflow** (deixe `test`) e toque em **Run workflow**. Em até 1 minuto deve chegar *"Teste: as notificações estão funcionando!"* no seu iPhone. ✨

A partir daí, você recebe automaticamente às 9h:

- **Dia 15**: 💖 "Dia da mesada!". Tocando nela, abre direto o "Recebi".
- **Dia 17**: 💳 "Conferir e pagar fatura do cartão de crédito". Tocando nela, abre a fatura.
- **Dia 1**: 💾 lembrete de backup.

> Às vezes o GitHub atrasa as tarefas agendadas em alguns minutos. É normal.

---

## ⚠️ Importante sobre seus dados

- Seus lançamentos ficam **só no seu iPhone**, dentro do app. Nada vai para o GitHub.
- **Se você apagar o ícone do Porquinho da Tela de Início, os dados são apagados junto.** Faça o backup mensal: **Contas → Backup → Fazer backup agora**, e salve o arquivo no iCloud Drive.
- Para trocar de celular: instale o app no novo iPhone e use **Contas → Backup → Restaurar de um arquivo**.
- Se você reinstalar o app ou trocar de celular, as notificações param. Repita a Parte 3 (gere um novo código e atualize o segredo `PUSH_CONFIG`; em *Secrets*, toque no lápis para editar).

## Dúvidas rápidas

- **O valor da fatura desconta do saldo?** Não. Cada compra no crédito já sai do saldo quando você registra. O valor da fatura serve só para conferir.
- **O iCloud+ duplicou?** Não deveria. Se você lançar manualmente "iCloud+" de R$ 33 no mês, o app reconhece e não lança de novo. E se você excluir o lançamento automático de um mês, ele não volta.
- **Quero mudar o valor da mesada ou do iCloud+:** Contas → toque no item → mude o valor. Vale para os próximos meses.
