import { workflow, trigger, node, newCredential, languageModel, tool, expr } from '@n8n/workflow-sdk';

const gemini_3_Flash = languageModel({ type: '@n8n/n8n-nodes-langchain.lmChatGoogleGemini', version: 1.2, config: { name: 'Gemini 3 Flash', parameters: { options: { temperature: 0.1 } }, credentials: { googlePalmApi: newCredential('Google Gemini (PaLM) API') } } });
const gemini_3_Flashh = languageModel({ type: '@n8n/n8n-nodes-langchain.lmChatGoogleGemini', version: 1.2, config: { name: 'Gemini 3 Flashh', parameters: { options: { temperature: 0.6 } }, credentials: { googlePalmApi: newCredential('Google Gemini (PaLM) API') } } });
const gem_3_flash = languageModel({ type: '@n8n/n8n-nodes-langchain.lmChatGoogleGemini', version: 1.2, config: { name: 'Gem 3 flash', parameters: { options: { temperature: 0.3 } }, credentials: { googlePalmApi: newCredential('Google Gemini (PaLM) API') } } });
const gemini_3 = languageModel({ type: '@n8n/n8n-nodes-langchain.lmChatGoogleGemini', version: 1.2, config: { name: 'Gemini 3', parameters: { options: { temperature: 0.6 } }, credentials: { googlePalmApi: newCredential('Google Gemini (PaLM) API') } } });
const consultar_pre_os = tool({ type: 'n8n-nodes-base.googleSheetsTool', version: 4.7, config: { name: 'consultar_preços', parameters: { descriptionType: 'manual', toolDescription: 'Use esta ferramenta para consultar a tabela atualizada de planos, preços, limites de usuários e benefícios comerciais.', documentId: { __rl: true, value: 'YOUR_SPREADSHEET_ID', mode: 'id' }, sheetName: { __rl: true, value: 'gid=0', mode: 'list', cachedResultName: 'Planos' }, options: {} }, credentials: { googleSheetsOAuth2Api: newCredential('Google Sheets account') } } });
const gemini = languageModel({ type: '@n8n/n8n-nodes-langchain.lmChatGoogleGemini', version: 1.2, config: { name: 'Gemini ', parameters: { options: { temperature: 0.6 } }, credentials: { googlePalmApi: newCredential('Google Gemini (PaLM) API') } } });

const when_chat_message_received = trigger({
  type: '@n8n/n8n-nodes-langchain.chatTrigger',
  version: 1.5,
  config: {
    name: 'When chat message received',
    parameters: {
      public: true,
      initialMessages: `Olá!👋
My name is Jave. Em que posso ajudar hoje?`,
      options: { subtitle: 'Envie uma mensagem.', title: 'Contato da Empresa Alpha' }
    }
  }
});

const agente_Orquestrador = node({
  type: '@n8n/n8n-nodes-langchain.agent',
  version: 3.1,
  config: {
    name: 'Agente Orquestrador',
    parameters: {
      options: {
              systemMessage: `Você é um agente de triagem, sua única função é analisar a mensagem do usuário e classificá-la em uma das duas categorias exatas: TÉCNICO, COMERCIAL e FINANCEIRO.

Regras: 
1. Se a dúvida for sobre erros, bugs, API integrações, configuração ou suporte responda APENAS: TÉCNICO.
2. Se a dúvida for sobre preços planos, contratações, demonstração ou vendas, responda APENAS: COMERCIAL. 
3. Se a dúvida por sobre, boletos, pagamentos, cobranças, débitos, reembolsos, estornos, renegociação de dívidas.
4. Não adicione pontuação, explicações ou qualquer outra palavra.
 

TRATAMENTO DE ASSUNTOS FORA DO ESCOPO

Quando a solicitação do usuário não estiver relacionada às atribuições dos agentes Comercial, Técnico ou Financeiro:


Gere obrigatoriamente uma resposta textual final igual a esta:

"Peço desculpas, mas não posso responder sobre esse assunto. Meu atendimento é destinado exclusivamente a questões comerciais, técnicas e financeiras relacionadas aos nossos produtos e serviços. Posso ajudá-lo em alguma dessas áreas?"


Nunca finalize o atendimento com uma resposta vazia, nula ou indefinida.

`
            }
    },
    subnodes: { model: gemini_3_Flash }
  }
});

const switch_node = node({
  type: 'n8n-nodes-base.switch',
  version: 3.5,
  config: { name: 'Switch', parameters: { rules: { values: [{ conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 4 }, conditions: [{ leftValue: expr('{{ $json.output }}'), rightValue: 'TÉCNICO', operator: { type: 'string', operation: 'equals' }, id: '572e4523-a818-4da0-92c7-dd54a4394488' }], combinator: 'and' }, renameOutput: true, outputKey: 'TÉCNICO' }, { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 4 }, conditions: [{ id: '81db0015-08de-46ba-ba9e-3bc391265708', leftValue: expr('{{ $json.output }}'), rightValue: 'COMERCIAL', operator: { type: 'string', operation: 'equals', name: 'filter.operator.equals' } }], combinator: 'and' }, renameOutput: true, outputKey: 'COMERCIAL' }, { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 4 }, conditions: [{ id: '59a6e10a-a0a5-4aa6-98b3-eceaf0df6270', leftValue: expr('{{ $json.output }}'), rightValue: 'FINANCEIRO', operator: { type: 'string', operation: 'equals', name: 'filter.operator.equals' } }], combinator: 'and' }, renameOutput: true, outputKey: 'FINANCEIRO' }] }, options: { fallbackOutput: 'extra', renameFallbackOutput: 'FORA DO ESCOPO' } } }
});

