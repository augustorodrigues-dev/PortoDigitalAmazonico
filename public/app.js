// === ESTADO ===
const estado = {
  produtorAtual: null,
  empreendedorAtual: null,
  produtores: [],
  empreendedores: []
};

// === NAVEGACAO ===
function irPara(id) {
  document.querySelectorAll('.tela').forEach(t => t.classList.remove('ativa'));
  document.getElementById(id).classList.add('ativa');
  window.scrollTo(0, 0);
  if (id === 'tela-produtor-login')     carregarProdutores();
  if (id === 'tela-empreendedor-login') carregarEmpreendedores();
}

// === API ===
async function api(url, method = 'GET', body = null) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (body) opts.body = JSON.stringify(body);
  const r = await fetch(url, opts);
  return r.json();
}

// === UTIL ===
function inicial(nome) {
  return (nome || '?').charAt(0).toUpperCase();
}

function fmtBRL(v) {
  return 'R$ ' + Number(v).toFixed(2).replace('.', ',');
}

// === PRODUTORES ===
async function carregarProdutores() {
  estado.produtores = await api('/api/produtores');
  const el = document.getElementById('lista-produtores');
  if (!estado.produtores.length) {
    el.innerHTML = '<div class="msg-vazia">Nenhum produtor cadastrado ainda.</div>';
    return;
  }
  el.innerHTML = estado.produtores.map(p => `
    <div class="card-selecao" onclick="selecionarProdutor(${p.id})">
      <div class="card-inicial">${inicial(p.nome)}</div>
      <div class="card-sel-info">
        <strong>${p.nome}</strong>
        <span>${p.regiao} &mdash; ${p.produtos.length} produto(s)</span>
      </div>
      <span class="card-seta">></span>
    </div>
  `).join('');
}

function selecionarProdutor(id) {
  estado.produtorAtual = estado.produtores.find(p => p.id === id);
  document.getElementById('produtor-titulo').textContent = estado.produtorAtual.nome;
  irPara('tela-painel-produtor');
  renderizarEstoque();
  carregarPedidosProdutor();
}

async function cadastrarProdutor() {
  const nome   = document.getElementById('np-nome').value.trim();
  const regiao = document.getElementById('np-regiao').value.trim();
  if (!nome || !regiao) { alert('Preencha nome e regiao.'); return; }
  const novo = await api('/api/produtores', 'POST', { nome, regiao });
  if (novo.erro) { alert(novo.erro); return; }
  estado.produtorAtual = novo;
  estado.produtores.push(novo);
  document.getElementById('produtor-titulo').textContent = novo.nome;
  document.getElementById('np-nome').value = '';
  document.getElementById('np-regiao').value = '';
  irPara('tela-painel-produtor');
  renderizarEstoque();
  carregarPedidosProdutor();
}

// === ESTOQUE DO PRODUTOR ===
function renderizarEstoque() {
  const lista = document.getElementById('estoque-lista');
  const prods = estado.produtorAtual.produtos;
  if (!prods.length) {
    lista.innerHTML = '<div class="msg-vazia">Nenhum produto em estoque.</div>';
    return;
  }
  lista.innerHTML = prods.map(p => {
    const baixo = p.estoque < 20;
    return `
      <div class="card-produto">
        <div class="prod-letra">${inicial(p.nome)}</div>
        <div class="prod-info">
          <span class="prod-nome">${p.nome}</span>
          <span class="prod-preco">${fmtBRL(p.preco)} / ${p.unidade}</span>
          <span class="prod-estoque ${baixo ? 'baixo' : ''}">
            Estoque: ${p.estoque} ${p.unidade}(s)${baixo ? ' - BAIXO' : ''}
          </span>
        </div>
      </div>
    `;
  }).join('');
}

