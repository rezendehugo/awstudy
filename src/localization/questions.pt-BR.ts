import type { SafeQuestion, StudyLocale } from "../../shared/types.ts";
import liteAifTranslations from "./lite-aif-questions.pt-BR.json" with { type: "json" };
import { liteAifQuestionCopy } from "./lite-aif-overrides.pt-BR.ts";
import { hasLocalizedSeedQuestion, localizeSeedQuestion } from "./seed-questions.pt-BR.ts";

export interface QuestionCopy {
  stem: string;
  options: Record<string, string>;
  explanation: string;
  matchChoices?: Record<string, string>;
}

type LiteAifTranslation = QuestionCopy & {
  status: "machine-draft";
  sourceRevision: string;
  sourceHash?: string;
};

const LITE_AIF_TRANSLATIONS = liteAifTranslations as Record<string, LiteAifTranslation>;
let generatedCloudCertPrepTranslations: Record<string, QuestionCopy> = {};

export function registerGeneratedQuestionTranslations(translations: Record<string, QuestionCopy>): void {
  generatedCloudCertPrepTranslations = translations;
}

// Carefully reviewed translations for the focused, AWS-verified AIF-C01 pack.
// Keep exam terms in English where learners must recognize the original wording.
const FOCUSED_AIF_QUESTIONS: Record<string, QuestionCopy> = {
  "agentic-ai-definition": {
    stem: "Um sistema planeja etapas, chama ferramentas, mantém informações relevantes na memória e acompanha o progresso em direção a um objetivo do usuário. Qual termo melhor o descreve?",
    options: {
      a: "IA agêntica (Agentic AI)", b: "Inferência em lote (batch inference)",
      c: "Destilação de modelo (model distillation)", d: "Tokenização (tokenization)",
    },
    explanation: "IA agêntica descreve sistemas que planejam, usam ferramentas, gerenciam memória e orquestram etapas em torno de chamadas a modelos.",
  },
  "compare-ai-families": {
    stem: "Quais DUAS distinções são mais precisas para a prova AWS Certified AI Practitioner?",
    options: {
      a: "Aprendizado profundo (deep learning) é uma subárea do aprendizado de máquina (machine learning).",
      b: "IA agêntica (agentic AI) coordena ações em torno de uma ou mais chamadas a modelos.",
      c: "Toda aplicação de IA generativa (GenAI) é automaticamente um agente autônomo.",
      d: "Aprendizado de máquina tradicional está sempre fora do escopo de aplicações de IA.",
      e: "Modelos de base (foundation models) são usados somente para regressão tabular.",
    },
    explanation: "A prova compara IA, aprendizado de máquina, aprendizado profundo, IA generativa e IA agêntica; não trate esses conceitos como sinônimos.",
  },
  "async-inference": {
    stem: "Uma solicitação a um modelo pode levar vários minutos e não deve manter aberta a conexão do cliente. Qual padrão de inferência é mais adequado?",
    options: {
      a: "Inferência assíncrona (asynchronous inference)", b: "Inferência em tempo real (real-time inference)",
      c: "Aprendizado não supervisionado (unsupervised learning)", d: "Prompt few-shot (few-shot prompting)",
    },
    explanation: "Inferência assíncrona é adequada a tarefas demoradas: o cliente envia a solicitação e pode consultar o resultado depois.",
  },
  "traditional-ml-vs-fm": {
    stem: "Um fluxo de trabalho regulado precisa prever aprovações com base em registros históricos estruturados. A tarefa é específica e a explicabilidade é importante. Qual abordagem tende a ser mais adequada?",
    options: {
      a: "Um modelo tradicional de aprendizado de máquina supervisionado",
      b: "Um modelo de base grande, sem fundamentação em fontes",
      c: "Um modelo de difusão (diffusion model)", d: "Somente um banco de dados vetorial",
    },
    explanation: "Dados estruturados, uma previsão específica e a necessidade de explicabilidade costumam favorecer aprendizado de máquina tradicional.",
  },
  "token-cost": {
    stem: "Por que um prompt mais longo pode aumentar o custo de inferência de IA generativa?",
    options: {
      a: "Muitos modelos de cobrança de modelos de base consideram o volume de tokens de entrada e de saída.",
      b: "Prompts mais longos sempre exigem ajuste fino (fine-tuning) do modelo.",
      c: "Um prompt mais longo desativa os guardrails.",
      d: "Um prompt mais longo transforma inferência em lote em inferência em tempo real.",
    },
    explanation: "Em modelos cobrados por tokens, tanto o tamanho do prompt quanto o da resposta podem afetar custo e desempenho.",
  },
  "context-engineering": {
    stem: "Quais DOIS itens fazem parte da engenharia de contexto (context engineering), e não apenas da redação de um prompt?",
    options: {
      a: "Selecionar documentos recuperados e saídas de ferramentas que serão fornecidos ao modelo.",
      b: "Definir a memória e o estado do fluxo de trabalho disponíveis para um agente.",
      c: "Presumir que uma janela de contexto maior garante precisão factual.",
      d: "Substituir permissões do IAM por instruções no prompt.",
      e: "Alterar os pesos do modelo sempre que uma pessoa faz uma pergunta.",
    },
    explanation: "Engenharia de contexto gerencia as informações que o modelo recebe, incluindo evidências recuperadas, instruções de sistema, memória, ferramentas e estado do fluxo de trabalho.",
  },
  "agentic-concepts": {
    stem: "Quais DOIS conceitos fazem parte do foco em IA agêntica (agentic AI)?",
    options: {
      a: "Uso de ferramentas (tool use)", b: "Gerenciamento de memória (memory management)",
      c: "Garantia de que todas as respostas geradas estão corretas",
      d: "Obrigatoriedade de treinar uma rede neural personalizada para cada tarefa",
      e: "Somente pontuação em lote offline",
    },
    explanation: "Sistemas agênticos podem combinar planejamento, memória, uso de ferramentas, comunicação e orquestração de fluxos de trabalho; ainda precisam de fundamentação, validação e supervisão.",
  },
  "model-selection-cost-latency": {
    stem: "Dois modelos atendem aos requisitos de qualidade. Um deles é mais lento e muito mais caro. Que fator de seleção de modelos esse cenário ilustra?",
    options: {
      a: "Compromisso entre custo e latência (cost and latency tradeoff)",
      b: "Agrupamento não supervisionado (unsupervised clustering)",
      c: "Estratégia de rotulagem de dados (data labeling strategy)",
      d: "Memorização de MemoryDB fora do escopo",
    },
    explanation: "Para AIF-C01, selecione um modelo que atenda às necessidades de negócio respeitando restrições de custo, latência, conformidade e complexidade.",
  },
  distillation: {
    stem: "Uma equipe quer que um modelo menor aproxime o comportamento de um modelo maior para obter inferências mais rápidas e baratas. Que método de personalização representa essa decisão?",
    options: {
      a: "Destilação de modelo (model distillation)", b: "Versionamento de prompts (prompt versioning)",
      c: "Geração aumentada via recuperação (RAG)", d: "BLEU",
    },
    explanation: "Na destilação, um modelo maior orienta o treinamento de um modelo menor. Isso pode reduzir custo e latência, preservando comportamentos úteis.",
  },
  "prompt-management": {
    stem: "Uma equipe de produto precisa reutilizar, testar e reverter alterações de prompts em uma aplicação com Bedrock. Qual recurso atende melhor a essa necessidade?",
    options: {
      a: "Amazon Bedrock Prompt Management", b: "Amazon Macie", c: "AWS Artifact", d: "Amazon Polly",
    },
    explanation: "O gerenciamento e o versionamento de prompts ajudam a manter fluxos de trabalho reproduzíveis.",
  },
  "llm-as-judge": {
    stem: "Antes de uma amostragem para revisão humana, uma equipe usa outro modelo de linguagem para avaliar respostas geradas segundo uma rubrica. Qual abordagem de avaliação está sendo usada?",
    options: {
      a: "LLM como avaliador (LLM-as-a-judge)", b: "Inferência sem servidor (serverless inference)",
      c: "Janela de contexto (context windowing)", d: "Injeção de prompt (prompt injection)",
    },
    explanation: "Um modelo está sendo usado como avaliador das respostas segundo critérios definidos. A avaliação humana continua útil para verificar resultados e limitações do avaliador automático.",
  },
  "business-alignment": {
    stem: "Quais DUAS métricas demonstram melhor o alinhamento aos objetivos de negócio de um assistente de suporte com IA?",
    options: {
      a: "Taxa de conclusão de tarefas (task completion rate)",
      b: "Custo por interação (cost per interaction)",
      c: "Número de parâmetros do modelo", d: "Se cada resposta usa o maior contexto possível",
      e: "Cor do componente de chat",
    },
    explanation: "Conclusão de tarefas mede se as pessoas realizam o trabalho pretendido; custo por interação relaciona o comportamento do modelo ao custo operacional.",
  },
  "explainability-tools": {
    stem: "Qual serviço está diretamente associado à detecção de viés e à atribuição de importância a características (feature attribution) em modelos do SageMaker?",
    options: {
      a: "SageMaker Clarify", b: "Amazon Translate", c: "Amazon Polly", d: "AWS PrivateLink",
    },
    explanation: "SageMaker Clarify é associado à análise de viés e à explicabilidade das previsões de modelos do SageMaker.",
  },
  "human-centered-xai": {
    stem: "Quais DUAS práticas apoiam uma IA explicável (explainable AI, XAI) centrada nas pessoas?",
    options: {
      a: "Apresentar às pessoas razões e limitações compreensíveis para decisões de IA.",
      b: "Coletar feedback quando as saídas da IA afetam a experiência das pessoas.",
      c: "Ocultar incertezas para que o sistema pareça mais confiante.",
      d: "Usar um botão decorativo de aprovação sem autoridade real de revisão.",
      e: "Presumir que uma licença de código aberto comprova equidade do modelo.",
    },
    explanation: "Projeto centrado nas pessoas torna as explicações úteis e contestáveis, e não apenas disponíveis em logs. A supervisão humana precisa ter autoridade real.",
  },
  "agentcore-security": {
    stem: "Um agente só pode chamar ferramentas de negócio com permissões adequadas ao usuário atual e à ação solicitada. Qual controle de segurança é mais relevante?",
    options: {
      a: "Controles de identidade e políticas do agente (agent identity and policy controls)",
      b: "Pontuação BLEU", c: "Destilação de modelo (model distillation)", d: "Ajuste de temperatura",
    },
    explanation: "Controles de identidade e políticas restringem o uso de ferramentas e as ações do agente ao que está autorizado. Segurança de agentes também exige privilégio mínimo, validação e auditabilidade.",
  },
  "ai-security-privacy": {
    stem: "Quais DOIS controles tratam riscos de segurança e privacidade específicos de IA?",
    options: {
      a: "Validar as saídas antes de usá-las em ações posteriores.",
      b: "Registrar interações com IA na medida necessária para atender aos requisitos de auditoria.",
      c: "Conceder permissões de administrador a todos os agentes por simplicidade.",
      d: "Presumir que criptografia impede injeção de prompt (prompt injection).",
      e: "Ignorar toxicidade por ser apenas um problema de qualidade do modelo.",
    },
    explanation: "Validar saídas reduz o risco de ações posteriores inseguras; registros de auditoria ajudam a investigar atividades e cumprir requisitos de governança. Criptografia não substitui controles contra injeção de prompt.",
  },
  "hallucination-grounding": {
    stem: "Um chatbot deve responder usando documentos de política aprovados e citar a fonte recuperada. Qual técnica de controle de alucinações atende a esse requisito?",
    options: {
      a: "Fundamentação com geração aumentada via recuperação (RAG grounding)",
      b: "Remover todos os controles do IAM", c: "Aumentar a temperatura", d: "Excluir logs de auditoria",
    },
    explanation: "RAG fornece ao modelo contexto recuperado de fontes confiáveis para fundamentar as respostas. Validação e citações ajudam a verificar as evidências utilizadas.",
  },
};

