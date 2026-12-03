# Atendimento Inteligente Multiagente com n8n + Google Gemini.

> Um sistema de atendimento ao cliente em que **um agente orquestrador faz a triagem** e encaminha cada mensagem para o **especialista certo** (Técnico, Comercial ou Financeiro). Uma etapa final de **revisão de qualidade** garante respostas claras, profissionais e consistentes.

Construído com **n8n**, **Google Gemini** e **Google Sheets**, sem escrever uma linha de backend.

---

## O problema

Equipes de atendimento recebem, no mesmo canal, dúvidas de naturezas muito diferentes: bugs e integrações, preços e planos, boletos e reembolsos. Um único chatbot genérico tende a responder tudo de forma rasa, inventar informações ou se perder em assuntos que não são da empresa.

## A solução

Uma arquitetura **multiagente**, em que cada agente tem uma responsabilidade bem definida:

| Agente | Responsabilidade | Destaque |
|---|---|---|
| **Orquestrador** | Classifica a intenção da mensagem (TÉCNICO, COMERCIAL, FINANCEIRO ou fora do escopo) | Temperatura baixa (0.1) para classificação determinística |
| **Técnico** | Suporte sênior: erros, APIs, integrações, configuração | Respostas estruturadas, passo a passo |
| **Comercial** | Planos, preços, contratação e demonstrações | Consulta uma planilha do **Google Sheets** como fonte única da verdade, sem inventar preços |
| **Financeiro** | Boletos, cobranças, reembolsos, estornos, renegociações | Não inventa valores, prazos ou políticas |
| **Revisor de qualidade** | Revisa o rascunho do especialista antes de enviar | Tom profissional e empático, formatação legível |

## Arquitetura

```mermaid
flowchart LR
    A[Chat do cliente] --> B[Agente Orquestrador<br/>triagem]
    B --> C{Switch}
    C -->|TÉCNICO| D[Agente Técnico]
    C -->|COMERCIAL| E[Agente Comercial]
    C -->|FINANCEIRO| F[Agente Financeiro]
    C -->|Fora do escopo| H[Resposta padrão<br/>de fora do escopo]
    E <-.consulta.-> G[(Google Sheets<br/>planos e preços)]
    D --> R[Revisor de qualidade]
    E --> R
    F --> R
    R --> Z[Resposta ao cliente]
    H --> Z
```

## Decisões de design

- **Separação de responsabilidades:** cada agente tem um prompt enxuto e focado, o que melhora a precisão em comparação com um prompt único e gigante.
- **Temperatura por função:** classificação com temperatura baixa (previsível); agentes de resposta com temperaturas maiores (mais naturais).
- **Grounding em dados reais:** o agente Comercial é instruído a *sempre* consultar a planilha e a *nunca* inventar preços.
- **Camada de revisão:** um agente revisor padroniza tom e formato de todas as respostas dos especialistas.
- **Tratamento de fora do escopo:** mensagens que não são comerciais, técnicas ou financeiras recebem uma resposta educada e padronizada.

## Aprendizado: tratando o "fora do escopo" corretamente

Na primeira versão, uma pergunta fora do escopo (por exemplo, *"gere uma planta baixa de apartamento"*) fazia o chat exibir **"No item to return was found"**.

**Causa:** o orquestrador respondia com a mensagem de desculpas, mas o nó `Switch` só tinha saídas para as três categorias. Sem nenhuma regra correspondente, nenhum item seguia adiante e o chat ficava sem resposta.

**Correção:** adicionei uma **saída de fallback** (`FORA DO ESCOPO`) no `Switch`, ligada a um nó que devolve a mensagem de desculpas ao usuário. Todo caminho do fluxo agora termina em uma resposta.

> Lição: em fluxos com roteamento, trate sempre o caso "nenhuma regra bateu".

## Stack

- [n8n](https://n8n.io): orquestração do fluxo e dos agentes de IA
- **Google Gemini** (via nó *Google Gemini Chat Model*): modelos de linguagem
- **Google Sheets**: base de planos e preços, usada como ferramenta do agente
- **Chat Trigger** do n8n: interface de conversa pública

## Como usar

1. Tenha uma instância do n8n (cloud ou self-hosted).
2. Crie as credenciais **Google Gemini (PaLM) API** e **Google Sheets OAuth2**.
3. Crie uma planilha com uma aba `Planos` contendo, por exemplo: plano, preço, limite de usuários e benefícios.
4. Recrie o fluxo a partir do arquivo em [`workflow/`](workflow/multi-agent-support.workflow.ts) (código do SDK `@n8n/workflow-sdk`) e configure:
   - as credenciais do Gemini em cada nó de modelo;
   - a credencial do Google Sheets e o ID da planilha no nó `consultar_preços`.
5. Ative o fluxo e abra o chat público para testar.

### Mensagens para testar

| Mensagem | Rota esperada |
|---|---|
| "Estou recebendo erro 401 na API" | Técnico |
| "Quanto custa o plano para 10 usuários?" | Comercial (consulta a planilha) |
| "Preciso da segunda via do boleto" | Financeiro |
| "Gere uma planta baixa de apartamento" | Fora do escopo (resposta padrão) |

## Próximos passos

- Memória de conversa por sessão para manter contexto entre mensagens
- Handoff para atendente humano em casos sensíveis
- Registro das conversas e métricas de atendimento (categoria, tempo de resposta)
- Avaliação automática da qualidade das respostas

## Estrutura do repositório

```
.
├── README.md
├── LICENSE
└── workflow/
    └── multi-agent-support.workflow.ts   # definição do fluxo (SDK do n8n)
```

## Autora

**Adrielli Rodrigues**
[GitHub](https://github.com/adriellirodrigues)

Projeto desenvolvido durante o bootcamp *AI for All*.

## Licença

MIT
