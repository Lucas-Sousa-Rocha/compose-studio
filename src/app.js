'use strict';
const C = ComposeCore,
  W = ComposeWindows,
  $ = (id) => document.getElementById(id),
  esc = (x) =>
    String(x ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
const state = { project: 'meu-projeto', network: 'app-network', services: [], selected: null };
function icon(t) {
  const key =
    t.glyph ||
    {
      PG: 'db',
      MY: 'db',
      SQL: 'db',
      MA: 'db',
      MG: 'db',
      RD: 'layers',
      PA: 'panel',
      AD: 'panel',
      NG: 'server',
      MQ: 'branch',
    }[t.icon] ||
    'box';
  return (
    '<span class="icon" aria-hidden="true"><svg class="ui-icon"><use href="#ico-' +
    key +
    '"/></svg></span>'
  );
}
function toast(m) {
  $('toast').textContent = m;
  $('toast').classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => $('toast').classList.remove('show'), 2600);
}
function add(type, select = true) {
  const s = C.make(type, state.services, state.project);
  if (type === 'adminer') {
    const t = state.services.find((x) => ['postgres', 'mysql', 'mariadb'].includes(x.type));
    if (t) s.target = t.id;
  }
  if (type === 'open-webui') {
    const ollama = state.services.find((x) => x.type === 'ollama');
    if (ollama) s.target = ollama.id;
  }
  state.services.push(s);
  if (select) state.selected = s.id;
  return s;
}
function preset(name, confirmChange = true) {
  if (
    state.services.length &&
    confirmChange &&
    !confirm('Substituir os serviços atuais por este modelo?')
  )
    return;
  state.services = [];
  state.selected = null;
  if (name === 'spring') {
    const pg = add('postgres', false);
    pg.hostPort = '5433';
    add('redis', false);
    const adm = add('pgadmin', false);
    adm.deps = [pg.id];
    state.selected = pg.id;
  } else if (name === 'mysql') {
    const db = add('mysql', false),
      ad = add('adminer', false);
    ad.target = db.id;
    state.selected = db.id;
  } else if (name === 'sql') add('sqlserver');
  else if (name === 'local-ai') {
    const ollama = add('ollama', false);
    ollama.publish = false;
    add('open-webui');
  }
  renderAll();
}
function field(
  label,
  key,
  value,
  { type = 'text', help = '', full = false, placeholder = '', readOnly = false } = {},
) {
  return (
    '<div class="field ' +
    (full ? 'span2' : '') +
    '"><label for="f-' +
    key +
    '">' +
    esc(label) +
    '</label><input id="f-' +
    key +
    '" data-key="' +
    key +
    '" type="' +
    type +
    '" value="' +
    esc(value) +
    '" placeholder="' +
    esc(placeholder) +
    '" autocomplete="off" spellcheck="false" ' +
    (readOnly ? 'readonly' : '') +
    '>' +
    (help ? '<small>' + esc(help) + '</small>' : '') +
    '</div>'
  );
}
function pw(label, key, val, help = '') {
  return (
    '<div class="field"><label for="f-' +
    key +
    '">' +
    esc(label) +
    '</label><div class="password-wrap"><input id="f-' +
    key +
    '" data-key="' +
    key +
    '" type="password" autocomplete="new-password" value="' +
    esc(val) +
    '"><button type="button" data-action="reveal" data-field="' +
    key +
    '" title="Mostrar senha">Ver</button><button type="button" data-action="generate" data-field="' +
    key +
    '" title="Gerar senha forte">Gerar</button></div>' +
    (help ? '<small>' + esc(help) + '</small>' : '') +
    '</div>'
  );
}
function sel(label, key, val, opts, help = '') {
  return (
    '<div class="field"><label for="f-' +
    key +
    '">' +
    esc(label) +
    '</label><select id="f-' +
    key +
    '" data-key="' +
    key +
    '">' +
    opts
      .map(
        ([v, n]) =>
          '<option value="' +
          esc(v) +
          '" ' +
          (v === val ? 'selected' : '') +
          '>' +
          esc(n) +
          '</option>',
      )
      .join('') +
    '</select>' +
    (help ? '<small>' + esc(help) + '</small>' : '') +
    '</div>'
  );
}
function check(label, key, val) {
  return (
    '<label class="check"><input type="checkbox" data-key="' +
    key +
    '" ' +
    (val ? 'checked' : '') +
    '> ' +
    esc(label) +
    '</label>'
  );
}
function area(label, key, value, placeholder, help) {
  return (
    '<div class="field span2"><label for="f-' +
    key +
    '">' +
    esc(label) +
    '</label><textarea id="f-' +
    key +
    '" data-key="' +
    key +
    '" placeholder="' +
    esc(placeholder) +
    '" autocomplete="off" spellcheck="false">' +
    esc(value) +
    '</textarea><small>' +
    esc(help) +
    '</small></div>'
  );
}
function selected() {
  return state.services.find((s) => s.id === state.selected);
}
function renderList() {
  $('serviceList').innerHTML = state.services.length
    ? state.services
        .map(
          (s) =>
            '<div class="service-row ' +
            (s.id === state.selected ? 'active' : '') +
            '"><button class="select-service" data-select="' +
            s.id +
            '" aria-pressed="' +
            (s.id === state.selected) +
            '">' +
            icon(C.TYPES[s.type]) +
            '<span class="service-info"><strong>' +
            esc(s.name) +
            '</strong><small>' +
            esc(s.image || 'Imagem não definida') +
            '</small></span></button><span class="service-port">' +
            (s.publish ? esc(s.hostPort) + ':' + esc(s.port) : 'Interno') +
            '</span><button class="icon-btn" data-remove="' +
            s.id +
            '" aria-label="Remover ' +
            esc(s.name) +
            '" title="Remover">×</button></div>',
        )
        .join('')
    : '<div class="empty">Seu projeto está vazio. Escolha um serviço acima.</div>';
  $('serviceCount').textContent =
    state.services.length + ' ativo' + (state.services.length === 1 ? '' : 's');
  $('statServices').textContent = state.services.length;
  $('statVolumes').textContent = state.services.filter((s) => s.persist).length;
}
function renderConfig() {
  const s = selected();
  if (!s) {
    $('configContent').innerHTML =
      '<div class="empty">Adicione ou selecione um serviço para configurar.</div>';
    return;
  }
  const t = C.TYPES[s.type];
  let auth = '';
  if (['postgres', 'mysql', 'mariadb', 'pgadmin', 'mongo', 'rabbitmq'].includes(s.type)) {
    auth += field(s.type === 'pgadmin' ? 'E-mail de acesso' : 'Usuário', 'username', s.username);
    auth += pw('Senha', 'password', s.password);
  }
  if (t.generic && !t.redisLike) {
    if (t.userEnv || t.compoundEnv || t.readOnlyUser)
      auth += field(t.userLabel || 'Usuário', 'username', s.username, {
        readOnly: !!t.readOnlyUser,
      });
    if (t.passwordEnv || t.compoundEnv)
      auth += pw(
        t.passwordLabel || 'Senha',
        'password',
        s.password,
        t.minPassword ? 'Mínimo ' + t.minPassword + ' caracteres.' : '',
      );
    if (t.tokenEnv) auth += pw('Token administrativo', 'rootPassword', s.rootPassword);
  }
  if (t.database) auth += field(t.databaseLabel || 'Nome do banco', 'database', s.database);
  if (['mysql', 'mariadb'].includes(s.type))
    auth += pw('Senha do root', 'rootPassword', s.rootPassword);
  if (s.type === 'sqlserver') {
    auth +=
      field('Login inicial', 'username', 'sa', {
        readOnly: true,
        help: 'Crie bancos e logins adicionais via SQL após iniciar.',
      }) +
      pw('Senha SA', 'password', s.password, 'De 8 a 128 caracteres, com 3 tipos de caracteres.');
    auth += sel('Edição', 'edition', s.edition, [
      ['Developer', 'Developer (desenvolvimento/teste)'],
      ['Express', 'Express'],
      ['Standard', 'Standard (licença)'],
      ['Enterprise', 'Enterprise (licença)'],
    ]);
    auth +=
      '<div class="field span2"><div class="note warning">SQL Server em container Linux exige arquitetura e recursos compatíveis. A edição Developer não é licenciada para produção.</div>' +
      check('Li e aceito os termos da licença da Microsoft SQL Server.', 'eula', s.eula) +
      '<a href="https://learn.microsoft.com/sql/linux/quickstart-install-connect-docker" target="_blank" rel="noopener">Consultar instruções e licença</a></div>';
  }
  if (s.type === 'redis' || t.redisLike) {
    auth +=
      '<div class="span2">' +
      check('Exigir autenticação (usuário default)', 'auth', s.auth) +
      check('Ativar persistência AOF', 'appendonly', s.appendonly) +
      '</div>';
    if (s.auth) auth += pw('Senha Redis', 'password', s.password);
  }
  if (s.type === 'adminer') {
    auth += sel(
      'Servidor padrão',
      'target',
      s.target,
      [
        ['', 'Escolher no login'],
        ...state.services
          .filter((x) => ['postgres', 'mysql', 'mariadb'].includes(x.type))
          .map((x) => [x.id, x.name]),
      ],
      'Use as credenciais do banco selecionado.',
    );
  }
  if (s.type === 'open-webui') {
    auth += sel(
      'Servidor Ollama',
      'target',
      s.target,
      [
        ['', 'Configurar manualmente'],
        ...state.services.filter((x) => x.type === 'ollama').map((x) => [x.id, x.name]),
      ],
      'Gera OLLAMA_BASE_URL e a dependência no mesmo projeto.',
    );
  }
  if (s.type === 'pgadmin') {
    auth +=
      '<div class="span2 note">No pgAdmin, registre o servidor usando o nome do serviço PostgreSQL (por exemplo, postgres), porta 5432 e credenciais do banco. O login do pgAdmin é separado.</div>';
  }
  let dep =
    state.services
      .filter((x) => x.id !== s.id)
      .map(
        (x) =>
          '<label class="check"><input type="checkbox" data-dep="' +
          x.id +
          '" ' +
          (s.deps.includes(x.id) ? 'checked' : '') +
          '> ' +
          esc(x.name) +
          '</label>',
      )
      .join('') || '<p class="muted">Adicione outros serviços para criar dependências.</p>';
  $('configContent').innerHTML =
    '<div class="config-title">' +
    icon(t) +
    '<div><h2>Configurar ' +
    esc(t.name) +
    '</h2><small>Identidade, acesso e recursos do container</small></div></div>' +
    (t.note
      ? '<div class="note template-note">' +
        esc(t.note) +
        (t.docs
          ? ' <a href="' + esc(t.docs) + '" target="_blank" rel="noopener">Documentação oficial</a>'
          : '') +
        '</div>'
      : '') +
    '<div class="form-grid">' +
    field('Nome do serviço', 'name', s.name) +
    field('Imagem e versão', 'image', s.image, { placeholder: 'imagem:tag' }) +
    sel('Reinicialização', 'restart', s.restart, [
      ['unless-stopped', 'unless-stopped'],
      ['always', 'always'],
      ['on-failure', 'on-failure'],
      ['no', 'Não reiniciar'],
    ]) +
    '<div class="field">' +
    check('Nome explícito do container', 'container', s.container) +
    '<small>Opcional: projeto-serviço.</small></div>' +
    (t.gpu
      ? '<div class="field span2">' +
        check('Disponibilizar GPUs NVIDIA ao container', 'gpus', s.gpus) +
        '<small>Requer Docker Compose 2.30+ e runtime NVIDIA configurado no host.</small></div>'
      : '') +
    '</div>' +
    (auth
      ? '<div class="divider">Credenciais e opções</div><div class="form-grid">' + auth + '</div>'
      : '') +
    '<div class="divider">Rede e portas</div><div class="form-grid"><div class="span2">' +
    check('Publicar porta no computador', 'publish', s.publish) +
    '</div>' +
    (s.publish
      ? field('Porta no computador', 'hostPort', s.hostPort, { type: 'number' }) +
        field('Porta interna do container', 'port', s.port, {
          type: 'number',
          readOnly: s.type !== 'custom' && !t.generic,
        }) +
        area(
          'Portas adicionais (opcional)',
          'extraPorts',
          s.extraPorts,
          '15672:15672\n53:53/udp',
          'Uma porta por linha: HOST:CONTAINER ou HOST:CONTAINER/udp. Mesma disponibilidade da porta principal.',
        ) +
        sel('Disponibilidade', 'bind', s.bind, [
          ['127.0.0.1', 'Somente localhost (recomendado)'],
          ['all', 'Todas as interfaces'],
        ]) +
        '<div class="field"><small>Em produção, exponha somente o necessário. O firewall deve ser configurado separadamente.</small></div>'
      : '<div class="span2 note">Sem porta publicada. Outros serviços da rede podem conectar pelo nome e porta interna.</div>') +
    '</div><div class="divider">Armazenamento</div><div class="form-grid"><div class="span2">' +
    check('Persistir dados em volume Docker', 'persist', s.persist) +
    '</div>' +
    (s.persist
      ? field('Nome do volume', 'volume', s.volume) + field('Caminho interno', 'mount', s.mount)
      : '') +
    '</div><div class="divider">Dependências</div><div class="dep-grid">' +
    dep +
    '</div><small class="muted">depends_on define ordem de início, não garante que o serviço esteja pronto.</small><div class="divider">Avançado</div><div class="form-grid">' +
    area(
      'Variáveis adicionais (opcional)',
      'env',
      s.env,
      'CHAVE=valor\nOUTRA=valor',
      'Uma variável por linha. Valores literais; não são lidos do .env.',
    ) +
    (s.type === 'custom' || (t.generic && !t.redisLike)
      ? area(
          'Comando (opcional)',
          'command',
          s.command,
          'executavel\n--argumento',
          'Uma palavra ou argumento por linha; gera uma lista YAML.',
        )
      : '') +
    '</div>';
}
function renderOutput() {
  $('sidebarProject').textContent = state.project || 'Sem nome';
  let errors = C.validate(state);
  $('validBadge').textContent = errors.length ? 'Revisar' : 'Válido';
  $('validBadge').classList.toggle('bad', !!errors.length);
  $('issues').innerHTML = errors.map((e) => '<div>' + esc(e) + '</div>').join('');
  let out = C.build(state, $('mask').checked);
  $('yaml').innerHTML = out
    .trimEnd()
    .split('\n')
    .map((line) => {
      const escaped = esc(line);
      if (line.trim().startsWith('#')) return '<span class="yaml-comment">' + escaped + '</span>';
      return escaped.replace(
        /^([ ]*)([^:]+)(:)(.*)$/,
        (m, a, b, c, d) =>
          a +
          '<span class="yaml-key">' +
          b +
          '</span>' +
          c +
          '<span class="yaml-str">' +
          d +
          '</span>',
      );
    })
    .join('\n');
  $('numbers').textContent = out
    .trimEnd()
    .split('\n')
    .map((_, i) => i + 1)
    .join('\n');
  $('copy').disabled = $('download').disabled = !!errors.length;
  const commandAvailable = !errors.length && !!W.command(C.build(state));
  $('copyCmd').disabled = !commandAvailable;
  $('downloadCmd').disabled = !!errors.length;
  $('cmdHelp').textContent = errors.length
    ? 'Corrija as pendências do Compose para exportar.'
    : commandAvailable
      ? 'Abra o CMD na pasta do projeto, cole e execute o comando. Requer Docker Compose e PowerShell do Windows. Não substitui um docker-compose.yml existente.'
      : 'O projeto excede o tamanho permitido para uma linha no CMD. Baixe o .cmd e execute na pasta do projeto. Não substitui um docker-compose.yml existente.';

  $('connections').innerHTML = state.services.length
    ? state.services
        .map(
          (s) =>
            '<div class="conn-row"><div class="conn-head">' +
            icon(C.TYPES[s.type]) +
            esc(s.name) +
            '</div><div class="conn-details"><div>Dentro do Docker<code>' +
            (C.TYPES[s.type].baseImage && !s.publish
              ? 'Configure a porta da aplicação'
              : esc(s.name) + ':' + esc(s.port)) +
            '</code></div><div>No seu computador<code>' +
            (s.publish
              ? C.TYPES[s.type].webPath
                ? 'http://localhost:' + esc(s.hostPort) + esc(C.TYPES[s.type].webPath)
                : 'localhost:' + esc(s.hostPort)
              : 'Não publicada') +
            '</code></div>' +
            (s.publish && C.parseExtraPorts(s).ports.length
              ? '<div class="span2">Portas adicionais<code>' +
                esc(
                  C.parseExtraPorts(s)
                    .ports.map(
                      (x) =>
                        'localhost:' + x.host + ' → ' + s.name + ':' + x.port + '/' + x.protocol,
                    )
                    .join(' · '),
                ) +
                '</code></div>'
              : '') +
            (s.username ? '<div>Usuário<code>' + esc(s.username) + '</code></div>' : '') +
            (s.database ? '<div>Banco<code>' + esc(s.database) + '</code></div>' : '') +
            (s.type === 'redis' || C.TYPES[s.type].redisLike
              ? '<div>Usuário<code>' + (s.auth ? 'default' : 'Sem autenticação') + '</code></div>'
              : '') +
            '</div></div>',
        )
        .join('')
    : '<div class="empty">Os endereços aparecem após adicionar serviços.</div>';
}
function renderAll() {
  renderList();
  renderConfig();
  renderOutput();
}
const pageSize = 12;
let catalogPage = 0;
function normalize(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}
function renderCatalog() {
  const query = normalize($('catalogSearch').value.trim()),
    category = $('catalogCategory').value;
  const all = Object.entries(C.TYPES);
  const entries = all.filter(
    ([k, t]) =>
      (!category || category === t.category) &&
      (!query ||
        normalize([k, t.name, t.image, t.desc, C.groups[t.category]].join(' ')).includes(query)),
  );
  const maxPage = Math.max(0, Math.ceil(entries.length / pageSize) - 1);
  catalogPage = Math.min(catalogPage, maxPage);
  const first = catalogPage * pageSize,
    visible = entries.slice(first, first + pageSize);
  $('catalogTotal').textContent = all.length - 1 + ' modelos + imagem personalizada';
  $('catalog').innerHTML = visible.length
    ? visible
        .map(
          ([type, t]) =>
            '<button class="catalog-item" data-add="' +
            type +
            '" aria-label="Adicionar ' +
            esc(t.name) +
            '" title="' +
            esc(t.image || 'Qualquer referência de imagem') +
            '">' +
            icon(t) +
            '<span><strong>' +
            esc(t.name) +
            '</strong><small>' +
            esc(t.image || 'Qualquer imagem Docker') +
            '</small></span><span class="add">+</span></button>',
        )
        .join('')
    : '<div class="empty catalog-empty">Nenhuma imagem no catálogo. Use o campo de imagem personalizada abaixo.</div>';
  $('catalogCount').textContent = entries.length
    ? 'Mostrando ' +
      (first + 1) +
      '–' +
      Math.min(first + pageSize, entries.length) +
      ' de ' +
      entries.length +
      ' opções'
    : 'Nenhum resultado';
  $('catalogPrev').disabled = catalogPage === 0;
  $('catalogNext').disabled = catalogPage >= maxPage;
}
for (const [key, label] of Object.entries(C.groups)) {
  $('catalogCategory').insertAdjacentHTML(
    'beforeend',
    '<option value="' + esc(key) + '">' + esc(label) + '</option>',
  );
}
$('catalogSearch').addEventListener('input', () => {
  catalogPage = 0;
  renderCatalog();
});
$('catalogCategory').addEventListener('change', () => {
  catalogPage = 0;
  renderCatalog();
});
$('catalogPrev').addEventListener('click', () => {
  catalogPage--;
  renderCatalog();
});
$('catalogNext').addEventListener('click', () => {
  catalogPage++;
  renderCatalog();
});
$('customImageForm').addEventListener('submit', (event) => {
  event.preventDefault();
  const image = $('customImage').value.trim(),
    error = $('customImageError');
  if (!C.validImage(image)) {
    error.textContent =
      'Informe uma referência válida, como nginx:alpine ou ghcr.io/equipe/app:1.0.';
    $('customImage').focus();
    return;
  }
  error.textContent = '';
  const match = Object.entries(C.TYPES).find(([, t]) => t.image === image);
  let s = add(match ? match[0] : 'custom');
  s.image = image;
  if (!match) {
    const base =
      image
        .split('@')[0]
        .split('/')
        .pop()
        .split(':')[0]
        .replace(/[^a-z0-9_.-]/g, '-') || 'custom';
    let name = base,
      i = 2;
    while (state.services.some((x) => x !== s && x.name === name)) name = base + '-' + i++;
    s.name = name;
    s.volume = name + '-data';
    s.publish = false;
    s.restart = 'no';
  }
  $('customImage').value = '';
  renderAll();
  toast('Imagem adicionada. Revise as configurações do serviço.');
});
$('customImage').addEventListener('input', () => {
  $('customImageError').textContent = '';
});
renderCatalog();
$('catalog').addEventListener('click', (e) => {
  const b = e.target.closest('[data-add]');
  if (!b) return;
  add(b.dataset.add);
  renderAll();
  toast(C.TYPES[b.dataset.add].name + ' adicionado');
});
document.querySelector('.presets').addEventListener('click', (e) => {
  const b = e.target.closest('[data-preset]');
  if (b) preset(b.dataset.preset);
});
$('project').addEventListener('input', (e) => {
  const before = state.project.replace(/[^a-zA-Z0-9_]/g, '_'),
    after = e.target.value.replace(/[^a-zA-Z0-9_]/g, '_');
  state.project = e.target.value;
  for (const svc of state.services)
    if (C.TYPES[svc.type].database && svc.database === before) svc.database = after;
  if ($('f-database') && selected()) $('f-database').value = selected().database;
  renderOutput();
});
$('network').addEventListener('input', (e) => {
  state.network = e.target.value;
  renderOutput();
});
$('serviceList').addEventListener('click', (e) => {
  const del = e.target.closest('[data-remove]'),
    selBtn = e.target.closest('[data-select]');
  if (del) {
    const id = del.dataset.remove;
    state.services = state.services.filter((s) => s.id !== id);
    for (const s of state.services) {
      s.deps = s.deps.filter((d) => d !== id);
      if (s.target === id) s.target = '';
    }
    if (state.selected === id) state.selected = state.services[0]?.id || null;
    renderAll();
  } else if (selBtn) {
    state.selected = selBtn.dataset.select;
    renderAll();
  }
});
$('config').addEventListener('input', (e) => {
  const s = selected(),
    el = e.target;
  if (!s) return;
  const key = el.dataset.key;
  if (el.dataset.dep) {
    if (el.checked && !s.deps.includes(el.dataset.dep)) s.deps.push(el.dataset.dep);
    else if (!el.checked) s.deps = s.deps.filter((d) => d !== el.dataset.dep);
    renderOutput();
    return;
  }
  if (!key) return;
  s[key] = el.type === 'checkbox' ? el.checked : el.value;
  if (['publish', 'persist', 'auth'].includes(key)) {
    renderConfig();
  }
  renderList();
  renderOutput();
});
$('config').addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b) return;
  const s = selected(),
    key = b.dataset.field,
    inp = $('f-' + key);
  if (b.dataset.action === 'reveal') {
    inp.type = inp.type === 'password' ? 'text' : 'password';
    b.textContent = inp.type === 'password' ? 'Ver' : 'Ocultar';
  } else if (b.dataset.action === 'generate') {
    s[key] = (key === 'password' ? C.TYPES[s.type].passwordPrefix || '' : '') + C.password();
    inp.value = s[key];
    renderOutput();
    toast('Senha gerada');
  }
});
$('mask').addEventListener('change', renderOutput);
$('reset').addEventListener('click', () => {
  if (state.services.length && !confirm('Limpar a configuração atual e iniciar um novo projeto?'))
    return;
  state.project = 'meu-projeto';
  state.network = 'app-network';
  state.services = [];
  catalogPage = 0;
  $('catalogSearch').value = '';
  $('catalogCategory').value = '';
  renderCatalog();
  state.selected = null;
  $('project').value = state.project;
  $('network').value = state.network;
  renderAll();
});
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const t = document.createElement('textarea');
    t.value = text;
    document.body.append(t);
    t.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
    } finally {
      t.remove();
    }
    return ok;
  }
}
function saveFile(contents, filename, type) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$('copy').addEventListener('click', async () => {
  if (C.validate(state).length) return;
  if (await copyText(C.build(state))) toast('YAML copiado, incluindo as senhas reais.');
  else toast('Não foi possível copiar; use Baixar.');
});
$('copyCmd').addEventListener('click', async () => {
  if (C.validate(state).length) return;
  const command = W.command(C.build(state));
  if (!command) {
    toast('Projeto longo: use Baixar .cmd.');
    return;
  }
  if (await copyText(command)) toast('Comando CMD copiado, incluindo as senhas reais.');
  else toast('Não foi possível copiar; use Baixar .cmd.');
});
$('downloadCmd').addEventListener('click', () => {
  if (C.validate(state).length) return;
  saveFile(W.script(C.build(state)), 'iniciar-compose.cmd', 'application/octet-stream');
  toast('Script CMD pronto para uso.');
});
$('download').addEventListener('click', () => {
  if (C.validate(state).length) return;
  saveFile(C.build(state), 'docker-compose.yml', 'application/yaml;charset=utf-8');
  toast('Arquivo pronto para uso.');
});
function syncNavigation() {
  const hash = location.hash || '#overview';
  for (const link of document.querySelectorAll('.nav a')) {
    if (link.getAttribute('href') === hash) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('hashchange', syncNavigation);
syncNavigation();
preset('spring', false);
