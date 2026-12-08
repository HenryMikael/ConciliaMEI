# ConciliaMEI

Sistema web de organização financeira e conciliação de movimentações destinado a pessoas físicas, microempreendedores individuais (MEIs) e trabalhadores autônomos.

## Sobre o projeto

O **ConciliaMEI** é uma aplicação web desenvolvida com o objetivo de simplificar a organização e o acompanhamento financeiro. A plataforma permite registrar receitas e despesas, administrar contas financeiras, importar extratos bancários e relacionar movimentações cadastradas manualmente com registros identificados nos extratos.

O sistema busca reduzir o trabalho de conferência manual, facilitar a identificação de possíveis duplicidades e oferecer uma visão mais clara da situação financeira do usuário.

O projeto não tem como objetivo funcionar como ERP, sistema contábil, emissor de notas fiscais ou instituição financeira.

## Objetivos

- Facilitar o controle de receitas e despesas.
- Centralizar movimentações financeiras em um único ambiente.
- Permitir a importação de extratos bancários.
- Auxiliar na conciliação entre lançamentos manuais e movimentações bancárias.
- Identificar possíveis movimentações duplicadas.
- Oferecer indicadores financeiros para acompanhamento.
- Proporcionar maior organização e segurança no gerenciamento dos dados.

## Funcionalidades

### Autenticação e segurança
- Cadastro e login de usuários.
- Gerenciamento de sessão e renovação de autenticação.
- Recuperação de senha por e-mail.
- Redefinição de senha por token temporário e de uso único.
- Alteração de senha mediante validação da senha atual.
- Exclusão da conta mediante confirmação da senha.

### Contas financeiras
- Cadastro e consulta de contas.
- Associação das contas às movimentações do usuário.
- Organização dos lançamentos por conta financeira.

### Movimentações
- Cadastro manual de receitas e despesas.
- Consulta e filtragem de movimentações.
- Organização por tipo, período e conta.
- Associação de categorias às transações.

### Categorias
- Listagem de categorias.
- Criação, edição e exclusão de categorias.
- Classificação de movimentações financeiras.

### Importação de extratos
- Importação de arquivos OFX.
- Importação de arquivos CSV.
- Validação dos arquivos enviados.
- Identificação de registros já importados.
- Prevenção de duplicação por identificadores e critérios de comparação.
- Processamento dos arquivos em memória, com limite de 5 MB por arquivo.

### Identificação de possíveis duplicidades
- Comparação entre movimentações importadas em formatos diferentes.
- Análise de conta, tipo, valor, data e descrição ou favorecido.
- Exibição de alertas para movimentações com características semelhantes.
- Possibilidade de revisão pelo usuário, sem descartar automaticamente os registros.

### Conciliação financeira
- Sugestões de correspondência entre lançamentos manuais e bancários.
- Confirmação manual de conciliações.
- Rejeição de sugestões.
- Consulta de movimentações conciliadas e não conciliadas.
- Vinculação de lançamentos existentes.
- Criação de lançamentos durante o processo de conciliação.
- Desfazimento de conciliações.

### Cobranças
- Cadastro e consulta de cobranças.
- Edição e cancelamento de cobranças.
- Confirmação de recebimentos.
- Vinculação de movimentações financeiras às cobranças.

### Dashboard
- Visualização de receitas e despesas.
- Acompanhamento do saldo.
- Consulta da quantidade de movimentações.
- Filtro por período.
- Visualização de entradas e saídas.

## Tecnologias utilizadas

### Frontend
- React 19
- Vite
- JavaScript
- Tailwind CSS
- Radix UI
- Lucide React
- React Router
- date-fns

### Backend
- Node.js
- Express 5
- JavaScript com ES Modules
- PostgreSQL
- pg
- JWT
- bcrypt
- Zod
- Multer
- Helmet
- express-rate-limit
- Resend

### Infraestrutura e ferramentas
- Supabase — banco de dados PostgreSQL.
- Render — hospedagem do backend.
- Netlify — hospedagem do frontend.
- Git e GitHub — versionamento e colaboração.
- GitHub Actions — integração contínua.

## Arquitetura do projeto

O projeto está dividido em duas aplicações independentes:

```text
ConciliaMEI/
├── app-back-node/
│   ├── migrations/
│   ├── src/
│   │   ├── ai/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── validators/
│   │   └── app.js
│   ├── tests/
│   ├── server.js
│   └── package.json
│
├── app-front/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   ├── lib/
│   │   ├── pages/
│   │   └── routes/
│   └── package.json
│
└── README.md
```

### Organização do backend