// Reviewed PT-BR translations of selected MIT-licensed imported questions.
// The upstream JSON remains untouched; answer identifiers and provenance stay intact.
const IMPORTED_AIF_QUESTIONS: Record<string, QuestionCopy> = {
  "aif-q004": {
    stem: "Um fabricante criou um modelo que classifica fotos de peças como defeituosas ou não defeituosas. A equipe quer saber qual proporção das imagens foi classificada corretamente. Qual métrica de avaliação deve usar?",
    options: {
      A: "Erro médio absoluto (Mean Absolute Error, MAE)",
      B: "Número de épocas de treinamento (training epochs)",
      C: "Raiz do erro quadrático médio (Root Mean Squared Error, RMSE)",
      D: "Acurácia (accuracy)",
    },
    explanation: "A acurácia (accuracy) é a proporção de previsões corretas em relação ao total de previsões; portanto, mede diretamente quantas imagens de peças o modelo classificou corretamente, que é exatamente o que a equipe quer avaliar nessa tarefa de classificação.\nRMSE e MAE são métricas de regressão que quantificam a diferença entre valores contínuos previstos e observados, por isso não medem a correção de uma classificação. O número de épocas de treinamento é uma configuração que indica quantas passagens o modelo faz pelos dados; não é uma métrica de avaliação.",
  },
  "aif-q006": {
    stem: "Uma empresa executa em produção um pipeline de ML no Amazon SageMaker AI. As solicitações têm payloads grandes, de até 1 GB, e podem levar até uma hora para serem processadas. A empresa precisa de latência quase em tempo real. Qual opção de inferência do SageMaker AI atende a esses requisitos?",
    options: {
      A: "Inferência em tempo real (real-time inference)",
      B: "Transformação em lote (Batch Transform)",
      C: "Inferência sem servidor (Serverless Inference)",
      D: "Inferência assíncrona (Asynchronous Inference)",
    },
    explanation: "A inferência assíncrona (Asynchronous Inference) foi projetada para payloads grandes, de até 1 GB, e processamento demorado, de até uma hora. Ela coloca as solicitações em fila, processa-as em segundo plano e retorna os resultados quando ficam prontos, sem exigir que o cliente aguarde em uma conexão síncrona. Isso atende a cargas de trabalho exigentes que precisam de tratamento quase em tempo real.\nA inferência em tempo real é voltada a payloads menores e respostas síncronas rápidas; seus limites de payload e tempo seriam excedidos. A inferência sem servidor atende tráfego intermitente com payloads menores e também não comporta esse volume e duração. A Batch Transform processa grandes conjuntos de dados offline e em lote, não oferece latência quase em tempo real.",
  },
  "aif-q007": {
    stem: "Uma empresa precisa criar modelos para várias tarefas novas, mas relacionadas. Em vez de treinar modelos do zero, quer adaptar modelos pré-treinados existentes. Qual estratégia de ML atende a esse requisito?",
    options: {
      A: "Aumentar o número de épocas de treinamento (epochs)",
      B: "Usar aprendizado por transferência (transfer learning)",
      C: "Diminuir o número de épocas de treinamento (epochs)",
      D: "Usar aprendizado não supervisionado (unsupervised learning)",
    },
    explanation: "O aprendizado por transferência (transfer learning) permite aproveitar um modelo treinado para uma tarefa e adaptá-lo a tarefas novas e relacionadas. Assim, reutiliza o conhecimento capturado no modelo pré-treinado e pode economizar tempo e dados em comparação com o treinamento do zero.\nAumentar épocas apenas faz o treinamento percorrer os dados mais vezes; não reutiliza um modelo existente. Diminuir épocas reduz essas passagens e também não adapta o modelo a novas tarefas. Aprendizado não supervisionado encontra padrões em dados sem rótulos, mas não é uma estratégia de reutilização e adaptação de um modelo já treinado.",
  },
  "aif-q014": {
    stem: "Uma startup está criando um aplicativo educacional de quiz com perguntas como: “Uma sacola contém seis bolinhas vermelhas, quatro verdes e três amarelas. Qual é a probabilidade de retirar uma bolinha verde?” Qual abordagem atende ao requisito com o MENOR esforço operacional?",
    options: {
      A: "Treinar um modelo de regressão supervisionada para prever a probabilidade",
      B: "Criar um modelo não supervisionado para estimar a densidade de probabilidade",
      C: "Aplicar aprendizado por reforço para treinar um modelo que retorne a probabilidade",
      D: "Escrever um código simples que calcule a probabilidade usando regras aritméticas básicas",
    },
    explanation: "A probabilidade é um cálculo determinístico: resultados favoráveis divididos pelo total de resultados. Algumas linhas de código com aritmética básica produzem a resposta exata, sem coletar dados, treinar um modelo ou hospedar um endpoint. Isso exige o menor esforço operacional.\nAs três opções de ML criariam, sem necessidade, um pipeline de coleta de dados, treinamento, ajuste e hospedagem para um problema cuja resposta já tem uma fórmula conhecida. Além desse desperdício comum, a regressão supervisionada apenas aproximaria um valor calculável exatamente; aprendizado não supervisionado busca estruturas em dados sem rótulos, o que não é necessário; e aprendizado por reforço trata de decisões sequenciais orientadas por recompensas em um ambiente, não de uma pergunta aritmética estática.",
  },
  "aif-q015": {
    stem: "Uma empresa implantou um modelo em produção e quer uma métrica que represente a eficiência operacional do modelo durante a execução. Qual métrica deve usar?",
    options: {
      A: "Latência média de inferência (average inference latency)",
      B: "Índice de satisfação do cliente (Customer Satisfaction Score, CSAT)",
      C: "Número de exemplos de treinamento",
      D: "Tempo de treinamento por época (training time per epoch)",
    },
    explanation: "A latência média de inferência indica quanto tempo o modelo leva para retornar uma previsão enquanto está em execução. Por isso, mede diretamente a eficiência em tempo de execução na produção: uma latência menor significa respostas mais rápidas.\nCSAT mede a satisfação das pessoas e representa um resultado de negócio, não a eficiência operacional. Tempo de treinamento por época e quantidade de exemplos dizem respeito à fase de treinamento; não indicam a eficiência do modelo implantado durante a inferência.",
  },
  "aif-q017": {
    stem: "Um varejista acumulou petabytes de registros de clientes sem rótulos ou categorias predefinidas. O negócio quer agrupar esses clientes em segmentos distintos para oferecer promoções personalizadas. Qual abordagem de aprendizado de máquina atende melhor ao requisito?",
    options: {
      A: "Aprendizado supervisionado (supervised learning)",
      B: "Aprendizado não supervisionado (unsupervised learning)",
      C: "Aprendizado por reforço (reinforcement learning)",
      D: "Aprendizado semissupervisionado (semi-supervised learning)",
    },
    explanation: "O aprendizado não supervisionado (unsupervised learning) descobre padrões e agrupamentos naturais em dados sem rótulos. É adequado para segmentar os clientes quando não existem categorias ou rótulos predefinidos.\nAprendizado supervisionado exige dados rotulados, com um resultado-alvo conhecido para cada registro, que o varejista não possui. Aprendizado por reforço treina um agente com recompensas e penalidades durante a interação com um ambiente, o que não se aplica a segmentar um conjunto estático. Aprendizado semissupervisionado combina uma pequena quantidade de dados rotulados com muitos dados sem rótulos; aqui não há rótulos, então o aprendizado não supervisionado é a melhor opção.",
  },
  "aif-q023": {
    stem: "Ao escolher um modelo de base (foundation model, FM) no Amazon Bedrock, uma equipe de pesquisa precisa saber quanto texto cabe em um único prompt. Qual propriedade do modelo informa esse limite?",
    options: { A: "Temperatura (temperature)", B: "Tamanho do modelo (model size)", C: "Janela de contexto (context window)", D: "Tamanho do lote (batch size)" },
    explanation: "A janela de contexto (context window) define quantos tokens um modelo de base consegue receber de uma vez; portanto, determina quanta informação cabe em um único prompt.\nTemperatura controla a aleatoriedade da saída, não a capacidade de entrada. Tamanho do modelo se relaciona à quantidade de parâmetros e às capacidades gerais, não ao comprimento do prompt. Tamanho do lote indica quantas entradas são processadas em conjunto, não quanto texto cabe em um prompt.",
  },
  "aif-q083": {
    stem: "Uma startup está estimando o orçamento de uma aplicação de IA generativa no Amazon Bedrock e quer saber o que determina o custo de cada inferência de um modelo de linguagem grande (large language model, LLM). Qual fator influencia esse custo?",
    options: { A: "O valor de temperatura usado na geração", B: "A quantidade de dados usada para treinar o LLM", C: "O número de tokens consumidos", D: "O tempo total gasto no treinamento do LLM" },
    explanation: "O custo de inferência depende do número de tokens consumidos, pois a cobrança de LLMs considera tokens de entrada e de saída processados em cada solicitação.\nTemperatura controla a aleatoriedade da saída e não altera o custo. A quantidade de dados e o tempo total de treinamento afetam o custo de criação do modelo, não o custo de executar inferências.",
  },
  "aif-q038": {
    stem: "Uma empresa de logística usa um modelo Amazon Titan no Amazon Bedrock e quer que as respostas do modelo usem seus documentos internos de transporte. Qual solução acrescenta esse contexto privado?",
    options: {
      A: "Ajustar finamente (fine-tune) o FM com os documentos internos",
      B: "Criar uma base de conhecimento do Amazon Bedrock com os documentos internos",
      C: "Reduzir o valor da temperatura",
      D: "Trocar por um modelo de base maior",
    },
    explanation: "Uma base de conhecimento do Amazon Bedrock indexa os documentos internos e recupera trechos relevantes durante a consulta (RAG). Assim, as respostas do Titan podem se fundamentar nos dados privados da empresa sem retreinar o modelo.\nO ajuste fino (fine-tuning) pode alterar o comportamento do modelo, mas é mais caro e estático; não é a opção direcionada a consultar documentos que podem mudar. Reduzir a temperatura apenas diminui a aleatoriedade. Um modelo maior pode ampliar capacidades, mas não ganha acesso aos documentos privados por isso.",
  },
  "aif-q019": {
    stem: "Uma empresa usa um modelo de base (foundation model, FM) do Amazon Bedrock em uma ferramenta de busca. Ela quer ajustar finamente (fine-tune) o FM com seus próprios dados para melhorar a ferramenta. Qual abordagem faz esse ajuste corretamente?",
    options: {
      A: "Comprar throughput provisionado (Provisioned Throughput) para o Amazon Bedrock",
      B: "Fornecer exemplos rotulados, cada um com um campo de prompt e um campo de conclusão (completion)",
      C: "Preparar um arquivo .txt com várias linhas de conteúdo no formato .csv",
      D: "Treinar o modelo com artigos de periódicos e livros didáticos",
    },
    explanation: "O ajuste fino no Amazon Bedrock requer um conjunto de dados rotulado no qual cada registro associa um prompt de entrada à conclusão esperada. Com esses pares de prompt e conclusão, o modelo aprende o comportamento de entrada e saída desejado.\nThroughput Provisionado é uma opção de capacidade e preço para inferência, não um método de ajuste fino. Um arquivo .txt com linhas CSV não corresponde ao formato de ajuste fino descrito. Artigos e livros são conteúdo não estruturado e não contêm os pares de prompt e conclusão necessários para esse treinamento supervisionado.",
  },
  "aif-q029": {
    stem: "Uma startup está lançando um agente virtual com LLM e quer impedir que usuários o induzam a executar ações inseguras ou revelar instruções ocultas. Qual ação reduz esse risco de forma mais direta entre as opções?",
    options: {
      A: "Aumentar a temperatura do modelo para variar mais as respostas",
      B: "Elevar o valor de Top P para ampliar a amostragem de tokens",
      C: "Adicionar ao template de prompt instruções de sistema que ensinem o modelo a reconhecer e recusar tentativas de manipulação",
      D: "Reduzir o limite máximo de saída de cada solicitação",
    },
    explanation: "Entre as opções, um template de prompt com instruções de sistema que orientam o modelo a identificar e recusar tentativas de manipulação é uma medida de engenharia de prompt diretamente relacionada à redução do risco de prompt injection e de vazamento de instruções. Esse controle, sozinho, não substitui defesa em profundidade nem testes.\nAumentar temperatura ou Top P altera a aleatoriedade da amostragem. Reduzir o limite de saída apenas trunca respostas. Nenhuma dessas alterações, por si só, protege contra manipulação do prompt.",
  },
  "aif-q086": {
    stem: "Qual ataque baseado em prompt tem como objetivo específico revelar as instruções de sistema ocultas de um modelo?",
    options: {
      A: "Quebra de proteções do modelo (jailbreaking)",
      B: "Injeção de prompt (prompt injection)",
      C: "Extração do template de prompt (prompt-template extraction)",
      D: "Troca de persona induzida por prompt (prompted persona switching)",
    },
    explanation: "A extração (ou vazamento) do template de prompt tenta fazer o modelo revelar o prompt de sistema subjacente e, assim, expor as instruções ocultas que orientam seu comportamento.\nJailbreaking tenta contornar controles de segurança. Prompt injection insere instruções adversariais para desviar o comportamento do modelo. A troca de persona tenta induzi-lo a assumir outro papel. Embora possam se sobrepor em alguns cenários, não têm como objetivo específico revelar as instruções de sistema.",
  },
  "aif-q095": {
    stem: "Qual abordagem de prompting é usada para fortalecer um modelo contra ataques de injeção de prompt (prompt injection)?",
    options: {
      A: "Prompting de cadeia de raciocínio (chain-of-thought prompting)",
      B: "Prompting com poucos exemplos (few-shot prompting)",
      C: "Prompting adversarial (adversarial prompting)",
      D: "Prompting sem exemplos (zero-shot prompting)",
    },
    explanation: "Prompting adversarial cria e testa deliberadamente entradas hostis para identificar tentativas de injeção e avaliar medidas de mitigação. Isso ajuda a fortalecer o modelo contra esses ataques; não deve ser tratado como garantia de proteção.\nChain-of-thought, few-shot e zero-shot descrevem formas de orientar o raciocínio ou fornecer exemplos ao modelo, mas, por si sós, não são defesas contra prompts maliciosos.",
  },
  "aif-q067": {
    stem: "Um hospital colocou em produção, no Amazon Bedrock, um modelo que detecta doenças. Para cumprir regras de privacidade, o modelo nunca deve revelar dados pessoais de pacientes nas respostas, e a equipe deve receber um aviso sempre que isso ocorrer. Qual solução atende aos requisitos?",
    options: {
      A: "Usar o Amazon Macie para analisar as saídas do modelo em busca de dados confidenciais e criar alertas de possível exposição",
      B: "Usar o Amazon Bedrock Guardrails para filtrar o conteúdo e configurar alarmes do Amazon CloudWatch para notificar a equipe",
      C: "Configurar o AWS CloudTrail para monitorar as respostas do modelo e alertar sobre dados pessoais detectados",
      D: "Usar o Amazon SageMaker Model Monitor para detectar desvio de dados e alertar sobre queda na qualidade do modelo",
    },
    explanation: "O Amazon Bedrock Guardrails pode filtrar a saída do modelo para evitar que informações pessoais de pacientes sejam retornadas. Alarmes do Amazon CloudWatch podem notificar a equipe quando houver violação de uma política.\nO Amazon Macie descobre dados confidenciais no Amazon S3, mas não filtra respostas ao vivo do modelo. O AWS CloudTrail registra chamadas de API, não inspeciona o conteúdo das respostas. O Amazon SageMaker Model Monitor detecta desvio de dados e problemas de qualidade, não a divulgação de informações pessoais em respostas.",
  },
  "aif-q047": {
    stem: "Uma plataforma de mídia pretende usar um modelo de linguagem grande (LLM) para moderar conteúdo e quer verificar se as saídas apresentam viés ou tratamento injusto de determinados grupos. Qual fonte de dados permite fazer essa avaliação com o menor esforço administrativo?",
    options: {
      A: "Registros de moderação (moderation logs)",
      B: "Conteúdo gerado pelos usuários (user-generated content)",
      C: "Conjuntos de dados de benchmark (benchmark datasets)",
      D: "Diretrizes internas de moderação de conteúdo",
    },
    explanation: "Conjuntos de dados de benchmark são conjuntos padronizados e selecionados especificamente para avaliar modelos quanto a viés e equidade. Eles permitem uma avaliação consistente com pouco esforço administrativo.\nConteúdo gerado por usuários e registros de moderação exigiriam rotulagem e revisão manual substanciais e não oferecem uma referência de equidade consistente. Diretrizes internas são documentos de política, não um conjunto de dados que possa medir viés nas saídas.",
  },
  "aif-q049": {
    stem: "Uma instituição financeira está criando uma solução de IA generativa que oferece descontos a novos solicitantes com base em regras de negócio. Para usar o modelo de forma responsável e reduzir vieses que poderiam prejudicar alguns clientes, quais DUAS ações a empresa deve tomar?",
    options: {
      A: "Verificar se os dados apresentam desequilíbrios ou disparidades entre grupos",
      B: "Executar o modelo com a maior frequência possível",
      C: "Avaliar o comportamento do modelo para explicar suas decisões e oferecer transparência às partes interessadas",
      D: "Usar a métrica ROUGE para avaliar a qualidade do texto gerado",
      E: "Manter o tempo de inferência dentro dos limites aceitos",
    },
    explanation: "Verificar desequilíbrios ou disparidades nos dados ajuda a identificar e reduzir vieses que poderiam afetar injustamente alguns solicitantes. Avaliar o comportamento do modelo permite explicar suas decisões e oferecer transparência às partes interessadas. As duas ações são práticas centrais de IA responsável para reduzir vieses.\nExecutar o modelo com frequência e manter a latência dentro dos limites são preocupações operacionais, não medidas contra viés. ROUGE mede a sobreposição entre texto gerado e texto de referência, por exemplo em tarefas de resumo; não detecta viés.",
  },
  "aif-q091": {
    stem: "Uma equipe de pesquisa cria modelos de ML personalizados e compartilha os artefatos dos modelos com outras equipes, mas mantém consigo o código de treinamento e os dados. Ela quer documentar cada modelo publicado de forma padronizada para permitir auditorias posteriores. Qual solução deve usar?",
    options: {
      A: "Registrar os detalhes em documentos e armazená-los no Amazon S3",
      B: "Enviar os scripts de treinamento do modelo a um repositório Git",
      C: "Criar Amazon SageMaker Model Cards com usos pretendidos e detalhes de treinamento e inferência",
      D: "Usar AWS AI Service Cards para descrever os modelos",
    },
    explanation: "Amazon SageMaker Model Cards oferecem um formato padronizado para documentar os usos pretendidos de um modelo e seus detalhes de treinamento e inferência. Isso cria um registro consistente e compartilhável que outras equipes podem auditar depois.\nDocumentos no S3 não são estruturados em um formato padronizado. Versionar scripts em Git documenta o código, não os metadados do modelo. AWS AI Service Cards descrevem serviços de IA gerenciados pela AWS, não modelos personalizados criados pela equipe.",
  },
  "aif-q030": {
    stem: "Uma seguradora está mapeando seus projetos de IA generativa na matriz de escopo de segurança de IA generativa (Generative AI Security Scoping Matrix). Qual escopo deixa a seguradora com a MAIOR responsabilidade pela segurança?",
    options: {
      A: "Criar e treinar do zero um modelo de IA generativa usando dados próprios",
      B: "Ajustar finamente (fine-tune) um modelo de base (FM) de terceiros com dados da empresa",
      C: "Criar uma aplicação sobre um modelo de base (FM) existente de terceiros",
      D: "Usar uma aplicação empresarial de terceiros que já inclui recursos de IA generativa",
    },
    explanation: "Criar e treinar um modelo do zero com dados próprios dá à empresa controle sobre os dados, o treinamento, a implantação e as salvaguardas; por isso, também concentra nela a maior responsabilidade de segurança.\nAo ajustar um FM de terceiros, criar uma aplicação sobre esse FM ou usar uma aplicação de fornecedor com IA generativa incorporada, parcelas crescentes da responsabilidade ficam com o provedor, reduzindo a parte assumida pela empresa.",
  },
  "aif-q013": {
    stem: "Um banco está criando uma aplicação de IA no Amazon Bedrock. Para cumprir exigências regulatórias, a VPC onde a aplicação está deve ficar sem tráfego de internet. Qual serviço ou recurso da AWS atende a esse requisito?",
    options: { A: "Gateway da internet (Internet gateway)", B: "Amazon Macie", C: "AWS PrivateLink", D: "Amazon CloudFront" },
    explanation: "O AWS PrivateLink cria conectividade privada entre uma VPC e serviços da AWS, como o Amazon Bedrock. O tráfego permanece na rede da AWS e não passa pela internet pública, atendendo ao requisito regulatório.\nUm Internet Gateway faz o oposto: fornece à VPC um caminho para a internet pública. O Amazon Macie descobre e ajuda a proteger dados confidenciais no Amazon S3, mas não fornece conectividade privada. O Amazon CloudFront é uma rede de entrega de conteúdo que distribui conteúdo pela internet.",
  },
  "aif-q061": {
    stem: "Uma pessoa especialista em IA usa um modelo de base do Amazon Bedrock para resumir conversas de suporte e quer manter um registro dos dados enviados ao modelo e das respostas geradas para fins de monitoramento. Qual abordagem deve adotar?",
    options: {
      A: "Definir o AWS CloudTrail como destino dos logs do modelo",
      B: "Configurar o registro de invocações do modelo no Amazon EventBridge",
      C: "Ativar o registro de invocações de modelos no Amazon Bedrock",
      D: "Definir o AWS Audit Manager como destino dos logs do modelo",
    },
    explanation: "Ativar o registro de invocações de modelos no Amazon Bedrock captura e armazena os dados de entrada e saída do modelo, exatamente o que é necessário para monitorar as invocações.\nO AWS CloudTrail registra chamadas de API de gerenciamento, não os payloads de prompt e resposta. O Amazon EventBridge encaminha eventos entre serviços; não é nele que se habilita o registro de invocações do Bedrock. O AWS Audit Manager coleta evidências de auditoria, não dados de invocação do modelo.",
  },
  "aif-q066": {
    stem: "Uma empresa planeja criar uma aplicação com modelo de linguagem grande (LLM) no Amazon Bedrock e usar dados de clientes armazenados no Amazon S3. A política determina que cada equipe só pode acessar os registros dos próprios clientes. Qual solução atende ao requisito?",
    options: {
      A: "Criar uma única função de serviço do Bedrock com acesso total ao S3 e funções IAM por equipe limitadas às pastas de seus clientes",
      B: "Criar uma função de serviço personalizada do Bedrock para cada equipe, concedendo acesso apenas aos dados dos clientes daquela equipe",
      C: "Criar uma única função de serviço com acesso ao S3 e exigir que as equipes informem o cliente em cada solicitação ao Bedrock",
      D: "Remover dados pessoais do S3 e atualizar a política do bucket para permitir que as equipes acessem os dados dos clientes",
    },
    explanation: "Criar uma função de serviço personalizada do Amazon Bedrock para cada equipe, com escopo limitado aos dados dos clientes daquela equipe, aplica o princípio do privilégio mínimo e impede o acesso aos dados de outras equipes.\nUma única função compartilhada com acesso total ao S3 continuaria concedendo ao Bedrock acesso amplo, mesmo com funções IAM separadas para as equipes. Pedir que as equipes informem o cliente depende de cooperação, não de um controle imposto pelo sistema. Remover dados pessoais e abrir a política do bucket também não separa o acesso por equipe.",
  },
  "aif-q126": {
    stem: "Um hospital está desenvolvendo um sistema de IA que ajuda médicos a diagnosticar doenças usando prontuários e imagens médicas. Por lei, os dados confidenciais dos pacientes devem permanecer no país onde foram coletados. Qual estratégia de governança de dados garante conformidade e protege a privacidade?",
    options: {
      A: "Qualidade dos dados (data quality)",
      B: "Enriquecimento de dados (data enrichment)",
      C: "Residência dos dados (data residency)",
      D: "Descoberta de dados (data discoverability)",
    },
    explanation: "Residência dos dados (data residency) determina que os dados sejam armazenados e processados somente em uma localização geográfica específica. Isso atende diretamente à exigência de que os dados dos pacientes não saiam do país e protege sua privacidade.\nQualidade dos dados trata da precisão e integridade; enriquecimento acrescenta informações a registros existentes; e descoberta de dados facilita encontrar dados. Nenhum desses controles determina onde os dados ficam armazenados fisicamente.",
  },
  "aif-q229": {
    stem: "Por exigências regulatórias, um banco precisa que seu chatbot de IA generativa responda com informações factuais. Qual solução ajuda a evitar respostas alucinadas do modelo de base (FM)?",
    options: {
      A: "Usar o AWS Config para consultar metadados de conformidade em linguagem natural",
      B: "Usar o AWS Audit Manager para preparar relatórios de auditoria e conformidade de TI",
      C: "Configurar o Amazon Bedrock Guardrails para avaliar as entradas do usuário e as respostas do modelo",
      D: "Usar o Amazon Inspector para verificar vulnerabilidades nas cargas de trabalho",
    },
    explanation: "O Amazon Bedrock Guardrails permite definir políticas para avaliar as entradas dos usuários e as respostas do modelo, incluindo verificações de fundamentação contextual (contextual grounding). Isso ajuda a manter respostas factuais e reduzir conteúdo alucinado.\nO AWS Config acompanha configurações de recursos; o AWS Audit Manager prepara evidências e relatórios de auditoria; e o Amazon Inspector verifica vulnerabilidades. Nenhum desses controla as respostas geradas pelo modelo.",
  },
  "aif-q393": {
    stem: "Uma empresa está implantando agentes de IA no Amazon Bedrock que precisam acessar vários sistemas de backend em nome dos usuários. Ela quer que cada agente se autentique com uma identidade própria, em vez de compartilhar um único conjunto de credenciais. Qual recurso da AWS atende a esse requisito?",
    options: {
      A: "AWS Secrets Manager",
      B: "Amazon Bedrock AgentCore Identity",
      C: "Amazon Macie",
      D: "AWS CloudTrail",
    },
    explanation: "O Amazon Bedrock AgentCore Identity fornece gerenciamento de identidade para agentes de IA e permite que cada agente se autentique com uma identidade distinta ao acessar sistemas de backend. Isso favorece o princípio do privilégio mínimo e evita compartilhar credenciais.\nO AWS Secrets Manager armazena e alterna credenciais, mas não fornece gerenciamento de identidade individual por agente. O Amazon Macie descobre dados confidenciais no S3, e o AWS CloudTrail registra atividade de API para auditoria. Nenhum deles atribui identidades próprias aos agentes.",
  },
  "aif-q394": {
    stem: "Uma equipe de conformidade de uma farmacêutica usa um assistente de IA generativa para responder perguntas sobre interações medicamentosas. Para reduzir o risco de informações médicas incorretas, a equipe quer que cada resposta seja verificada com documentos de referência aprovados. Qual técnica atende a esse requisito?",
    options: {
      A: "Aumentar o parâmetro de temperatura do modelo",
      B: "Aplicar fundamentação por RAG com documentos de referência aprovados",
      C: "Ajustar finamente (fine-tune) o modelo com mais dados médicos gerais",
      D: "Usar um modelo de base maior",
    },
    explanation: "A fundamentação por RAG recupera trechos relevantes dos documentos aprovados no momento da consulta e os utiliza como contexto para verificar e fundamentar a resposta. Assim, é possível rastrear as respostas até fontes autorizadas e reduzir o risco de informação médica alucinada.\nAumentar a temperatura aumenta a aleatoriedade, não a precisão. Ajustar o modelo com dados médicos gerais não garante que as respostas usem documentos específicos aprovados. Um modelo maior pode ter mais capacidade geral, mas não verifica as respostas em fontes autorizadas.",
  },
  "aif-q020": {
    stem: "Uma empresa quer proteger sua aplicação contra ameaças usando IA para verificar se um endereço IP de entrada vem de uma origem suspeita. Qual solução atende a esse requisito?",
    options: {
      A: "Criar um sistema de reconhecimento de fala",
      B: "Desenvolver um sistema de detecção de anomalias (anomaly detection)",
      C: "Criar um sistema de previsão de fraudes",
      D: "Configurar reconhecimento de entidades nomeadas (named entity recognition) com processamento de linguagem natural (NLP)",
    },
    explanation: "Um sistema de detecção de anomalias aprende como é o tráfego e o comportamento normais e sinaliza atividades que se desviam desses padrões. Assim, pode identificar endereços IP com comportamento suspeito quando chegam, atendendo diretamente ao objetivo de proteger a aplicação. Reconhecimento de fala converte áudio em texto; reconhecimento de entidades nomeadas extrai nomes e locais de textos; previsão de fraudes estima tendências futuras, em vez de sinalizar um IP suspeito em tempo real.",
  },
  "aif-q027": {
    stem: "Uma empresa criou um modelo de classificação de imagens e quer que uma aplicação web solicite previsões em tempo real. Ela precisa de uma forma totalmente gerenciada de hospedar o modelo e atender às previsões, com escalabilidade automática conforme a demanda. Qual solução atende a esses requisitos?",
    options: {
      A: "Implantar o modelo com o Amazon SageMaker Serverless Inference",
      B: "Implantar o modelo com o Amazon CloudFront",
      C: "Hospedar o modelo e gerar previsões com o Amazon API Gateway",
      D: "Hospedar o modelo e gerar previsões com o AWS Batch",
    },
    explanation: "O Amazon SageMaker Serverless Inference hospeda o modelo e atende previsões sob demanda, provisionando e dimensionando automaticamente a capacidade de computação. Assim, a aplicação web solicita previsões em tempo real sem que a equipe gerencie a capacidade. O Amazon CloudFront distribui e armazena conteúdo em cache, mas não hospeda modelos nem gera previsões. O Amazon API Gateway gerencia a camada de API, mas precisa encaminhar solicitações a um serviço de computação que execute o modelo. O AWS Batch executa trabalhos em lote, não atende previsões interativas sob demanda.",
  },
  "aif-q031": {
    stem: "Uma pesquisadora de vida selvagem tem muitas fotos de animais e quer identificar e categorizar automaticamente os animais em cada imagem. Qual técnica atende a esse requisito?",
    options: {
      A: "Reconhecimento de entidades nomeadas (named entity recognition)",
      B: "Preenchimento de imagem (inpainting)",
      C: "Detecção de objetos (object detection)",
      D: "Detecção de anomalias (anomaly detection)",
    },
    explanation: "Detecção de objetos é uma técnica de visão computacional que localiza e classifica objetos em uma imagem. Ela pode encontrar cada animal na foto e atribuir uma categoria, sem identificação manual. Detecção de anomalias sinaliza dados fora de padrões normais; reconhecimento de entidades nomeadas extrai informações de textos; e inpainting preenche regiões removidas ou ausentes de uma imagem, em vez de identificar o que aparece nela.",
  },
  "aif-q045": {
    stem: "Uma rede de hotéis quer identificar o sentimento expresso em avaliações escritas por hóspedes. Quais duas opções de serviços da AWS podem atender a esse requisito?",
    options: {
      A: "Amazon Comprehend",
      B: "Amazon Polly",
      C: "Amazon Bedrock",
      D: "Amazon Lex",
      E: "Amazon Rekognition",
    },
    explanation: "O Amazon Comprehend oferece análise de sentimento para classificar texto como positivo, negativo, neutro ou misto. O Amazon Bedrock também permite usar modelos de base para classificar o sentimento do texto por meio de prompts. O Amazon Polly converte texto em fala; o Amazon Lex cria interfaces conversacionais; e o Amazon Rekognition analisa imagens e vídeos, não o sentimento de avaliações escritas.",
  },
};

