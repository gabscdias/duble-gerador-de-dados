# Dublê - Gerador de dados

Extensão para Google Chrome que gera documentos e dados brasileiros fictícios, com dígitos verificadores válidos, para testar software.

| Tema claro | Tema escuro | Em lote |
| --- | --- | --- |
| ![Aba Empresa no tema claro](docs/tema-claro.png) | ![Aba Pessoa no tema escuro](docs/tema-escuro.png) | ![Tela de geração em lote](docs/lote.png) |

## O que ela faz

- **Copia com um clique:** todos os valores já aparecem prontos na lista.
- **Insere na página:** preenche o campo em foco e dispara os eventos `input` e `change`.
- **Gera dados coerentes:** nome combina com e-mail, cidade com CEP e DDD, modelo com chassi.
- **Gera em lote:** até 1.000 itens em linhas, CSV ou JSON.
- **Copia em JSON:** leva a aba inteira de uma vez.
- **Com ou sem máscara:** pontos, traços e barras são opcionais.
- **Filtra por estado:** título de eleitor, telefone, CEP e cidade seguem a UF escolhida.

## Dados disponíveis

| Categoria | Campos |
| --- | --- |
| Pessoa | CPF, RG (SP), CNH, PIS, CNS, título de eleitor, nome, e-mail, nascimento, passaporte |
| Empresa | CNPJ, CNPJ alfanumérico, inscrição estadual (SP), razão social, nome fantasia, abertura |
| Contato | Celular, telefone, e-mail, CEP, endereço, cidade |
| Veículo | Placa Mercosul, placa antiga, Renavam, chassi, modelo, ano |
| Banco | Banco, agência, conta, cartão, bandeira, validade, CVV |

## Instalação

1. Baixe este repositório em **Code > Download ZIP** e extraia, ou clone com o Git.
2. Abra `chrome://extensions` e ligue o **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação** e escolha a pasta que contém o `manifest.json`.

Mantenha a pasta no lugar: o Chrome lê a extensão direto dela.

## Como usar

1. Clique no campo que você quer preencher na página.
2. Abra a extensão.
3. Na linha do documento, clique no valor para copiar ou no botão de inserir para preencher o campo.

Os dados ficam guardados quando a janela fecha, então você preenche o formulário inteiro com a mesma pessoa. Use **Gerar tudo** para começar outra.

## Privacidade

Os dados são gerados no seu computador e a extensão não faz nenhuma requisição de rede. Preferências e últimos dados gerados ficam no armazenamento local da própria extensão.

| Permissão | Para quê |
| --- | --- |
| `activeTab` | Acessar a aba atual somente quando você usa a extensão |
| `scripting` | Inserir o valor no campo em foco |

## Limitações

- RG e inscrição estadual seguem a regra de São Paulo. Agência e conta seguem a do Banco do Brasil.
- O CEP fica na faixa da capital, mas pode não existir em uma consulta aos Correios.
- Os cartões são números públicos de teste de provedores de pagamento, não números aleatórios.
- A inserção não funciona em páginas internas do Chrome, na Chrome Web Store nem em quadros (iframes) de outro site.

## Desenvolvimento

JavaScript puro, sem dependências e sem etapa de build. Depois de editar, clique em recarregar na página `chrome://extensions`.

| Arquivo | Conteúdo |
| --- | --- |
| `generators.js` | Geradores e definição dos campos |
| `insert.js` | Função que roda na página para preencher o campo |
| `popup.html`, `popup.css`, `popup.js` | Interface |
| `tests/generators.test.js` | Validação dos geradores |

Para rodar os testes, com o [Node.js](https://nodejs.org) instalado:

```sh
npm test
```

Eles geram 20 mil conjuntos de dados e conferem os dígitos com validadores escritos à parte.

## Uso responsável

Os dados são fictícios e servem apenas para desenvolvimento e testes. Um número gerado ao acaso pode coincidir com o de uma pessoa ou empresa real. Não use para se identificar, abrir cadastros reais ou obter vantagem indevida.
