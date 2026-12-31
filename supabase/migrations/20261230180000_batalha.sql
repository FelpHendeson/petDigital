-- Batalha em tempo real (10.0). A luta acontece no aparelho; o servidor recebe o que acertou quem e quando.
update interno.regras set dados = $regras${"versao":2,"turnos":1,"prazo":30,"premioAmigo":20,"amigos":50,"trocas":3,"torneio":{"lutasDia":3,"vitoria":3,"derrota":1,"faixa":0.35,"podio":[100,60,30],"minPodio":3,"ranques":{"bronze":{"nome":"Bronze","pontos":1,"moedas":20,"cor":"#b87440"},"prata":{"nome":"Prata","pontos":12,"moedas":50,"cor":"#a9b4c6"},"ouro":{"nome":"Ouro","pontos":24,"moedas":100,"cor":"#f2b705"},"platina":{"nome":"Platina","pontos":36,"moedas":160,"cor":"#4fb8a8"},"diamante":{"nome":"Diamante","pontos":48,"moedas":250,"ovo":"raro","cor":"#5a8df0"}}},"batalha":{"dura":90,"passo":70,"esquiva":{"recarga":1.6,"dura":0.2,"livre":0.3,"vel":300},"contra":0.5,"contraDura":2.5,"paralisa":1.1,"entreTiros":1.6,"dano":0.32,"queima":0.03,"cura":0.1,"forcaRival":0.92,"avisoRival":1.7,"ia":[[1.5,0.2,0.2],[1.4,0.27,0.15],[1.35,0.33,0.12],[1.3,0.38,0.1],[1.25,0.42,0.08]],"alerta":1.9,"furia":0.75,"perfil":0.25},"herancaMax":40,"tetos":[0,0,25,60,120,180,220],"criaturas":{"ovo":[0,"neutro","guardiao",0],"fagulim":[1,"fogo","fera",5],"gotim":[1,"agua","guardiao",5],"nevim":[1,"luz","glitch",5],"brotim":[1,"planta","guardiao",5],"zapim":[1,"raio","fera",5],"sombrim":[1,"sombra","glitch",5],"brasalto":[2,"fogo","fera",20],"faisquito":[2,"raio","glitch",20],"musgoto":[2,"planta","guardiao",20],"marulho":[2,"agua","fera",20],"lumico":[2,"luz","guardiao",20],"breuzim":[2,"sombra","glitch",20],"fornalux":[3,"fogo","guardiao",45],"magmoro":[3,"fogo","glitch",46],"raiozil":[3,"raio","fera",47],"florumbra":[3,"planta","guardiao",45],"espinhaco":[3,"planta","fera",46],"marejao":[3,"agua","guardiao",45],"gelurso":[3,"agua","fera",47],"auralume":[3,"luz","guardiao",46],"penumbro":[3,"sombra","fera",46],"lodaco":[3,"sombra","glitch",40],"solarion":[4,"fogo","guardiao",88],"vulcanor":[4,"fogo","glitch",90],"trovanor":[4,"raio","fera",90],"silvarca":[4,"planta","guardiao",86],"rosargo":[4,"planta","glitch",89],"abissaur":[4,"agua","fera",88],"glaciarca":[4,"agua","guardiao",90],"alvorel":[4,"luz","guardiao",88],"noturnix":[4,"sombra","fera",90],"eclipsor":[4,"sombra","glitch",95],"fenixal":[5,"fogo","guardiao",145],"astravolt":[5,"raio","fera",147],"arborion":[5,"planta","guardiao",144],"leviatar":[5,"agua","fera",146],"celestiel":[5,"luz","guardiao",148],"umbralis":[5,"sombra","glitch",150],"geiserion":[6,"agua","guardiao",172],"queimandra":[6,"fogo","fera",174],"tempestral":[6,"raio","fera",175],"florastrio":[6,"planta","glitch",171],"crepuscor":[6,"luz","guardiao",176],"umbravo":[6,"sombra","glitch",178]},"elementos":{"neutro":["",""],"fogo":["planta","queima"],"planta":["raio","drena"],"raio":["agua","paralisa"],"agua":["fogo","escudo"],"luz":["sombra","cura"],"sombra":["luz","fraqueza"]},"tipos":{"guardiao":"glitch","glitch":"fera","fera":"guardiao"},"golpes":{"rapido":[1.4,0.7,0,0],"especial":[2.2,1.1,0,0],"tecnica":[7,0.8,3,2],"final":[13,2.1,4,7],"herdado":[3.5,1,0,0]},"variantes":["comum","aurora","noturna","cristal","dourada"],"ovos":["comum","planta","agua","raio","fogo","luz","sombra","familia","raro"],"itens":["fruta","bola","banquete","amuleto","elixir","prisma"]}$regras$;