const IMPORTED_CLF_QUESTIONS: Record<string, QuestionCopy> = {
  "cloudcertprep:clf-c02:q004": {
    stem: "Quais das opções a seguir estão relacionadas à confiabilidade da AWS?",
    options: {
      A: "Aplicar o princípio do privilégio mínimo a todos os recursos da AWS",
      B: "Provisionar recursos automaticamente para atender à demanda",
      C: "Considerar todos os serviços da AWS globais para atender a usuários internacionais",
      D: "Oferecer compensação aos clientes quando ocorrerem problemas",
      E: "Ter capacidade de se recuperar rapidamente de falhas",
    },
    explanation: "Provisionar recursos automaticamente para atender à demanda e recuperar-se rapidamente de falhas são princípios de confiabilidade: ajudam o sistema a continuar operando corretamente diante de variações e eventos de falha.\nPrivilégio mínimo é uma prática de segurança relacionada ao controle de acesso, não à confiabilidade. Nem todos os serviços da AWS são globais; muitos são regionais, e alcance global é um conceito distinto de confiabilidade. Compensar clientes por problemas descreve uma medida de reparação prevista em um SLA, não um princípio de projeto que torne o sistema confiável.",
  },
  "cloudcertprep:clf-c02:q010": {
    stem: "Uma empresa japonesa hospeda suas aplicações em instâncias do Amazon EC2 na Região de Tóquio. Ela abriu filiais nos Estados Unidos, onde os usuários reclamam da alta latência. O que a empresa pode fazer para reduzir a latência para os usuários nos EUA e, ao mesmo tempo, minimizar custos?",
    options: {
      A: "Aplicar a política de roteamento baseado em latência do Amazon Route 53",
      B: "Registrar um novo nome de domínio dos EUA para atender aos usuários desse país",
      C: "Construir um novo datacenter nos EUA e implementar um modelo híbrido",
      D: "Implantar novas instâncias do Amazon EC2 em uma Região dos EUA",
    },
    explanation: "Implantar instâncias do EC2 em uma Região dos EUA aproxima fisicamente os recursos computacionais dos usuários, reduzindo diretamente a latência de rede com custo adicional relativamente baixo.\nO roteamento baseado em latência do Route 53 direciona usuários à Região com menor latência, mas não reduz a latência por si só se os recursos continuarem apenas em Tóquio. Registrar um domínio dos EUA muda o nome usado para acessar a aplicação, não a localização dos recursos. Construir um datacenter nos EUA exige grande investimento de capital e aumenta a complexidade operacional, contrariando a meta de minimizar custos.",
  },
  "cloudcertprep:clf-c02:q013": {
    stem: "Ajustar dinamicamente a capacidade computacional para reduzir custos é uma implementação de qual prática recomendada de nuvem da AWS?",
    options: {
      A: "Incorporar segurança a todas as camadas",
      B: "Paralelizar tarefas",
      C: "Implementar elasticidade (elasticity)",
      D: "Adotar uma arquitetura monolítica",
    },
    explanation: "Elasticidade (elasticity) é a prática de ajustar a capacidade computacional para cima ou para baixo conforme a demanda. Isso evita capacidade excessiva em períodos de pouco tráfego e capacidade insuficiente nos picos, reduzindo custos.\nIncorporar segurança a cada camada é o princípio de defesa em profundidade, voltado à proteção contra ameaças. Paralelizar distribui tarefas para aumentar a vazão, mas não ajusta a capacidade conforme a demanda. Uma arquitetura monolítica reúne componentes em uma unidade fortemente acoplada e não é, por si só, uma prática de escalabilidade dinâmica.",
  },
  "cloudcertprep:clf-c02:q005": {
    stem: "Qual afirmação sobre o modelo de responsabilidade compartilhada da AWS (AWS Shared Responsibility Model) é verdadeira?",
    options: {
      A: "As responsabilidades variam conforme os serviços utilizados",
      B: "A segurança dos serviços de IaaS é responsabilidade exclusiva da AWS",
      C: "A aplicação de patches no sistema operacional convidado é sempre responsabilidade da AWS",
      D: "A segurança dos serviços gerenciados é responsabilidade exclusiva do cliente",
    },
    explanation: "No modelo de responsabilidade compartilhada, a divisão das responsabilidades muda conforme o tipo de serviço. Em serviços gerenciados, a AWS assume mais tarefas operacionais; em IaaS, o cliente fica responsável por uma parte maior da pilha.\nA segurança em IaaS não é responsabilidade exclusiva da AWS: quem usa EC2, por exemplo, gerencia o sistema operacional convidado, a aplicação e os dados, enquanto a AWS protege a infraestrutura subjacente. Patches do sistema operacional convidado também não são sempre responsabilidade da AWS; em EC2, cabem ao cliente. Nos serviços gerenciados, a AWS assume uma parcela maior, incluindo a plataforma e a infraestrutura subjacentes, portanto a segurança não é responsabilidade exclusiva do cliente.",
  },
  "cloudcertprep:clf-c02:q022": {
    stem: "O que significa o princípio do privilégio mínimo (Principle of Least Privilege)?",
    options: {
      A: "Conceder aos usuários somente as permissões necessárias, apenas quando necessárias, e nenhuma além disso",
      B: "Garantir que todos os usuários do IAM tenham ao menos as permissões necessárias para acessar os principais serviços da AWS",
      C: "Permitir que todos os usuários confiáveis do IAM acessem qualquer serviço da AWS na conta",
      D: "Não conceder permissão alguma a usuários do IAM para manter a conta segura",
    },
    explanation: "Privilégio mínimo significa conceder somente as permissões exatas necessárias para uma tarefa e nada além disso. Isso reduz o risco de uso indevido, acidental ou malicioso, dos recursos da AWS.\nGarantir acesso mínimo aos principais serviços cria uma linha de base ampla; privilégio mínimo restringe o acesso ao necessário para cada tarefa. Dar acesso irrestrito a qualquer serviço contradiz o princípio. Não conceder nenhuma permissão também não é uma interpretação prática: o objetivo é conceder o mínimo necessário, não bloquear todo o acesso.",
  },
  "cloudcertprep:clf-c02:q058": {
    stem: "Qual serviço de segurança identifica e classifica automaticamente dados confidenciais ou propriedade intelectual na AWS?",
    options: { A: "Amazon GuardDuty", B: "Amazon Macie", C: "Amazon Inspector", D: "AWS Shield" },
    explanation: "O Amazon Macie usa aprendizado de máquina para descobrir, classificar e ajudar a proteger dados confidenciais — como informações de identificação pessoal e propriedade intelectual — armazenados no Amazon S3.\nO GuardDuty detecta ameaças e atividades anômalas em contas e cargas de trabalho; não classifica dados. O Inspector avalia vulnerabilidades de software e exposição de rede em instâncias EC2 e imagens de contêiner; não descobre nem classifica dados no S3. O AWS Shield oferece proteção gerenciada contra DDoS nas camadas de rede e transporte e não identifica dados confidenciais.",
  },
  "cloudcertprep:clf-c02:q003": {
    stem: "Você percebeu que várias instâncias críticas do Amazon EC2 foram encerradas. Qual serviço da AWS pode ajudar a descobrir quem executou essa ação?",
    options: {
      A: "Amazon Inspector",
      B: "AWS CloudTrail",
      C: "AWS Trusted Advisor",
      D: "Relatório de uso de instâncias do EC2 (EC2 Instance Usage Report)",
    },
    explanation: "O AWS CloudTrail registra chamadas de API e atividades da conta, incluindo quem executou cada ação, o endereço IP de origem e o horário. Por isso, é a fonte apropriada para investigar quem encerrou instâncias do EC2.\nO Amazon Inspector avalia vulnerabilidades de software e exposição de rede; não registra quem executou ações de gerenciamento. O AWS Trusted Advisor recomenda melhorias de segurança, custo, desempenho e tolerância a falhas, mas não é um registro de auditoria das atividades da conta. Um relatório de uso do EC2 contém dados de uso e cobrança, não o histórico de chamadas de API nem a identidade de quem encerrou instâncias.",
  },
  "cloudcertprep:clf-c02:q036": {
    stem: "O que um usuário do IAM precisa fornecer para interagir com serviços da AWS pela interface de linha de comando da AWS (AWS CLI)?",
    options: {
      A: "Chaves de acesso (access keys)",
      B: "Token secreto (secret token)",
      C: "ID de usuário (UserID)",
      D: "Nome de usuário e senha",
    },
    explanation: "As chaves de acesso do IAM — compostas por um ID de chave de acesso e uma chave de acesso secreta — autenticam programaticamente solicitações de API feitas pela AWS CLI.\nUm token secreto isolado não é um tipo padrão de credencial da CLI. Credenciais temporárias de segurança para funções do IAM incluem também um token de sessão, além do ID e da chave secreta; o token de sessão sozinho não basta. UserID é um identificador interno, não uma credencial de autenticação. Nome de usuário e senha são usados para entrar interativamente no Console de Gerenciamento da AWS, não para autenticar solicitações programáticas da CLI.",
  },
  "cloudcertprep:clf-c02:q043": {
    stem: "No modelo de responsabilidade compartilhada, qual das opções é responsabilidade da AWS?",
    options: {
      A: "Criptografia no lado do cliente (client-side encryption)",
      B: "Configuração dos dispositivos de infraestrutura",
      C: "Criptografia no lado do servidor (server-side encryption)",
      D: "Filtragem de tráfego com grupos de segurança (Security Groups)",
    },
    explanation: "Configurar dispositivos de infraestrutura, como equipamentos de rede e servidores físicos, é responsabilidade da AWS. Os clientes não têm acesso nem controle sobre essa infraestrutura física subjacente.\nA criptografia no lado do cliente é responsabilidade do cliente, que decide se e como criptografar os dados antes de enviá-los à AWS. O cliente também define se habilita a criptografia dos dados armazenados nos serviços da AWS. Regras de grupos de segurança são configuradas e administradas pelo próprio cliente no ambiente AWS.",
  },
  "cloudcertprep:clf-c02:q028": {
    stem: "Você precisa executar uma aplicação de questionário por apenas um dia, sem interrupções. Qual opção de compra do Amazon EC2 deve usar?",
    options: {
      A: "Instâncias reservadas (Reserved Instances)",
      B: "Instâncias Spot (Spot Instances)",
      C: "Instâncias dedicadas (Dedicated Instances)",
      D: "Instâncias sob demanda (On-Demand Instances)",
    },
    explanation: "Instâncias On-Demand podem ser executadas por qualquer duração, sem compromisso de longo prazo nem interrupções, sendo adequadas a tarefas curtas e pontuais que precisam permanecer disponíveis.\nReserved Instances exigem compromisso mínimo de um ano, muito maior que o uso de um dia. Instâncias Spot usam capacidade ociosa com desconto, mas podem ser interrompidas pela AWS, por isso não atendem à exigência de execução ininterrupta. Instâncias dedicadas oferecem hardware dedicado para requisitos de isolamento, conformidade ou licenciamento e custam mais; não trazem vantagem para uma tarefa simples de um dia.",
  },
  "cloudcertprep:clf-c02:q029": {
    stem: "Você precisa criar miniaturas de milhões de imagens. Disponibilidade contínua não é importante e o processamento não precisa ser ininterrupto. Qual opção de compra do EC2 é mais econômica?",
    options: {
      A: "Instâncias reservadas (Reserved Instances)",
      B: "Instâncias sob demanda (On-Demand Instances)",
      C: "Instâncias dedicadas (Dedicated Instances)",
      D: "Instâncias Spot (Spot Instances)",
    },
    explanation: "Instâncias Spot aproveitam capacidade ociosa da AWS com descontos elevados e são adequadas a tarefas em lote tolerantes a falhas, como processamento de imagens, nas quais interrupções são aceitáveis e a disponibilidade não é crítica.\nReserved Instances oferecem descontos para cargas estáveis que exigem compromisso de um ou três anos, não para tarefas em lote esporádicas e interrompíveis. On-Demand cobra a tarifa integral, sem o desconto Spot. Dedicated Instances destinam-se a requisitos de isolamento, conformidade ou licenciamento, não à otimização de custo de tarefas em lote.",
  },
  "cloudcertprep:clf-c02:q052": {
    stem: "Qual modelo de preço de Instância Reservada (Reserved Instance, RI) oferece a maior economia média em comparação com o preço On-Demand?",
    options: {
      A: "RI Standard de um ano, sem pagamento antecipado (No Upfront)",
      B: "RI Convertible de um ano, pagamento integral antecipado (All Upfront)",
      C: "RI Standard de três anos, pagamento integral antecipado (All Upfront)",
      D: "RI Convertible de três anos, sem pagamento antecipado (No Upfront)",
    },
    explanation: "Uma RI Standard de três anos com pagamento integral antecipado combina o prazo mais longo, o pré-pagamento total e o tipo Standard. Em conjunto, essas condições oferecem o maior desconto em relação ao On-Demand entre as opções.\nA RI Standard de um ano sem pagamento antecipado exige menos desembolso inicial, mas oferece o menor desconto das opções porque o prazo é curto e não há pré-pagamento. A RI Convertible permite trocar atributos em troca de flexibilidade, mas tende a oferecer desconto menor que uma RI Standard. Uma RI Convertible de três anos sem pré-pagamento perde desconto tanto pela modalidade Convertible quanto pela ausência de pagamento antecipado.",
  },
  "cloudcertprep:clf-c02:q062": {
    stem: "Qual modelo de preço do Amazon EC2 oferece o MAIOR desconto em relação às instâncias On-Demand?",
    options: {
      A: "Instância Reservada de um ano com pagamento parcial antecipado (Partial Upfront)",
      B: "Instância Reservada de um ano com pagamento integral antecipado (All Upfront)",
      C: "Instância Reservada de três anos com pagamento integral antecipado (All Upfront)",
      D: "Instância Reservada de três anos sem pagamento antecipado (No Upfront)",
    },
    explanation: "Instâncias Reservadas de três anos com pagamento integral antecipado oferecem o maior desconto do EC2: combinam o prazo de compromisso mais longo com o pagamento antecipado total.\nUma RI de um ano com pagamento parcial oferece desconto moderado, pois o prazo e o pré-pagamento são menores. O pagamento integral em uma RI de um ano ajuda, mas o prazo curto reduz a economia em relação a três anos. Uma RI de três anos sem pagamento antecipado aproveita o prazo maior, mas não recebe o desconto adicional associado ao pré-pagamento integral.",
  },
  "cloudcertprep:clf-c02:q042": {
    stem: "Qual serviço da AWS permite que arquitetos gerenciem a infraestrutura como código (infrastructure as code)?",
    options: { A: "AWS CloudFormation", B: "AWS Config", C: "Amazon SES", D: "Amazon EMR" },
    explanation: "O AWS CloudFormation permite definir a infraestrutura da AWS como código usando templates JSON ou YAML, possibilitando provisionar recursos de forma repetível e automatizada, sem configurar cada recurso manualmente.\nO AWS Config monitora e registra o estado de configuração dos recursos e o avalia em relação às configurações desejadas, mas não provisiona nem gerencia a infraestrutura. O Amazon SES é um serviço de envio e recebimento de email. O Amazon EMR é um serviço gerenciado de processamento de big data, por exemplo com Apache Spark e Hadoop; nenhum desses dois últimos é voltado a infraestrutura como código.",
  },
  "cloudcertprep:clf-c02:q070": {
    stem: "Qual serviço é mais adequado para armazenar resultados de consultas frequentes a um banco de dados e, assim, reduzir a carga de acesso ao banco?",
    options: { A: "Amazon Machine Learning", B: "Amazon SQS", C: "Amazon ElastiCache", D: "Armazenamento de instâncias do Amazon EC2 (EC2 Instance Store)" },
    explanation: "O Amazon ElastiCache oferece cache em memória com Redis ou Memcached. Ele armazena resultados consultados com frequência para que a aplicação os recupere sem consultar repetidamente o banco de dados, reduzindo sua carga.\nO Amazon Machine Learning cria e treina modelos, não armazena resultados de consultas para cache. O Amazon SQS é uma fila de mensagens gerenciada para desacoplar componentes de aplicações, não um cache de consultas. O EC2 Instance Store é armazenamento em bloco temporário, associado a uma instância e sem persistência após o ciclo de vida dela; não foi projetado para cache compartilhado de resultados de banco de dados.",
  },
  "cloudcertprep:clf-c02:q020": {
    stem: "Uma startup tem orçamento limitado e está muito preocupada com gastos acima do previsto. Quais opções podem notificá-la quando a fatura mensal da AWS ultrapassar US$ 2.000?",
    options: {
      A: "Configurar um alarme de faturamento do CloudWatch que envie uma notificação pelo SNS ao exceder o limite",
      B: "Configurar o Amazon SES para enviar alertas de faturamento por email diariamente",
      C: "Configurar o AWS Budgets para alertar a empresa ao ultrapassar o limite",
      D: "Configurar o AWS CloudTrail para excluir automaticamente todos os recursos ao exceder o limite",
      E: "Configurar o Amazon Connect para alertar a empresa ao ultrapassar o limite",
    },
    explanation: "Um alarme de faturamento do CloudWatch pode acionar uma notificação pelo SNS quando os custos passam do limite configurado. O AWS Budgets também permite definir limites personalizados de custo e uso e enviar alertas. Ambos são recursos nativos de monitoramento de custos da AWS.\nO Amazon SES envia emails, mas não monitora a cobrança da AWS nem dispara alertas por limite de custo. O AWS CloudTrail registra chamadas de API para auditoria; não monitora limites de faturamento nem exclui recursos por conta própria. O Amazon Connect é um serviço de central de atendimento e não monitora gastos da AWS.",
  },
  "cloudcertprep:clf-c02:q082": {
    stem: "Qual recurso ou serviço da AWS permite às empresas acompanhar e categorizar gastos em nível detalhado?",
    options: { A: "Etiquetas de alocação de custos (cost allocation tags)", B: "Faturamento consolidado (consolidated billing)", C: "AWS Budgets", D: "AWS Marketplace" },
    explanation: "Etiquetas de alocação de custos são rótulos de chave e valor associados aos recursos da AWS. Elas permitem organizar e acompanhar gastos em nível granular — por projeto, equipe ou ambiente — em ferramentas como o Cost Explorer e relatórios de faturamento.\nFaturamento consolidado reúne o uso de contas-membro de uma organização em uma única fatura e pode permitir descontos por volume, mas não categoriza gastos por recurso. AWS Budgets define limites personalizados de custo e uso e envia alertas; não categoriza despesas. AWS Marketplace é um catálogo digital de soluções de terceiros, não uma ferramenta de categorização de custos.",
  },
  "cloudcertprep:clf-c02:q035": {
    stem: "Como visualizar a distribuição dos gastos da AWS em uma conta?",
    options: {
      A: "Usando o console da Amazon VPC",
      B: "Entrando em contato com a equipe de Suporte da AWS",
      C: "Usando o AWS Cost Explorer",
      D: "Entrando em contato com a equipe financeira da AWS",
    },
    explanation: "O AWS Cost Explorer oferece gráficos e relatórios interativos para visualizar padrões de gastos ao longo do tempo, com detalhamento por serviço, conta ou etiqueta.\nO console da Amazon VPC administra redes e sub-redes, não informações de cobrança. O Suporte da AWS oferece orientação técnica e ajuda com problemas, não é o meio de autoatendimento para visualizar a distribuição dos gastos. As informações de cobrança e consumo ficam disponíveis diretamente no Console de Gerenciamento da AWS, inclusive no Cost Explorer.",
  },
  "cloudcertprep:clf-c02:q080": {
    stem: "Uma pessoa quer estimar possíveis economias ao migrar da infraestrutura local (on-premises) para a AWS. Qual ferramenta é adequada?",
    options: {
      A: "AWS Budgets",
      B: "AWS Cost Explorer",
      C: "AWS Pricing Calculator",
      D: "AWS Well-Architected Tool",
    },
    explanation: "O AWS Pricing Calculator permite modelar configurações de serviços da AWS e estimar seus custos. Assim, é possível comparar os custos da infraestrutura local com os gastos projetados na AWS e avaliar possíveis economias antes da migração.\nAWS Budgets define limites de custo e uso e envia alertas para cargas já monitoradas. Cost Explorer visualiza gastos e uso existentes e não substitui uma estimativa pré-migração. O AWS Well-Architected Tool revisa cargas de trabalho em relação aos pilares do framework e identifica riscos arquiteturais, mas não compara custos de migração.",
  },
  "cloudcertprep:clf-c02:q083": {
    stem: "Qual ferramenta inspeciona ambientes AWS para encontrar oportunidades de reduzir custos e também melhorar o desempenho do sistema?",
    options: {
      A: "AWS Cost Explorer",
      B: "AWS Trusted Advisor",
      C: "Faturamento consolidado (consolidated billing)",
      D: "Faturamento detalhado (detailed billing)",
    },
    explanation: "O AWS Trusted Advisor analisa o ambiente AWS e recomenda melhorias em otimização de custos, desempenho, segurança, tolerância a falhas e limites de serviço. Essas recomendações podem ajudar a reduzir gastos e melhorar a arquitetura.\nO Cost Explorer visualiza e analisa padrões históricos e previstos de gastos, mas não inspeciona o ambiente para oferecer recomendações de arquitetura. Faturamento consolidado reúne cobranças de várias contas em uma fatura; faturamento detalhado fornece registros de uso e cobrança. Nenhum dos dois analisa o ambiente para recomendar melhorias.",
  },
  "cloudcertprep:clf-c02:q015": {
    stem: "Qual é a vantagem da prática recomendada pela AWS de desacoplar aplicações (decoupling)?",
    options: {
      A: "Permite tratar a aplicação como uma única unidade coesa",
      B: "Reduz dependências entre componentes para que uma falha não afete as outras partes da aplicação",
      C: "Permite atualizar qualquer aplicação monolítica de forma rápida e simples",
      D: "Permite rastrear qualquer chamada de API feita a um serviço da AWS",
    },
    explanation: "Desacoplar significa projetar componentes para que operem de forma independente. Assim, uma falha em uma parte não se propaga para o restante da aplicação, o que aumenta a resiliência. Tratar a aplicação como uma unidade única e coesa descreve uma arquitetura monolítica, o oposto do desacoplamento. Atualizar toda aplicação monolítica rapidamente não é uma vantagem do desacoplamento. Rastrear chamadas de API é função do AWS CloudTrail, não um princípio de arquitetura de aplicações.",
  },
  "cloudcertprep:clf-c02:q019": {
    stem: "A elasticidade (elasticity) é um princípio importante de arquitetura em nuvem da AWS. Como ela melhora o projeto da arquitetura?",
    options: {
      A: "Dimensionando automaticamente recursos locais conforme a demanda muda",
      B: "Dimensionando automaticamente recursos da AWS por meio de um Elastic Load Balancer",
      C: "Reduzindo ao máximo as dependências entre componentes da aplicação",
      D: "Provisionando automaticamente os recursos da AWS necessários conforme a demanda muda",
    },
    explanation: "Na AWS, elasticidade é a capacidade de provisionar e remover recursos automaticamente em resposta a mudanças na demanda. Assim, a carga usa o que precisa e reduz a capacidade quando a demanda cai. Dimensionar recursos locais não representa essa característica da nuvem. Um Elastic Load Balancer distribui tráfego entre recursos existentes, mas não adiciona nem remove instâncias; esse ajuste é feito, por exemplo, pelo Auto Scaling. Reduzir dependências entre componentes é desacoplamento, um princípio diferente de elasticidade.",
  },
  "cloudcertprep:clf-c02:q099": {
    stem: "Distribuir cargas de trabalho por várias zonas de disponibilidade (Availability Zones) atende a qual princípio de arquitetura em nuvem?",
    options: {
      A: "Implementar automação",
      B: "Projetar para agilidade",
      C: "Projetar para falhas (design for failure)",
      D: "Implementar elasticidade (elasticity)",
    },
    explanation: "Distribuir a carga por várias Availability Zones permite que a aplicação continue funcionando se uma zona falhar. Isso exemplifica projetar para falhas: antecipar falhas de componentes e criar uma arquitetura que continue operando. Automação reduz intervenções manuais; agilidade facilita experimentar e implantar mudanças; elasticidade ajusta recursos à demanda. São princípios diferentes de tolerar a falha de uma zona.",
  },
  "cloudcertprep:clf-c02:q143": {
    stem: "Como se proteger contra interrupções dos serviços da AWS quando um desastre natural afeta uma região geográfica inteira?",
    options: {
      A: "Implantar aplicações em várias Availability Zones dentro de uma Região da AWS",
      B: "Usar um modelo de nuvem híbrida dentro da mesma região geográfica",
      C: "Implantar aplicações em várias Regiões da AWS",
      D: "Armazenar artefatos de aplicações no AWS Artifact e replicá-los entre Regiões da AWS",
    },
    explanation: "Um desastre que afeta uma área geográfica inteira pode interromper uma Região da AWS. Implantar a aplicação em Regiões diferentes, em áreas geográficas distintas, oferece proteção contra a indisponibilidade de uma Região inteira. Várias Availability Zones protegem contra falhas localizadas dentro de uma Região, mas não contra a perda dessa Região. Uma nuvem híbrida na mesma área geográfica ainda pode ser afetada pelo desastre. O AWS Artifact dá acesso a relatórios de conformidade; não é um serviço de armazenamento ou replicação de aplicações.",
  },
};

