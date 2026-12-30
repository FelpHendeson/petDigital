-- Batalha da 8.0: o rival anuncia o golpe, há guarda e defesa no tempo certo, e variar golpes dá mais força.
update interno.regras set dados = $regras${"versao":2,"turnos":60,"prazo":30,"premioAmigo":20,"amigos":50,"trocas":3,"torneio":{"lutasDia":3,"vitoria":3,"derrota":1,"faixa":0.35,"podio":[100,60,30],"minPodio":3,"ranques":{"bronze":{"nome":"Bronze","pontos":1,"moedas":20,"cor":"#b87440"},"prata":{"nome":"Prata","pontos":12,"moedas":50,"cor":"#a9b4c6"},"ouro":{"nome":"Ouro","pontos":24,"moedas":100,"cor":"#f2b705"},"platina":{"nome":"Platina","pontos":36,"moedas":160,"cor":"#4fb8a8"},"diamante":{"nome":"Diamante","pontos":48,"moedas":250,"ovo":"raro","cor":"#5a8df0"}}},"carga":3,"batalha":{"guarda":0.35,"contra":0.5,"guardaRival":0.2,"forcaRival":1.5,"defesa":0.7,"perfeita":0.92,"ritmo":0.15,"ritmoMax":3,"perfil":0.25},"herancaMax":40,"tetos":[0,0,25,60,120,180,220],"criaturas":{"ovo":[0,"neutro","guardiao",0],"fagulim":[1,"fogo","fera",5],"gotim":[1,"agua","guardiao",5],"nevim":[1,"luz","glitch",5],"brotim":[1,"planta","guardiao",5],"zapim":[1,"raio","fera",5],"sombrim":[1,"sombra","glitch",5],"brasalto":[2,"fogo","fera",20],"faisquito":[2,"raio","glitch",20],"musgoto":[2,"planta","guardiao",20],"marulho":[2,"agua","fera",20],"lumico":[2,"luz","guardiao",20],"breuzim":[2,"sombra","glitch",20],"fornalux":[3,"fogo","guardiao",45],"magmoro":[3,"fogo","glitch",46],"raiozil":[3,"raio","fera",47],"florumbra":[3,"planta","guardiao",45],"espinhaco":[3,"planta","fera",46],"marejao":[3,"agua","guardiao",45],"gelurso":[3,"agua","fera",47],"auralume":[3,"luz","guardiao",46],"penumbro":[3,"sombra","fera",46],"lodaco":[3,"sombra","glitch",40],"solarion":[4,"fogo","guardiao",88],"vulcanor":[4,"fogo","glitch",90],"trovanor":[4,"raio","fera",90],"silvarca":[4,"planta","guardiao",86],"rosargo":[4,"planta","glitch",89],"abissaur":[4,"agua","fera",88],"glaciarca":[4,"agua","guardiao",90],"alvorel":[4,"luz","guardiao",88],"noturnix":[4,"sombra","fera",90],"eclipsor":[4,"sombra","glitch",95],"fenixal":[5,"fogo","guardiao",145],"astravolt":[5,"raio","fera",147],"arborion":[5,"planta","guardiao",144],"leviatar":[5,"agua","fera",146],"celestiel":[5,"luz","guardiao",148],"umbralis":[5,"sombra","glitch",150],"geiserion":[6,"agua","guardiao",172],"queimandra":[6,"fogo","fera",174],"tempestral":[6,"raio","fera",175],"florastrio":[6,"planta","glitch",171],"crepuscor":[6,"luz","guardiao",176],"umbravo":[6,"sombra","glitch",178]},"elementos":{"neutro":["",""],"fogo":["planta","queima"],"planta":["raio","drena"],"raio":["agua","paralisa"],"agua":["fogo","escudo"],"luz":["sombra","cura"],"sombra":["luz","fraqueza"]},"tipos":{"guardiao":"glitch","glitch":"fera","fera":"guardiao"},"golpes":{"rapido":[0,0.7,0],"especial":[1,1.1,0],"tecnica":[2,0.8,3],"final":[3,2.1,4],"herdado":[1,1,0]},"variantes":["comum","aurora","noturna","cristal","dourada"],"ovos":["comum","planta","agua","raio","fogo","luz","sombra","familia","raro"],"itens":["fruta","bola","banquete","amuleto","elixir","prisma"]}$regras$;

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

-- Quanto o treino de quem bate e a Defesa de quem apanha mudam o dano. Pets guardados pela versão anterior não têm perfil.
create function interno.peso(de jsonb, para jsonb, golpe text) returns float8 language sql immutable set search_path = '' as $$
  select coalesce((de -> 'perfil' ->> case when golpe in ('tecnica', 'final') then 'tecnica' else 'ataque' end)::float8, 1) / coalesce((para -> 'perfil' ->> 'defesa')::float8, 1)