-- Igual ao anterior, mais o perfil de treino do pet.
create or replace function interno.retrato(pet jsonb) returns jsonb language plpgsql stable set search_path = '' as $$
declare r jsonb := interno.regras(); c jsonb := r -> 'criaturas' -> (pet ->> 'id'); nivel integer; v text; poder integer; atr integer[]; perfil jsonb;
begin
  if c is null then return null; end if;
  nivel := (c ->> 0)::integer;
  v := case when r -> 'variantes' ? coalesce(pet ->> 'variante', '') then pet ->> 'variante' else 'comum' end;
  poder := case when nivel = 0 then 0 else (c ->> 3)::integer
    + interno.inteiro(pet -> 'poder', 0, (r -> 'tetos' ->> nivel)::integer) + interno.inteiro(pet -> 'heranca', 0, (r ->> 'herancaMax')::integer) end;
  -- O que o treino mudou no jeito de lutar (atributosDeLuta, em js/engine.js). Jogo antigo, sem atributos, fica equilibrado.
  select array_agg(interno.inteiro(pet -> 'atributos' -> k, 0, 999) order by n) into atr from unnest(array['forca', 'defesa', 'agilidade', 'mente']) with ordinality x (k, n);
  select jsonb_object_agg(k, greatest(0.9, least(1.2, round(1 + (r -> 'batalha' ->> 'perfil')::numeric * (valor - (select sum(y) from unnest(atr) y) / 4.0) / greatest(1, (r -> 'tetos' ->> nivel)::integer), 2)))) into perfil
    from unnest(array['ataque', 'defesa', 'agilidade', 'tecnica'], atr) x (k, valor);
  return jsonb_build_object(
    'perfil', perfil,
    'id', pet ->> 'id', 'nivel', nivel, 'nome', left(coalesce(pet ->> 'apelido', ''), 12), 'variante', v, 'poder', poder, 'max', interno.vida(poder, v),
    'ovo', case when r -> 'ovos' ? coalesce(pet ->> 'ovo', '') then pet ->> 'ovo' else 'comum' end,
    'geracao', interno.inteiro(pet -> 'geracao', 1, 9999),
    'cor', case when jsonb_typeof(pet -> 'cor') = 'array' and jsonb_array_length(pet -> 'cor') = 12 and length((pet -> 'cor')::text) < 300 then pet -> 'cor' end,
    'herdados', case when jsonb_typeof(pet -> 'herdados') = 'array' then coalesce((
      select jsonb_agg(h order by n) from (select h, min(n) n from jsonb_array_elements_text(pet -> 'herdados') with ordinality x (h, n)
        where r -> 'criaturas' ? h and h <> 'ovo' group by h order by min(n) limit 2) y), '[]') else '[]'::jsonb end);
end $$;

-- A luta em tempo real acontece no aparelho e não dá para refazer cada passo aqui. O servidor refaz as contas de dano com
-- os próprios números e recusa golpe que a criatura não tem, que saiu antes da recarga ou luta mais longa que o relógio.
-- Ele não tem como saber se um golpe do rival deixou de ser contado.
drop function interno.simular(jsonb, jsonb, float8[], jsonb);
drop function interno.atacar(jsonb, interno.lado, interno.lado, text, float8, float8);
drop function interno.golpes(jsonb, interno.lado);

