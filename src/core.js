(function (root) {
  'use strict';
  const catalog = typeof module !== 'undefined' ? require('./catalog.js') : root.ComposeCatalog;
  const TYPES = {
    postgres: {
      name: 'PostgreSQL',
      desc: 'Banco relacional',
      icon: 'PG',
      color: '#74b9f1',
      image: 'postgres:17',
      port: 5432,
      volume: '/var/lib/postgresql/data',
      user: 'postgres',
      database: true,
    },
    mysql: {
      name: 'MySQL',
      desc: 'Banco relacional',
      icon: 'MY',
      color: '#f3c27a',
      image: 'mysql:8.4',
      port: 3306,
      volume: '/var/lib/mysql',
      user: 'app',
      database: true,
    },
    sqlserver: {
      name: 'SQL Server',
      desc: 'Microsoft SQL',
      icon: 'SQL',
      color: '#fa8e93',
      image: 'mcr.microsoft.com/mssql/server:2022-latest',
      port: 1433,
      volume: '/var/opt/mssql',
      user: 'sa',
    },
    redis: {
      name: 'Redis',
      desc: 'Cache / memória',
      icon: 'RD',
      color: '#ff827e',
      image: 'redis:7.4-alpine',
      port: 6379,
      volume: '/data',
    },
    pgadmin: {
      name: 'pgAdmin',
      desc: 'Painel PostgreSQL',
      icon: 'PA',
      color: '#8fbcf8',
      image: 'dpage/pgadmin4:9.7.0',
      port: 80,
      host: 15432,
      volume: '/var/lib/pgadmin',
      user: 'admin@admin.com',
    },
    adminer: {
      name: 'Adminer',
      desc: 'Painel de bancos',
      icon: 'AD',
      color: '#b8a2f6',
      image: 'adminer:4',
      port: 8080,
      host: 8080,
    },
    mariadb: {
      name: 'MariaDB',
      desc: 'Banco relacional',
      icon: 'MA',
      color: '#f0c39e',
      image: 'mariadb:11.4',
      port: 3306,
      volume: '/var/lib/mysql',
      user: 'app',
      database: true,
    },
    mongo: {
      name: 'MongoDB',
      desc: 'Banco documental',
      icon: 'MG',
      color: '#83dfa5',
      image: 'mongo:7',
      port: 27017,
      volume: '/data/db',
      user: 'admin',
    },
    nginx: {
      name: 'Nginx',
      desc: 'Servidor web',
      icon: 'NG',
      color: '#93dbae',
      image: 'nginx:alpine',
      port: 80,
      host: 8088,
    },
    rabbitmq: {
      name: 'RabbitMQ',
      desc: 'Fila de mensagens',
      icon: 'MQ',
      color: '#ffb278',
      image: 'rabbitmq:4-management',
      port: 5672,
      volume: '/var/lib/rabbitmq',
      user: 'app',
    },
    custom: {
      name: 'Personalizado',
      desc: 'Qualquer imagem',
      icon: '＋',
      color: '#a0b5dc',
      image: '',
      port: 8080,
    },
  };
  for (const [key, t] of Object.entries(TYPES)) t.category = catalog.baseGroups[key];
  Object.assign(TYPES, catalog.extra);
  const id = () =>
    globalThis.crypto.randomUUID
      ? globalThis.crypto.randomUUID()
      : Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)), (b) =>
          b.toString(16).padStart(2, '0'),
        ).join('');
  function password() {
    const a = new Uint8Array(20);
    globalThis.crypto.getRandomValues(a);
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    return 'Aa1!' + Array.from(a, (b) => chars[b % chars.length]).join('');
  }
  function uniqueName(type, services) {
    let name = type,
      n = 2;
    while (services.some((s) => s.name === name)) name = type + '-' + n++;
    return name;
  }
  function parseExtraPorts(s) {
    const ports = [],
      err = [];
    for (const raw of (s.extraPorts || '').split(/\r?\n/)) {
      const line = raw.trim();
      if (!line) continue;
      const m = /^(\d+):(\d+)(?:\/(tcp|udp))?$/.exec(line);
      if (!m || !validPort(m[1]) || !validPort(m[2])) {
        err.push('porta adicional inválida: use HOST:CONTAINER ou HOST:CONTAINER/udp.');
        continue;
      }
      ports.push({ host: Number(m[1]), port: Number(m[2]), protocol: m[3] || 'tcp' });
    }
    return { ports, err };
  }
  function make(type, services, project) {
    const t = TYPES[type],
      used = new Set();
    for (const s of services)
      if (s.publish) {
        used.add(Number(s.hostPort) + ':tcp');
        for (const x of parseExtraPorts(s).ports) used.add(x.host + ':' + x.protocol);
      }
    const available = (port, protocol = 'tcp') => {
      while (used.has(port + ':' + protocol) && port <= 65535) port++;
      if (port > 65535) {
        port = 1024;
        while (used.has(port + ':' + protocol) && port < 65535) port++;
      }
      used.add(port + ':' + protocol);
      return port;
    };
    const port = available(t.host || t.port),
      extras = (t.extraTargets || []).map((x) => {
        const target = typeof x === 'number' ? x : x.port;
        const host = available(typeof x === 'number' ? x : x.host || x.port);
        return host + ':' + target;
      });
    const name = uniqueName(type, services);
    return {
      id: id(),
      type,
      name,
      image: t.image,
      restart: t.restart || 'unless-stopped',
      publish: t.publish !== false,
      bind: '127.0.0.1',
      hostPort: String(port),
      port: String(t.port),
      extraPorts: extras.join('\n'),
      persist: !!t.volume,
      volume: name + '-data',
      mount: t.volume || '/data',
      username: t.user || '',
      database: t.database ? (project || 'app').replace(/[^a-zA-Z0-9_]/g, '_') : '',
      password: (t.passwordPrefix || '') + password(),
      rootPassword: password(),
      eula: false,
      edition: 'Developer',
      auth: true,
      appendonly: true,
      deps: [],
      target: '',
      env: t.env || '',
      command: t.command || '',
      container: false,
      gpus: !!t.gpuDefault,
    };
  }
  const slug = /^[a-z0-9][a-z0-9_-]*$/;
  const svc = /^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/;
  const validPort = (p) => /^\d+$/.test(String(p)) && Number(p) >= 1 && Number(p) <= 65535;
  function validImage(image) {
    if (!image || /\s/.test(image) || image.includes('://')) return false;
    const parts = image.split('@');
    if (parts.length > 2) return false;
    if (
      parts.length === 2 &&
      !/^(?:sha256:[a-fA-F0-9]{64}|sha384:[a-fA-F0-9]{96}|sha512:[a-fA-F0-9]{128})$/.test(parts[1])
    )
      return false;
    let name = parts[0],
      colon = name.lastIndexOf(':'),
      slash = name.lastIndexOf('/');
    if (colon > slash) {
      if (!/^[\w][\w.-]{0,127}$/.test(name.slice(colon + 1))) return false;
      name = name.slice(0, colon);
    }
    const path = name.split('/');
    if (
      path.length > 1 &&
      (path[0].includes('.') ||
        path[0].includes(':') ||
        path[0] === 'localhost' ||
        /[A-Z]/.test(path[0]))
    ) {
      const host = path.shift();
      if (
        !/^(?:\[[0-9a-fA-F:]+\]|[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?)(?::[0-9]+)?$/.test(host)
      )
        return false;
    }
    return (
      name.length <= 255 && path.every((x) => /^[a-z0-9]+(?:(?:[._]|__|-+)[a-z0-9]+)*$/.test(x))
    );
  }
  const specialKeys = new Set([
    'POSTGRES_USER',
    'POSTGRES_PASSWORD',
    'POSTGRES_DB',
    'MYSQL_ROOT_PASSWORD',
    'MYSQL_USER',
    'MYSQL_PASSWORD',
    'MYSQL_DATABASE',
    'MARIADB_ROOT_PASSWORD',
    'MARIADB_USER',
    'MARIADB_PASSWORD',
    'MARIADB_DATABASE',
    'MSSQL_SA_PASSWORD',
    'ACCEPT_EULA',
    'MSSQL_PID',
    'PGADMIN_DEFAULT_EMAIL',
    'PGADMIN_DEFAULT_PASSWORD',
    'MONGO_INITDB_ROOT_USERNAME',
    'MONGO_INITDB_ROOT_PASSWORD',
    'RABBITMQ_DEFAULT_USER',
    'RABBITMQ_DEFAULT_PASS',
    'ADMINER_DEFAULT_SERVER',
  ]);
  function extraEnv(s) {
    const out = Object.create(null),
      err = [];
    for (const raw of s.env.split(/\r?\n/)) {
      if (!raw.trim()) continue;
      const p = raw.indexOf('=');
      const k = raw.slice(0, p).trim();
      if (p < 1 || !/^[A-Za-z_][A-Za-z0-9_.-]*$/.test(k)) {
        err.push('Variável inválida: use CHAVE=valor.');
        continue;
      }
      if (
        TYPES[s.type].generic
          ? [
              TYPES[s.type].userEnv,
              TYPES[s.type].passwordEnv,
              TYPES[s.type].databaseEnv,
              TYPES[s.type].compoundEnv,
              TYPES[s.type].tokenEnv,
            ].includes(k)
          : specialKeys.has(k) && s.type !== 'custom'
      ) {
        err.push(k + ' deve ser ajustada nos campos do serviço.');
        continue;
      }
      if (s.type === 'open-webui' && s.target && k === 'OLLAMA_BASE_URL') {
        err.push(k + ' deve ser ajustada na conexão Ollama.');
        continue;
      }
      if (Object.hasOwn(out, k)) {
        err.push('Variável duplicada: ' + k);
        continue;
      }
      out[k] = raw.slice(p + 1);
    }
    return { out, err };
  }
  function validate(p) {
    let errors = [];
    const add = (s, m) => errors.push(s.name + ': ' + m);
    if (!slug.test(p.project))
      errors.push('Nome do projeto inválido. Use minúsculas, números, - ou _.');
    if (!svc.test(p.network)) errors.push('Nome de rede inválido.');
    if (!p.services.length) errors.push('Adicione pelo menos um serviço.');
    const names = new Set(),
      ports = new Set(),
      volumes = new Set();
    for (const s of p.services) {
      if (!svc.test(s.name)) add(s, 'nome de serviço inválido.');
      if (names.has(s.name)) add(s, 'nome duplicado.');
      names.add(s.name);
      if (!validImage(s.image)) add(s, 'informe uma imagem Docker válida.');
      if (s.publish) {
        const t = TYPES[s.type];
        if (!validPort(s.hostPort) || !validPort(s.port))
          add(s, 'portas devem estar entre 1 e 65535.');
        const extra = parseExtraPorts(s);
        for (const err of extra.err) add(s, err);
        for (const x of [{ host: Number(s.hostPort), protocol: 'tcp' }, ...extra.ports]) {
          const key = x.host + ':' + x.protocol;
          if (ports.has(key)) add(s, 'porta do computador já usada.');
          ports.add(key);
        }
        if (t.localOnly && s.bind === 'all')
          add(s, 'este modelo local não deve ser publicado em todas as interfaces.');
      }
      if (s.persist) {
        if (!svc.test(s.volume) || !s.mount.startsWith('/') || s.mount.includes(':'))
          add(s, 'volume ou caminho interno inválido.');
        if (volumes.has(s.volume)) add(s, 'nome de volume duplicado; escolha outro.');
        volumes.add(s.volume);
      }
      if (
        (['postgres', 'mysql', 'mariadb', 'pgadmin', 'mongo', 'rabbitmq'].includes(s.type) ||
          TYPES[s.type].userEnv ||
          TYPES[s.type].compoundEnv) &&
        !s.username.trim()
      )
        add(s, 'informe o usuário.');
      if (['mysql', 'mariadb'].includes(s.type) && s.username.toLowerCase() === 'root')
        add(s, 'use um usuário diferente de root.');
      if (TYPES[s.type].database && !s.database.trim()) add(s, 'informe o banco.');
      if (s.type === 'pgadmin' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.username))
        add(s, 'informe um e-mail válido.');
      if (
        ['postgres', 'mysql', 'mariadb', 'pgadmin', 'mongo', 'rabbitmq', 'sqlserver'].includes(
          s.type,
        ) ||
        ((s.type === 'redis' || TYPES[s.type].redisLike) && s.auth) ||
        TYPES[s.type].passwordEnv ||
        TYPES[s.type].compoundEnv
      ) {
        if (!s.password.trim()) add(s, 'informe uma senha.');
        if (
          (s.type === 'redis' || TYPES[s.type].redisLike) &&
          (/\s/.test(s.password) || s.password.startsWith('--') || s.password === '-')
        )
          add(
            s,
            'a senha Redis não pode conter espaços, ser apenas - ou começar com -- neste modelo.',
          );
      }
      if (['mysql', 'mariadb'].includes(s.type) && !s.rootPassword.trim())
        add(s, 'informe a senha root.');
      if (
        (s.type === 'redis' || TYPES[s.type].redisLike) &&
        s.publish &&
        s.bind === 'all' &&
        !s.auth
      )
        add(s, 'ative autenticação antes de disponibilizar o Redis em todas as interfaces.');
      const model = TYPES[s.type];
      if (model.passwordPrefix && !s.password.startsWith(model.passwordPrefix))
        add(s, 'a chave deve começar com ' + model.passwordPrefix + '.');
      if (
        s.type === 'open-webui' &&
        s.target &&
        !p.services.some((x) => x.id === s.target && x.type === 'ollama')
      )
        add(s, 'selecione um serviço Ollama válido.');
      if (model.minPassword && s.password.length < model.minPassword)
        add(s, 'senha/chave deve ter ao menos ' + model.minPassword + ' caracteres.');
      if (
        model.strongPassword &&
        [/[A-Z]/, /[a-z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(s.password)).length < 4
      )
        add(s, 'senha deve conter maiúscula, minúscula, número e símbolo.');
      if (model.tokenEnv && !s.rootPassword.trim()) add(s, 'informe o token administrativo.');
      if (s.type === 'sqlserver') {
        const pw = s.password;
        if (
          pw.length < 8 ||
          pw.length > 128 ||
          [/[A-Z]/, /[a-z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(pw)).length < 3
        )
          add(s, 'senha SA: entre 8 e 128 caracteres e 3 classes de caracteres.');
        if (!s.eula) add(s, 'confirme os termos de licença do SQL Server.');
      }
      if (
        s.type === 'postgres' &&
        /(?:^|:)18(?:[.\-]|$)/.test(s.image) &&
        s.mount === '/var/lib/postgresql/data' &&
        s.persist
      )
        add(s, 'PostgreSQL 18: use /var/lib/postgresql como caminho do volume.');
      for (const e of extraEnv(s).err) add(s, e);
      if (
        [s.username, s.database, s.password, s.rootPassword, s.env, s.command, s.mount].some((v) =>
          v.includes('\0'),
        )
      )
        add(s, 'os campos não podem conter o caractere NUL.');
    }
    const map = new Map(p.services.map((s) => [s.id, s]));
    let seen = new Set(),
      active = new Set();
    function dfs(i) {
      if (active.has(i)) return true;
      if (seen.has(i) || !map.has(i)) return false;
      seen.add(i);
      active.add(i);
      const node = map.get(i),
        links = [...node.deps];
      if (['adminer', 'open-webui'].includes(node.type) && node.target) links.push(node.target);
      for (const j of links) if (dfs(j)) return true;
      active.delete(i);
      return false;
    }
    if (p.services.some((s) => dfs(s.id)))
      errors.push('Dependências circulares: remova um dos vínculos.');
    return errors;
  }
  const q = (v) =>
    JSON.stringify(String(v).replace(/\$/g, () => '$$')).replace(
      /[\u0085\u2028\u2029]/g,
      (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'),
    );
  function build(p, mask = false) {
    if (!p.services.length) return '# Adicione um serviço ao projeto.\n';
    let lines = ['name: ' + q(p.project), '', 'services:'];
    const vol = [];
    const pws = (s) => (mask ? '••••••••' : s);
    for (const s of p.services) {
      const t = TYPES[s.type],
        env = Object.create(null);
      let cmd = [];
      const secret = (key, value) => (env[key] = pws(value));
      lines.push('  ' + q(s.name) + ':', '    image: ' + q(s.image));
      if (s.container) lines.push('    container_name: ' + q(p.project + '-' + s.name));
      if (t.gpu && s.gpus) lines.push('    gpus: all');
      if (s.restart !== 'no') lines.push('    restart: ' + q(s.restart));
      switch (s.type) {
        case 'postgres':
          env.POSTGRES_USER = s.username;
          secret('POSTGRES_PASSWORD', s.password);
          env.POSTGRES_DB = s.database;
          break;
        case 'mysql':
        case 'mariadb': {
          const prefix = s.type === 'mysql' ? 'MYSQL' : 'MARIADB';
          secret(prefix + '_ROOT_PASSWORD', s.rootPassword);
          env[prefix + '_DATABASE'] = s.database;
          env[prefix + '_USER'] = s.username;
          secret(prefix + '_PASSWORD', s.password);
          break;
        }
        case 'sqlserver':
          env.ACCEPT_EULA = s.eula ? 'Y' : 'N';
          env.MSSQL_PID = s.edition;
          secret('MSSQL_SA_PASSWORD', s.password);
          break;
        case 'redis':
        case 'valkey':
          cmd = [s.type === 'redis' ? 'redis-server' : 'valkey-server'];
          if (s.appendonly) cmd.push('--appendonly', 'yes');
          if (s.auth) cmd.push('--requirepass', pws(s.password));
          break;
        case 'pgadmin':
          env.PGADMIN_DEFAULT_EMAIL = s.username;
          secret('PGADMIN_DEFAULT_PASSWORD', s.password);
          break;
        case 'mongo':
          env.MONGO_INITDB_ROOT_USERNAME = s.username;
          secret('MONGO_INITDB_ROOT_PASSWORD', s.password);
          break;
        case 'rabbitmq':
          env.RABBITMQ_DEFAULT_USER = s.username;
          secret('RABBITMQ_DEFAULT_PASS', s.password);
          break;
        case 'adminer': {
          const target = p.services.find((x) => x.id === s.target);
          if (target) env.ADMINER_DEFAULT_SERVER = target.name;
          break;
        }
      }
      if (t.generic) {
        if (t.userEnv) env[t.userEnv] = s.username;
        if (t.passwordEnv) secret(t.passwordEnv, s.password);
        if (t.databaseEnv) env[t.databaseEnv] = s.database;
        if (t.tokenEnv) secret(t.tokenEnv, s.rootPassword);
        if (t.compoundEnv) env[t.compoundEnv] = s.username + '/' + pws(s.password);
      }
      if (s.type === 'open-webui' && s.target) {
        const target = p.services.find((x) => x.id === s.target && x.type === 'ollama');
        if (target) env.OLLAMA_BASE_URL = 'http://' + target.name + ':' + target.port;
      }
      for (const [k, v] of Object.entries(extraEnv(s).out)) env[k] = mask ? '••••••••' : v;
      if (Object.keys(env).length) {
        lines.push('    environment:');
        for (const [k, v] of Object.entries(env)) lines.push('      ' + q(k) + ': ' + q(v));
      }
      if ((s.type === 'custom' || (t.generic && !t.redisLike)) && s.command.trim())
        cmd = s.command
          .split(/\r?\n/)
          .filter((x) => x.length)
          .map((x) => (mask ? '••••••••' : x));
      if (cmd.length) lines.push('    command: [' + cmd.map(q).join(', ') + ']');
      if (s.publish) {
        const bind = s.bind === '127.0.0.1' ? '127.0.0.1:' : '';
        lines.push('    ports:', '      - ' + q(bind + s.hostPort + ':' + s.port));
        for (const x of parseExtraPorts(s).ports)
          lines.push(
            '      - ' + q(bind + x.host + ':' + x.port + (x.protocol === 'udp' ? '/udp' : '')),
          );
      }
      if (s.persist) {
        lines.push('    volumes:', '      - ' + q(s.volume + ':' + s.mount));
        vol.push(s.volume);
      }
      let deps = s.deps.map((i) => p.services.find((x) => x.id === i)).filter(Boolean);
      if (['adminer', 'open-webui'].includes(s.type) && s.target) {
        const target = p.services.find((x) => x.id === s.target);
        if (target && !deps.some((x) => x.id === target.id)) deps.push(target);
      }
      if (deps.length) {
        lines.push('    depends_on:');
        deps.forEach((d) => lines.push('      - ' + q(d.name)));
      }
      lines.push('    networks:', '      - ' + q(p.network), '');
    }
    lines.push('networks:', '  ' + q(p.network) + ':', '    driver: bridge');
    if (vol.length) {
      lines.push('', 'volumes:');
      [...new Set(vol)].forEach((v) => lines.push('  ' + q(v) + ': {}'));
    }
    return lines.join('\n') + '\n';
  }
  const api = {
    TYPES,
    groups: catalog.groups,
    make,
    password,
    build,
    validate,
    validImage,
    parseExtraPorts,
  };
  if (typeof module !== 'undefined') module.exports = api;
  else root.ComposeCore = api;
})(globalThis);
