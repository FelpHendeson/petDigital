-- Amigos, batalhas conferidas, trocas, torneio semanal e correio.
-- As tabelas ficam em "interno", que a API não mostra: o app só chama as funções do final deste arquivo.
create schema interno;
revoke all on schema interno from public, anon, authenticated;

-- Os números das regras, tirados de js/creatures.js por "npm run regras".
create table interno.regras (unica boolean primary key default true check (unica), dados jsonb not null);
insert into interno.regras (dados) values ($regras${"versao":1,"turnos":60,"prazo":30,"premioAmigo":20,"amigos":50,"trocas":3,"torneio":{"lutasDia":3,"vitoria":3,"derrota":1,"faixa":0.35,"podio":[100,60,30],"minPodio":3,"ranques":{"bronze":{"nome":"Bronze","pontos":1,"moedas":20,"cor":"#b87440"},"prata":{"nome":"Prata","pontos":12,"moedas":50,"cor":"#a9b4c6"},"ouro":{"nome":"Ouro","pontos":24,"moedas":100,"cor":"#f2b705"},"platina":{"nome":"Platina","pontos":36,"moedas":160,"cor":"#4fb8a8"},"diamante":{"nome":"Diamante","pontos":48,"moedas":250,"ovo":"raro","cor":"#5a8df0"}}},"carga":3,"herancaMax":40,"tetos":[0,0,25,60,120,180,220],"criaturas":{"ovo":[0,"neutro","guardiao",0],"fagulim":[1,"fogo","fera",5],"gotim":[1,"agua","guardiao",5],"nevim":[1,"luz","glitch",5],"brotim":[1,"planta","guardiao",5],"zapim":[1,"raio","fera",5],"sombrim":[1,"sombra","glitch",5],"brasalto":[2,"fogo","fera",20],"faisquito":[2,"raio","glitch",20],"musgoto":[2,"planta","guardiao",20],"marulho":[2,"agua","fera",20],"lumico":[2,"luz","guardiao",20],"breuzim":[2,"sombra","glitch",20],"fornalux":[3,"fogo","guardiao",45],"magmoro":[3,"fogo","glitch",46],"raiozil":[3,"raio","fera",47],"florumbra":[3,"planta","guardiao",45],"espinhaco":[3,"planta","fera",46],"marejao":[3,"agua","guardiao",45],"gelurso":[3,"agua","fera",47],"auralume":[3,"luz","guardiao",46],"penumbro":[3,"sombra","fera",46],"lodaco":[3,"sombra","glitch",40],"solarion":[4,"fogo","guardiao",88],"vulcanor":[4,"fogo","glitch",90],"trovanor":[4,"raio","fera",90],"silvarca":[4,"planta","guardiao",86],"rosargo":[4,"planta","glitch",89],"abissaur":[4,"agua","fera",88],"glaciarca":[4,"agua","guardiao",90],"alvorel":[4,"luz","guardiao",88],"noturnix":[4,"sombra","fera",90],"eclipsor":[4,"sombra","glitch",95],"fenixal":[5,"fogo","guardiao",145],"astravolt":[5,"raio","fera",147],"arborion":[5,"planta","guardiao",144],"leviatar":[5,"agua","fera",146],"celestiel":[5,"luz","guardiao",148],"umbralis":[5,"sombra","glitch",150],"geiserion":[6,"agua","guardiao",172],"queimandra":[6,"fogo","fera",174],"tempestral":[6,"raio","fera",175],"florastrio":[6,"planta","glitch",171],"crepuscor":[6,"luz","guardiao",176],"umbravo":[6,"sombra","glitch",178]},"elementos":{"neutro":["",""],"fogo":["planta","queima"],"planta":["raio","drena"],"raio":["agua","paralisa"],"agua":["fogo","escudo"],"luz":["sombra","cura"],"sombra":["luz","fraqueza"]},"tipos":{"guardiao":"glitch","glitch":"fera","fera":"guardiao"},"golpes":{"rapido":[0,0.7,0],"especial":[1,1.1,0],"tecnica":[2,0.8,3],"final":[3,2.1,4],"herdado":[1,1,0]},"variantes":["comum","aurora","noturna","cristal","dourada"],"ovos":["comum","planta","agua","raio","fogo","luz","sombra","familia","raro"],"itens":["fruta","bola","banquete","amuleto","elixir","prisma"]}$regras$);