async function cadastrarProduto() {
  const nome    = document.getElementById('prod-nome').value.trim();
  const unidade = document.getElementById('prod-unidade').value;
  const preco   = parseFloat(document.getElementById('prod-preco').value);
  const estoque = parseInt(document.getElementById('prod-estoque').value);

  if (!nome || isNaN(preco) || isNaN(estoque) || estoque < 1) {
    alert('Preencha todos os campos corretamente.');
    return;
  }

  const novoProd = await api(`/api/produtores/${estado.produtorAtual.id}/produtos`, 'POST',
    { nome, unidade, preco, estoque });
  if (novoProd.erro) { alert(novoProd.erro); return; }

  estado.produtorAtual.produtos.push(novoProd);

  document.getElementById('prod-nome').value = '';
  document.getElementById('prod-preco').value = '';
  document.getElementById('prod-estoque').value = '';
  renderizarEstoque();
  mostrarToast('Produto cadastrado com sucesso.');
}

// === PEDIDOS DO PRODUTOR ===
async function carregarPedidosProdutor() {
  const todos = await api('/api/pedidos');
  const meus  = todos.filter(p => p.produtorId === estado.produtorAtual.id && p.etapa !== 'recusado');

  const aguardando  = meus.filter(p => p.etapa === 'aguardando_aceite');
  const emAndamento = meus.filter(p => p.etapa === 'aguardando_rota');
  const concluidos  = meus.filter(p => p.etapa === 'concluido');

  const badge = document.getElementById('badge-pedidos');
  badge.textContent = aguardando.length || '';
  badge.style.display = aguardando.length ? 'flex' : 'none';

  renderizarPedidosProdutor('prod-pedidos-aguardando', aguardando, 'aceite');
  renderizarPedidosProdutor('prod-pedidos-andamento', emAndamento, 'rota');
  renderizarPedidosProdutor('prod-pedidos-concluidos', concluidos, 'concluido');
}

function renderizarPedidosProdutor(elId, lista, tipo) {
  const el = document.getElementById(elId);
  if (!lista.length) {
    const msgs = {
      aceite:   'Nenhum pedido aguardando aceite.',
      rota:     'Nenhum pedido aguardando rota.',
      concluido:'Nenhuma transacao concluida.'
    };
    el.innerHTML = `<div class="msg-vazia">${msgs[tipo]}</div>`;
    return;
  }
  el.innerHTML = lista.map(p => {
    let acoes = '';
    if (tipo === 'aceite') {
      acoes = `
        <div class="acoes-pedido">
          <button class="btn-aceitar" onclick="aceitarPedido(${p.id})">Aceitar</button>
          <button class="btn-recusar" onclick="recusarPedido(${p.id})">Recusar</button>
        </div>`;
    } else if (tipo === 'rota') {
      acoes = `
        <div class="acoes-pedido">
          <button class="btn-aceitar" onclick="abrirModalRota(${p.id})">Registrar Rota</button>
        </div>`;
    }
    return `
      <div class="card-pedido" id="pedido-${p.id}">
        <div class="pedido-header">
          <div class="prod-letra">${inicial(p.produtoNome)}</div>
          <div class="prod-info">
            <span class="prod-nome">${p.produtoNome}</span>
            <span class="prod-preco">${p.quantidade} ${p.unidade}(s) &mdash; ${fmtBRL(p.total)}</span>
            <span class="prod-estoque">Empreendedor: ${p.empreendedorNome}</span>
            ${p.rota ? `<span class="prod-estoque">Rota: ${p.rota}</span>` : ''}
          </div>
          ${tipo === 'concluido' ? '<span class="badge badge-concluido">Concluido</span>' : ''}
          ${tipo === 'rota'      ? '<span class="badge badge-andamento">Aceito</span>' : ''}
          ${tipo === 'aceite'    ? '<span class="badge badge-espera">Novo pedido</span>' : ''}
        </div>
        ${acoes}
      </div>
    `;
  }).join('');
}

async function aceitarPedido(id) {
  const r = await api(`/api/pedidos/${id}/aceitar`, 'POST');
  if (r.erro) { alert(r.erro); return; }
  await carregarPedidosProdutor();
  mostrarToast('Pedido aceito. Registre a rota quando estiver pronto.');
}

async function recusarPedido(id) {
  if (!confirm('Confirmar recusa do pedido? O estoque sera devolvido.')) return;
  const r = await api(`/api/pedidos/${id}/recusar`, 'POST');
  if (r.erro) { alert(r.erro); return; }
  await carregarPedidosProdutor();
  mostrarToast('Pedido recusado.');
}

