-- Um jogo salvo por conta. O app só grava por cima da revisão que ele conhece, então um aparelho
-- desatualizado nunca apaga em silêncio o que outro salvou.
create table public.salvamentos (
  conta uuid primary key default auth.uid() references auth.users on delete cascade,
  pet jsonb not null check (jsonb_typeof(pet) = 'object' and octet_length(pet::text) < 100000),
  revisao integer not null default 1,
  salvo_em timestamptz not null default now()
);

alter table public.salvamentos enable row level security;
revoke all on public.salvamentos from anon, authenticated;
grant select, insert (pet), update (pet) on public.salvamentos to authenticated;

create policy "le o proprio jogo" on public.salvamentos for select to authenticated using (conta = (select auth.uid()));
create policy "cria o proprio jogo" on public.salvamentos for insert to authenticated with check (conta = (select auth.uid()));
create policy "grava o proprio jogo" on public.salvamentos for update to authenticated
  using (conta = (select auth.uid())) with check (conta = (select auth.uid()));

create function public.nova_revisao() returns trigger language plpgsql set search_path = '' as $$
begin
  new.revisao := old.revisao + 1;
  new.salvo_em := now();
  return new;
end $$;
revoke execute on function public.nova_revisao() from public, anon, authenticated;
create trigger nova_revisao before update on public.salvamentos for each row execute function public.nova_revisao();

-- Apaga a conta de quem chamou, e o jogo salvo vai junto.
create function public.excluir_conta() returns void language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;
revoke execute on function public.excluir_conta() from public, anon;
grant execute on function public.excluir_conta() to authenticated;