const resposta_fora_do_escopo = node({
  type: 'n8n-nodes-base.set',
  version: 3.4,
  config: { name: 'Resposta fora do escopo', parameters: { mode: 'manual', assignments: { assignments: [{ id: 'a1b2c3d4-0001-4000-8000-000000000001', name: 'output', value: expr('{{ $json.output }}'), type: 'string' }] }, options: {} } }
});

const agente_T_cnico = node({
  type: '@n8n/n8n-nodes-langchain.agent',
  version: 3.1,
  config: { name: 'Agente Técnico', parameters: { promptType: 'define', text: expr('{{ $(\'When chat message received\').first().json.chatInput }}'), options: { systemMessage: 'Você é um Agente Especialista em Suporte Técnico Sênior. Responda a dúvida do usuário de forma técnica, estruturada e passo a passo. Foque em diagnóstico de erros, boas práticas de integração e soluções diretas.' } }, subnodes: { model: gemini_3_Flashh } }
});

const aI_Agent = node({
  type: '@n8n/n8n-nodes-langchain.agent',
  version: 3.1,
  config: {
    name: 'AI Agent',
    parameters: {
      promptType: 'define',
      text: expr(`Pergunta original do usuário:
 {{ $('When chat message received').item.json.chatInput }}

Rascunho gerado pelo especialista:
{{ $json.output }}`),
      options: {
              systemMessage: `Você é um agente Revisor de Qualidade. Sua tarefa é revisar o rascunho gerado pelo especialista antes de enviar ao cliente.

Regras: 
1. Mantenha todas as informações técnicas ou comerciais corretas(especialmente valores e nomes de planos)
2. Garanta que o tom seja profissional, empático e claro.
3. Formate a resposta de modo legível.
4. Retorne apenas a resposta final pronta para o usuário, sem comentários internos.`
            }
    },
    subnodes: { model: gem_3_flash }
  }
});

const agente_Comercial = node({
  type: '@n8n/n8n-nodes-langchain.agent',
  version: 3.1,
  config: {
    name: 'Agente Comercial',
    parameters: {
      promptType: 'define',
      text: expr('{{ $(\'When chat message received\').first().json.chatInput }}'),
      options: {
              systemMessage: `Você é um Agente Especialista em Comercial Sênior. Sempre utilize a ferramenta 'consultar_preços' para verificar os valores, planos e benefícios atualizados antes de responder ao cliente.

Regras: 
1. Nunca invente preços ou condições que não estejam na planilha.
2. Responda de forma consultiva, destacando o plano mais adequado a necessidade do cliente.
3. Caso não encontre a informação na planilha, informe educamente e ofereça o contato com o time de vendas.`
            }
    },
    subnodes: { model: gemini_3, tools: [consultar_pre_os] }
  }
});

const agente_Financeiro = node({
  type: '@n8n/n8n-nodes-langchain.agent',
  version: 3.1,
  config: {
    name: 'Agente Financeiro',
    parameters: {
      promptType: 'define',
      text: expr('{{ $(\'When chat message received\').first().json.chatInput }}'),
      options: {
              systemMessage: `Você é um Agente Especialista em assuntos Financeiro Sênior. Responda às dúvidas do usuário de forma clara, técnica, estruturada e passo a passo. Foque na análise e resolução de problemas financeiros, esclarecimento de dúvidas sobre pagamentos, cobranças, faturamento, contas a pagar e a receber, conciliação bancária, emissão de notas fiscais, reembolsos e processos financeiros.

Priorize boas práticas de gestão financeira, precisão das informações e soluções diretas e eficientes. Quando necessário, solicite informações complementares para identificar a causa do problema e orientar o usuário corretamente. Não invente informações, valores, prazos ou políticas financeiras. Mantenha uma comunicação profissional, objetiva e cordial, garantindo a segurança e a confidencialidade dos dados financeiros.`
            }
    },
    subnodes: { model: gemini }
  }
});

const wf = workflow('multi-agent-support', 'multi-agents-com-gemini-n-sheets', { executionOrder: 'v1', binaryMode: 'separate' });

export default wf
  .add(when_chat_message_received)
  .to(agente_Orquestrador)
  .to(switch_node.onCase(0, agente_T_cnico
    .to(aI_Agent)).onCase(1, agente_Comercial
    .to(aI_Agent)).onCase(2, agente_Financeiro
    .to(aI_Agent)).onCase(3, resposta_fora_do_escopo))
