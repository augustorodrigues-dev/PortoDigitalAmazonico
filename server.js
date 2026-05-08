const http = require('http');
const fs   = require('fs');
const path = require('path');

const PUBLIC = path.join(__dirname, 'public');
const PORT   = 3000;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.js':   'application/javascript; charset=utf-8',
  '.json': 'application/json',
};

let produtores = [
  { id:1, nome:"Maria das Gracas", regiao:"Moju, PA",
    produtos:[
      {id:101,nome:"Cacau",unidade:"kg",preco:12.50,estoque:200},
      {id:102,nome:"Acai",unidade:"kg",preco:8.00,estoque:150}
    ]},
  { id:2, nome:"Joao Ribeiro", regiao:"Moju, PA",
    produtos:[
      {id:201,nome:"Mandioca",unidade:"kg",preco:3.50,estoque:500},
      {id:202,nome:"Farinha d'agua",unidade:"kg",preco:7.00,estoque:300}
    ]},
  { id:3, nome:"Ana Souza", regiao:"Moju, PA",
    produtos:[
      {id:301,nome:"Cupuacu",unidade:"kg",preco:15.00,estoque:80},
      {id:302,nome:"Bacuri",unidade:"kg",preco:18.00,estoque:60},
      {id:303,nome:"Mel de abelha",unidade:"kg",preco:40.00,estoque:30}
    ]},
  { id:4, nome:"Pedro Lima", regiao:"Moju, PA",
    produtos:[
      {id:401,nome:"Pimenta-do-reino",unidade:"kg",preco:25.00,estoque:100},
      {id:402,nome:"Dende",unidade:"litro",preco:12.00,estoque:120}
    ]}
];

let empreendedores = [
  {id:1,nome:"Restaurante Sabores do Para",setor:"Gastronomia"},
  {id:2,nome:"Padaria & Confeitaria Amazonica",setor:"Alimentacao"},
  {id:3,nome:"Exportadora Verde Floresta",setor:"Exportacao"}
];

// Etapas do pedido:
// 'aguardando_aceite'   - empreendedor fez pedido, aguarda produtor aceitar
// 'aguardando_rota'     - produtor aceitou, aguarda registro de rota
// 'concluido'           - rota registrada, transacao concluida
let pedidos = [];
let nextId = {produtor:5, empreendedor:4, produto:500, pedido:1};

function readBody(req) {
  return new Promise((res,rej)=>{
    let data='';
    req.on('data',c=>data+=c);
    req.on('end',()=>{ try{res(JSON.parse(data||'{}'))}catch{res({})} });
    req.on('error',rej);
  });
}

function json(res,code,data){
  const body=JSON.stringify(data);
  res.writeHead(code,{'Content-Type':'application/json','Content-Length':Buffer.byteLength(body)});
  res.end(body);
}

function serveFile(res,filePath){
  fs.readFile(filePath,(err,data)=>{
    if(err){res.writeHead(404);res.end('Not Found');return;}
    const mime=MIME[path.extname(filePath)]||'application/octet-stream';
    res.writeHead(200,{'Content-Type':mime,'Content-Length':data.length});
    res.end(data);
  });
}