create table interno.perfis (
  conta uuid primary key references auth.users on delete cascade,
  id uuid not null unique default gen_random_uuid(), -- identifica o correio: um perfil refeito começa outro
  apelido text not null,
  codigo text not null unique,
  vitorias integer not null default 0,
  correio integer not null default 0,
  criado_em timestamptz not null default now()
);
create index perfis_vitorias on interno.perfis (vitorias desc);
create table interno.amizades (
  de uuid not null references interno.perfis on delete cascade,
  para uuid not null references interno.perfis on delete cascade,
  aceita boolean not null default false,
  criada_em timestamptz not null default now(),
  primary key (de, para), check (de <> para)
);
create unique index amizades_par on interno.amizades (least(de, para), greatest(de, para));
create index amizades_para on interno.amizades (para);
create table interno.lutas (
  id uuid primary key default gen_random_uuid(),
  conta uuid not null references interno.perfis on delete cascade,
  rival uuid references interno.perfis on delete set null,
  semana date, -- só nas do torneio
  eu jsonb not null,
  ele jsonb not null,
  sorteios float8[] not null,
  aberta_em timestamptz not null default now(),
  fechada_em timestamptz,
  fim text check (fim in ('vitoria', 'derrota'))
);
create index lutas_conta on interno.lutas (conta, aberta_em desc);
create index lutas_rival on interno.lutas (rival);
create table interno.torneios (
  semana date not null,
  conta uuid not null references interno.perfis on delete cascade,
  pontos integer not null default 0,
  vitorias integer not null default 0,
  lutas integer not null default 0,
  dia date,
  no_dia integer not null default 0,
  pet jsonb, -- como estava na última luta: é com ele que os outros lutam
  premiado boolean not null default false,
  primary key (semana, conta)
);
create index torneios_conta on interno.torneios (conta);
create table interno.trofeus (
  conta uuid not null references interno.perfis on delete cascade,
  semana date not null,
  ranque text not null,
  lugar integer not null default 0, -- 1 a 3 no pódio, 0 fora dele
  primary key (conta, semana)
);
-- "da" e "volta" já saíram do jogo de quem ofereceu e ficam aqui até a troca fechar.
create table interno.trocas (
  id uuid primary key,
  de uuid not null references interno.perfis on delete cascade,
  para uuid not null references interno.perfis on delete cascade,
  presente boolean not null,
  da jsonb not null,
  volta jsonb,
  estado text not null default 'aberta' check (estado in ('aberta', 'respondida', 'concluida', 'cancelada')),
  criada_em timestamptz not null default now(),
  fechada_em timestamptz
);
create index trocas_de on interno.trocas (de);
create index trocas_para on interno.trocas (para);
create table interno.correio (
  conta uuid not null references interno.perfis on delete cascade,
  seq integer not null,
  tipo text not null,
  conteudo jsonb not null,
  criada_em timestamptz not null default now(),
  primary key (conta, seq)
);

alter table interno.regras enable row level security;
alter table interno.perfis enable row level security;
alter table interno.amizades enable row level security;
alter table interno.lutas enable row level security;
alter table interno.torneios enable row level security;
alter table interno.trofeus enable row level security;
alter table interno.trocas enable row level security;
alter table interno.correio enable row level security;

