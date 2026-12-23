# NEXUS | Personal Hub

Aplicação web pessoal que reúne biblioteca, garagem, finanças, estudos e produtividade em um só lugar. Os dados ficam em um banco SQLite no seu próprio computador e podem ser acessados por outros aparelhos da rede local.

## Funcionalidades

| Área | Módulos |
|---|---|
| Principal | Dashboard, Calendário, Tarefas, Metas |
| Biblioteca | Livros, Mangás, Animes |
| Pessoal | Minha Garagem, Finanças Pessoais |
| Conhecimento | Cursos, Knowledge Base, Quick Notes |
| Análise | Estatísticas |
| Sistema | Configurações, temas e backup |

Também permite exportar backup em JSON, registros em CSV e notas em Markdown.

## Telas

*Capturas com dados de exemplo.*

### Dashboard

![Dashboard](docs/telas/dashboard.png)

### Livros

![Livros](docs/telas/livros.png)

### Mangás

![Mangás](docs/telas/mangas.png)

### Minha Garagem

![Minha Garagem](docs/telas/garagem.png)

### Finanças Pessoais

![Finanças Pessoais](docs/telas/financas.png)

### Tarefas

![Tarefas](docs/telas/tarefas.png)

### Cursos

![Cursos](docs/telas/cursos.png)

### Estatísticas

![Estatísticas](docs/telas/estatisticas.png)

### Celular

<img src="docs/telas/celular.png" alt="Dashboard no celular" width="320">

## Tecnologias

- React 18, TypeScript e Vite
- Tailwind CSS, Lucide, Recharts e Motion
- Servidor HTTP em Node.js
- SQLite via [sql.js](https://github.com/sql-js/sql.js)

## Como executar

Requer [Node.js](https://nodejs.org) 18 ou superior.

```bash
git clone https://github.com/juaogmarinho/Nexus-Claude.git
cd Nexus-Claude
npm install
npm run dev
```

Abra `http://localhost:5173`.

| Comando | O que faz |
|---|---|
| `npm run dev` | Inicia o banco e o app em modo de desenvolvimento |
| `npm run build` | Verifica os tipos e compila o projeto |
| `npm start` | Serve a versão compilada na porta 4173 |
| `npm test` | Testa a gravação e a migração no SQLite |

## Uso na rede local

```bash
npm run build
npm start
```

Nos outros aparelhos, acesse `http://IP-DO-COMPUTADOR:4173`.

No Windows, o arquivo `iniciar.bat` instala, compila e inicia o app. Para abrir junto com o sistema, coloque um atalho dele na pasta `shell:startup`.

> [!WARNING]
> O app **não tem autenticação**. Qualquer pessoa na mesma rede pode ver, alterar e apagar os dados. Use apenas em uma rede confiável e nunca exponha a porta na internet.

## Dados e backup

O banco é criado em `data/nexus.sqlite`. A pasta `data/` está no `.gitignore` e **não deve ser enviada ao GitHub**.

Cada coleção é gravada por inteiro. Se dois aparelhos editarem ao mesmo tempo, vale a última gravação.

## Estrutura

```
src/        interface e módulos
server/     API e arquivos estáticos
database/   esquema SQL
scripts/    inicialização em desenvolvimento
tests/      teste do banco
```

## Próximos passos

- Autenticação por usuário
- Controle de edições simultâneas