const server=http.createServer(async(req,res)=>{
  const url=req.url.split('?')[0];
  const method=req.method;

  // CORS headers for development
  res.setHeader('Access-Control-Allow-Origin','*');
  res.setHeader('Access-Control-Allow-Methods','GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers','Content-Type');
  if(method==='OPTIONS'){res.writeHead(204);res.end();return;}

  // === PRODUTORES ===
  if(url==='/api/produtores'&&method==='GET') return json(res,200,produtores);
  if(url==='/api/produtores'&&method==='POST'){
    const b=await readBody(req);
    if(!b.nome||!b.regiao) return json(res,400,{erro:'Nome e regiao obrigatorios'});
    const novo={id:nextId.produtor++,nome:b.nome,regiao:b.regiao,produtos:[]};
    produtores.push(novo);
    return json(res,200,novo);
  }

  // === PRODUTOS ===
  const ppMatch=url.match(/^\/api\/produtores\/(\d+)\/produtos$/);
  if(ppMatch&&method==='POST'){
    const prod=produtores.find(p=>p.id==ppMatch[1]);
    if(!prod) return json(res,404,{erro:'Produtor nao encontrado'});
    const b=await readBody(req);
    if(!b.nome||!b.unidade||b.preco==null||b.estoque==null) return json(res,400,{erro:'Dados incompletos'});
    const item={id:nextId.produto++,nome:b.nome,unidade:b.unidade,preco:parseFloat(b.preco),estoque:parseInt(b.estoque)};
    prod.produtos.push(item);
    return json(res,200,item);
  }

  // Listar todos os produtos de todos os produtores (para o empreendedor ver)
  if(url==='/api/produtos'&&method==='GET'){
    const todos=[];
    produtores.forEach(p=>{
      p.produtos.forEach(item=>{
        if(item.estoque>0) todos.push({...item,produtorId:p.id,produtorNome:p.nome,produtorRegiao:p.regiao});
      });
    });
    return json(res,200,todos);
  }

  // === EMPREENDEDORES ===
  if(url==='/api/empreendedores'&&method==='GET') return json(res,200,empreendedores);
  if(url==='/api/empreendedores'&&method==='POST'){
    const b=await readBody(req);
    if(!b.nome||!b.setor) return json(res,400,{erro:'Nome e setor obrigatorios'});
    const novo={id:nextId.empreendedor++,nome:b.nome,setor:b.setor};
    empreendedores.push(novo);
    return json(res,200,novo);
  }

  // === PEDIDOS ===
  if(url==='/api/pedidos'&&method==='GET') return json(res,200,pedidos);

  // Empreendedor faz pedido (manifesta interesse)
  if(url==='/api/pedidos'&&method==='POST'){
    const b=await readBody(req);
    const emp=empreendedores.find(e=>e.id==b.empreendedorId);
    if(!emp) return json(res,404,{erro:'Empreendedor nao encontrado'});
    const prod=produtores.find(p=>p.id==b.produtorId);
    if(!prod) return json(res,404,{erro:'Produtor nao encontrado'});
    const item=prod.produtos.find(p=>p.id==b.produtoId);
    if(!item) return json(res,404,{erro:'Produto nao encontrado'});
    const qty=parseInt(b.quantidade);
    if(isNaN(qty)||qty<1) return json(res,400,{erro:'Quantidade invalida'});
    if(item.estoque<qty) return json(res,400,{erro:`Estoque insuficiente. Disponivel: ${item.estoque} ${item.unidade}(s)`});

    const pedido={
      id:nextId.pedido++,
      empreendedorId:emp.id,
      empreendedorNome:emp.nome,
      produtorId:prod.id,
      produtorNome:prod.nome,
      produtoId:item.id,
      produtoNome:item.nome,
      unidade:item.unidade,
      quantidade:qty,
      preco:item.preco,
      total:item.preco*qty,
      etapa:'aguardando_aceite',
      rota:null,
      dataInicio:new Date().toISOString().split('T')[0],
      dataConclusao:null
    };
    // Reserva o estoque
    item.estoque-=qty;
    pedidos.push(pedido);
    return json(res,200,pedido);
  }

  // Produtor aceita o pedido
  const aceitarMatch=url.match(/^\/api\/pedidos\/(\d+)\/aceitar$/);
  if(aceitarMatch&&method==='POST'){
    const pedido=pedidos.find(p=>p.id==aceitarMatch[1]);
    if(!pedido) return json(res,404,{erro:'Pedido nao encontrado'});
    if(pedido.etapa!=='aguardando_aceite') return json(res,400,{erro:'Pedido nao esta aguardando aceite'});
    pedido.etapa='aguardando_rota';
    return json(res,200,pedido);
  }

  // Produtor recusa o pedido (devolve estoque)
  const recusarMatch=url.match(/^\/api\/pedidos\/(\d+)\/recusar$/);
  if(recusarMatch&&method==='POST'){
    const pedido=pedidos.find(p=>p.id==recusarMatch[1]);
    if(!pedido) return json(res,404,{erro:'Pedido nao encontrado'});
    if(pedido.etapa!=='aguardando_aceite') return json(res,400,{erro:'Pedido nao pode ser recusado nesta etapa'});
    // Devolve estoque
    const prod=produtores.find(p=>p.id==pedido.produtorId);
    if(prod){
      const item=prod.produtos.find(p=>p.id==pedido.produtoId);
      if(item) item.estoque+=pedido.quantidade;
    }
    pedido.etapa='recusado';
    return json(res,200,pedido);
  }

  // Registrar rota (avanca para concluido)
  const rotaMatch=url.match(/^\/api\/pedidos\/(\d+)\/rota$/);
  if(rotaMatch&&method==='POST'){
    const pedido=pedidos.find(p=>p.id==rotaMatch[1]);
    if(!pedido) return json(res,404,{erro:'Pedido nao encontrado'});
    if(pedido.etapa!=='aguardando_rota') return json(res,400,{erro:'Pedido nao esta aguardando rota'});
    const b=await readBody(req);
    if(!b.origem||!b.destino||!b.transporte) return json(res,400,{erro:'Dados de rota incompletos'});
    pedido.rota=`${b.origem} -> ${b.destino} (${b.transporte})`;
    pedido.etapa='concluido';
    pedido.dataConclusao=new Date().toISOString().split('T')[0];
    return json(res,200,pedido);
  }

  // Serve static files
  let filePath=path.join(PUBLIC,url==='/'?'index.html':url);
  if(!filePath.startsWith(PUBLIC)){res.writeHead(403);res.end('Forbidden');return;}
  if(!path.extname(filePath)) filePath=path.join(PUBLIC,'index.html');
  serveFile(res,filePath);
});

server.listen(PORT,()=>{
  console.log('Porto Digital Amazonico rodando em http://localhost:'+PORT);
});