-- ---------- utilidades ----------
create function interno.regras() returns jsonb language sql stable set search_path = '' as $$ select dados from interno.regras $$;
create function interno.hoje() returns date language sql stable set search_path = '' as $$ select (now() at time zone 'America/Sao_Paulo')::date $$;
create function interno.semana() returns date language sql stable set search_path = '' as $$ select date_trunc('week', now() at time zone 'America/Sao_Paulo')::date $$;
create function interno.nao(msg text) returns jsonb language sql immutable set search_path = '' as $$ select jsonb_build_object('ok', false, 'msg', msg) $$;
create function interno.sim(extra jsonb default '{}') returns jsonb language sql immutable set search_path = '' as $$ select jsonb_build_object('ok', true) || extra $$;
-- Um número inteiro dentro dos limites, venha o que vier do jogo salvo.
create function interno.inteiro(j jsonb, minimo integer, maximo integer) returns integer language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(j) = 'number' then greatest(minimo, least(maximo, floor((j #>> '{}')::numeric)))::integer else minimo end
$$;
create function interno.vida(poder integer, variante text) returns integer language sql immutable set search_path = '' as $$
  select floor(floor(50 + poder * 1.5 + 0.5) * case when variante = 'cristal' then 1.15 else 1 end + 0.5)::integer
$$;

-- O pet ativo de um jogo salvo, só com o que os outros podem ver. O jogo salvo é escrito pelo aparelho, então
-- cada valor é conferido: o poder nunca passa do que a espécie alcança treinando.
create function interno.retrato(pet jsonb) returns jsonb language plpgsql stable set search_path = '' as $$
declare r jsonb := interno.regras(); c jsonb := r -> 'criaturas' -> (pet ->> 'id'); nivel integer; v text; poder integer;
begin
  if c is null then return null; end if;
  nivel := (c ->> 0)::integer;
  v := case when r -> 'variantes' ? coalesce(pet ->> 'variante', '') then pet ->> 'variante' else 'comum' end;
  poder := case when nivel = 0 then 0 else (c ->> 3)::integer
    + interno.inteiro(pet -> 'poder', 0, (r -> 'tetos' ->> nivel)::integer) + interno.inteiro(pet -> 'heranca', 0, (r ->> 'herancaMax')::integer) end;
  return jsonb_build_object(
    'id', pet ->> 'id', 'nivel', nivel, 'nome', left(coalesce(pet ->> 'apelido', ''), 12), 'variante', v, 'poder', poder, 'max', interno.vida(poder, v),
    'ovo', case when r -> 'ovos' ? coalesce(pet ->> 'ovo', '') then pet ->> 'ovo' else 'comum' end,
    'geracao', interno.inteiro(pet -> 'geracao', 1, 9999),
    'cor', case when jsonb_typeof(pet -> 'cor') = 'array' and jsonb_array_length(pet -> 'cor') = 12 and length((pet -> 'cor')::text) < 300 then pet -> 'cor' end,
    'herdados', case when jsonb_typeof(pet -> 'herdados') = 'array' then coalesce((
      select jsonb_agg(h order by n) from (select h, min(n) n from jsonb_array_elements_text(pet -> 'herdados') with ordinality x (h, n)
        where r -> 'criaturas' ? h and h <> 'ovo' group by h order by min(n) limit 2) y), '[]') else '[]'::jsonb end);
end $$;
create function interno.retrato_de(quem uuid) returns jsonb language sql stable set search_path = '' as $$
  select interno.retrato(pet) from public.salvamentos where conta = quem
$$;
create function interno.formas_de(quem uuid) returns integer language sql stable set search_path = '' as $$
  select coalesce((select count(distinct d)::integer from public.salvamentos s,
    jsonb_array_elements_text(case when jsonb_typeof(s.pet -> 'dex') = 'array' then s.pet -> 'dex' else '[]' end) d
    where s.conta = quem and interno.regras() -> 'criaturas' ? d), 0)
$$;

create function interno.eu() returns uuid language plpgsql stable set search_path = '' as $$
declare e uuid := auth.uid();
begin
  if e is null or not exists (select 1 from interno.perfis where conta = e) then raise exception 'sem perfil'; end if;
  return e;
end $$;
create function interno.amigos(a uuid, b uuid) returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from interno.amizades where aceita and ((de = a and para = b) or (de = b and para = a)))
$$;
create function interno.conta_do(p_codigo text) returns uuid language sql stable set search_path = '' as $$
  select conta from interno.perfis where codigo = upper(regexp_replace(coalesce(p_codigo, ''), '[^A-Za-z0-9]', '', 'g'))
$$;
-- A numeração sai da linha do perfil, travada até o fim: as cartas de uma pessoa nunca aparecem fora de ordem.
create function interno.enviar(para uuid, p_tipo text, p_conteudo jsonb) returns void language sql set search_path = '' as $$
  with dono as (update interno.perfis set correio = correio + 1 where conta = para returning conta, correio)
  insert into interno.correio (conta, seq, tipo, conteudo) select conta, correio, p_tipo, p_conteudo from dono
$$;

-- ---------- batalha ----------
-- Refaz a luta com as jogadas enviadas. É a mesma conta de js/engine.js (golpear, atacar, queimar), e
-- test/servidor.test.js confere que as duas dão sempre o mesmo resultado.
create type interno.lado as (id text, poder float8, hp integer, max integer, carga integer, queima integer, escudo boolean, fraco integer, preso boolean, herdados jsonb);
create function interno.lado(q jsonb) returns interno.lado language sql immutable set search_path = '' as $$
  select row(q ->> 'id', (q ->> 'poder')::float8, (q ->> 'max')::integer, (q ->> 'max')::integer, 1, 0, false, 0, false, q -> 'herdados')::interno.lado
$$;
create function interno.vantagem(r jsonb, a text, b text, com_elemento boolean) returns float8 language plpgsql immutable set search_path = '' as $$
declare ca jsonb := r -> 'criaturas' -> a; cb jsonb := r -> 'criaturas' -> b; e float8 := 1; t float8 := 1;
begin
  if com_elemento then
    if r -> 'elementos' -> (ca ->> 1) ->> 0 = cb ->> 1 then e := 1.25;
    elsif r -> 'elementos' -> (cb ->> 1) ->> 0 = ca ->> 1 then e := 0.8; end if;
  end if;
  if r -> 'tipos' ->> (ca ->> 2) = cb ->> 2 then t := 1.15;
  elsif r -> 'tipos' ->> (cb ->> 2) = ca ->> 2 then t := 0.87; end if;
  return e * t;
end $$;
-- Os golpes que alguém pode usar agora, na mesma ordem de PD.ataques.
create function interno.golpes(r jsonb, q interno.lado) returns text[] language sql immutable set search_path = '' as $$
  select array_agg(g order by n) from (
    select g, n from unnest(array['rapido', 'especial', 'tecnica', 'final']) with ordinality x (g, n)
      where (r -> 'golpes' -> g ->> 2)::integer <= (r -> 'criaturas' -> q.id ->> 0)::integer and (r -> 'golpes' -> g ->> 0)::integer <= q.carga
    union all
    select 'herdado-' || h, 10 + n from jsonb_array_elements_text(q.herdados) with ordinality y (h, n)
      where h <> q.id and (r -> 'golpes' -> 'herdado' ->> 0)::integer <= q.carga) z
$$;
create function interno.atacar(r jsonb, inout de interno.lado, inout para interno.lado, golpe text, mira float8, forca float8) language plpgsql immutable set search_path = '' as $$
declare
  herdado text := case when golpe like 'herdado-%' then substr(golpe, 9) end;
  g jsonb := r -> 'golpes' -> case when herdado is null then golpe else 'herdado' end;
  custo integer := (g ->> 0)::integer;
  efeito text := case when golpe = 'tecnica' then r -> 'elementos' -> (r -> 'criaturas' -> (de).id ->> 1) ->> 1 else '' end;
  dano float8; tirou integer;
begin
  de.carga := least((r ->> 'carga')::integer, de.carga - custo + case when custo = 0 then 1 else 0 end + case when mira >= 0.92::float8 then 1 else 0 end);
  dano := (8::float8 + de.poder * 0.35::float8) * (g ->> 1)::float8 * forca * interno.vantagem(r, coalesce(herdado, de.id), para.id, custo > 0);
  if de.fraco > 0 then dano := dano * 0.6::float8; de.fraco := de.fraco - 1; end if;
  if para.escudo then dano := dano * 0.5::float8; para.escudo := false; end if;
  tirou := greatest(1, floor(dano + 0.5::float8)::integer);
  para.hp := greatest(0, para.hp - tirou);
  if efeito = 'queima' then para.queima := 3;
  elsif efeito = 'drena' then de.hp := least(de.max, de.hp + floor(tirou / 2::float8 + 0.5::float8)::integer);
  elsif efeito = 'paralisa' then para.preso := true;
  elsif efeito = 'escudo' then de.escudo := true;
  elsif efeito = 'cura' then de.hp := least(de.max, de.hp + floor(de.max / 5::float8 + 0.5::float8)::integer);
  elsif efeito = 'fraqueza' then para.fraco := 2;
  end if;
end $$;
create function interno.queimar(q interno.lado) returns interno.lado language plpgsql immutable set search_path = '' as $$
begin
  if q.queima > 0 and q.hp > 0 then
    q.queima := q.queima - 1;
    q.hp := q.hp - least(q.hp, greatest(1, floor(q.max * 0.06::float8 + 0.5::float8)::integer));
  end if;
  return q;
end $$;
create function interno.simular(p_eu jsonb, p_ele jsonb, sorteios float8[], jogadas jsonb) returns text language plpgsql stable set search_path = '' as $$
declare
  r jsonb := interno.regras(); eu interno.lado := interno.lado(p_eu); ele interno.lado := interno.lado(p_ele);
  j jsonb; mira float8; opcoes text[]; golpe text; s integer := 0; n integer := cardinality(sorteios); turno integer := 0; x record;
begin
  if jsonb_typeof(jogadas) is distinct from 'array' then return 'derrota'; end if;
  for j in select value from jsonb_array_elements(jogadas) loop
    turno := turno + 1;
    if jsonb_typeof(j) <> 'array' or jsonb_typeof(j -> 1) is distinct from 'number' then return 'derrota'; end if;
    golpe := j ->> 0;
    if golpe is null or not golpe = any (interno.golpes(r, eu)) then return 'derrota'; end if; -- jogada que as regras não permitem
    mira := greatest(0::float8, least(1::float8, (j ->> 1)::numeric::float8));
    x := interno.atacar(r, eu, ele, golpe, mira, 0.3::float8 + mira * 1.2::float8);
    eu := x.de; ele := x.para;
    ele := interno.queimar(ele);
    if ele.hp > 0 and ele.preso then ele.preso := false;
    elsif ele.hp > 0 then
      opcoes := interno.golpes(r, ele);
      golpe := opcoes[1 + floor(sorteios[1 + s % n] * cardinality(opcoes))::integer];
      x := interno.atacar(r, ele, eu, golpe, 0, 0.5::float8 + sorteios[1 + (s + 1) % n] * 0.7::float8);
      ele := x.de; eu := x.para;
      s := s + 2;
    end if;
    if ele.hp > 0 then eu := interno.queimar(eu); end if;
    if ele.hp = 0 then return 'vitoria'; end if;
    if eu.hp = 0 or turno >= (r ->> 'turnos')::integer then return 'derrota'; end if;
  end loop;
  return 'derrota'; -- parou no meio: desistiu
end $$;

-- ---------- torneio ----------
create function interno.lugar(p_semana date, quem uuid) returns integer language sql stable set search_path = '' as $$
  select lugar::integer from (select conta, rank() over (order by pontos desc, vitorias desc) lugar from interno.torneios where semana = p_semana and pontos > 0) x where conta = quem
$$;
-- Entrega o prêmio das semanas que já acabaram.
create function interno.premiar(quem uuid) returns void language plpgsql set search_path = '' as $$
declare t interno.torneios; r jsonb := interno.regras() -> 'torneio'; ranque text; premio jsonb; pos integer; gente integer; moedas integer;
begin
  for t in select * from interno.torneios where conta = quem and semana < interno.semana() and not premiado order by semana for update loop
    update interno.torneios set premiado = true where semana = t.semana and conta = quem;
    select k, v into ranque, premio from jsonb_each(r -> 'ranques') x (k, v) where (v ->> 'pontos')::integer <= t.pontos order by (v ->> 'pontos')::integer desc limit 1;
    continue when not found;
    pos := interno.lugar(t.semana, quem);
    select count(*) into gente from interno.torneios where semana = t.semana and pontos > 0;
    if gente < (r ->> 'minPodio')::integer or pos > jsonb_array_length(r -> 'podio') then pos := 0; end if;
    moedas := (premio ->> 'moedas')::integer + case when pos > 0 then (r -> 'podio' ->> (pos - 1))::integer else 0 end;
    insert into interno.trofeus (conta, semana, ranque, lugar) values (quem, t.semana, ranque, pos);
    perform interno.enviar(quem, 'torneio', jsonb_build_object('ranque', ranque, 'lugar', pos, 'moedas', moedas, 'ovo', premio ->> 'ovo'));
  end loop;
end $$;

-- ---------- trocas ----------
create function interno.pacote_valido(k jsonb) returns boolean language sql stable set search_path = '' as $$
  select coalesce(jsonb_typeof(k) = 'object' and octet_length(k::text) < 8000 and case k ->> 'tipo'
    when 'item' then interno.regras() -> 'itens' ? (k ->> 'id')
    when 'ovo' then interno.regras() -> 'ovos' ? (k ->> 'id')
    when 'pet' then interno.regras() -> 'criaturas' ? (k -> 'pet' ->> 'id') end, false)
$$;
-- Desfaz as trocas em aberto entre os dois (ou todas as de "a"), devolvendo o que cada um pôs.
create function interno.desfazer_trocas(a uuid, b uuid, menos uuid default null) returns void language plpgsql set search_path = '' as $$
declare t interno.trocas;
begin
  for t in update interno.trocas set estado = 'cancelada', fechada_em = now()
    where estado in ('aberta', 'respondida') and ((de = a and (b is null or para = b)) or (para = a and (b is null or de = b))) returning * loop
    if t.de is distinct from menos then perform interno.enviar(t.de, 'pacote', jsonb_build_object('pacote', t.da, 'motivo', 'devolvido')); end if;
    if t.volta is not null and t.para is distinct from menos then perform interno.enviar(t.para, 'pacote', jsonb_build_object('pacote', t.volta, 'motivo', 'devolvido')); end if;
  end loop;
end $$;
-- Quem apaga a conta ou o perfil no meio de uma troca não leva junto o que é do outro.
create function interno.ao_apagar_perfil() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform interno.desfazer_trocas(old.conta, null, old.conta);
  return old;
end $$;
create trigger ao_apagar_perfil before delete on interno.perfis for each row execute function interno.ao_apagar_perfil();

revoke execute on all functions in schema interno from public, anon, authenticated;

-- ---------- o que o app chama ----------
-- Todas respondem { ok, msg, ... } e agem só em nome de quem chamou.
create function public.online_perfil(p_apelido text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare e uuid := auth.uid(); nome text := btrim(regexp_replace(coalesce(p_apelido, ''), '\s+', ' ', 'g')); novo text;
begin
  if e is null then raise exception 'sem conta'; end if;
  if char_length(nome) not between 3 and 14 or nome !~ '^[A-Za-zÀ-ÖØ-öø-ÿ0-9 _.-]+$' then return interno.nao('Use de 3 a 14 letras ou números.'); end if;
  update interno.perfis set apelido = nome where conta = e;
  if found then return interno.sim(); end if;
  loop
    select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + get_byte(b, i) % 32, 1), '') into novo from (select extensions.gen_random_bytes(6) b) x, generate_series(0, 5) i;
    exit when not exists (select 1 from interno.perfis where codigo = novo);
  end loop;
  insert into interno.perfis (conta, apelido, codigo) values (e, nome, novo) on conflict (conta) do nothing;
  return interno.sim();
end $$;

create function public.online_sair() returns jsonb language plpgsql security definer set search_path = '' as $$
declare e uuid := interno.eu();
begin
  if exists (select 1 from interno.trocas where estado in ('aberta', 'respondida') and (de = e or (para = e and volta is not null))) then
    return interno.nao('Cancele antes as suas trocas em aberto.');
  end if;
  delete from interno.perfis where conta = e;
  return interno.sim();
end $$;

-- Tudo o que a tela mostra, de uma vez. As cartas vêm a partir da última que o jogo salvo já aplicou.
create function public.online_estado(p_perfil uuid, p_seq integer) returns jsonb language plpgsql security definer set search_path = '' as $$
declare e uuid := auth.uid(); eu interno.perfis; s date := interno.semana(); t interno.torneios; lim integer := (interno.regras() -> 'torneio' ->> 'lutasDia')::integer;
begin
  if e is null then raise exception 'sem conta'; end if;
  select * into eu from interno.perfis where conta = e;
  if not found then return interno.sim('{"perfil": null}'); end if;
  perform interno.premiar(e);
  delete from interno.lutas where conta = e and aberta_em < now() - interval '15 days';
  delete from interno.trocas where (de = e or para = e) and fechada_em < now() - interval '30 days';
  delete from interno.correio where conta = e and criada_em < now() - interval '90 days';
  select * into t from interno.torneios where semana = s and conta = e;
  return interno.sim(jsonb_build_object(
    'perfil', jsonb_build_object('id', eu.id, 'apelido', eu.apelido, 'codigo', eu.codigo, 'vitorias', eu.vitorias),
    'amigos', coalesce((select jsonb_agg(jsonb_build_object('codigo', p.codigo, 'apelido', p.apelido, 'vitorias', p.vitorias, 'pet', interno.retrato_de(p.conta), 'formas', interno.formas_de(p.conta),
        'pontos', coalesce((select pontos from interno.torneios x where x.semana = s and x.conta = p.conta), 0),
        'trofeus', coalesce((select jsonb_agg(jsonb_build_object('semana', f.semana, 'ranque', f.ranque, 'lugar', f.lugar) order by f.semana desc) from interno.trofeus f where f.conta = p.conta), '[]'),
        'venceuHoje', exists (select 1 from interno.lutas l where l.conta = e and l.rival = p.conta and l.semana is null and l.fim = 'vitoria' and (l.fechada_em at time zone 'America/Sao_Paulo')::date = interno.hoje())
      ) order by lower(p.apelido)) from interno.amizades a join interno.perfis p on p.conta = case when a.de = e then a.para else a.de end where a.aceita and e in (a.de, a.para)), '[]'),
    'pedidos', coalesce((select jsonb_agg(jsonb_build_object('codigo', p.codigo, 'apelido', p.apelido) order by a.criada_em) from interno.amizades a join interno.perfis p on p.conta = a.de where a.para = e and not a.aceita), '[]'),
    'enviados', coalesce((select jsonb_agg(jsonb_build_object('codigo', p.codigo, 'apelido', p.apelido) order by a.criada_em) from interno.amizades a join interno.perfis p on p.conta = a.para where a.de = e and not a.aceita), '[]'),
    'trocas', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'minha', x.de = e, 'codigo', p.codigo, 'apelido', p.apelido, 'presente', x.presente, 'da', x.da, 'volta', x.volta, 'estado', x.estado) order by x.criada_em)
      from interno.trocas x join interno.perfis p on p.conta = case when x.de = e then x.para else x.de end where e in (x.de, x.para) and x.estado in ('aberta', 'respondida')), '[]'),
    'torneio', jsonb_build_object('pontos', coalesce(t.pontos, 0), 'vitorias', coalesce(t.vitorias, 0), 'lutas', coalesce(t.lutas, 0),
      'restam', lim - case when t.dia = interno.hoje() then t.no_dia else 0 end, 'lugar', interno.lugar(s, e),
      'gente', (select count(*) from interno.torneios where semana = s and pontos > 0), 'dias', s + 7 - interno.hoje()),
    'trofeus', coalesce((select jsonb_agg(jsonb_build_object('semana', f.semana, 'ranque', f.ranque, 'lugar', f.lugar) order by f.semana desc) from interno.trofeus f where f.conta = e), '[]'),
    'correio', coalesce((select jsonb_agg(jsonb_build_object('seq', c.seq, 'tipo', c.tipo, 'conteudo', c.conteudo) order by c.seq) from interno.correio c
      where c.conta = e and c.seq > case when p_perfil = eu.id then coalesce(p_seq, 0) else 0 end), '[]')));
