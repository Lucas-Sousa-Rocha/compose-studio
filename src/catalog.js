(function (root) {
  'use strict';
  // Models intentionally refer to public, configurable images; they do not download or run them.
  const groups = {
    database: 'Bancos de dados',
    cache: 'Cache e memória',
    tools: 'Administração',
    messaging: 'Mensageria e busca',
    web: 'Web e proxy',
    monitor: 'Observabilidade',
    dev: 'Desenvolvimento e runtimes',
    storage: 'Arquivos e armazenamento',
    ai: 'Inteligência artificial',
    automation: 'Automação e aplicações',
    custom: 'Personalizadas',
  };
  const baseGroups = {
    postgres: 'database',
    mysql: 'database',
    sqlserver: 'database',
    redis: 'cache',
    pgadmin: 'tools',
    adminer: 'tools',
    mariadb: 'database',
    mongo: 'database',
    nginx: 'web',
    rabbitmq: 'messaging',
    custom: 'custom',
  };
  const E = {};
  function model(id, name, image, category, port, options = {}) {
    const icon = {
      database: 'db',
      cache: 'layers',
      tools: 'panel',
      messaging: 'branch',
      web: 'server',
      monitor: 'panel',
      dev: 'terminal',
      storage: 'box',
      automation: 'settings',
      ai: 'panel',
      custom: 'box',
    }[category];
    E[id] = {
      generic: true,
      name,
      image,
      category,
      port: port || 8080,
      publish: !!port,
      baseImage: !port,
      desc: groups[category],
      glyph: icon,
      icon: '',
      ...options,
    };
  }
  const base =
    'Imagem base: não é um servidor pronto. Configure o comando, arquivos e dependências da sua aplicação. Pode encerrar após executar o comando padrão.';
  model('timescaledb', 'TimescaleDB', 'timescale/timescaledb:latest-pg17', 'database', 5432, {
    volume: '/var/lib/postgresql/data',
    user: 'postgres',
    database: true,
    userEnv: 'POSTGRES_USER',
    passwordEnv: 'POSTGRES_PASSWORD',
    databaseEnv: 'POSTGRES_DB',
    desc: 'PostgreSQL para séries temporais',
  });
  model('couchdb', 'CouchDB', 'couchdb:3', 'database', 5984, {
    volume: '/opt/couchdb/data',
    user: 'admin',
    userEnv: 'COUCHDB_USER',
    passwordEnv: 'COUCHDB_PASSWORD',
    desc: 'Banco documental',
  });
  model('neo4j', 'Neo4j', 'neo4j:5-community', 'database', 7474, {
    volume: '/data',
    user: 'neo4j',
    readOnlyUser: true,
    compoundEnv: 'NEO4J_AUTH',
    minPassword: 8,
    extraTargets: [7687],
    desc: 'Banco de grafos',
    note: 'HTTP 7474 e Bolt 7687. O usuário inicial é neo4j.',
  });
  model('clickhouse', 'ClickHouse', 'clickhouse/clickhouse-server:latest', 'database', 8123, {
    volume: '/var/lib/clickhouse',
    user: 'app',
    database: true,
    userEnv: 'CLICKHOUSE_USER',
    passwordEnv: 'CLICKHOUSE_PASSWORD',
    databaseEnv: 'CLICKHOUSE_DB',
    env: 'CLICKHOUSE_DEFAULT_ACCESS_MANAGEMENT=1',
    extraTargets: [9000],
    desc: 'Banco analítico',
  });
  model('influxdb', 'InfluxDB', 'influxdb:2.7', 'database', 8086, {
    volume: '/var/lib/influxdb2',
    user: 'admin',
    database: true,
    databaseLabel: 'Bucket',
    userEnv: 'DOCKER_INFLUXDB_INIT_USERNAME',
    passwordEnv: 'DOCKER_INFLUXDB_INIT_PASSWORD',
    databaseEnv: 'DOCKER_INFLUXDB_INIT_BUCKET',
    tokenEnv: 'DOCKER_INFLUXDB_INIT_ADMIN_TOKEN',
    env: 'DOCKER_INFLUXDB_INIT_MODE=setup\nDOCKER_INFLUXDB_INIT_ORG=compose',
    minPassword: 8,
    desc: 'Séries temporais',
    note: 'A organização inicial está nas variáveis adicionais; o token administrativo é separado.',
  });
  model('qdrant', 'Qdrant', 'qdrant/qdrant:latest', 'database', 6333, {
    volume: '/qdrant/storage',
    passwordEnv: 'QDRANT__SERVICE__API_KEY',
    passwordLabel: 'Chave de API',
    extraTargets: [6334],
    desc: 'Banco vetorial',
    note: 'Use TLS antes de enviar chaves fora de uma rede confiável.',
  });
  model('surrealdb', 'SurrealDB', 'surrealdb/surrealdb:v2', 'database', 8000, {
    publish: false,
    restart: 'no',
    desc: 'Banco multimodelo',
    note: 'Modelo básico. Configure o comando de inicialização e o armazenamento conforme a documentação da versão.',
  });
  model('valkey', 'Valkey', 'valkey/valkey:8-alpine', 'cache', 6379, {
    volume: '/data',
    redisLike: true,
    desc: 'Cache compatível com Redis',
  });
  model('memcached', 'Memcached', 'memcached:1.6-alpine', 'cache', 11211, {
    localOnly: true,
    desc: 'Cache em memória',
    note: 'Sem autenticação por padrão. Mantenha em rede privada ou localhost.',
  });
  model('mongo-express', 'Mongo Express', 'mongo-express:1', 'tools', 8081, {
    user: 'admin',
    userEnv: 'ME_CONFIG_BASICAUTH_USERNAME',
    passwordEnv: 'ME_CONFIG_BASICAUTH_PASSWORD',
    env: 'ME_CONFIG_BASICAUTH=true',
    desc: 'Painel MongoDB',
    note: 'Defina ME_CONFIG_MONGODB_URL com as credenciais e o nome do serviço MongoDB. Configure a dependência no painel.',
  });
  model('redisinsight', 'Redis Insight', 'redis/redisinsight:latest', 'tools', 5540, {
    volume: '/data',
    localOnly: true,
    desc: 'Painel Redis e Valkey',
    note: 'Registre a conexão Redis pelo nome do serviço. Utilize somente em ambiente privado.',
  });
  model('portainer', 'Portainer CE', 'portainer/portainer-ce:lts', 'tools', 9443, {
    volume: '/data',
    desc: 'Painel de containers',
    localOnly: true,
    note: 'Modelo básico. Para gerenciar um Docker Engine, configure um ambiente/agent autorizado. O editor não monta automaticamente o socket Docker.',
  });
  model('cloudbeaver', 'CloudBeaver', 'dbeaver/cloudbeaver:latest', 'tools', 8978, {
    volume: '/opt/cloudbeaver/workspace',
    localOnly: true,
    desc: 'Banco de dados via navegador',
    note: 'Configure o administrador e as conexões na interface web.',
  });
  model('nats', 'NATS', 'nats:2-alpine', 'messaging', 4222, {
    volume: '/data',
    command: '-js\n-sd\n/data',
    localOnly: true,
    desc: 'Mensageria e JetStream',
    note: 'Modelo local sem credenciais. Configure autenticação e TLS antes de expor a rede.',
  });
  model('kafka', 'Apache Kafka', 'apache/kafka:4.0.0', 'messaging', 9092, {
    localOnly: true,
    desc: 'Streaming de eventos',
    note: 'Modelo básico de broker único. Para clientes em outros containers, configure listeners anunciados e KRaft conforme o seu ambiente.',
  });
  model('mosquitto', 'Eclipse Mosquitto', 'eclipse-mosquitto:2', 'messaging', 1883, {
    volume: '/mosquitto/data',
    localOnly: true,
    desc: 'Broker MQTT',
    note: 'Configure listeners e autenticação no mosquitto.conf. O modelo não habilita acesso anônimo.',
  });
  model('meilisearch', 'Meilisearch', 'getmeili/meilisearch:latest', 'messaging', 7700, {
    volume: '/meili_data',
    passwordEnv: 'MEILI_MASTER_KEY',
    passwordLabel: 'Chave mestre',
    minPassword: 16,
    env: 'MEILI_ENV=production',
    desc: 'Motor de busca',
  });
  model('typesense', 'Typesense', 'typesense/typesense:28.0', 'messaging', 8108, {
    volume: '/data',
    passwordEnv: 'TYPESENSE_API_KEY',
    passwordLabel: 'Chave de API',
    command: '--data-dir\n/data',
    desc: 'Busca textual',
  });
  model(
    'elasticsearch',
    'Elasticsearch',
    'docker.elastic.co/elasticsearch/elasticsearch:8.17.7',
    'messaging',
    9200,
    {
      volume: '/usr/share/elasticsearch/data',
      user: 'elastic',
      readOnlyUser: true,
      passwordEnv: 'ELASTIC_PASSWORD',
      env: 'discovery.type=single-node\nES_JAVA_OPTS=-Xms512m -Xmx512m',
      desc: 'Busca e indexação',
      note: 'Modelo de nó único com segurança padrão. Configure certificados, memória e vm.max_map_count conforme a documentação.',
    },
  );
  model('opensearch', 'OpenSearch', 'opensearchproject/opensearch:2.19.2', 'messaging', 9200, {
    volume: '/usr/share/opensearch/data',
    user: 'admin',
    readOnlyUser: true,
    passwordEnv: 'OPENSEARCH_INITIAL_ADMIN_PASSWORD',
    minPassword: 8,
    strongPassword: true,
    env: 'discovery.type=single-node\nOPENSEARCH_JAVA_OPTS=-Xms512m -Xmx512m',
    desc: 'Busca e análise',
    note: 'Modelo de desenvolvimento com configuração de segurança da imagem; revise certificados e recursos antes de produção.',
  });
  model('httpd', 'Apache HTTP Server', 'httpd:2.4-alpine', 'web', 80, {
    host: 8081,
    desc: 'Servidor HTTP',
    note: 'A imagem entrega a página padrão. Adicione seu conteúdo e configuração próprios.',
  });
  model('caddy', 'Caddy', 'caddy:2-alpine', 'web', 80, {
    host: 8082,
    volume: '/data',
    desc: 'Web server e proxy',
    note: 'Personalize o Caddyfile; para HTTPS configure domínio, certificados e porta 443.',
  });
  model('traefik', 'Traefik', 'traefik:v3', 'web', 80, {
    host: 8083,
    desc: 'Reverse proxy',
    note: 'Modelo básico. Configure providers, routers e entrypoints. Não monta o socket Docker nem expõe o dashboard inseguro.',
  });
  model('haproxy', 'HAProxy', 'haproxy:3.0-alpine', 'web', 80, {
    host: 8084,
    publish: false,
    restart: 'no',
    desc: 'Balanceamento de carga',
    note: 'Requer um haproxy.cfg com frontends e backends. A imagem básica não possui suas rotas.',
  });
  model('tomcat', 'Apache Tomcat', 'tomcat:10.1-jdk21-temurin', 'web', 8080, {
    desc: 'Servidor Java',
    note: 'Adicione o WAR da aplicação ou uma imagem já construída; a aplicação ROOT pode não estar presente.',
  });
  model('php-apache', 'PHP + Apache', 'php:8.3-apache', 'web', 80, {
    host: 8085,
    desc: 'PHP com servidor HTTP',
    note: 'Adicione os arquivos PHP e extensões necessárias para a aplicação.',
  });
  model('grafana', 'Grafana', 'grafana/grafana:latest', 'monitor', 3000, {
    volume: '/var/lib/grafana',
    user: 'admin',
    userEnv: 'GF_SECURITY_ADMIN_USER',
    passwordEnv: 'GF_SECURITY_ADMIN_PASSWORD',
    desc: 'Dashboards e métricas',
  });
  model('prometheus', 'Prometheus', 'prom/prometheus:latest', 'monitor', 9090, {
    volume: '/prometheus',
    localOnly: true,
    desc: 'Coleta de métricas',
    note: 'Defina os alvos em prometheus.yml; a imagem contém apenas configuração inicial.',
  });
  model('alertmanager', 'Alertmanager', 'prom/alertmanager:latest', 'monitor', 9093, {
    volume: '/alertmanager',
    localOnly: true,
    desc: 'Gerenciamento de alertas',
    note: 'Configure receivers e regras antes de usar para alertas reais.',
  });
  model('loki', 'Grafana Loki', 'grafana/loki:latest', 'monitor', 3100, {
    volume: '/loki',
    localOnly: true,
    desc: 'Agregação de logs',
    note: 'Revise o arquivo de configuração e armazenamento da versão utilizada.',
  });
  model('tempo', 'Grafana Tempo', 'grafana/tempo:latest', 'monitor', 3200, {
    publish: false,
    restart: 'no',
    volume: '/var/tempo',
    localOnly: true,
    desc: 'Tracing distribuído',
    note: 'Modelo básico; configure tempo.yaml, receivers e armazenamento.',
  });
  model('jaeger', 'Jaeger', 'jaegertracing/jaeger:latest', 'monitor', 16686, {
    localOnly: true,
    extraTargets: [4317, 4318],
    desc: 'Tracing distribuído',
    note: 'Modelo de desenvolvimento. Configure armazenamento persistente e segurança para produção.',
  });
  model('node-exporter', 'Node Exporter', 'prom/node-exporter:latest', 'monitor', 9100, {
    localOnly: true,
    desc: 'Métricas do sistema',
    note: 'Sem montagens especiais, não representa todas as métricas do host. Não adiciona permissões privilegiadas automaticamente.',
  });
  model('node', 'Node.js', 'node:22-alpine', 'dev', 0, {
    restart: 'no',
    desc: 'JavaScript e TypeScript',
    note: base,
  });
  model('python', 'Python', 'python:3.13-slim', 'dev', 0, {
    restart: 'no',
    desc: 'Runtime Python',
    note: base,
  });
  model('java', 'Java / Temurin', 'eclipse-temurin:25-jdk', 'dev', 0, {
    restart: 'no',
    desc: 'JDK 25',
    note: base,
  });
  model('maven', 'Maven', 'maven:3.9-eclipse-temurin-21', 'dev', 0, {
    restart: 'no',
    desc: 'Build Java',
    note: base,
  });
  model('gradle', 'Gradle', 'gradle:8-jdk21', 'dev', 0, {
    restart: 'no',
    desc: 'Build Java e Kotlin',
    note: base,
  });
  model('golang', 'Go', 'golang:1.24-alpine', 'dev', 0, {
    restart: 'no',
    desc: 'Compilador Go',
    note: base,
  });
  model('rust', 'Rust', 'rust:1.85-slim', 'dev', 0, {
    restart: 'no',
    desc: 'Compilador Rust',
    note: base,
  });
  model('ruby', 'Ruby', 'ruby:3.4-slim', 'dev', 0, {
    restart: 'no',
    desc: 'Runtime Ruby',
    note: base,
  });
  model('dotnet', 'ASP.NET / .NET', 'mcr.microsoft.com/dotnet/sdk:10.0', 'dev', 0, {
    restart: 'no',
    desc: 'SDK .NET',
    note: base,
  });
  model('alpine', 'Alpine Linux', 'alpine:3', 'dev', 0, {
    restart: 'no',
    desc: 'Sistema base leve',
    note: base,
  });
  model('ubuntu', 'Ubuntu', 'ubuntu:24.04', 'dev', 0, {
    restart: 'no',
    desc: 'Sistema base Linux',
    note: base,
  });
  model('debian', 'Debian', 'debian:bookworm-slim', 'dev', 0, {
    restart: 'no',
    desc: 'Sistema base Linux',
    note: base,
  });
  model('busybox', 'BusyBox', 'busybox:1.37', 'dev', 0, {
    restart: 'no',
    desc: 'Utilitários mínimos',
    note: base,
  });
  model('rustfs', 'RustFS', 'rustfs/rustfs:latest', 'storage', 9000, {
    volume: '/data',
    user: 'COMPOSEAPP01',
    userEnv: 'RUSTFS_ACCESS_KEY',
    userLabel: 'Chave de acesso',
    passwordEnv: 'RUSTFS_SECRET_KEY',
    passwordLabel: 'Chave secreta',
    minPassword: 16,
    command: '/data',
    env: 'RUSTFS_ADDRESS=:9000\nRUSTFS_CONSOLE_ADDRESS=:9001\nRUSTFS_CONSOLE_ENABLE=true',
    extraTargets: [9001],
    desc: 'Armazenamento compatível com S3',
    note: 'Console 9001, API S3 9000. Confira permissões do volume e fixe uma versão para produção.',
  });
  model('registry', 'Docker Registry', 'registry:3', 'storage', 5000, {
    volume: '/var/lib/registry',
    localOnly: true,
    desc: 'Registry privado de imagens',
    note: 'Modelo local sem TLS ou autenticação. Configure esses recursos para ambientes compartilhados.',
  });
  model('nextcloud', 'Nextcloud', 'nextcloud:apache', 'storage', 80, {
    host: 8090,
    volume: '/var/www/html',
    desc: 'Armazenamento e colaboração',
    note: 'Configure o administrador e banco no assistente inicial. Para produção, utilize banco suportado, HTTPS e volumes adequados.',
  });
  model('jellyfin', 'Jellyfin', 'jellyfin/jellyfin:latest', 'storage', 8096, {
    volume: '/config',
    desc: 'Servidor de mídia',
    note: 'Configure o acesso autorizado aos diretórios de mídia e finalize o assistente de configuração.',
  });
  model('n8n', 'n8n', 'n8nio/n8n:latest', 'automation', 5678, {
    volume: '/home/node/.n8n',
    passwordEnv: 'N8N_ENCRYPTION_KEY',
    passwordLabel: 'Chave de criptografia',
    minPassword: 16,
    localOnly: true,
    desc: 'Automação de workflows',
    note: 'A chave protege as credenciais armazenadas; preserve-a em backups. Crie a conta pelo assistente. Para acesso remoto, configure HTTPS.',
  });
  model('gitea', 'Gitea', 'gitea/gitea:latest', 'automation', 3000, {
    volume: '/data',
    extraTargets: [{ port: 22, host: 2222 }],
    desc: 'Git self-hosted',
    note: 'Complete o assistente e configure o banco. A porta SSH mapeada utiliza 2222 por padrão.',
  });
  model('jenkins', 'Jenkins', 'jenkins/jenkins:lts-jdk21', 'automation', 8080, {
    volume: '/var/jenkins_home',
    localOnly: true,
    desc: 'CI/CD',
    note: 'Obtenha a senha inicial nos logs do container. Configure agentes e segurança separadamente.',
  });
  model('sonarqube', 'SonarQube', 'sonarqube:community', 'automation', 9000, {
    volume: '/opt/sonarqube/data',
    localOnly: true,
    desc: 'Qualidade de código',
    note: 'Modelo de avaliação. Para produção, configure banco suportado, volumes, memória e requisitos do host.',
  });
  model('wordpress', 'WordPress', 'wordpress:php8.3-apache', 'automation', 80, {
    host: 8086,
    volume: '/var/www/html',
    desc: 'CMS / sites',
    note: 'Configure WORDPRESS_DB_HOST, WORDPRESS_DB_USER, WORDPRESS_DB_PASSWORD e WORDPRESS_DB_NAME de acordo com MySQL/MariaDB. Nenhum banco é criado automaticamente.',
  });
  model('mailpit', 'Mailpit', 'axllent/mailpit:latest', 'automation', 8025, {
    extraTargets: [1025],
    localOnly: true,
    desc: 'Caixa de e-mail de teste',
    note: 'Desenvolvimento apenas: SMTP 1025, interface 8025. Não envia e-mail externo por padrão.',
  });
  model('ollama', 'Ollama', 'ollama/ollama:latest', 'ai', 11434, {
    volume: '/root/.ollama',
    gpu: true,
    localOnly: true,
    desc: 'Servidor local de modelos',
    docs: 'https://docs.ollama.com/docker',
    note: 'Baixe os modelos após iniciar (ex.: docker compose exec ollama ollama pull llama3.2). Memória, disco e GPU dependem do modelo. A API não tem login: mantenha em rede privada.',
  });
  // AI applications are bound to localhost, with onboarding/authentication left enabled.
  model('open-webui', 'Open WebUI', 'ghcr.io/open-webui/open-webui:main', 'ai', 8080, {
    host: 3000,
    volume: '/app/backend/data',
    passwordEnv: 'WEBUI_SECRET_KEY',
    passwordLabel: 'Chave de sessão',
    minPassword: 16,
    localOnly: true,
    webPath: '/',
    desc: 'Chat web para Ollama e APIs de IA',
    docs: 'https://docs.openwebui.com/getting-started/quick-start/',
    note: 'Crie a conta de administrador no primeiro acesso. Selecione um Ollama deste projeto abaixo ou configure o provedor no painel. A chave de sessão é independente da senha de login.',
  });
  model('anythingllm', 'AnythingLLM', 'mintplexlabs/anythingllm:latest', 'ai', 3001, {
    volume: '/app/server/storage',
    env: 'STORAGE_DIR=/app/server/storage',
    localOnly: true,
    webPath: '/',
    desc: 'Chat web com documentos e RAG',
    docs: 'https://docs.anythingllm.com/installation-docker/local-docker',
    note: 'Conclua o assistente inicial e configure autenticação e o provedor de IA (Ollama local ou API). Algumas funções de navegação exigem permissões adicionais; não conceda privilégios automaticamente.',
  });
  model('flowise', 'Flowise', 'flowiseai/flowise:latest', 'ai', 3000, {
    volume: '/home/node',
    env: 'PORT=3000\nDATABASE_TYPE=sqlite\nDATABASE_PATH=/home/node/.flowise\nSECRETKEY_PATH=/home/node/.flowise\nBLOB_STORAGE_PATH=/home/node/.flowise/storage\nLOG_PATH=/home/node/.flowise/logs\nDISABLE_FLOWISE_TELEMETRY=true',
    localOnly: true,
    webPath: '/',
    desc: 'Editor visual web de agentes e workflows',
    docs: 'https://docs.flowiseai.com/configuration/environment-variables',
    note: 'Finalize o cadastro e a configuração de segurança na interface; conecte um provedor de IA. Mantenha o volume e revise o acesso aos nós e ferramentas.',
  });
  model('langflow', 'Langflow', 'langflowai/langflow:latest', 'ai', 7860, {
    volume: '/app/langflow',
    user: 'langflow',
    userEnv: 'LANGFLOW_SUPERUSER',
    passwordEnv: 'LANGFLOW_SUPERUSER_PASSWORD',
    minPassword: 12,
    env: 'LANGFLOW_AUTO_LOGIN=false\nLANGFLOW_CONFIG_DIR=/app/langflow',
    localOnly: true,
    webPath: '/',
    desc: 'Editor web de fluxos e agentes IA',
    docs: 'https://docs.langflow.org/deployment-docker',
    note: 'Login inicial com o usuário e senha abaixo. Modelo com SQLite local; configure provedores e revise a segurança dos componentes antes de operar em rede compartilhada.',
  });
  model('localai', 'LocalAI', 'localai/localai:latest-aio-cpu', 'ai', 8080, {
    volume: '/models',
    localOnly: true,
    webPath: '/',
    desc: 'API de modelos e interface web local',
    docs: 'https://localai.io/docs/start/install/containers/',
    note: 'Modelo CPU. Instale os modelos necessários após iniciar; confirme os requisitos de RAM e disco. Para GPU selecione uma tag compatível e configure o runtime.',
  });
  model('llama-cpp', 'llama.cpp Server', 'ghcr.io/ggml-org/llama.cpp:server', 'ai', 8080, {
    volume: '/models',
    localOnly: true,
    webPath: '/',
    restart: 'no',
    command: '--host\n0.0.0.0\n--port\n8080\n-m\n/models/model.gguf',
    desc: 'Servidor CPU com chat web e API',
    docs: 'https://github.com/ggml-org/llama.cpp/tree/master/tools/server',
    note: 'Modelo básico: copie um arquivo GGUF que você possa usar para o volume /models e ajuste -m para o nome real antes de iniciar. Não inclui pesos de modelos.',
  });
  model('litellm', 'LiteLLM Proxy', 'ghcr.io/berriai/litellm:v1.108.35', 'ai', 4000, {
    publish: false,
    localOnly: true,
    restart: 'no',
    passwordEnv: 'LITELLM_MASTER_KEY',
    passwordLabel: 'Chave mestre',
    passwordPrefix: 'sk-',
    minPassword: 16,
    desc: 'Gateway de APIs de IA',
    docs: 'https://docs.litellm.ai/docs/',
    note: 'Modelo básico. Defina o provedor/modelo via comando ou arquivo de configuração, credenciais do provedor e, para o painel administrativo, um PostgreSQL e DATABASE_URL. Revise os requisitos da versão.',
  });
  model(
    'whisper-asr',
    'Whisper ASR Webservice',
    'onerahmet/openai-whisper-asr-webservice:latest',
    'ai',
    9000,
    {
      volume: '/root/.cache',
      env: 'ASR_MODEL=base',
      localOnly: true,
      webPath: '/docs',
      desc: 'Transcrição de áudio com API web',
      docs: 'https://github.com/ahmetoner/whisper-asr-webservice',
      note: 'Swagger em /docs para testar transcrição. O primeiro início pode baixar o modelo; CPU exige tempo e RAM. Não exponha dados de áudio nem a API sem proteção.',
    },
  );
  model('searxng', 'SearXNG', 'searxng/searxng:latest', 'ai', 8080, {
    host: 8888,
    volume: '/etc/searxng',
    localOnly: true,
    webPath: '/',
    desc: 'Busca web auxiliar para agentes e RAG',
    docs: 'https://docs.searxng.org/admin/installation-docker.html',
    note: 'Configure settings.yml e uma chave secreta antes de compartilhar. Para integrar com IA, habilite o formato JSON e revise os limites de cada mecanismo de busca.',
  });
  model('chroma', 'ChromaDB', 'chromadb/chroma:latest', 'ai', 8000, {
    volume: '/data',
    localOnly: true,
    desc: 'Banco vetorial para embeddings e RAG',
    docs: 'https://docs.trychroma.com/docs/run-chroma/clients',
    note: 'Servidor vetorial para desenvolvimento. Configure persistência e autenticação de acordo com a versão; não exponha a API publicamente.',
  });
  model('invokeai', 'InvokeAI', 'ghcr.io/invoke-ai/invokeai:latest', 'ai', 9090, {
    volume: '/invokeai',
    gpu: true,
    gpuDefault: true,
    localOnly: true,
    webPath: '/',
    desc: 'Geração de imagens com interface web',
    docs: 'https://github.com/invoke-ai/InvokeAI/tree/main/docker',
    note: 'Modelo NVIDIA: habilite GPU somente em host com drivers e NVIDIA Container Toolkit compatíveis. O modo CPU pode ser muito lento; instale modelos e configure o administrador pela interface.',
  });
  const api = { groups, baseGroups, extra: E };
  if (typeof module !== 'undefined') module.exports = api;
  else root.ComposeCatalog = api;
})(globalThis);
