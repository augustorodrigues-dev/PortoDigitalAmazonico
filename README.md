# Porto Digital Amazonico

Sistema de intermediacao entre produtores rurais e empreendedores locais da regiao de Moju, Para.

## Como funciona

### Fluxo da transacao

1. **Produtor** cadastra um produto no estoque (nome, unidade, preco, quantidade)
2. **Empreendedor** navega pelo mercado, escolhe um produto e manifesta interesse informando a quantidade desejada
3. **Produtor** recebe o pedido e aceita ou recusa
4. Se aceito, o **Produtor** registra a rota de entrega (origem, destino, transporte)
5. Transacao concluida — o empreendedor acompanha o status em tempo real

---

## Estrutura do projeto

```
porto-digital-amazonico/
├── server.js          # Servidor HTTP + API REST (Node.js puro, sem dependencias)
├── package.json       # Opcional, so se quiser adicionar scripts
├── .gitignore
├── README.md
└── public/
    ├── index.html     # Interface completa (SPA)
    ├── app.js         # Logica do frontend
    └── style.css      # Estilos
```

---

## Instalacao e uso

Nenhuma dependencia externa. Apenas Node.js instalado na maquina.

```bash
# Clone o repositorio
git clone https://github.com/seu-usuario/porto-digital-amazonico.git
cd porto-digital-amazonico

# Inicie o servidor
node server.js
```

Acesse [http://localhost:3000](http://localhost:3000) no navegador.

---

## API

| Metodo | Rota                              | Descricao                        |
|--------|-----------------------------------|----------------------------------|
| GET    | /api/produtores                   | Lista produtores                 |
| POST   | /api/produtores                   | Cadastra produtor                |
| POST   | /api/produtores/:id/produtos      | Cadastra produto no estoque      |
| GET    | /api/produtos                     | Lista todos os produtos disponiveis |
| GET    | /api/empreendedores               | Lista empreendedores             |
| POST   | /api/empreendedores               | Cadastra empreendedor            |
| GET    | /api/pedidos                      | Lista pedidos                    |
| POST   | /api/pedidos                      | Empreendedor faz pedido          |
| POST   | /api/pedidos/:id/aceitar          | Produtor aceita pedido           |
| POST   | /api/pedidos/:id/recusar          | Produtor recusa pedido           |
| POST   | /api/pedidos/:id/rota             | Produtor registra rota           |

---

## Etapas do pedido

```
aguardando_aceite  →  aguardando_rota  →  concluido
                  ↘
                   recusado
```

---

## Observacoes

- Os dados sao armazenados em memoria. Ao reiniciar o servidor, os dados voltam ao estado inicial com os registros de exemplo.
- Para persistencia, substitua os arrays `produtores`, `empreendedores` e `pedidos` por um banco de dados (SQLite, PostgreSQL, etc).
- Nao ha autenticacao. O sistema e pensado para uso local/intranet em comunidades com acesso restrito.