- `config/`: configurações e conexão com o banco de dados.
- `controllers/`: recebem as requisições e organizam as respostas.
- `middlewares/`: autenticação, validação, upload e tratamento de erros.
- `routes/`: definição dos endpoints da API.
- `services/`: regras de negócio e operações com o banco.
- `validators/`: validação dos dados recebidos.
- `migrations/`: scripts SQL para criação e atualização da estrutura do banco.
- `tests/`: testes automatizados do backend.

### Organização do frontend

- `api/`: comunicação com o backend.
- `components/`: componentes reutilizáveis da interface.
- `context/`: gerenciamento de contextos da aplicação.
- `pages/`: páginas e funcionalidades do sistema.

## Pré-requisitos

Para executar o projeto localmente, é necessário ter:

- Node.js 22 ou superior.
- npm.
- Git.
- Acesso a um banco de dados PostgreSQL.
- Um navegador atualizado.

## Instalação e execução

### 1. Clonar o repositório

```bash
git clone https://github.com/HenryMikael/ConciliaMEI.git
cd ConciliaMEI
```

### 2. Configurar o backend

```bash
cd app-back-node
npm install
```

Crie um arquivo `.env` na pasta `app-back-node`, utilizando o `.env.example` como referência.

Configure as variáveis necessárias:

```env
PORT=3001
NODE_ENV=development

FRONTEND_URL=http://localhost:5173

DATABASE_URL=sua_url_de_conexao_postgresql

JWT_SECRET=sua_chave_secreta
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_DAYS=7
BCRYPT_ROUNDS=12

RESEND_API_KEY=sua_chave_resend
EMAIL_FROM=seu_remetente
```

A configuração de e-mail é necessária para o envio de mensagens de recuperação de senha.

A variável `DATABASE_URL` deve conter a string de conexão do PostgreSQL.

Execute as migrations SQL disponíveis em `app-back-node/migrations/` no banco de dados, respeitando as dependências entre as tabelas.

Inicie o backend:

```bash
npm run dev
```

A API estará disponível, por padrão, em:

```text
http://localhost:3001
```

### 3. Configurar o frontend

Em outro terminal:

```bash
cd app-front
npm install
```

Crie um arquivo `.env` na pasta `app-front`:

```env
VITE_API_URL=http://localhost:3001
```

Inicie o frontend:

```bash
npm run dev
```

O Vite disponibilizará o endereço local indicado no terminal, normalmente:

```text
http://localhost:5173
```

## Testes e validação

### Backend

Para executar os testes automatizados:

```bash
cd app-back-node
npm test
```

### Frontend

Para verificar a compilação de produção:

```bash
cd app-front
npm run build
```

O projeto também possui uma rotina de integração contínua com GitHub Actions, responsável por executar os testes do backend e verificar a compilação do frontend em eventos de push e pull request direcionados à branch principal.

## Segurança e privacidade

O ConciliaMEI utiliza autenticação para restringir o acesso às informações financeiras de cada usuário.

Entre as medidas adotadas estão:

- Senhas armazenadas com hash utilizando bcrypt.
- Tokens de autenticação.
- Tokens de recuperação de senha armazenados somente em formato hash.
- Expiração e utilização única dos tokens de recuperação.
- Validação dos dados recebidos pela API.
- Proteção de rotas autenticadas.
- Limitação de requisições em operações de autenticação.
- Separação dos dados financeiros por usuário.

O sistema não solicita nem armazena senhas de acesso a contas bancárias. A importação de movimentações ocorre por meio de arquivos fornecidos pelo próprio usuário.

## Hospedagem

O projeto está publicado utilizando os seguintes serviços:

- **Frontend:** https://conciliamei.netlify.app
- **Backend:** https://conciliamei-w4ni.onrender.com
- **Banco de dados:** Supabase PostgreSQL.

A disponibilidade dos serviços depende das condições e dos limites dos respectivos provedores.

### Observação sobre o envio de e-mails

O envio de mensagens de recuperação de senha utiliza a API do Resend.

Em ambiente de teste, quando não há domínio verificado, o Resend restringe os destinatários permitidos. Para envio a outros destinatários, é necessário configurar e verificar um domínio de envio.

## Limitações e escopo

- A importação bancária é realizada por arquivos OFX e CSV enviados pelo usuário.
- Não existe conexão bancária automática via Open Finance.
- O sistema não realiza pagamentos ou movimentações diretamente nas contas bancárias.
- A identificação de possíveis duplicidades funciona como alerta para revisão, não como exclusão automática.
- O sistema não realiza emissão de notas fiscais ou serviços contábeis.
- O envio de e-mails depende da configuração e das restrições do serviço Resend.

## Autor

Projeto acadêmico desenvolvido como Trabalho de Conclusão de Curso (TCC).

**Repositório:** [HenryMikael/ConciliaMEI](https://github.com/HenryMikael/ConciliaMEI)