// === MODAL ROTA ===
let pedidoRotaId = null;

function abrirModalRota(id) {
  pedidoRotaId = id;
  document.getElementById('modal-rota').classList.remove('oculto');
  document.getElementById('rota-origem').value = '';
  document.getElementById('rota-destino').value = '';
}

function fecharModalRota() {
  document.getElementById('modal-rota').classList.add('oculto');
  pedidoRotaId = null;
}

async function confirmarRota() {
  const origem     = document.getElementById('rota-origem').value.trim();
  const destino    = document.getElementById('rota-destino').value.trim();
  const transporte = document.getElementById('rota-transporte').value;
  if (!origem || !destino) { alert('Preencha origem e destino.'); return; }
  const r = await api(`/api/pedidos/${pedidoRotaId}/rota`, 'POST', { origem, destino, transporte });
  if (r.erro) { alert(r.erro); return; }
  fecharModalRota();
  await carregarPedidosProdutor();
  mostrarToast('Rota registrada. Transacao concluida!');
}

// === EMPREENDEDORES ===
async function carregarEmpreendedores() {
  estado.empreendedores = await api('/api/empreendedores');
  const el = document.getElementById('lista-empreendedores');
  if (!estado.empreendedores.length) {
    el.innerHTML = '<div class="msg-vazia">Nenhum empreendedor cadastrado ainda.</div>';
    return;
  }
  el.innerHTML = estado.empreendedores.map(e => `
    <div class="card-selecao laranja" onclick="selecionarEmpreendedor(${e.id})">
      <div class="card-inicial">${inicial(e.nome)}</div>
      <div class="card-sel-info">
        <strong>${e.nome}</strong>
        <span>${e.setor}</span>
      </div>
      <span class="card-seta">></span>
    </div>
  `).join('');
}

function selecionarEmpreendedor(id) {
  estado.empreendedorAtual = estado.empreendedores.find(e => e.id === id);
  document.getElementById('emp-titulo').textContent = estado.empreendedorAtual.nome;
  irPara('tela-painel-empreendedor');
  carregarMercado();
  carregarPedidosEmpreendedor();
}

async function cadastrarEmpreendedor() {
  const nome  = document.getElementById('ne-nome').value.trim();
  const setor = document.getElementById('ne-setor').value.trim();
  if (!nome || !setor) { alert('Preencha nome e setor.'); return; }
  const novo = await api('/api/empreendedores', 'POST', { nome, setor });
  if (novo.erro) { alert(novo.erro); return; }
  estado.empreendedorAtual = novo;
  estado.empreendedores.push(novo);
  document.getElementById('ne-nome').value = '';
  document.getElementById('ne-setor').value = '';
  document.getElementById('emp-titulo').textContent = novo.nome;
  irPara('tela-painel-empreendedor');
  carregarMercado();
  carregarPedidosEmpreendedor();
}

// === MERCADO (produtos disponiveis) ===
async function carregarMercado() {
  const produtos = await api('/api/produtos');
  const el = document.getElementById('mercado-lista');
  if (!produtos.length) {
    el.innerHTML = '<div class="msg-vazia">Nenhum produto disponivel no momento.</div>';
    return;
  }
  el.innerHTML = produtos.map(p => `
    <div class="card-mercado">
      <div class="mercado-info">
        <div class="prod-letra">${inicial(p.nome)}</div>
        <div class="prod-info">
          <span class="prod-nome">${p.nome}</span>
          <span class="prod-preco">${fmtBRL(p.preco)} / ${p.unidade}</span>
          <span class="prod-estoque">Produtor: ${p.produtorNome} &mdash; ${p.produtorRegiao}</span>
          <span class="prod-estoque">Disponivel: ${p.estoque} ${p.unidade}(s)</span>
        </div>
      </div>
      <div class="mercado-pedido">
        <input type="number" id="qty-${p.id}" placeholder="Qtd." min="1" max="${p.estoque}" class="input-qty"/>
        <button class="btn-interesse" onclick="manifestarInteresse(${p.produtorId}, ${p.id}, ${p.estoque})">
          Tenho interesse
        </button>
      </div>
    </div>
  `).join('');
}

