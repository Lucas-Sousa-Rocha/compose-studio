# Compose Studio

Editor visual de Docker Compose em português. Monte ambientes de desenvolvimento e infraestrutura sem escrever todo o YAML manualmente.

O aplicativo é uma página estática feita com **HTML, CSS e JavaScript**, sem framework, backend ou banco de dados. A configuração é gerada inteiramente no navegador. O código editável fica em `src/`; a versão de produção já gerada fica em `dist/`. O Node.js e as dependências npm são necessários somente para desenvolvimento e build.

## Recursos

- Catálogo com 78 modelos de imagens Docker, além de imagens personalizadas de qualquer registry.
- Bancos PostgreSQL, MySQL, MariaDB, SQL Server, MongoDB; Redis e outros caches; administração, mensageria, observabilidade, armazenamento, automação e IA.
- Modelos rápidos: PostgreSQL + Redis + pgAdmin, MySQL + Adminer, SQL Server e Ollama + Open WebUI.
- Configuração de nomes, tags, credenciais, variáveis de ambiente, portas TCP/UDP, volumes, rede compartilhada, dependências e política de reinício.
- Pesquisa e categorização de imagens, temas claro e escuro.
- Prévia do YAML em tempo real, validação de campos e ocultação visual de senhas.
- Exportação para `docker-compose.yml`, comando único para CMD ou script `.cmd`.
- Visualização dos endereços de conexão para serviços, IDEs e ferramentas externas.

## Executar localmente

### Desenvolvimento (código-fonte)

Requer Node.js 20 ou superior (testado com Node.js 24). Instale as dependências de desenvolvimento fixadas no `package-lock.json`:

```cmd
npm ci
npm run dev
```