export function hasLocalizedSafeQuestion(question: Pick<SafeQuestion, "id">): boolean {
  const questionKey = question.id.split(":").at(-1) ?? question.id;
  return questionKey in FOCUSED_AIF_QUESTIONS || questionKey in IMPORTED_AIF_QUESTIONS || question.id in IMPORTED_CLF_QUESTIONS || questionKey in LITE_AIF_TRANSLATIONS || question.id in generatedCloudCertPrepTranslations || hasLocalizedSeedQuestion(question);
}

export function localizeSafeQuestion(question: SafeQuestion, locale: StudyLocale): SafeQuestion {
  if (locale !== "pt-BR") return question;
  const questionKey = question.id.split(":").at(-1) ?? question.id;
  const existingCopy = FOCUSED_AIF_QUESTIONS[questionKey] ?? IMPORTED_AIF_QUESTIONS[questionKey] ?? IMPORTED_CLF_QUESTIONS[question.id];
  const liteDraft = LITE_AIF_TRANSLATIONS[questionKey];
  const generatedDraft = generatedCloudCertPrepTranslations[question.id];
  const copy = existingCopy ?? (liteDraft ? liteAifQuestionCopy(questionKey, liteDraft) : undefined) ?? generatedDraft;
  if (!copy) return hasLocalizedSeedQuestion(question) ? localizeSeedQuestion(question) : question;
  return {
    ...question,
    stem: copy.stem,
    options: question.options.map((option) => ({ ...option, text: copy.options[option.id] ?? option.text })),
    matchPrompts: question.matchPrompts?.map((prompt) => ({ ...prompt, text: copy.options[prompt.id] ?? prompt.text })),
    matchChoices: question.matchChoices?.map((choice) => ({ ...choice, text: copy.matchChoices?.[choice.id] ?? choice.text })),
    feedback: question.feedback ? { ...question.feedback, explanation: copy.explanation } : undefined,
  };
}
