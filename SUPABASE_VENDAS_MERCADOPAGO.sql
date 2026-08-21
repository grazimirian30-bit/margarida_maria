-- ============================================================
-- MARGARIDA MARIA | VENDAS ONLINE + MERCADO PAGO
-- Execute este arquivo inteiro no SQL Editor do Supabase.
-- Não coloque chaves do Mercado Pago neste arquivo.
-- ============================================================

create extension if not exists pgcrypto;

create table if not exists public.pedidos_mm (
  id uuid primary key default gen_random_uuid(),
  status text not null default 'pendente'
    check (status in ('pendente','aprovado','recusado','cancelado','em_revisao')),
  cliente jsonb not null,
  itens jsonb not null,
  subtotal numeric(12,2) not null check (subtotal >= 0),
  moeda text not null default 'BRL',
  mp_preference_id text unique,
  mp_payment_id text unique,
  criado_em timestamptz not null default now(),
  pago_em timestamptz
);

alter table public.pedidos_mm enable row level security;
revoke all on public.pedidos_mm from anon, authenticated;

-- Somente o e-mail administrador vê os pedidos no painel.
drop policy if exists "admin_le_pedidos_mm" on public.pedidos_mm;
create policy "admin_le_pedidos_mm"
on public.pedidos_mm for select to authenticated
using (lower(coalesce(auth.jwt()->>'email','')) = 'margaridamaria9530@gmail.com');

-- Função interna chamada pelo webhook depois que Mercado Pago aprovar.
-- Ela é idempotente: uma notificação repetida não baixa o estoque de novo.
create or replace function public.confirmar_pedido_mercado_pago(
  p_pedido_id uuid,
  p_payment_id text
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item jsonb;
  v_quantidade integer;
  v_produto_id text;
begin
  if exists (select 1 from public.pedidos_mm where id = p_pedido_id and status = 'aprovado') then
    return;
  end if;

  for v_item in select * from jsonb_array_elements((select itens from public.pedidos_mm where id = p_pedido_id for update))
  loop
    v_produto_id := v_item->>'product_id';
    v_quantidade := greatest(1, (v_item->>'quantity')::integer);

    update public.produtos_mm
    set estoque = estoque - v_quantidade,
        vendidos = vendidos + v_quantidade,
        updated_at = now()
    where id = v_produto_id and estoque >= v_quantidade;

    if not found then
      raise exception 'Estoque insuficiente para o produto %', v_produto_id;
    end if;
  end loop;

  update public.pedidos_mm
  set status = 'aprovado', mp_payment_id = p_payment_id, pago_em = now()
  where id = p_pedido_id;
end;
$$;

revoke all on function public.confirmar_pedido_mercado_pago(uuid,text) from public;