Abra [http://localhost:5173](http://localhost:5173). Edite os arquivos em `src/` e atualize a página para visualizar as mudanças. O servidor de desenvolvimento é local, sem HMR.

### Gerar o build de produção

```cmd
npm run build
npm run preview
```

Abra [http://localhost:4173](http://localhost:4173). O build usa esbuild para minificar o JavaScript e o CSS; copia o HTML e outros arquivos sem alterar a ordem de carregamento dos scripts. O resultado fica em `dist/`, pronto para hospedagem estática.

### Executar a versão compilada sem instalar dependências

O ZIP já inclui a pasta `dist/` gerada. Não é necessário instalar npm para usar os arquivos de produção. Abra `dist/index.html` ou use um servidor estático local (recomendado para copiar para a área de transferência):

```cmd
py -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Abra [http://localhost:8080](http://localhost:8080). No Linux/macOS, substitua `py` por `python3`. Também é possível executar `npm run preview` com Node.js instalado, mesmo sem dependências npm. Para publicar, configure a hospedagem para servir `dist/` como raiz. Nenhum servidor de desenvolvimento deve ser exposto à internet.

### Formatar o código-fonte

```cmd
npm run format
```

Use essa opção após editar o fonte, se desejar manter o padrão de indentação. Não edite diretamente `dist/`: o próximo build recria essa pasta.

## Como utilizar

1. Informe o nome do projeto e da rede.
2. Escolha as imagens no catálogo ou utilize um modelo pronto.
3. Selecione cada serviço e configure suas opções (porta, senha, volume etc.).
4. Confira a prévia e corrija os erros de validação apontados.
5. Baixe o arquivo YAML ou utilize uma das opções do CMD.

### Executar o YAML no Docker

Com o Docker Desktop iniciado no Windows (ou Docker Engine e Compose no Linux), salve o arquivo em uma pasta própria para o ambiente. Abra o terminal nessa pasta:

```cmd
docker compose -f docker-compose.yml config --quiet
docker compose -f docker-compose.yml up -d
docker compose -f docker-compose.yml ps
```

Consultar logs:

```cmd
docker compose -f docker-compose.yml logs -f
```

Parar e remover os containers e a rede do projeto:

```cmd
docker compose -f docker-compose.yml down
```

Esse comando não remove os volumes nomeados por padrão. Não acrescente `-v` se quiser preservar os dados.

### Exportação para CMD

- **Copiar comando CMD:** cole no Prompt de Comando do Windows, dentro de uma pasta destinada ao novo ambiente.
- **Baixar .cmd:** alternativa para projetos maiores que ultrapassam o limite de tamanho de uma linha do CMD. Salve o script e execute `iniciar-compose.cmd` no diretório desejado.

Os dois formatos usam Docker Compose e Windows PowerShell para criar o YAML, validá-lo e subir os serviços. Não sobrescrevem um `docker-compose.yml` existente. Caso já tenha um arquivo nessa pasta, revise-o e utilize os comandos tradicionais acima.

## Conexões

Dentro da rede Docker, use o nome do serviço e sua porta interna (por exemplo, `postgres:5432`). Para uma aplicação executada diretamente pelo IntelliJ no computador, use `localhost` e a porta publicada.

### Ollama + Open WebUI

Utilize o modelo pronto. Os dois serviços comunicam-se pela rede Docker. O endereço do Ollama no Open WebUI deve ser `http://ollama:11434` (considerando o nome de serviço padrão), não `127.0.0.1:11434`.

Com o ambiente ativo, por exemplo:

```cmd
docker compose exec ollama ollama pull qwen3:8b
docker compose exec ollama ollama list
```

Acesse a interface conforme a porta publicada (por padrão, `http://localhost:3000`). A opção `gpus: all` depende do runtime e do hardware compatível: no Docker Desktop para Windows não deve ser considerada uma opção universal para placas AMD. Para uma GPU AMD compatível com Ollama nativo, pode-se executar o Ollama no Windows e usar `http://host.docker.internal:11434` no Open WebUI, desde que a API esteja acessível pelo container de forma segura. Não exponha a API sem autenticação à internet.

## Estrutura do projeto

```text
Compose-Studio/
├── README.md
├── package.json
├── package-lock.json
├── .gitignore
├── .prettierrc.json
├── src/                      # Código-fonte legível, editável
│   ├── index.html            # Estrutura da interface
│   ├── style.css             # Layout responsivo e temas
│   ├── catalog.js            # Catálogo de imagens e configurações
│   ├── core.js               # Modelos, validação e geração YAML
│   ├── theme.js              # Preferência de tema
│   ├── windows.js            # Geração de comando CMD e script
│   └── app.js                # Eventos e renderização da interface
├── dist/                     # Build de produção já gerado
│   ├── index.html
│   ├── style.css
│   └── *.js
├── scripts/
│   ├── build.cjs             # Build com esbuild
│   ├── serve.cjs             # Servidor HTTP local
│   └── test.cjs              # Testes do fonte e build
└── tests/
    ├── core.test.cjs         # Validação do gerador
    ├── theme.test.cjs        # Preferências e acessibilidade do tema
    ├── matrix.test.cjs       # Matriz de configurações
    ├── windows.test.cjs      # Exportação CMD e caracteres especiais
    └── validate_matrix.py    # Validação com schema e Compose
```

Para adicionar modelos de imagem, consulte `src/catalog.js` e as definições originais em `src/core.js`. Mantenha os parâmetros de inicialização, variáveis de ambiente e volumes alinhados à documentação da imagem escolhida.

## Versionamento no Git

O projeto pode ser colocado em um repositório GitHub. A pasta `dist/` está incluída de propósito para permitir publicar a versão já compilada. A pasta `node_modules/` e os arquivos gerados com possíveis credenciais são ignorados pelo Git. Revise sempre os arquivos antes de publicar.

## Testes

### Testar o fonte e o build

A partir da raiz do projeto:

```cmd
npm ci
npm test
```

Esse comando recria `dist/` e roda os mesmos testes de validação e exportação em `src/` e `dist/`. Para executar diretamente os testes do build existente, sem instalar dependências npm, use:

```bash
node tests/core.test.cjs
node tests/theme.test.cjs
node tests/matrix.test.cjs matrix.ndjson
node tests/windows.test.cjs matrix.ndjson
```

A matriz inclui 8.024 configurações válidas e 68 inválidas, contemplando serviços isolados, combinações, portas, volumes, autenticação, dependências, nomes e caracteres especiais. A exportação CMD é verificada por decodificação e comparação exata com o YAML de cada caso. Os projetos grandes usam o script como alternativa à linha única.

A versão atual do gerador também foi verificada anteriormente com o schema oficial do Compose Specification e Docker Compose CLI v5.8.1 (`config --format json`). Isso valida o formato e a configuração, não a inicialização real de todos os containers.

### Validação independente (opcional)

O script Python requer Python 3, PyYAML, jsonschema, uma cópia do [schema oficial do Compose](https://github.com/compose-spec/compose-spec/blob/main/schema/compose-spec.json) e um executável independente do Docker Compose que aceite `config --format json`.

```bash
python -m pip install PyYAML jsonschema
python tests/validate_matrix.py matrix.ndjson compose-spec.json /caminho/para/docker-compose
```

No Windows, substitua o último argumento pelo caminho do executável `docker-compose.exe`, entre aspas se necessário. O script não precisa iniciar containers. A execução dos scripts CMD no Windows e o funcionamento de cada imagem em seu ambiente devem ser testados separadamente.

## Segurança e limitações

- O editor não executa containers nem envia as credenciais a um backend. Dados do projeto permanecem na memória da página; apenas a preferência de tema usa armazenamento local.
- A opção de ocultar senhas protege somente a prévia. YAML e CMD exportados contêm valores reais; Base64 não é criptografia.
- Não publique arquivos com credenciais no Git. Revise portas antes de expor serviços à rede, prefira publicação local e utilize senhas fortes.
- Tags, requisitos de GPU, licenças, dependências e inicialização dependem de cada imagem. Certos modelos exigem arquivos ou configuração adicional.
- Alterações nas credenciais de inicialização não modificam automaticamente bancos já existentes em volumes persistentes.
- O editor valida combinações conhecidas e regras de configuração, mas não substitui a documentação oficial de cada imagem nem um teste de execução.