$$;
-- O que o rival anuncia para a próxima vez dele. Mesma conta de "preparar", em js/engine.js.
create function interno.preparar(r jsonb, q interno.lado, antes text, sorte float8) returns text language plpgsql immutable set search_path = '' as $$
declare
  opcoes text[] := interno.golpes(r, q);
  guarda float8 := case when q.carga < (r ->> 'carga')::integer and antes is distinct from 'guarda' then (r -> 'batalha' ->> 'guardaRival')::float8 else 0 end;
begin
  if sorte < guarda then return 'guarda'; end if;
  return opcoes[1 + floor((sorte - guarda) / (1 - guarda) * cardinality(opcoes))::integer];
end $$;
-- Cada jogada é [golpe ou "guarda", precisão, defesa].
create or replace function interno.simular(p_eu jsonb, p_ele jsonb, sorteios float8[], jogadas jsonb) returns text language plpgsql stable set search_path = '' as $$
declare
  r jsonb := interno.regras(); bt jsonb := r -> 'batalha'; eu interno.lado := interno.lado(p_eu); ele interno.lado := interno.lado(p_ele);
  meia float8 := (bt ->> 'guarda')::float8; cheia integer := (r ->> 'carga')::integer;
  j jsonb; mira float8; defesa float8; golpe text; ultimo text; ritmo integer := 0; em_guarda boolean; contra boolean := false; preparado text;
  s integer := 1; n integer := cardinality(sorteios); turno integer := 0; x record;
begin
  if jsonb_typeof(jogadas) is distinct from 'array' then return 'derrota'; end if;
  preparado := interno.preparar(r, ele, null, sorteios[1]);
  for j in select value from jsonb_array_elements(jogadas) loop
    turno := turno + 1;
    if jsonb_typeof(j) <> 'array' or jsonb_typeof(j -> 1) is distinct from 'number' or jsonb_typeof(j -> 2) is distinct from 'number' then return 'derrota'; end if;
    golpe := j ->> 0;
    mira := greatest(0::float8, least(1::float8, (j ->> 1)::numeric::float8));
    defesa := greatest(0::float8, least(1::float8, (j ->> 2)::numeric::float8));
    em_guarda := golpe is not distinct from 'guarda';
    if em_guarda then eu.carga := least(cheia, eu.carga + 1);
    else
      if golpe is null or not golpe = any (interno.golpes(r, eu)) then return 'derrota'; end if; -- jogada que as regras não permitem
      ritmo := case when ultimo is null or ultimo = golpe then 0 else least((bt ->> 'ritmoMax')::integer, ritmo + 1) end;
      ultimo := golpe;
      x := interno.atacar(r, eu, ele, golpe, mira, (0.3::float8 + mira * 1.2::float8) * (1::float8 + ritmo * (bt ->> 'ritmo')::float8)
        * case when contra then 1::float8 + (bt ->> 'contra')::float8 else 1::float8 end * case when preparado = 'guarda' and golpe <> 'tecnica' then meia else 1::float8 end * interno.peso(p_eu, p_ele, golpe));
      eu := x.de; ele := x.para; contra := false;
    end if;
    ele := interno.queimar(ele);
    if ele.hp > 0 and ele.preso then ele.preso := false;
    elsif ele.hp > 0 and preparado = 'guarda' then
      ele.carga := least(cheia, ele.carga + 1);
      preparado := interno.preparar(r, ele, preparado, sorteios[1 + s % n]);
      s := s + 1;
    elsif ele.hp > 0 then
      x := interno.atacar(r, ele, eu, preparado, 0, (0.5::float8 + sorteios[1 + s % n] * 0.7::float8) * (bt ->> 'forcaRival')::float8
        * (1::float8 - (bt ->> 'defesa')::float8 * defesa) * case when em_guarda then meia else 1::float8 end * interno.peso(p_ele, p_eu, preparado));
      ele := x.de; eu := x.para; contra := contra or em_guarda;
      if defesa >= (bt ->> 'perfeita')::float8 then eu.carga := least(cheia, eu.carga + 1); end if;
      preparado := interno.preparar(r, ele, preparado, sorteios[1 + (s + 1) % n]);
      s := s + 2;
    end if;
    if ele.hp > 0 then eu := interno.queimar(eu); end if;
    if ele.hp = 0 then return 'vitoria'; end if;
    if eu.hp = 0 or turno >= (r ->> 'turnos')::integer then return 'derrota'; end if;
  end loop;
  return 'derrota'; -- parou no meio: desistiu
end $$;
revoke execute on all functions in schema interno from public, anon, authenticated;
