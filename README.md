# Instafood

Projeto **demo de uma plataforma de cardápios/delivery**, criado para uma
**mentoria de DynamoDB**. O objetivo pedagógico não é o app em si, mas servir de
ponto de partida para um exercício: **portar uma API relacional (PostgreSQL)
para o DynamoDB de forma limpa**, trocando apenas a camada de dados.

Por isso a arquitetura foi deliberadamente estruturada em torno de um
**boundary de repositórios (ports & adapters)** e de uma **paginação por
cursor** — ambos pensados para mapear diretamente nos conceitos do DynamoDB.

---

## Sumário

1. [Visão geral](#1-visão-geral)
2. [Stack tecnológica](#2-stack-tecnológica)
3. [Estrutura do projeto](#3-estrutura-do-projeto)
4. [Arquitetura](#4-arquitetura)
5. [Modelo de dados](#5-modelo-de-dados)
6. [API REST](#6-api-rest)
7. [Paginação por cursor](#7-paginação-por-cursor)
8. [Tratamento de erros](#8-tratamento-de-erros)
9. [Como executar](#9-como-executar)
10. [Scripts disponíveis](#10-scripts-disponíveis)
11. [Dados de exemplo](#11-dados-de-exemplo)
12. [Portando para o DynamoDB](#12-portando-para-o-dynamodb)
13. [Limitações conhecidas](#13-limitações-conhecidas)

---

## 1. Visão geral

O domínio tem três entidades, em hierarquia:

```
Loja (store)  ──*  Grupo (group)  ──*  Produto (product)
```

- Uma **loja** (ex.: "Bella Napoli") tem vários **grupos** (ex.: "Pizzas",
  "Bebidas").
- Cada **grupo** tem vários **produtos** (ex.: "Margherita", "Diavola").

O app permite navegar pelas lojas, ver o cardápio agrupado e fazer CRUD de
grupos e produtos.

---

## 2. Stack tecnológica

| Camada    | Tecnologia |
|-----------|------------|
| Backend   | Node.js (≥ 22), TypeScript (ESM), Express |
| Banco     | PostgreSQL via driver `pg` (SQL puro, **sem ORM**) |
| Migrações | `node-pg-migrate` |
| Frontend  | React 19, Vite, React Router, TanStack Query (React Query), Axios |

`backend/` e `app/` são **dois pacotes npm independentes** (não há workspace na
raiz) — cada um é instalado e executado separadamente.

---

## 3. Estrutura do projeto

```
instafood/
├── README.md
├── backend/                      # API REST
│   ├── .env                      # credenciais de DEV (PG* + PORT)
│   ├── package.json
│   ├── sample/                   # dump JSON dos dados de exemplo (fixtures)
│   │   ├── stores.json           #   10 lojas
│   │   ├── groups.json           #   46 grupos
│   │   └── products.json         #   181 produtos
│   └── src/
│       ├── server.ts             # bootstrap (carrega .env, sobe o app)
│       ├── app.ts                # monta o Express e as rotas
│       ├── constants.ts          # DEFAULT_PAGE_SIZE / MAX_PAGE_SIZE
│       ├── types.ts              # modelos de domínio + tipos de paginação
│       ├── errors.ts             # AppError, NotFoundError, ValidationError
│       ├── middleware/
│       │   └── errorHandler.ts   # mapeia erros → status HTTP
│       ├── routes/               # camada HTTP (stores, groups, products)
│       ├── services/             # regras de negócio / validação
│       ├── repositories/         # ACESSO A DADOS (o boundary chave)
│       │   ├── types.ts          #   PORTS: StoreRepository, GroupRepository, ProductRepository
│       │   ├── index.ts          #   COMPOSITION ROOT: liga porta → adapter
│       │   ├── storeRepository.ts#   adapter pg (pgStoreRepository)
│       │   ├── groupRepository.ts#   adapter pg (pgGroupRepository)
│       │   └── productRepository.ts# adapter pg (pgProductRepository)
│       └── db/
│           ├── pool.ts           # pool de conexões pg (singleton)
│           ├── migrate.ts        # runner de migrações
│           └── migrations/
│               └── 1_initial.ts  # schema inicial (stores, groups, products)
└── app/                          # frontend React + Vite
    ├── vite.config.ts            # proxy /api → http://localhost:3000
    └── src/
        ├── main.tsx, App.tsx
        ├── constants.ts          # PRODUCTS_PAGE_SIZE (tamanho do "load more")
        ├── types.ts              # Store, Group, Product, Page<T>
        ├── api/                  # client axios + chamadas (stores/groups/products)
        ├── components/           # GroupSection, ProductCard, formulários, etc.
        └── pages/                # StoresPage, StorePage
```

---

## 4. Arquitetura

O backend segue uma arquitetura em camadas com **inversão de dependência na
camada de dados** (ports & adapters / hexagonal):

```
  HTTP  ─►  routes/  ─►  services/  ─►  *Repository (PORT / interface)
                                              ▲
                              ┌───────────────┴───────────────┐
                       pgProductRepository          (futuro) dynamoProductRepository
                          (adapter)                        (adapter)
                                              ▲
                                      repositories/index.ts
                                      (COMPOSITION ROOT — escolhe o adapter)
```

- **`routes/`** — só traduz HTTP ↔ chamadas de serviço. Sem regra de negócio.
- **`services/`** — regras de negócio, validação e erros de domínio
  (`NotFoundError`, `ValidationError`). **Não conhece SQL nem o banco.** Depende
  apenas das **interfaces** de repositório.
- **`repositories/types.ts`** — as **portas**: `StoreRepository`,
  `GroupRepository`, `ProductRepository`. Descrevem o contrato de acesso a dados.
- **`repositories/*Repository.ts`** — os **adapters**: implementações concretas
  em PostgreSQL. Cada arquivo exporta um único objeto tipado
  (`pgStoreRepository: StoreRepository`, …). O TypeScript **garante em tempo de
  compilação** que o adapter cumpre a porta.
- **`repositories/index.ts`** — o **composition root**: o **único** lugar que
  decide qual adapter está ligado. Os serviços importam as instâncias daqui,
  tipadas pelas interfaces.

> Esse boundary é o coração do exercício de portabilidade: trocar o banco =
> escrever novos adapters que implementam as mesmas portas e mudar uma linha em
> `index.ts`. Nada acima da camada de repositório precisa mudar.

---

## 5. Modelo de dados

Schema relacional (ver `backend/src/db/migrations/1_initial.ts`):

| Tabela     | Colunas principais | Relacionamentos |
|------------|--------------------|-----------------|
| `stores`   | `id` (uuid, PK), `name`, `description`, `address`, `created_at`, `updated_at` | — |
| `groups`   | `id` (uuid, PK), `store_id` (FK→stores), `name`, `description`, timestamps | `store_id` **ON DELETE CASCADE** |
| `products` | `id` (uuid, PK), `store_id` (FK→stores), `group_id` (FK→groups), `title`, `description`, `image_url`, `price` (numeric 10,2), timestamps | `store_id` e `group_id` **ON DELETE CASCADE** |

Detalhes relevantes para o port:

- **PKs são UUID** (`gen_random_uuid()`).
- **Exclusão em cascata** é feita pelo PostgreSQL via FK (`ON DELETE CASCADE`).
  ⚠️ **Não há código de cascata na aplicação** — apagar uma loja apaga grupos e
  produtos por conta do banco.
- **`product_count`** (na entidade `Group`) **não é uma coluna** — é calculado
  por `COUNT(p.id)` com `LEFT JOIN` em toda leitura de grupo
  (`SELECT_WITH_COUNT` em `groupRepository.ts`).
- `price` volta do `pg` como **string** (NUMERIC preserva precisão).
- Timestamps são `timestamptz`.

---

## 6. API REST

Montagem das rotas (`app.ts`): `/stores`, `/stores/:storeId/groups`,
`/stores/:storeId/products`.

| Método | Rota | Descrição |
|--------|------|-----------|
| GET    | `/stores` | Lista todas as lojas |
| POST   | `/stores` | Cria loja |
| GET    | `/stores/:storeId` | Obtém loja |
| PUT    | `/stores/:storeId` | Atualiza loja |
| DELETE | `/stores/:storeId` | Remove loja (cascata) |
| GET    | `/stores/:storeId/groups` | Lista grupos da loja (com `product_count`) |
| POST   | `/stores/:storeId/groups` | Cria grupo |
| GET    | `/stores/:storeId/groups/:groupId` | Obtém grupo |
| PUT    | `/stores/:storeId/groups/:groupId` | Atualiza grupo |
| DELETE | `/stores/:storeId/groups/:groupId` | Remove grupo (cascata) |
| GET    | `/stores/:storeId/groups/:groupId/products?limit&cursor` | Lista produtos do grupo (**paginado**) |
| GET    | `/stores/:storeId/products?limit&cursor` | Lista produtos da loja (**paginado**) |
| POST   | `/stores/:storeId/products` | Cria produto |
| GET    | `/stores/:storeId/products/:productId` | Obtém produto |
| PUT    | `/stores/:storeId/products/:productId` | Atualiza produto |
| DELETE | `/stores/:storeId/products/:productId` | Remove produto |

> Não há mais endpoint de busca (`/search`) — ele foi removido por não ter
> equivalente eficiente/barato no DynamoDB. Listagens usam paginação por cursor.

---

## 7. Paginação por cursor

A paginação foi **propositalmente desenhada no formato do DynamoDB**: sem
`OFFSET`, sem "ir para a página N", sem contagem total.

**Requisição**

```
GET /stores/{storeId}/products?limit=20&cursor=<token-opaco>
```

**Resposta**

```json
{
  "items": [ /* … produtos … */ ],
  "nextCursor": "eyJpZCI6IjU0M2I…"   // ou null quando acabou
}
```

Como funciona hoje (PostgreSQL):

- **Keyset pagination** ordenada por `(created_at, id) DESC` (ver
  `productRepository.ts`). Sem `OFFSET`/`COUNT`, então o custo é estável conforme
  a tabela cresce.
- O **cursor é opaco**: hoje é um `base64url(JSON)` que embrulha o `id` do último
  item (ver `encodeCursor`/`decodeCursor` em `productService.ts`). O cliente o
  trata como caixa-preta — exatamente como a `LastEvaluatedKey` do DynamoDB.
- Detecção de "tem próxima página" sem `COUNT`: o repositório busca **`limit + 1`**
  linhas; se vier a linha extra, há mais (e ela vira o `nextCursor`).
- O `created_at` do cursor é resolvido por **subquery sobre o `id`**, não passado
  pela aplicação — o `pg`/`Date` do JS tem precisão de milissegundos, mas o
  Postgres guarda microssegundos; "ida e volta" do timestamp desalinharia a
  fronteira (todas as linhas do seed têm o mesmo `created_at`, então o desempate
  por `id` é essencial).

No **frontend**, isso vira um botão **"Load more"** (`useInfiniteQuery` em
`GroupSection.tsx`), e o tamanho do lote é a constante `PRODUCTS_PAGE_SIZE`
(`app/src/constants.ts`).

---

## 8. Tratamento de erros

`middleware/errorHandler.ts` centraliza a tradução de erros → HTTP:

| Origem | Status | Corpo |
|--------|--------|-------|
| `NotFoundError` | 404 | `{ "error": "…" }` |
| `ValidationError` | 400 | `{ "error": "…" }` |
| pg `23503` (violação de FK) | 400 | `{ "error": "Referenced resource does not exist" }` |
| pg `22P02` (UUID inválido) | 400 | `{ "error": "Invalid UUID format" }` |
| qualquer outro | 500 | `{ "error": "Internal server error" }` |

> Os ramos de código `pg` (`23503`, `22P02`) são **específicos do PostgreSQL** e
> são um ponto de atenção no port (ver §12.9).

---

## 9. Como executar

### Pré-requisitos
- Node.js ≥ 22
- PostgreSQL em execução

### Credenciais (DEV)
Já estão em `backend/.env`:

```
PGHOST=localhost
PGPORT=5432
PGDATABASE=instafood
PGUSER=user
PGPASSWORD=isadora
PORT=3000
```

### Backend
```bash
cd backend
npm install
npm run migrate      # cria o schema (stores, groups, products)
npm run dev          # sobe a API em http://localhost:3000
```

### Frontend
```bash
cd app
npm install
npm run dev          # sobe o Vite em http://localhost:5173
```

O Vite faz proxy de `/api/*` → `http://localhost:3000` (removendo o prefixo
`/api`), então basta abrir **http://localhost:5173**.

---

## 10. Scripts disponíveis

**Backend** (`backend/package.json`):

| Script | O que faz |
|--------|-----------|
| `npm run dev` | API em modo watch (`tsx`) |
| `npm run build` | Compila TypeScript (`tsc`) para `dist/` |
| `npm start` | Executa o build (`node dist/server.js`) |
| `npm run migrate` | Roda as migrações (`up` por padrão; aceita `down`) |

**Frontend** (`app/package.json`): `npm run dev`, `npm run build`,
`npm run preview`.

---

## 11. Dados de exemplo

`backend/sample/` contém um dump JSON de uma base já populada — **10 lojas,
46 grupos e 181 produtos** de culinárias variadas, com imagens — útil como
referência do formato dos dados e como fonte para popular uma tabela do DynamoDB
durante o port.

Cada arquivo é um array de linhas da tabela; os relacionamentos são preservados
pelos campos `store_id` / `group_id`.

---

## 12. Portando para o DynamoDB

Esta é a parte central do exercício.

### 12.1 Por que a arquitetura ajuda

- Todo acesso a dados em runtime passa pelos **repositórios** — nada de `pool`
  espalhado nos serviços.
- Os serviços dependem das **interfaces** (portas), não do PostgreSQL.
- Os **padrões de acesso** são literalmente as assinaturas dos repositórios
  (§12.3) — que é o passo 1 da modelagem em DynamoDB.
- A **paginação já é por cursor** (mapeia em `LastEvaluatedKey`).

### 12.2 O que **não** muda

`routes/`, `services/` (regras e validação), `errors.ts`, o **contrato da API**
(`Page<T>` / `nextCursor`) e **todo o frontend**. A conversão fica contida na
camada de repositório.

### 12.3 Padrões de acesso

Derivados direto das portas em `repositories/types.ts`:

| # | Padrão de acesso | Porta / método |
|---|------------------|----------------|
| 1 | Listar todas as lojas | `StoreRepository.findAll` |
| 2 | Obter loja por id | `StoreRepository.findById` |
| 3 | Criar / atualizar / remover loja | `StoreRepository.create/update/remove` |
| 4 | Listar grupos de uma loja (com `product_count`) | `GroupRepository.findAllByStore` |
| 5 | Obter grupo por id (escopo da loja) | `GroupRepository.findById` |
| 6 | Criar / atualizar / remover grupo | `GroupRepository.create/update/remove` |
| 7 | Listar produtos de uma loja (paginado, mais recentes primeiro) | `ProductRepository.findAllByStore` |
| 8 | Listar produtos de um grupo (paginado) | `ProductRepository.findAllByGroup` |
| 9 | Obter produto por id (escopo da loja) | `ProductRepository.findById` |
| 10 | Criar / atualizar / remover produto | `ProductRepository.create/update/remove` |

### 12.4 Modelagem (exemplo single-table)

Uma modelagem possível (single-table). É **uma** solução — derivar o desenho a
partir dos padrões acima faz parte do exercício.

**Tabela `instafood`**

| Entidade | PK | SK | Atributos |
|----------|----|----|-----------|
| Loja | `STORE#{storeId}` | `META` | name, description, address, … |
| Grupo | `STORE#{storeId}` | `GROUP#{groupId}` | name, description, product_count |
| Produto | `STORE#{storeId}` | `PRODUCT#{productId}` | group_id, title, price, image_url, created_at |

**Índices secundários globais (GSI)** para as listagens cronológicas:

| Índice | PK | SK | Atende |
|--------|----|----|--------|
| GSI1 | `STORE#{storeId}` | `TS#{created_at}#{productId}` | #7 produtos por loja |
| GSI2 | `GROUP#{groupId}` | `TS#{created_at}#{productId}` | #8 produtos por grupo |

Mapeamento dos acessos:

- **#1** listar lojas → `Scan` (ou um GSI dedicado se quiser evitar Scan).
- **#2/#5/#9** get por id → `GetItem` com PK+SK (a rota já fornece `storeId` +
  `groupId`/`productId`).
- **#4** grupos da loja → `Query` `PK = STORE#{storeId}` e
  `begins_with(SK, "GROUP#")`.
- **#7/#8** produtos paginados → `Query` no **GSI1/GSI2** com
  `ScanIndexForward = false` (mais recentes primeiro) e `Limit`.

> Note a tensão de design: o get-por-id precisa de SK estável por `id`
> (`PRODUCT#{id}`), enquanto a listagem cronológica precisa de SK por
> `created_at`. Daí os GSIs separados. Esse trade-off é justamente o ponto de
> aprendizado.

### 12.5 Paginação: cursor → `LastEvaluatedKey`

O contrato (`{ items, nextCursor }` com cursor **opaco**) não muda. O que muda é
o **interior** do cursor:

- Hoje: `encodeCursor` embrulha `{ id }` e o SQL faz keyset.
- No DynamoDB: `nextCursor = base64url(JSON(LastEvaluatedKey))` e
  `ExclusiveStartKey = decode(cursor)`.
- Atenção: a `LastEvaluatedKey` pode vir preenchida mesmo quando a próxima
  página está vazia (o `Limit` conta itens avaliados). Decida entre (a) expor a
  `LastEvaluatedKey` direto e aceitar uma possível última página vazia, ou
  (b) manter a estratégia atual de `limit + 1`.

### 12.6 `product_count` e exclusões em cascata (via Streams)

> Planejado para ser resolvido com **DynamoDB Streams** (fora do escopo agora).

- **`product_count`**: não existe `COUNT` barato no DynamoDB. Vira um **contador
  desnormalizado** no item do grupo, mantido por uma Lambda acionada por Stream:
  evento `INSERT`/`REMOVE` de produto → `UpdateItem ... ADD product_count ±1`.
- **Cascata**: o DynamoDB não tem integridade referencial. Ao remover uma
  loja/grupo, uma Lambda de Stream (evento `REMOVE`) consulta e apaga os filhos
  em lote (`BatchWriteItem`). Hoje essa lógica **não existe** na aplicação porque
  o Postgres faz por FK — é trabalho novo no port.

### 12.7 Escritas condicionais e transações

`createProduct` hoje faz "verifica se o grupo existe → insere" (a FK garante a
integridade). No DynamoDB, troque por uma **escrita condicional/transacional**:
`TransactWriteItems` com um `ConditionCheck` de que o item do grupo existe, junto
do `Put` do produto.

### 12.8 Infraestrutura e tooling

- `db/pool.ts` (pool `pg`) → um `DynamoDBDocumentClient` injetado nos adapters.
- `db/migrate.ts` + migrações → criação de tabela/GSIs via IaC (CDK/CloudFormation)
  ou script de `CreateTable`.
- População dos dados de exemplo (`backend/sample/`) → carga via
  `BatchWriteItem`, transformando cada linha no formato single-table.

### 12.9 Tratamento de erros no DynamoDB

Os ramos `pg` (`23503`, `22P02`) em `errorHandler.ts` não terão equivalente. A
não-existência passa a ser validada por **condition expressions**, que falham
com `ConditionalCheckFailedException` — mapeie essa exceção para o status HTTP
apropriado (ex.: 400/404/409) no lugar dos códigos do Postgres.

### 12.10 Checklist de portabilidade

- [ ] Definir a tabela e os GSIs a partir dos padrões de acesso (§12.3–12.4).
- [ ] Implementar `dynamoStoreRepository`, `dynamoGroupRepository`,
      `dynamoProductRepository` cumprindo as portas de `repositories/types.ts`.
- [ ] Trocar os adapters em `repositories/index.ts` (uma linha cada).
- [ ] Reescrever `encodeCursor`/`decodeCursor` para `LastEvaluatedKey` (§12.5).
- [ ] `product_count` e cascata via Streams (§12.6).
- [ ] Escritas condicionais/transações (§12.7).
- [ ] Infra: tabela/GSIs, `DocumentClient`, carga de dados (§12.8).
- [ ] Ajustar o mapeamento de erros (§12.9).
- [ ] **Verificar que `routes/`, `services/` e o frontend não mudaram.**

---

## 13. Limitações conhecidas

- Comportamentos relacionais hoje **implícitos no banco** (cascata e
  `product_count`) ainda não estão representados no código da aplicação — serão
  tratados via Streams no port (§12.6).
- `npm run migrate down` apaga as tabelas (a migração inicial dropa tudo).
- O projeto é didático: sem autenticação, sem rate limiting e com credenciais de
  DEV versionadas em `backend/.env` propositalmente.