create or replace function interno.queimar(q interno.lado) returns interno.lado language plpgsql stable set search_path = '' as $$
begin
  if q.queima > 0 and q.hp > 0 then
    q.queima := q.queima - 1;
    q.hp := q.hp - least(q.hp, greatest(1, floor(q.max * (interno.regras() -> 'batalha' ->> 'queima')::float8 + 0.5::float8)::integer));
  end if;
  return q;
end $$;
-- O mesmo que "atacar", em js/engine.js.
create function interno.atacar(r jsonb, inout de interno.lado, inout para interno.lado, golpe text, forca float8) language plpgsql immutable set search_path = '' as $$
declare
  herdado text := case when golpe like 'herdado-%' then substr(golpe, 9) end;
  efeito text := case when golpe = 'tecnica' then r -> 'elementos' -> (r -> 'criaturas' -> (de).id ->> 1) ->> 1 else '' end;
  dano float8; tirou integer;
begin
  dano := (8::float8 + de.poder * 0.35::float8) * (r -> 'golpes' -> case when herdado is null then golpe else 'herdado' end ->> 1)::float8 * forca
    * interno.vantagem(r, coalesce(herdado, de.id), para.id, golpe <> 'rapido');
  if de.fraco > 0 then dano := dano * 0.6::float8; de.fraco := de.fraco - 1; end if;
  if para.escudo then dano := dano * 0.5::float8; para.escudo := false; end if;
  tirou := greatest(1, floor(dano + 0.5::float8)::integer);
  para.hp := greatest(0, para.hp - tirou);
  if efeito = 'queima' then para.queima := 3;
  elsif efeito = 'drena' then de.hp := least(de.max, de.hp + floor(tirou / 2::float8 + 0.5::float8)::integer);
  elsif efeito = 'escudo' then de.escudo := true;
  elsif efeito = 'cura' then de.hp := least(de.max, de.hp + floor(de.max * (r -> 'batalha' ->> 'cura')::float8 + 0.5::float8)::integer);
  elsif efeito = 'fraqueza' then para.fraco := 2;
  end if;
end $$;
-- O mesmo que "forcaDoGolpe": o treino de quem bate, a Defesa de quem apanha e o contra-ataque.
create function interno.forca(bt jsonb, de jsonb, para jsonb, golpe text, do_rival boolean, contra boolean) returns float8 language sql immutable set search_path = '' as $$
  select (bt ->> 'dano')::float8 * case when contra then 1::float8 + (bt ->> 'contra')::float8 else 1::float8 end * case when do_rival then (bt ->> 'forcaRival')::float8 else 1::float8 end
    * (coalesce((de -> 'perfil' ->> case when golpe in ('tecnica', 'final') then 'tecnica' else 'ataque' end)::float8, 1) / coalesce((para -> 'perfil' ->> 'defesa')::float8, 1))
$$;
-- p_luta é { t, golpes: [[passo, 0 (eu) ou 1 (rival), golpe, contra 0 ou 1]] }. Cada passo é 1/60 s. "queima" é o fogo tirando vida desse lado.
create function interno.conferir(p_eu jsonb, p_ele jsonb, p_luta jsonb, segundos float8) returns text language plpgsql stable set search_path = '' as $$
declare
  r jsonb := interno.regras(); bt jsonb := r -> 'batalha'; eu interno.lado := interno.lado(p_eu); ele interno.lado := interno.lado(p_ele);
  j jsonb; g jsonb; golpe text; do_rival boolean; contra boolean; antes integer := 0; t integer; fim integer; vezes jsonb := '{}'; chave text; n integer; contras integer[] := '{0,0}'; quem jsonb; x record;
