// Cria a migração que leva ao servidor os números atuais das batalhas online. Rode depois de mudar js/creatures.js
// ou js/online.js, com PD.ONLINE.versao aumentada, e aplique o arquivo no Supabase.
const fs = require('node:fs');
const path = require('node:path');
for (const f of ['creatures', 'engine', 'arena', 'equipe', 'online']) require(`../js/${f}.js`);
const pasta = path.join(__dirname, '../supabase/migrations');
const quando = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
const arquivo = path.join(pasta, `${quando}_regras.sql`);
fs.writeFileSync(arquivo, `update interno.regras set dados = $regras$${JSON.stringify(PD.regrasOnline())}$regras$;\n`);
console.log(path.relative(process.cwd(), arquivo));