end $$;

create function public.amigo_pedir(p_codigo text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare e uuid := interno.eu(); outro uuid := interno.conta_do(p_codigo); a interno.amizades; lim integer := (interno.regras() ->> 'amigos')::integer;
begin
  if outro is null then return interno.nao('Nenhum jogador tem esse código.'); end if;
  if outro = e then return interno.nao('Esse é o seu próprio código.'); end if;
  select * into a from interno.amizades where (de = e and para = outro) or (de = outro and para = e);
  if a.aceita then return interno.nao('Vocês já são amigos.'); end if;
  if a.de = e then return interno.nao('O pedido já foi enviado. Falta a resposta.'); end if;
  if a.de = outro then return public.amigo_responder(p_codigo, true); end if;
  if (select count(*) from interno.amizades where e in (de, para)) >= lim or (select count(*) from interno.amizades where outro in (de, para)) >= lim then
    return interno.nao('A lista de amigos está cheia.');
  end if;
  insert into interno.amizades (de, para) values (e, outro) on conflict do nothing;
  return interno.sim(jsonb_build_object('msg', 'Pedido enviado! Falta a resposta.'));
end $$;
create function public.amigo_responder(p_codigo text, p_aceita boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare e uuid := interno.eu(); outro uuid := interno.conta_do(p_codigo);
begin
  if p_aceita then update interno.amizades set aceita = true where de = outro and para = e;
  else delete from interno.amizades where de = outro and para = e and not aceita; end if;
  if not found then return interno.nao('Esse pedido não existe mais.'); end if;
  return interno.sim(jsonb_build_object('msg', case when p_aceita then 'Agora vocês são amigos!' else 'Pedido recusado.' end));
end $$;
create function public.amigo_remover(p_codigo text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare e uuid := interno.eu(); outro uuid := interno.conta_do(p_codigo);
begin
  delete from interno.amizades where (de = e and para = outro) or (de = outro and para = e);
  if not found then return interno.nao('Vocês não são mais amigos.'); end if;
  perform interno.desfazer_trocas(e, outro);
  return interno.sim(jsonb_build_object('msg', 'Removido dos amigos.'));
end $$;

-- Sem amigo, a luta é do torneio. Aberta, ela já conta: quem não termina perde.
create function public.luta_abrir(p_versao integer, p_amigo text default null, p_igual boolean default false) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  e uuid := interno.eu(); r jsonb := interno.regras(); eu jsonb := interno.retrato_de(e); ele jsonb; outro uuid; quem text; s date; t interno.torneios; luta interno.lutas;
  nivel integer; base integer; meio integer; bicho text; faixa numeric := (r -> 'torneio' ->> 'faixa')::numeric;
begin
  if p_versao is distinct from (r ->> 'versao')::integer then return interno.nao('As regras da batalha mudaram. Atualize o app para lutar online.'); end if;
  if eu is null then return interno.nao('O seu jogo ainda não chegou à nuvem. Tente de novo.'); end if;
  nivel := (eu ->> 'nivel')::integer;
  if nivel < 2 then return interno.nao('Só a partir de Novato.'); end if;
  if p_amigo is not null then
    outro := interno.conta_do(p_amigo);
    if outro is null or not interno.amigos(e, outro) then return interno.nao('Vocês não são mais amigos.'); end if;
    select apelido into quem from interno.perfis where conta = outro;
    ele := interno.retrato_de(outro);
    if ele is null or (ele ->> 'nivel')::integer < 2 then return interno.nao(quem || ' está com um pet novo demais para lutar.'); end if;
    if p_igual then
      meio := round(((eu ->> 'poder')::integer + (ele ->> 'poder')::integer) / 2.0);
      eu := eu || jsonb_build_object('poder', meio, 'max', interno.vida(meio, eu ->> 'variante'));
      ele := ele || jsonb_build_object('poder', meio, 'max', interno.vida(meio, ele ->> 'variante'));
    end if;
    delete from interno.lutas where conta = e and semana is null and fim is null;
  else
    s := interno.semana();
    insert into interno.torneios (semana, conta) values (s, e) on conflict do nothing;
    select * into t from interno.torneios where semana = s and conta = e for update;
    if t.dia is distinct from interno.hoje() then t.no_dia := 0; end if;
    if t.no_dia >= (r -> 'torneio' ->> 'lutasDia')::integer then return interno.nao('Acabaram as lutas de hoje. Amanhã tem mais.'); end if;
    -- Alguém do mesmo estágio e com poder parecido, fora os dois últimos rivais.
    select x.conta, p.apelido, x.pet into outro, quem, ele from interno.torneios x join interno.perfis p on p.conta = x.conta
      where x.semana = s and x.conta <> e and x.pet is not null and least((x.pet ->> 'nivel')::integer, 5) = least(nivel, 5)
        and (x.pet ->> 'poder')::integer between (eu ->> 'poder')::integer * (1 - faixa) and (eu ->> 'poder')::integer * (1 + faixa)
        and x.conta not in (select l.rival from (select rival from interno.lutas where conta = e and semana = s order by aberta_em desc limit 2) l where l.rival is not null)
      order by random() limit 1;
    if ele is null then -- sem ninguém: um selvagem, mais forte a cada vitória da semana
      select k, (v ->> 3)::integer into bicho, base from jsonb_each(r -> 'criaturas') x (k, v) where (v ->> 0)::integer = nivel order by random() limit 1;
      meio := round(base * (0.9 + least(0.5, t.vitorias * 0.04)) + ((eu ->> 'poder')::integer - (r -> 'criaturas' -> (eu ->> 'id') ->> 3)::integer) * 0.5);
      ele := jsonb_build_object('id', bicho, 'nivel', nivel, 'nome', '', 'variante', 'comum', 'ovo', 'comum', 'geracao', 1, 'cor', null, 'herdados', '[]'::jsonb, 'poder', meio, 'max', interno.vida(meio, 'comum'));
    end if;
    update interno.torneios set dia = interno.hoje(), no_dia = t.no_dia + 1, lutas = lutas + 1, pet = eu where semana = s and conta = e;
  end if;
  insert into interno.lutas (conta, rival, semana, eu, ele, sorteios)
    select e, outro, s, eu, ele, array_agg(floor(random() * 10000) / 10000) from generate_series(1, 2 * (r ->> 'turnos')::integer) returning * into luta;
  return interno.sim(jsonb_build_object('id', luta.id, 'amigo', p_amigo is not null, 'quem', quem, 'eu', eu, 'rival', ele, 'sorteios', to_jsonb(luta.sorteios)));
end $$;

create function public.luta_fechar(p_id uuid, p_jogadas jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare e uuid := interno.eu(); r jsonb := interno.regras(); l interno.lutas; venceu boolean; hoje date := interno.hoje(); antes integer; pontos_ganhos integer := 0; vale boolean := true;
begin
  select * into l from interno.lutas where id = p_id and conta = e for update;
  if not found then return interno.nao('Essa luta não existe mais.'); end if;
  if l.fim is not null then return interno.sim(jsonb_build_object('fim', l.fim, 'repetida', true)); end if;
  l.fim := case when l.aberta_em < now() - make_interval(mins => (r ->> 'prazo')::integer) then 'derrota' else interno.simular(l.eu, l.ele, l.sorteios, p_jogadas) end;
  venceu := l.fim = 'vitoria';
  if l.semana is not null then
    vale := l.semana = interno.semana();
    if vale then
      pontos_ganhos := (r -> 'torneio' ->> case when venceu then 'vitoria' else 'derrota' end)::integer;
      update interno.torneios set pontos = pontos + pontos_ganhos, vitorias = vitorias + venceu::integer where semana = l.semana and conta = e;
      if venceu then update interno.perfis set vitorias = vitorias + 1 where conta = e; end if;
    end if;
  elsif l.rival is not null then
    -- Só a primeira vitória do dia contra cada amigo vale prêmio e ranking; só a primeira luta avisa o amigo.
    perform 1 from interno.perfis where conta = e for update;
    select count(*) filter (where fim = 'vitoria') into antes from interno.lutas where conta = e and rival = l.rival and semana is null and (fechada_em at time zone 'America/Sao_Paulo')::date = hoje;
    vale := venceu and antes = 0;
    if vale then
      update interno.perfis set vitorias = vitorias + 1 where conta = e;
      perform interno.enviar(e, 'premio', jsonb_build_object('moedas', (r ->> 'premioAmigo')::integer));
    end if;
    if not exists (select 1 from interno.lutas where conta = e and rival = l.rival and semana is null and (fechada_em at time zone 'America/Sao_Paulo')::date = hoje) then
      perform interno.enviar(l.rival, 'desafio', jsonb_build_object('quem', (select apelido from interno.perfis where conta = e), 'venceu', not venceu));
    end if;
  end if;
  update interno.lutas set fim = l.fim, fechada_em = now() where id = p_id;
  return interno.sim(jsonb_build_object('fim', l.fim, 'pontos', pontos_ganhos, 'vale', vale));
end $$;

create function public.ranking(p_qual text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare e uuid := interno.eu(); linhas jsonb;
begin
  with todos as (
    select t.conta, p.apelido, t.pontos valor, t.pet, rank() over (order by t.pontos desc, t.vitorias desc) lugar
      from interno.torneios t join interno.perfis p on p.conta = t.conta where p_qual = 'semana' and t.semana = interno.semana() and t.pontos > 0
    union all
    select p.conta, p.apelido, p.vitorias, null, rank() over (order by p.vitorias desc)
      from interno.perfis p where p_qual = 'vitorias' and p.vitorias > 0
  ), escolhidos as (select *, row_number() over (order by lugar, lower(apelido)) n from todos)
  select jsonb_agg(jsonb_build_object('lugar', lugar, 'apelido', apelido, 'valor', valor, 'eu', conta = e, 'pet', coalesce(pet, interno.retrato_de(conta))) order by n)
    into linhas from escolhidos where n <= 30 or conta = e;
  return interno.sim(jsonb_build_object('linhas', coalesce(linhas, '[]')));
end $$;

-- O id vem do aparelho: repetir o envio depois de uma queda de internet não cria outra troca.
create function public.troca_oferecer(p_id uuid, p_amigo text, p_da jsonb, p_presente boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare e uuid := interno.eu(); outro uuid := interno.conta_do(p_amigo); lim integer := (interno.regras() ->> 'trocas')::integer;
begin
  perform 1 from interno.perfis where conta = e for update;
  if exists (select 1 from interno.trocas where id = p_id and de = e) then return interno.sim(); end if;
  if outro is null or not interno.amigos(e, outro) then return interno.nao('Vocês não são mais amigos.'); end if;
  if (select count(*) from interno.trocas where de = e and estado in ('aberta', 'respondida')) >= lim then return interno.nao('Só ' || lim || ' ofertas em aberto por vez.'); end if;
  if not interno.pacote_valido(p_da) then return interno.nao('Isso não pode ser trocado.'); end if;
  insert into interno.trocas (id, de, para, presente, da) values (p_id, e, outro, coalesce(p_presente, false), p_da) on conflict do nothing;
  if not found then return interno.nao('Não deu certo. Tente de novo.'); end if;
  return interno.sim();
end $$;
-- Presente: aceitar fecha na hora. Troca: a resposta leva algo de volta e espera o aceite de quem ofereceu.
create function public.troca_responder(p_id uuid, p_volta jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare e uuid := interno.eu(); t interno.trocas;
begin
  select * into t from interno.trocas where id = p_id and para = e for update;
  if not found then return interno.nao('Essa troca não existe mais.'); end if;
  if p_volta is not null and t.volta = p_volta and t.estado <> 'aberta' then return interno.sim(); end if; -- repetição
  if t.presente and t.estado = 'concluida' then return interno.sim(); end if;
  if t.estado <> 'aberta' then return interno.nao('Essa troca já foi fechada.'); end if;
  if t.presente then
    if p_volta is not null then return interno.nao('É um presente: não precisa dar nada.'); end if;
    update interno.trocas set estado = 'concluida', fechada_em = now() where id = p_id;
    perform interno.enviar(e, 'pacote', jsonb_build_object('pacote', t.da, 'motivo', 'presente', 'quem', (select apelido from interno.perfis where conta = t.de)));
    return interno.sim();
  end if;
  if not interno.pacote_valido(p_volta) then return interno.nao('Isso não pode ser trocado.'); end if;
  update interno.trocas set estado = 'respondida', volta = p_volta where id = p_id;
  return interno.sim();
end $$;
create function public.troca_fechar(p_id uuid, p_aceita boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare e uuid := interno.eu(); t interno.trocas;
begin
  select * into t from interno.trocas where id = p_id and e in (de, para) for update;
  if not found then return interno.nao('Essa troca não existe mais.'); end if;
  if t.estado = (case when p_aceita then 'concluida' else 'cancelada' end) then return interno.sim(); end if;
  if t.estado not in ('aberta', 'respondida') then return interno.nao('Essa troca já foi fechada.'); end if;
  if not p_aceita then
    update interno.trocas set estado = 'cancelada', fechada_em = now() where id = p_id;
    perform interno.enviar(t.de, 'pacote', jsonb_build_object('pacote', t.da, 'motivo', 'devolvido'));
    if t.volta is not null then perform interno.enviar(t.para, 'pacote', jsonb_build_object('pacote', t.volta, 'motivo', 'devolvido')); end if;
    return interno.sim();
  end if;
  if t.de <> e or t.estado <> 'respondida' then return interno.nao('Ainda falta a resposta do seu amigo.'); end if;
  update interno.trocas set estado = 'concluida', fechada_em = now() where id = p_id;
  perform interno.enviar(t.de, 'pacote', jsonb_build_object('pacote', t.volta, 'motivo', 'troca', 'quem', (select apelido from interno.perfis where conta = t.para)));
  perform interno.enviar(t.para, 'pacote', jsonb_build_object('pacote', t.da, 'motivo', 'troca', 'quem', (select apelido from interno.perfis where conta = t.de)));
  return interno.sim();
end $$;

do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace
    and p.proname in ('online_perfil', 'online_sair', 'online_estado', 'amigo_pedir', 'amigo_responder', 'amigo_remover', 'luta_abrir', 'luta_fechar', 'ranking', 'troca_oferecer', 'troca_responder', 'troca_fechar') loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
