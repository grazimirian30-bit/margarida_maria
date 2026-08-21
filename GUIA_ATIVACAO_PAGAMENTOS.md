# Ativação das vendas online — Margarida Maria

## 1. Criar a aplicação no Mercado Pago

1. Entre em **Mercado Pago > Seu negócio > Suas integrações**.
2. Crie uma aplicação para a loja Margarida Maria e escolha **Checkout Pro**.
3. Primeiro use as credenciais de teste. Quando tudo funcionar, troque pelas credenciais de produção.
4. Copie o **Access Token** e, na área de Webhooks, gere a **assinatura secreta**. Não envie essas chaves por WhatsApp, e-mail ou GitHub.

## 2. Preparar o Supabase

1. Abra o projeto no Supabase e vá em **SQL Editor**.
2. Cole e execute todo o arquivo `SUPABASE_VENDAS_MERCADOPAGO.sql`.
3. Em **Edge Functions**, publique as funções das pastas:
   - `supabase/functions/create-payment`
   - `supabase/functions/mercadopago-webhook`
4. Em **Project Settings > Edge Functions > Secrets**, cadastre:

| Nome | Valor |
| --- | --- |
| `MERCADOPAGO_ACCESS_TOKEN` | Access Token da aplicação Mercado Pago |
| `MERCADOPAGO_WEBHOOK_SECRET` | Assinatura secreta do webhook Mercado Pago |
| `SITE_URL` | `https://grazimirian30-bit.github.io/magaridamaria` |

`SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` já são disponibilizados para as Edge Functions pelo Supabase. A chave de serviço não deve ser divulgada.

## 3. Configurar o webhook no Mercado Pago

No Mercado Pago, em **Suas integrações > Webhooks**, ative o evento **Pagamentos** e informe:

`https://akwmdfjcfpgmvbhmiqam.supabase.co/functions/v1/mercadopago-webhook`

Salve e mantenha a assinatura secreta igual à cadastrada no Supabase.

## 4. Publicar no GitHub Pages

Envie esta versão para o repositório `grazimirian30-bit/magaridamaria`. Após o GitHub Pages atualizar, faça uma compra de teste.

## 5. Como conferir se funcionou

1. Adicione um produto ao carrinho e clique em **Ir para pagamento seguro**.
2. O Mercado Pago deve abrir com o total correto.
3. Ao aprovar, a tela retorna para `pagamento.html`.
4. No Supabase, a tabela `pedidos_mm` deve ficar com status `aprovado`.
5. O estoque de `produtos_mm` deve diminuir e o número de vendidos deve aumentar.

## Antes de vender de verdade

- Faça pelo menos uma compra de teste com as credenciais de teste.
- Confira frete, prazo de envio e política de troca com a dona da loja.
- Só troque para as credenciais de produção depois do teste aprovado.