async function manifestarInteresse(produtorId, produtoId, estoqueMax) {
  const qtyInput = document.getElementById(`qty-${produtoId}`);
  const qty = parseInt(qtyInput.value);
  if (isNaN(qty) || qty < 1) { alert('Informe a quantidade desejada.'); return; }
  if (qty > estoqueMax) { alert(`Quantidade maior que o estoque disponivel (${estoqueMax}).`); return; }

  const r = await api('/api/pedidos', 'POST', {
    empreendedorId: estado.empreendedorAtual.id,
    produtorId,
    produtoId,
    quantidade: qty
  });
  if (r.erro) { alert(r.erro); return; }
  qtyInput.value = '';
  await carregarMercado();
  await carregarPedidosEmpreendedor();
  mostrarToast('Pedido enviado. Aguardando aceite do produtor.');
}

// === PEDIDOS DO EMPREENDEDOR ===
async function carregarPedidosEmpreendedor() {
  const todos = await api('/api/pedidos');
  const meus  = todos.filter(p => p.empreendedorId === estado.empreendedorAtual.id);

  const aguardando  = meus.filter(p => p.etapa === 'aguardando_aceite');
  const emAndamento = meus.filter(p => p.etapa === 'aguardando_rota');
  const concluidos  = meus.filter(p => p.etapa === 'concluido');
  const recusados   = meus.filter(p => p.etapa === 'recusado');

  renderizarPedidosEmp('emp-pedidos-aguardando', aguardando, 'espera');
  renderizarPedidosEmp('emp-pedidos-andamento',  emAndamento, 'andamento');
  renderizarPedidosEmp('emp-pedidos-concluidos', concluidos,  'concluido');
  renderizarPedidosEmp('emp-pedidos-recusados',  recusados,   'recusado');

  const secRecusados = document.getElementById('sec-recusados');
  secRecusados.style.display = recusados.length ? 'block' : 'none';
}

function renderizarPedidosEmp(elId, lista, tipo) {
  const el = document.getElementById(elId);
  if (!lista.length) {
    const msgs = {
      espera:    'Nenhum pedido aguardando resposta.',
      andamento: 'Nenhum pedido aceito em andamento.',
      concluido: 'Nenhuma transacao concluida.',
      recusado:  ''
    };
    el.innerHTML = `<div class="msg-vazia">${msgs[tipo]}</div>`;
    return;
  }
  const badges = {
    espera:    '<span class="badge badge-espera">Aguardando</span>',
    andamento: '<span class="badge badge-andamento">Em andamento</span>',
    concluido: '<span class="badge badge-concluido">Concluido</span>',
    recusado:  '<span class="badge badge-recusado">Recusado</span>'
  };
  el.innerHTML = lista.map(p => `
    <div class="card-pedido">
      <div class="pedido-header">
        <div class="prod-letra">${inicial(p.produtoNome)}</div>
        <div class="prod-info">
          <span class="prod-nome">${p.produtoNome}</span>
          <span class="prod-preco">${p.quantidade} ${p.unidade}(s) &mdash; ${fmtBRL(p.total)}</span>
          <span class="prod-estoque">Produtor: ${p.produtorNome}</span>
          ${p.rota ? `<span class="prod-estoque">Rota: ${p.rota}</span>` : ''}
        </div>
        ${badges[tipo]}
      </div>
    </div>
  `).join('');
}

// === TOAST ===
function mostrarToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('visivel');
  setTimeout(() => t.classList.remove('visivel'), 3000);
}

// === ABAS DO PAINEL ===
function mudarAba(painel, aba) {
  const container = document.getElementById(`painel-${painel}`);
  container.querySelectorAll('.aba-conteudo').forEach(el => el.classList.add('oculto'));
  container.querySelectorAll('.btn-aba').forEach(el => el.classList.remove('ativa'));
  document.getElementById(`aba-${painel}-${aba}`).classList.remove('oculto');
  document.querySelector(`[onclick="mudarAba('${painel}','${aba}')"]`).classList.add('ativa');
}

// === INIT ===
document.addEventListener('DOMContentLoaded', () => irPara('tela-inicio'));