begin
  if jsonb_typeof(p_luta) is distinct from 'object' or jsonb_typeof(p_luta -> 't') is distinct from 'number' or jsonb_typeof(p_luta -> 'golpes') is distinct from 'array' then return 'derrota'; end if;
  if (p_luta ->> 't') !~ '^[0-9]{1,5}$' or jsonb_array_length(p_luta -> 'golpes') > 1000 then return 'derrota'; end if;
  fim := (p_luta ->> 't')::integer;
  if fim > (bt ->> 'dura')::integer * 60 or fim > (segundos + 3) * 60 then return 'derrota'; end if;
  for j in select value from jsonb_array_elements(p_luta -> 'golpes') loop
    if jsonb_typeof(j) <> 'array' or coalesce(j ->> 0, '') !~ '^[0-9]{1,5}$' or coalesce(j ->> 1, '') not in ('0', '1') or coalesce(j ->> 3, '') not in ('0', '1') then return 'derrota'; end if;
    t := (j ->> 0)::integer; do_rival := j ->> 1 = '1'; golpe := j ->> 2; contra := j ->> 3 = '1';
    if t < antes or t > fim or golpe is null or eu.hp = 0 or ele.hp = 0 then return 'derrota'; end if;
    antes := t;
    if golpe = 'queima' then
      if do_rival then
        if ele.queima = 0 then return 'derrota'; end if;
        ele := interno.queimar(ele);
      else eu := interno.queimar(eu); end if;
      continue;
    end if;
    quem := case when do_rival then p_ele else p_eu end;
    g := r -> 'golpes' -> case when golpe like 'herdado-%' then 'herdado' else golpe end;
    if g is null or golpe = 'herdado' or (g ->> 2)::integer > (r -> 'criaturas' -> (quem ->> 'id') ->> 0)::integer
      or (golpe like 'herdado-%' and (substr(golpe, 9) = quem ->> 'id' or not coalesce(quem -> 'herdados', '[]') ? substr(golpe, 9))) then return 'derrota'; end if;
    -- O enésimo acerto de um golpe não pode vir antes de n recargas; o mesmo vale para o contra-ataque e a esquiva.
    chave := case when do_rival then '1' else '0' end || golpe;
    n := coalesce((vezes ->> chave)::integer, 0);
    if t < floor(((g ->> 3)::float8 + n * (g ->> 0)::float8) * 60) then return 'derrota'; end if;
    vezes := vezes || jsonb_build_object(chave, n + 1);
    if contra then
      if t < contras[1 + do_rival::integer] * floor((bt -> 'esquiva' ->> 'recarga')::float8 / 1.2 * 60) then return 'derrota'; end if;
      contras[1 + do_rival::integer] := contras[1 + do_rival::integer] + 1;
    end if;
    if do_rival then x := interno.atacar(r, ele, eu, golpe, interno.forca(bt, p_ele, p_eu, golpe, true, contra)); ele := x.de; eu := x.para;
    else x := interno.atacar(r, eu, ele, golpe, interno.forca(bt, p_eu, p_ele, golpe, false, contra)); eu := x.de; ele := x.para; end if;
  end loop;
  if ele.hp = 0 then return 'vitoria'; end if;
  if eu.hp = 0 then return 'derrota'; end if;
  -- Acabou o tempo: vale a maior parte da vida. Antes disso, quem parou desistiu.
  return case when fim = (bt ->> 'dura')::integer * 60 and eu.hp::float8 / eu.max > ele.hp::float8 / ele.max then 'vitoria' else 'derrota' end;
end $$;

-- Igual ao anterior, só que confere a luta em tempo real.
create or replace function public.luta_fechar(p_id uuid, p_jogadas jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare e uuid := interno.eu(); r jsonb := interno.regras(); l interno.lutas; venceu boolean; hoje date := interno.hoje(); antes integer; pontos_ganhos integer := 0; vale boolean := true;
begin
  select * into l from interno.lutas where id = p_id and conta = e for update;
  if not found then return interno.nao('Essa luta não existe mais.'); end if;
  if l.fim is not null then return interno.sim(jsonb_build_object('fim', l.fim, 'repetida', true)); end if;
  l.fim := case when l.aberta_em < now() - make_interval(mins => (r ->> 'prazo')::integer) then 'derrota' else interno.conferir(l.eu, l.ele, p_jogadas, extract(epoch from now() - l.aberta_em)::float8) end;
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
revoke execute on all functions in schema interno from public, anon, authenticated;
