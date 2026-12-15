import type { LearnerContentSection } from "../api.ts";
import { AIB_LESSONS_PT_BR } from "./aib-content.pt-BR.ts";

type DomainContentCopy = Pick<LearnerContentSection,
  "title" | "overview" | "topics" | "theory" | "comparisons" | "traps" | "recall"
>;

const AI_FOUNDATIONS_PT_BR: DomainContentCopy = {
  title: "Construa o vocabulário para tomar decisões sobre IA",
  overview: "Comece pelas decisões que orientam soluções de IA: qual resultado é necessário, quais dados estão disponíveis, em quanto tempo a inferência precisa responder e como o sucesso será medido.",
  topics: [
    "A inteligência artificial (artificial intelligence, AI) é o campo mais amplo; o aprendizado de máquina (machine learning, ML) aprende padrões; o aprendizado profundo (deep learning) usa redes neurais com várias camadas; a IA generativa (generative AI, GenAI) cria conteúdo; e a IA agêntica (agentic AI) planeja e usa ferramentas.",
    "A classificação (classification) prevê uma categoria; a regressão (regression), um número; o agrupamento (clustering) encontra grupos sem rótulos; e o aprendizado por reforço (reinforcement learning) melhora ações por meio de recompensas.",
    "A inferência em lote (batch inference) prioriza o processamento de volume; a inferência em tempo real (real-time inference) prioriza a latência; a inferência assíncrona (asynchronous inference) atende solicitações demoradas; e a inferência sem servidor (serverless inference) é adequada a tráfego intermitente.",
    "O ciclo de vida de ML vai da meta de negócio e da definição do problema a dados, treinamento, avaliação, implantação, monitoramento e novo treinamento (retraining).",
    "A acurácia (accuracy) pode ocultar o desequilíbrio entre classes. A precisão (precision) dá mais peso a falsos positivos; a revocação (recall), a falsos negativos; e a pontuação F1 (F1 score) equilibra precisão e revocação.",
  ],
  theory: [
    {
      id: "ai-family",
      title: "A família da IA e os limites entre seus conceitos",
      summary: "Entenda como IA, ML, aprendizado profundo, GenAI e IA agêntica se relacionam sem tratar esses termos como sinônimos.",
      paragraphs: [
        "Inteligência artificial (artificial intelligence, AI) é o campo amplo que busca criar sistemas capazes de executar tarefas associadas à inteligência humana. O aprendizado de máquina (machine learning, ML) é uma das formas de alcançar esse objetivo: em vez de codificar cada regra, um modelo aprende padrões estatísticos a partir de exemplos. O aprendizado profundo (deep learning) é uma área de ML baseada em redes neurais com várias camadas e é especialmente útil para entradas não estruturadas e complexas, como linguagem, imagens e áudio.",
        "A IA generativa (generative AI, GenAI) se concentra em produzir conteúdo novo. Muitos sistemas modernos de GenAI usam modelos de base (foundation models, FMs), treinados de forma ampla para atender a várias tarefas posteriores. A IA agêntica (agentic AI) acrescenta comportamento orientado a objetivos: um agente pode planejar, chamar ferramentas, manter informações relevantes na memória, observar resultados e decidir o próximo passo. Um modelo produz uma inferência; um agente coordena um fluxo de trabalho que pode incluir uma ou mais chamadas ao modelo.",
        "Treinamento (training) é o processo de ajustar um modelo com dados. Inferência (inference) é usar o modelo treinado para produzir uma previsão ou resposta gerada. Um algoritmo descreve um procedimento; um modelo é o artefato aprendido ou configurado por meio desse procedimento.",
      ],
      keyPoints: [
        "ML é uma subárea de IA; aprendizado profundo é uma subárea de ML.",
        "GenAI descreve a capacidade de gerar conteúdo, não todos os sistemas de IA.",
        "IA agêntica envolve planejamento, uso de ferramentas, memória e ações em várias etapas.",
      ],
      examFocus: "Espere cenários comparativos: a prova pode descrever um comportamento e perguntar se ele corresponde a ML tradicional, GenAI ou IA agêntica.",
    },
    {
      id: "learning-data",
      title: "Métodos de aprendizado, dados e ajuste do modelo",
      summary: "Escolha o método de aprendizado a partir do resultado desejado e dos rótulos disponíveis.",
      paragraphs: [
        "O aprendizado supervisionado (supervised learning) usa exemplos rotulados: cada registro de treinamento inclui o resultado que o modelo deve aprender. A classificação (classification) prevê uma categoria, como aprovado ou recusado. A regressão (regression) prevê um valor numérico, como receita ou tempo de entrega. O aprendizado não supervisionado (unsupervised learning) não recebe um rótulo-alvo e procura estruturas nos dados; agrupamento (clustering) é o exemplo mais comum na prova.",
        "O aprendizado por reforço (reinforcement learning) trata o aprendizado como uma sequência de ações. Um agente recebe recompensas ou penalidades e melhora uma política ao longo do tempo. Esse método se aplica a problemas de decisão em que as ações influenciam estados posteriores, mas não é a escolha padrão para uma classificação tabular comum.",
        "Os dados podem ser estruturados, como linhas de banco de dados; semiestruturados, como JSON; ou não estruturados, como texto, imagens, áudio e vídeo. Subajuste (underfitting) significa que o modelo é simples demais para capturar padrões úteis. Sobreajuste (overfitting) significa que ele aprende detalhes específicos demais dos dados de treinamento e não generaliza para dados novos.",
      ],
      keyPoints: [
        "Categoria conhecida → classificação; alvo numérico → regressão.",
        "Sem rótulos e com grupos naturais → agrupamento.",
        "Recompensas e ações sequenciais → aprendizado por reforço.",
      ],
      examFocus: "Leia com atenção qual resultado foi solicitado. Uma previsão numérica continua sendo regressão, mesmo que uma regra de negócio posterior a transforme em categoria.",
    },
    {
      id: "use-cases-services",
      title: "Adequação ao negócio e serviços gerenciados de IA da AWS",
      summary: "A IA agrega valor quando padrões e incerteza importam; para regras exatas, o software determinístico costuma ser melhor.",
      paragraphs: [
        "Entre os bons casos de uso de IA estão percepção, compreensão de linguagem, recomendação, previsão, detecção de fraude, geração de conteúdo e assistência em escala. A IA pode ser inadequada quando a resposta precisa ser exata, uma regra simples já resolve o problema, não há dados apropriados ou o custo e o risco do modelo superam o valor para o negócio.",
        "Os serviços gerenciados de IA da AWS oferecem recursos específicos por meio de APIs. O Amazon Comprehend analisa texto; o Amazon Transcribe converte fala em texto; o Amazon Polly converte texto em fala; o Amazon Translate traduz entre idiomas; o Amazon Textract extrai texto, escrita manual, tabelas e formulários; o Amazon Rekognition analisa imagens e vídeos; o Amazon Lex cria interfaces conversacionais; e o Amazon Personalize gera recomendações.",
        "O ML tradicional costuma ser melhor para previsões específicas e estáveis sobre dados estruturados quando baixa latência, explicabilidade, controle ou menor custo são importantes. Modelos de base (foundation models, FMs) são atraentes para tarefas flexíveis de linguagem e multimodais, mas envolvem custos de tokens, não determinismo, necessidade de fundamentar respostas e preocupações de governança.",
      ],
      keyPoints: [
        "O nome de um serviço muitas vezes indica a direção entre entrada e saída.",
        "APIs gerenciadas e específicas para uma tarefa reduzem a necessidade de treinar um modelo personalizado.",
        "Escolha a abordagem mais simples que atenda ao requisito do negócio.",
      ],
      examFocus: "Questões sobre escolha de serviço costumam trazer um verbo decisivo: transcrever, traduzir, analisar, extrair, recomendar ou conversar.",
    },
    {
      id: "lifecycle-metrics",
      title: "Ciclo de vida de ML, inferência e avaliação",
      summary: "Trate ML como um ciclo de negócio monitorado, não como uma atividade de treinamento feita uma única vez.",
      paragraphs: [
        "Comece com um objetivo de negócio e um critério de sucesso mensurável. Defina o problema de ML, colete e prepare dados representativos, selecione e treine um modelo, avalie-o, implante-o para inferência e monitore os resultados em produção. O feedback e o novo treinamento fecham o ciclo. MLOps torna experimentação, implantação, monitoramento e governança repetíveis.",
        "A inferência em lote (batch inference) processa muitos registros de uma só vez. A inferência em tempo real (real-time inference) atende solicitações interativas com baixa latência. A inferência assíncrona (asynchronous inference) aceita solicitações maiores ou demoradas sem manter aberta a conexão do cliente. A inferência sem servidor (serverless inference) é útil para tráfego intermitente quando se deseja reduzir o gerenciamento de infraestrutura.",
        "A acurácia (accuracy) é a fração de todas as previsões que estão corretas, mas pode ocultar falhas em uma classe minoritária. A precisão (precision) pergunta quantas previsões positivas eram realmente positivas. A revocação (recall) pergunta quantos positivos reais foram encontrados. A pontuação F1 (F1 score) equilibra precisão e revocação. Métricas de negócio — como ROI, satisfação do cliente, custo por usuário ou conclusão de tarefas — determinam se o modelo gera valor.",
      ],
      keyPoints: [
        "Falsos positivos custosos → dê mais peso à precisão.",
        "Falsos negativos custosos → dê mais peso à revocação.",
        "Desvio em produção torna necessários o monitoramento e o novo treinamento.",
      ],
      examFocus: "A AWS espera que você considere métricas do modelo e do negócio. Um modelo tecnicamente preciso ainda pode não cumprir o objetivo de negócio.",
    },
  ],
  comparisons: [
    { label: "Amazon SageMaker AI", value: "Crie, treine, implante e monitore modelos personalizados de ML." },
    { label: "Amazon Bedrock", value: "Crie aplicações de IA generativa com recursos gerenciados de modelos de base." },
    { label: "Amazon Transcribe / Amazon Polly", value: "Fala para texto / texto para fala." },
    { label: "Amazon Comprehend", value: "Analise texto para identificar sentimento, entidades, idioma e frases-chave." },
  ],
  traps: [
    "Uma regra determinística costuma ser melhor quando a resposta precisa ser exata.",
    "Acertar por palpite não demonstra domínio do conteúdo.",
    "A qualidade técnica do modelo não substitui métricas de negócio, como ROI e satisfação do usuário.",
  ],
  recall: [
    "Explique as diferenças entre aprendizado supervisionado, não supervisionado e por reforço.",
    "Escolha precisão ou revocação considerando o custo do erro.",
    "Explique quando ML tradicional pode ser preferível a um modelo de base para uma tarefa específica com dados estruturados.",
  ],
};

const GENAI_PT_BR: DomainContentCopy = {
  title: "Entenda como a IA generativa funciona",
  overview: "Modelos de base (foundation models, FMs) aprendem padrões amplos durante o pré-treinamento (pre-training) e podem ser adaptados com prompts, recuperação de informações ou personalização. A prova prioriza adequação ao negócio, limitações e decisões operacionais — não a matemática interna dos modelos.",
  topics: [
    "Tokens são unidades de entrada e saída do modelo; a janela de contexto (context window) limita quanto conteúdo ele pode considerar em uma solicitação.",
    "Incorporações (embeddings) representam relações semânticas como vetores. A divisão em blocos (chunking) define as unidades recuperadas para fundamentar uma resposta.",
    "Transformers são a base de muitos modelos de linguagem; modelos de difusão (diffusion models) são frequentemente usados para gerar mídia de forma iterativa.",
    "Engenharia de prompts (prompt engineering) aprimora as instruções. Engenharia de contexto (context engineering) organiza tudo que é fornecido ao modelo, como ferramentas, memória, dados recuperados e instruções de sistema.",
    "Sistemas agênticos coordenam planejamento, memória, ferramentas, fluxos de trabalho e, às vezes, vários agentes. O Model Context Protocol (MCP) pode conectar agentes a sistemas externos.",
    "A IA generativa oferece flexibilidade com linguagem e conteúdo, mas pode produzir alucinações (hallucinations), variar entre execuções, reproduzir vieses e gerar riscos de privacidade, latência e custo por tokens.",
  ],
  theory: [
    {
      id: "fm-mechanics",
      title: "Modelos de base, transformers e geração",
      summary: "Compreenda os mecanismos conceituais sem se aprofundar em matemática que não é o foco da prova para profissionais.",
      paragraphs: [
        "Um modelo de base (foundation model, FM) é pré-treinado (pre-trained) com dados amplos e adaptado a várias tarefas posteriores (downstream tasks). Em geral, grandes modelos de linguagem (large language models, LLMs) dividem a entrada em tokens, convertem esses tokens em incorporações (embeddings) e usam a atenção dos transformers para modelar relações em uma sequência. Em vez de consultar uma base de fatos garantidamente correta, o modelo prevê quais unidades têm maior probabilidade de vir a seguir.",
        "Modelos multimodais (multimodal models) trabalham com mais de uma modalidade, como texto e imagem. Modelos de difusão (diffusion models) geram mídia removendo ruído de forma iterativa. O material também apresenta redes adversárias generativas (generative adversarial networks, GANs) e autoencoders variacionais (variational autoencoders, VAEs), mas a prova prioriza reconhecer famílias de modelos e suas aplicações de negócio, não implementá-las.",
        "A janela de contexto (context window) limita o total de tokens de entrada e saída considerados em uma solicitação. Mais contexto pode ajudar; porém, conteúdo irrelevante pode diluir evidências úteis, aumentar a latência e elevar o custo por tokens.",
      ],
      keyPoints: [
        "Incorporações (embeddings) representam relações semânticas como vetores.",
        "Transformers usam atenção para relacionar tokens dentro do contexto.",
        "A geração é probabilística, o que ajuda a explicar variações e o risco de alucinações.",
      ],
      examFocus: "Saiba o que tokens, embeddings, transformers, modelos multimodais e modelos de difusão permitem fazer.",
    },
    {
      id: "fm-lifecycle",
      title: "Ciclo de vida dos modelos de base",
      summary: "Relacione seleção de dados e de modelo com adaptação, avaliação, implantação e feedback.",
      paragraphs: [
        "O pré-treinamento (pre-training) cria capacidades amplas a partir de conjuntos de dados muito grandes e exige bastante computação. A maioria das organizações seleciona um modelo já pré-treinado, em vez de criá-lo do zero. A adaptação pode ser mais leve — por exemplo, com prompts e recuperação — ou alterar os pesos do modelo, como no ajuste fino (fine-tuning) e no pré-treinamento contínuo (continued pre-training).",
        "A avaliação deve ocorrer antes e depois da implantação. Benchmarks offline e conjuntos de teste curados permitem repetição; a avaliação humana considera utilidade, tom e nuances; o feedback de produção revela o comportamento real das pessoas. Esse feedback pode levar a mudanças nos prompts, na recuperação, nas barreiras de proteção (guardrails) ou na personalização do modelo.",
        "Na cobrança por tokens, tanto o tamanho do prompt quanto a resposta gerada afetam o custo de inferência. Contexto mais longo, respostas extensas, redundância, maior disponibilidade, throughput provisionado, modelos personalizados e requisitos regionais também envolvem decisões de custo e operação.",
      ],
      keyPoints: [
        "Selecionar um modelo de base existente costuma ser mais acessível do que fazer o pré-treinamento.",
        "A adaptação depende da atualização necessária, do custo, do controle e dos dados disponíveis.",
        "Avalie continuamente a aplicação, não apenas o modelo de base uma única vez.",
      ],
      examFocus: "Esteja preparado para escolher o método de adaptação menos caro que ainda atenda ao requisito.",
    },
    {
      id: "prompt-context-agent",
      title: "Engenharia de prompts, contexto e agentes",
      summary: "Diferencie a elaboração das instruções do sistema mais amplo de informações e ações que cerca o modelo.",
      paragraphs: [
        "A engenharia de prompts (prompt engineering) aprimora a instrução, o contexto, os exemplos, as restrições e o formato de saída desejado que são fornecidos ao modelo. A engenharia de contexto (context engineering) é mais abrangente: define quais instruções de sistema, histórico da conversa, evidências recuperadas, memória, ferramentas e metadados devem estar disponíveis para a tarefa.",
        "Um agente usa um modelo para raciocinar sobre etapas e decidir quando invocar ferramentas. A memória pode preservar informações úteis; a orquestração do fluxo de trabalho controla como as etapas se conectam; padrões multiagente distribuem funções especializadas. O Model Context Protocol (MCP) define uma forma de conectar agentes a ferramentas e fontes de dados externas.",
        "A capacidade agêntica aumenta a flexibilidade, mas também amplia os riscos. Conceda às ferramentas apenas as permissões necessárias, mantenha as ações observáveis e considere exigir aprovação humana explícita para etapas de alto impacto.",
      ],
      keyPoints: [
        "Engenharia de prompts muda as instruções; não altera os pesos do modelo.",
        "Engenharia de contexto seleciona todo o ambiente de informações disponível para o trabalho.",
        "Agentes combinam raciocínio e ação e precisam de controles de identidade e políticas.",
      ],
      examFocus: "Em questões sobre agentes, procure sinais como ferramentas, memória, planejamento, orquestração, MCP e fluxos com várias etapas.",
    },
    {
      id: "value-limitations",
      title: "Valor de negócio e limitações da IA generativa",
      summary: "Equilibre capacidades atraentes com restrições explícitas e resultados mensuráveis.",
      paragraphs: [
        "A IA generativa é adaptável e conversacional; pode resumir, transformar e pesquisar conteúdo, gerar código ou mídia e auxiliar clientes ou equipes. Essa versatilidade pode reduzir o tempo de lançamento e facilitar a criação de experiências com IA.",
        "A mesma flexibilidade traz riscos de alucinação, imprecisão, não determinismo, interpretabilidade limitada, viés, exposição de dados pessoais, propriedade intelectual e custos variáveis. Um modelo pode responder com confiança sem ter evidências suficientes. Trate dados sensíveis e prompts adequadamente e valide as respostas conforme o impacto de um erro.",
        "Expresse o valor de negócio por resultados mensuráveis: conversão, conclusão de tarefas, satisfação do cliente, eficiência, custo por interação, receita por usuário ou retorno sobre investimento (ROI). O desempenho do modelo só tem valor quando melhora o resultado pretendido.",
      ],
      keyPoints: [
        "Evite IA generativa quando um método determinístico simples for mais seguro e econômico.",
        "A seleção do modelo considera capacidade, conformidade, latência, região, complexidade e custo.",
        "Serviços gerenciados da AWS podem facilitar o acesso, a integração com segurança e a entrada no mercado.",
      ],
      examFocus: "A melhor resposta costuma equilibrar valor e limitações, em vez de simplesmente escolher o modelo mais capaz.",
    },
  ],
  comparisons: [
    { label: "Pré-treinamento (pre-training)", value: "Cria capacidades amplas para o modelo a partir de grandes conjuntos de dados." },
    { label: "Ajuste fino (fine-tuning)", value: "Ajusta o comportamento do modelo usando exemplos adicionais rotulados." },
    { label: "Geração aumentada via recuperação (RAG)", value: "Recupera conhecimento externo relevante no momento da inferência." },
    { label: "Prompting (uso de prompts)", value: "Orienta o modelo sem alterar seus pesos." },
  ],
  traps: [
    "Uma janela de contexto maior não garante respostas corretas ou fundamentadas em evidências.",
    "Uma temperatura menor tende a aumentar a consistência; não garante precisão factual.",
    "O volume de tokens afeta tanto o custo quanto a latência.",
  ],
  recall: [
    "Explique tokens, incorporações (embeddings), vetores e divisão em blocos (chunking).",
    "Diferencie engenharia de contexto e engenharia de prompts.",
    "Identifique quando a IA generativa não é a solução mais econômica.",
  ],
};

const FM_APPLICATIONS_PT_BR: DomainContentCopy = {
  title: "Projete aplicações eficazes com modelos de base (foundation models)",
  overview: "Escolha o modelo e a forma de adaptação conforme as restrições do negócio e avalie a aplicação completa — não somente o modelo. Este é o domínio de maior peso na prova.",
  topics: [
    "A seleção de modelos considera modalidade, qualidade das respostas, tamanho do contexto, latência, custo, licença, explicabilidade e disponibilidade regional.",
    "Em geral, um fluxo de geração aumentada via recuperação (RAG) ingere dados, divide documentos em blocos, cria embeddings, armazena vetores, recupera blocos relevantes e os fornece ao modelo.",
    "Prompts zero-shot contêm instruções sem exemplos; prompts few-shot incluem exemplos. A decomposição inspirada em chain of thought pode ajudar em raciocínios com várias etapas, quando apropriado.",
    "O Amazon Bedrock Prompt Management oferece versionamento e reutilização de prompts. Guardrails podem aplicar controles de conteúdo e de tópicos.",
    "O ajuste fino (fine-tuning) altera os pesos para especializar o comportamento; o pré-treinamento contínuo (continued pre-training) amplia o conhecimento de domínio; o RAG mantém o conhecimento externo e mais fácil de atualizar.",
    "A avaliação combina análise humana, benchmarks, métricas da tarefa, verificações de IA responsável, latência, custo, conclusão de tarefas e satisfação dos usuários.",
  ],
  theory: [
    {
      id: "model-inference",
      title: "Seleção do modelo e controles de inferência",
      summary: "Selecione o modelo e a configuração de inferência a partir de restrições explícitas da carga de trabalho.",
      paragraphs: [
        "Os critérios de seleção incluem modalidades e idiomas aceitos, tamanho do contexto, qualidade das respostas, tamanho do modelo, latência, throughput, custo, opções de personalização, licença, disponibilidade regional e conformidade. Um modelo menor pode ser preferível quando velocidade e custo importam mais do que um ganho marginal de capacidade.",
        "A temperatura controla a aleatoriedade: valores menores geralmente tornam as respostas mais consistentes; valores maiores aumentam a variedade. Top P e Top K restringem de maneiras diferentes o conjunto de tokens candidatos. O limite máximo de resposta controla o tamanho da saída, enquanto sequências de parada encerram a geração em marcadores definidos. Esses parâmetros influenciam a saída, mas não garantem que ela seja factual.",
        "O armazenamento em cache de prompts (prompt caching) pode reduzir o processamento repetido de prefixos estáveis. Throughput provisionado pode oferecer desempenho previsível em cargas sustentadas, mas exige compromisso de capacidade. O acesso sob demanda é adequado a uso mais variável.",
      ],
      keyPoints: [
        "Escolha de acordo com os requisitos, não pelo prestígio do modelo.",
        "Temperatura menor favorece consistência, não veracidade.",
        "O tamanho da entrada e da saída afeta latência e custo por tokens.",
      ],
      examFocus: "Procure a restrição dominante: modalidade, latência, custo, região, licença ou tamanho do contexto.",
    },
    {
      id: "rag-vectors",
      title: "RAG, embeddings e bancos de vetores",
      summary: "Use recuperação para fundamentar respostas em conhecimento atual ou privado sem alterar os pesos do modelo.",
      paragraphs: [
        "Um pipeline de RAG carrega documentos confiáveis, divide-os em blocos (chunks), converte esses blocos em embeddings, armazena os vetores, transforma a consulta do usuário em embedding, recupera blocos semanticamente semelhantes e inclui as evidências recuperadas no contexto do modelo. O Amazon Bedrock Knowledge Bases pode gerenciar boa parte desse fluxo.",
        "O tamanho e a sobreposição dos blocos influenciam a recuperação. Blocos pequenos demais podem perder contexto; blocos grandes demais podem trazer conteúdo irrelevante e consumir a janela de contexto. Filtros de metadados restringem a recuperação por atributos como departamento, data ou escopo de acesso.",
        "Amazon OpenSearch Service, Amazon Aurora e Amazon RDS for PostgreSQL com recursos vetoriais, além do Amazon Neptune, estão entre os serviços associados ao armazenamento de embeddings. O RAG é adequado a conhecimento que muda com frequência, pois os documentos podem ser atualizados sem ajuste fino do modelo.",
      ],
      keyPoints: [
        "RAG altera o contexto durante a inferência; não retreina o modelo de base.",
        "Embeddings permitem similaridade semântica, não apenas correspondência exata de palavras-chave.",
        "A qualidade da recuperação e das fontes afeta diretamente respostas fundamentadas.",
      ],
      examFocus: "Escolha RAG para conhecimento corporativo atualizado, respostas com fontes e informações que mudam com frequência.",
    },
    {
      id: "prompting-security",
      title: "Técnicas de prompt e segurança contra ataques a prompts",
      summary: "Use estrutura e exemplos com intenção e trate a entrada do prompt como uma superfície de ataque.",
      paragraphs: [
        "Um prompt útil pode incluir instrução, contexto relevante, dados de entrada, restrições e um indicador ou esquema para a saída. Zero-shot fornece instruções sem exemplos. Single-shot ou few-shot fornece uma ou mais demonstrações. Modelos de prompt tornam a entrada reutilizável e consistente.",
        "Instruções específicas e concisas tendem a ser melhores do que pedidos vagos. Prompts negativos descrevem o que não deve aparecer, especialmente em geração de imagens. Dividir uma tarefa complexa em etapas explícitas pode ajudar no raciocínio, mas não exponha desnecessariamente raciocínio interno sensível.",
        "Injeção de prompt (prompt injection) tenta substituir instruções; jailbreak tenta contornar controles de segurança; vazamento de prompt (prompt leaking) expõe instruções ocultas; envenenamento (poisoning) corrompe dados ou o comportamento do modelo. Separe instruções confiáveis de conteúdo não confiável, valide entradas e saídas de ferramentas, aplique guardrails e versione os prompts com o Amazon Bedrock Prompt Management.",
      ],
      keyPoints: [
        "Exemplos ensinam formato e padrão sem atualizar os pesos do modelo.",
        "Modelos de prompt favorecem consistência e reutilização.",
        "Guardrails e validação complementam — mas não substituem — um projeto seguro da aplicação.",
      ],
      examFocus: "Diferencie uma técnica para melhorar a saída de um controle de segurança ou de um método para personalizar o modelo.",
    },
    {
      id: "customization-evaluation",
      title: "Personalização e avaliação",
      summary: "Escolha até que ponto adaptar o modelo e avalie os resultados tanto do modelo quanto da aplicação.",
      paragraphs: [
        "O ajuste fino (fine-tuning) atualiza os pesos com exemplos selecionados e pode especializar comportamento, formato ou desempenho em uma tarefa. O pré-treinamento contínuo (continued pre-training) usa dados de domínio em volume para aprofundar conhecimento nesse domínio. A destilação (distillation) treina um modelo menor para aproximar o comportamento de um maior. Aprendizado em contexto (in-context learning) e RAG não alteram os pesos e, em geral, são mais rápidos de atualizar.",
        "Os dados de personalização devem ter governança, ser representativos e adequadamente rotulados, além de poderem ser usados legalmente. Mais dados não são automaticamente melhores: importam qualidade, equilíbrio, diversidade e alinhamento com o comportamento desejado. RLHF usa preferências humanas para orientar o comportamento.",
        "ROUGE mede sobreposição de texto e é usado com frequência em sumarização; BLEU é associado à tradução; BERTScore compara similaridade semântica contextual. Avaliação humana, conjuntos de benchmark, Amazon Bedrock Model Evaluation e LLM como juiz (LLM-as-a-judge) têm vantagens e limitações. As métricas da aplicação também devem cobrir recuperação, fluxos agênticos, latência, custo, conclusão de tarefas e satisfação dos usuários.",
      ],
      keyPoints: [
        "A atualização por ajuste fino custa mais e costuma ser mais lenta do que atualizar dados de RAG.",
        "Métricas automatizadas precisam de dados representativos e julgamento humano.",
        "Avalie o fluxo RAG ou agêntico completo, não apenas o modelo de base.",
      ],
      examFocus: "Nenhuma métrica isolada comprova o sucesso. Combine medidas técnicas, humanas, de IA responsável e de negócio.",
    },
  ],
  comparisons: [
    { label: "Amazon Bedrock Knowledge Bases", value: "Fluxo gerenciado de RAG sobre dados corporativos." },
    { label: "Bedrock Agents / AgentCore", value: "Orquestração em várias etapas e infraestrutura para agentes." },
    { label: "OpenSearch / Aurora PostgreSQL", value: "Armazenamentos comuns para embeddings vetoriais." },
    { label: "SageMaker JumpStart", value: "Descubra e implante modelos e soluções pré-treinados." },
  ],
  traps: [
    "RAG recupera conhecimento; não retreina o modelo de base.",
    "Ajuste fino não é a resposta padrão para fatos que mudam com frequência.",
    "Uma pontuação de benchmark, sozinha, não comprova sucesso de negócio.",
  ],
  recall: [
    "Ordene as principais etapas de um pipeline de RAG.",
    "Escolha RAG, prompting ou ajuste fino para um cenário.",
    "Cite dimensões técnicas, de negócio e de IA responsável para avaliar uma aplicação.",
  ],
};

const RESPONSIBLE_AI_PT_BR: DomainContentCopy = {
  title: "Promova resultados responsáveis com IA",
  overview: "IA responsável é uma disciplina contínua ao longo do ciclo de vida. As equipes definem o comportamento esperado, examinam dados e resultados, documentam limitações, monitoram o uso em produção e mantêm uma responsabilização humana efetiva.",
  topics: [
    "Equidade (fairness) avalia se os resultados criam disparidades injustificadas entre grupos relevantes.",
    "Explicabilidade (explainability) ajuda a entender fatores que influenciam as saídas; transparência (transparency) comunica dados, limitações, uso pretendido e responsabilidades.",
    "Robustez (robustness) é a confiabilidade diante de mudanças ou ataques. Privacidade e segurança protegem pessoas e dados.",
    "Revisão humana (human-in-the-loop) é importante em decisões de alto impacto, ambíguas ou com baixa confiança.",
    "O Amazon SageMaker Clarify pode ajudar a analisar viés e explicar previsões; cartões de modelo (Model Cards) documentam uso pretendido, desempenho e limitações.",
    "Amazon Bedrock Guardrails pode filtrar conteúdo nocivo e tópicos negados, mas os controles precisam ser testados e monitorados.",
  ],
  theory: [
    {
      id: "principles-risks",
      title: "Princípios e riscos de IA responsável",
      summary: "Equilibre o valor da IA com equidade, segurança, veracidade, privacidade, robustez e responsabilização.",
      paragraphs: [
        "Equidade (fairness) examina se os resultados produzem diferenças injustificadas entre grupos relevantes. Inclusividade considera se dados e projeto representam as pessoas afetadas. Veracidade diz respeito à confiabilidade do conteúdo; robustez, à confiabilidade diante de mudanças na distribuição dos dados, entradas malformadas ou pressão adversarial.",
        "Os riscos de IA generativa incluem conteúdo tóxico, alucinações, violação de propriedade intelectual, plágio, saídas enviesadas, exposição de dados pessoais, perda de confiança e impactos no trabalho. As consequências jurídicas e reputacionais dependem do caso de uso, das pessoas afetadas, da jurisdição, dos dados e do grau de confiança depositado no sistema.",
        "A sustentabilidade também influencia a seleção responsável de modelos. Modelos maiores e inferências repetidas consomem mais energia e elevam custos; um modelo menor, adequado à tarefa, pode equilibrar melhor capacidade e impacto ambiental.",
      ],
      keyPoints: [
        "Equidade depende do contexto e deve ser medida entre subgrupos relevantes.",
        "IA responsável abrange aspectos sociais, jurídicos, operacionais e ambientais.",
        "Alta capacidade não justifica uso de alto impacto sem controles.",
      ],
      examFocus: "Espere cenários que perguntam qual princípio ou risco de IA responsável está mais diretamente envolvido.",
    },
    {
      id: "data-bias-variance",
      title: "Qualidade dos dados, viés e variância",
      summary: "A composição dos dados e as escolhas de medição moldam o comportamento do modelo antes da implantação.",
      paragraphs: [
        "Dados representativos devem cobrir as populações e condições de operação relevantes. Fontes curadas, classes equilibradas, qualidade dos rótulos, diversidade e inclusividade importam. Dados históricos podem perpetuar desigualdades do passado, e variáveis aparentemente neutras podem funcionar como proxies de características protegidas.",
        "Viés pode significar erro sistemático ou distorção injusta. Alto viés do modelo está associado a subajuste (underfitting); alta variância, a sobreajuste (overfitting) e sensibilidade aos dados de treinamento. Ambos podem gerar resultados imprecisos ou desiguais.",
        "Análise por subgrupos, auditorias humanas, revisão da qualidade dos rótulos, SageMaker Clarify, SageMaker Model Monitor e Amazon Augmented AI ajudam a identificar ou gerenciar problemas. O monitoramento precisa continuar porque populações e comportamentos em produção mudam.",
      ],
      keyPoints: [
        "Remover um atributo protegido não elimina efeitos de variáveis proxy.",
        "A acurácia geral pode ocultar falhas em subgrupos.",
        "Dados e resultados precisam de monitoramento após o lançamento.",
      ],
      examFocus: "Quando um cenário mencionar resultados desiguais, examine representatividade, rótulos, proxies e métricas por subgrupo.",
    },
    {
      id: "explain-transparency",
      title: "Explicabilidade, transparência e projeto centrado nas pessoas",
      summary: "As pessoas precisam de explicações adequadas, comunicação clara e meios de contestar resultados de IA com consequências relevantes.",
      paragraphs: [
        "Interpretabilidade descreve o quanto um modelo é compreensível por sua própria natureza. Explicabilidade usa métodos ou artefatos para ajudar as pessoas a entender o comportamento do modelo e os fatores que influenciaram um resultado. Transparência comunica uso pretendido, dados, licenças, limitações, avaliação, responsáveis e quando há participação de IA.",
        "SageMaker Clarify pode apresentar explicações por atribuição de características. SageMaker Model Cards documenta uso pretendido, desempenho e limitações. Bedrock Model Evaluation apoia avaliações estruturadas de FMs. Modelos abertos podem ser mais inspecionáveis, mas abertura, por si só, não garante equidade nem segurança.",
        "O projeto centrado nas pessoas apresenta explicações em linguagem adequada a quem é afetado, oferece canais de feedback ou recurso e atribui responsabilidade real. A revisão humana só é efetiva quando quem revisa dispõe de contexto, autoridade e tempo para intervir.",
      ],
      keyPoints: [
        "Documentação transparente e explicação de uma decisão específica atendem a necessidades distintas.",
        "Explicabilidade pode envolver compromissos com complexidade ou desempenho do modelo.",
        "A supervisão humana precisa funcionar de verdade na operação.",
      ],
      examFocus: "Escolha práticas conforme a necessidade: documentação, análise de viés, explicação de características ou revisão humana.",
    },
    {
      id: "controls-lifecycle",
      title: "Controles ao longo do ciclo de vida de IA responsável",
      summary: "O comportamento responsável é projetado, testado, documentado, monitorado e aprimorado continuamente.",
      paragraphs: [
        "Antes do desenvolvimento, defina uso pretendido e proibido, partes interessadas, nível de risco e critérios de sucesso. Durante o desenvolvimento, examine dados, compare resultados por subgrupo, faça testes red team, verifique controles de segurança e documente limitações. Na implantação, restrinja o uso, informe quando há IA e estabeleça escalonamento para revisão humana.",
        "Amazon Bedrock Guardrails permite configurar tópicos negados, filtros de conteúdo nocivo, tratamento de informações confidenciais e verificações de fundamentação contextual (contextual grounding). SageMaker Model Monitor observa o comportamento do modelo; Amazon A2I apoia fluxos de revisão humana.",
        "Após a implantação, colete feedback, monitore incidentes e desvios, revise os controles periodicamente e atualize a documentação. Nenhum guardrail ou método de avaliação elimina a necessidade de governança e responsabilização.",
      ],
      keyPoints: [
        "Os controles devem ser proporcionais ao impacto e ao custo de falhas.",
        "Guardrails são uma camada de proteção dentro de um sistema mais amplo.",
        "Feedback e monitoramento completam o ciclo de vida.",
      ],
      examFocus: "A resposta mais segura geralmente combina prevenção, detecção, supervisão humana, documentação e monitoramento.",
    },
  ],
  comparisons: [
    { label: "Equidade (fairness)", value: "Examina diferenças injustificadas entre resultados." },
    { label: "Explicabilidade (explainability)", value: "Ajuda a compreender o raciocínio ou os fatores que influenciaram o modelo." },
    { label: "Transparência (transparency)", value: "Comunica projeto do sistema, dados, limitações e responsabilidades." },
    { label: "Robustez (robustness)", value: "Mantém comportamento confiável diante de condições variáveis." },
  ],
  traps: [
    "Remover um atributo protegido não elimina automaticamente o viés de variáveis proxy.",
    "Aprovação humana só ajuda quando revisores têm autoridade, contexto e tempo.",
    "IA responsável não é uma lista de verificação feita apenas antes do lançamento.",
  ],
  recall: [
    "Diferencie equidade, transparência, explicabilidade e robustez.",
    "Explique por que a supervisão humana pode ser necessária.",
    "Descreva como o monitoramento apoia IA responsável após a implantação.",
  ],
};

const SECURITY_GOVERNANCE_PT_BR: DomainContentCopy = {
  title: "Proteja e governe soluções de IA",
  overview: "Aplique princípios conhecidos de segurança em nuvem à IA: privilégio mínimo, criptografia, conectividade privada, classificação de dados, auditoria, responsabilidades definidas, uso aprovado e evidências de que os controles continuam funcionando.",
  topics: [
    "Funções e políticas do IAM aplicam o princípio do privilégio mínimo. AWS KMS oferece controle de chaves de criptografia; AWS PrivateLink pode fornecer conectividade privada a serviços compatíveis.",
    "Amazon Macie descobre dados sensíveis no Amazon S3. CloudTrail registra atividade de API; AWS Config avalia a configuração de recursos.",
    "O modelo de responsabilidade compartilhada continua valendo: a AWS protege a nuvem; os clientes protegem seus dados, identidades, configurações e uso dos modelos.",
    "Governança define responsáveis, uso aceitável, níveis de risco, aprovações, monitoramento, documentação e resposta a incidentes.",
    "Fundamentação, RAG, validação da saída, sinais de confiança, citações e revisão humana podem reduzir o risco de alucinação.",
    "Bedrock Guardrails e controles do AgentCore ajudam a restringir o comportamento de modelos e agentes, mas não substituem IAM, criptografia, auditoria ou testes.",
  ],
  theory: [
    {
      id: "shared-security",
      title: "Responsabilidade compartilhada e segurança em camadas",
      summary: "Aplique fundamentos de segurança em nuvem aos dados, modelos, aplicações, ferramentas e ações de agentes.",
      paragraphs: [
        "A AWS é responsável pela segurança da infraestrutura da nuvem. Os clientes continuam responsáveis por identidades, permissões, classificação de dados, escolhas de criptografia, código da aplicação, configuração de rede, prompts, dados recuperados, uso do modelo e tratamento das respostas. Serviços gerenciados reduzem o trabalho operacional, mas não transferem todas as decisões de segurança.",
        "Funções e políticas do IAM devem conceder somente as permissões necessárias (least privilege). AWS KMS permite controlar chaves de criptografia; proteja dados em repouso e em trânsito. AWS PrivateLink pode manter o tráfego de serviços compatíveis em conectividade privada. Limites de rede, gerenciamento de segredos, gestão de vulnerabilidades e detecção de ameaças também fazem parte da arquitetura da aplicação.",
        "Agentes exigem atenção especial porque podem executar ações. Identidade do agente, permissões de ferramentas, aplicação de políticas, registros de ações, validação de entradas e aprovação humana para etapas de alto impacto ajudam a limitar o alcance de uma falha.",
      ],
      keyPoints: [
        "Usar IA gerenciada não transfere à AWS a governança dos dados do cliente.",
        "O privilégio mínimo se aplica a pessoas, aplicações, modelos e ferramentas de agentes.",
        "Combine controles de identidade, rede, criptografia, validação e monitoramento.",
      ],
      examFocus: "Identifique se a AWS ou o cliente controla a camada específica descrita no cenário.",
    },
    {
      id: "data-security-lineage",
      title: "Engenharia segura de dados, linhagem e privacidade",
      summary: "Saiba de onde os dados vieram, quem pode usá-los, como mudam e por quanto tempo são mantidos.",
      paragraphs: [
        "Engenharia segura de dados avalia qualidade e integridade, classifica o nível de sensibilidade, controla acesso, criptografa e limita coleta e retenção. Técnicas de aprimoramento da privacidade podem reduzir exposição por minimização, mascaramento, tokenização, agregação ou outros métodos adequados ao caso de uso.",
        "Linhagem de dados (data lineage) registra origem, transformações, responsáveis e movimentação. Catalogação facilita descoberta e governança. Citações de fontes vinculam a saída do modelo às evidências de apoio; cartões de modelo (Model Cards) documentam origem, uso pretendido e limitações do modelo.",
        "Amazon Macie descobre dados sensíveis no S3. CloudTrail registra atividade de API. Registrar interações com IA pode apoiar auditoria e resposta a incidentes, mas logs também podem conter prompts e respostas sensíveis e, por isso, exigem controles de acesso e retenção.",
      ],
      keyPoints: [
        "Linhagem registra a proveniência dos dados ao longo do ciclo de vida.",
        "Uma citação facilita a rastreabilidade, mas não comprova, por si só, que a resposta está correta.",
        "Logs são evidências e também podem conter dados sensíveis.",
      ],
      examFocus: "Diferencie descoberta de dados sensíveis, auditoria de APIs, documentação de modelos e citação de fontes.",
    },
    {
      id: "ai-threats",
      title: "Ameaças específicas de IA e proteção das saídas",
      summary: "Trate prompts, conteúdo recuperado, ferramentas e respostas geradas como limites de segurança.",
      paragraphs: [
        "Injeção de prompt (prompt injection) insere instruções em conteúdo do usuário ou recuperado para manipular o comportamento do modelo. Vazamento de dados pode expor segredos por prompts, recuperação, logs ou respostas. Envenenamento de modelo ou de dados tenta corromper o comportamento. Conteúdo tóxico ou inseguro pode causar danos diretos às pessoas e à reputação da organização.",
        "As medidas de mitigação incluem separar instruções confiáveis de dados não confiáveis, limitar permissões de ferramentas, filtrar e validar entradas e saídas, aplicar Bedrock Guardrails, testar jailbreaks, fazer red team, monitorar interações e exigir aprovação para ações com consequências relevantes.",
        "Controles contra alucinações incluem fundamentação em RAG, citações, validação da saída com sistemas confiáveis, sinais de confiança, esquemas de resposta restritos e revisão humana. Uma pontuação de confiança é apenas um sinal, não uma prova: uma resposta fluente ou confiante ainda pode estar errada.",
      ],
      keyPoints: [
        "RAG melhora a fundamentação apenas quando as fontes e a recuperação são confiáveis.",
        "Valide respostas geradas antes de usá-las em ações posteriores.",
        "Ferramentas de agentes podem transformar um erro do modelo em uma ação no mundo real.",
      ],
      examFocus: "Prefira defesa em profundidade; não dependa de um único guardrail nem da confiança expressa pelo próprio modelo.",
    },
    {
      id: "governance-compliance",
      title: "Governança, conformidade e evidências de auditoria",
      summary: "Transforme políticas em processos operacionais responsáveis, observáveis e revisados regularmente.",
      paragraphs: [
        "A governança de IA define responsáveis, usos aceitáveis e proibidos, classificação de risco, aprovações necessárias, documentação, monitoramento, retenção, residência dos dados, resposta a incidentes, periodicidade de revisão e capacitação das equipes. Frameworks como a Generative AI Security Scoping Matrix ajudam a classificar responsabilidades e padrões de implantação.",
        "AWS Config avalia configurações de recursos; CloudTrail registra atividade de API; AWS Audit Manager organiza evidências; AWS Artifact disponibiliza relatórios de conformidade e contratos da AWS; Amazon Inspector identifica determinadas vulnerabilidades de software; e AWS Trusted Advisor apresenta recomendações.",
        "A conformidade depende da carga de trabalho, do setor, da região geográfica e dos dados. Relatórios de conformidade da AWS podem apoiar a demonstração de controles da AWS, mas o cliente ainda precisa configurar e operar corretamente os controles da própria carga de trabalho.",
      ],
      keyPoints: [
        "Artifact fornece relatórios da AWS; Audit Manager ajuda a reunir evidências de auditoria do cliente.",
        "Config avalia configurações; CloudTrail registra chamadas de API.",
        "Governança inclui pessoas, políticas, treinamento e revisões periódicas — não apenas serviços.",
      ],
      examFocus: "Questões sobre serviços costumam depender do substantivo principal: relatório, evidência, configuração, atividade de API, vulnerabilidade ou recomendação.",
    },
  ],
  comparisons: [
    { label: "Amazon Macie", value: "Descobre e classifica dados sensíveis no S3." },
    { label: "AWS CloudTrail", value: "Registra atividade de API da conta para auditoria." },
    { label: "AWS Artifact", value: "Disponibiliza relatórios de conformidade e contratos da AWS." },
    { label: "AWS Audit Manager", value: "Coleta e organiza evidências para auditorias." },
  ],
  traps: [
    "Os controles do provedor do modelo não eliminam a responsabilidade do cliente pelos dados de entrada e pelo acesso.",
    "Guardrails complementam, mas não substituem, IAM e segurança de dados.",
    "Uma resposta confiante do modelo ainda pode estar errada.",
  ],
  recall: [
    "Atribua responsabilidades de segurança entre AWS e cliente.",
    "Escolha Macie, CloudTrail, Artifact ou Audit Manager para cada cenário.",
    "Liste métodos de fundamentação e validação para reduzir riscos de alucinação.",
  ],
};

export const localizedDomainNames: Record<string, string> = {
  "aif-c01:1": "Fundamentos de IA e aprendizado de máquina (AI and ML fundamentals)",
  "aif-c01:2": "Conceitos de IA generativa (Generative AI concepts)",
  "aif-c01:3": "Aplicações de modelos de base (Foundation model applications)",
  "aif-c01:4": "IA responsável (Responsible AI)",
  "aif-c01:5": "Segurança e governança de IA (AI security and governance)",
  "clf-c02:1": "Conceitos de nuvem (Cloud Concepts)",
  "clf-c02:2": "Segurança e conformidade (Security and Compliance)",
  "clf-c02:3": "Tecnologia e serviços de nuvem (Cloud Technology and Services)",
  "clf-c02:4": "Faturamento, preços e suporte (Billing, Pricing, and Support)",
  "saa-c03:1": "Projetar arquiteturas seguras",
  "saa-c03:2": "Projetar arquiteturas resilientes",
  "saa-c03:3": "Projetar arquiteturas de alto desempenho",
  "saa-c03:4": "Projetar arquiteturas com custos otimizados",
  "aib-c01:1": "Fundamentos e letramento em IA",
  "aib-c01:2": "Estratégia de IA e geração de valor para o negócio",
  "aib-c01:3": "Governança de IA e liderança em IA responsável",
  "aib-c01:4": "Prontidão organizacional, liderança e transformação com IA",
};

const localizedDomainSummaries: Record<string, string> = {
  "aif-c01:1": "Termos fundamentais de IA, métodos de aprendizado, casos de uso, ciclo de vida, métricas e serviços gerenciados de IA da AWS.",
  "aif-c01:2": "Modelos de base (foundation models), tokens, embeddings, contexto, agentes, capacidades, limitações e custos.",
  "aif-c01:3": "Seleção de modelos, RAG, engenharia de prompts, agentes, personalização, avaliação e bancos vetoriais.",
  "aif-c01:4": "Equidade (fairness), transparência, explicabilidade, robustez, supervisão humana e projeto responsável.",
  "aif-c01:5": "IAM, criptografia, privacidade, governança, auditabilidade, guardrails e mitigação de alucinações.",
  "clf-c02:1": "Valor da nuvem, migração, princípios de arquitetura, elasticidade, disponibilidade e economia da nuvem.",
  "clf-c02:2": "Modelo de responsabilidade compartilhada, IAM, segurança, governança, conformidade, criptografia e proteção.",
  "clf-c02:3": "Infraestrutura AWS, computação, armazenamento, bancos de dados, redes, análise, AI/ML, implantação e operação.",
  "clf-c02:4": "Modelos de preço, ferramentas de custos, orçamentos, planos de suporte, recursos técnicos e assistência para contas.",
  "saa-c03:1": "Projete acesso seguro, workloads e proteção de dados.",
  "saa-c03:2": "Projete arquiteturas resilientes, desacopladas e de alta disponibilidade.",
  "saa-c03:3": "Escolha computação, armazenamento, redes e bancos de dados de alto desempenho.",
  "saa-c03:4": "Selecione serviços de armazenamento, computação, bancos de dados e rede com custos eficientes.",
  "aib-c01:1": "Aplique conceitos de IA, tipos de solução, técnicas de IA generativa e recursos da AWS em decisões estratégicas.",
  "aib-c01:2": "Priorize oportunidades, elabore casos de negócio, meça o ROI e vincule investimentos em IA a resultados de negócio.",
  "aib-c01:3": "Estabeleça a governança, gerencie riscos, cumpra obrigações regulatórias e lidere decisões sobre o uso responsável da IA.",
  "aib-c01:4": "Avalie a prontidão organizacional, lidere a mudança, desenvolva competências nas equipes e amplie a escala dos pilotos bem-sucedidos.",
};

const CLF_PT_BR: Record<number, DomainContentCopy> = {
  1: {
    title: "Conceitos de nuvem",
    overview: "Entenda o valor da nuvem AWS, os princípios de arquitetura, a elasticidade, a disponibilidade e os fatores que orientam uma migração.",
    topics: [
      "A nuvem pode trocar investimentos iniciais em infraestrutura por custos variáveis e permitir que os recursos acompanhem a demanda.",
      "Elasticidade ajusta recursos à demanda; escalabilidade aumenta ou reduz a capacidade; alta disponibilidade reduz interrupções; agilidade acelera mudanças.",
      "Migrações podem usar estratégias diferentes conforme o objetivo e as restrições. O AWS Cloud Adoption Framework (AWS CAF) ajuda a organizar a transformação em nuvem.",
    ],
    theory: [
      { id: "clf-c02-1-1", title: "Valor da nuvem e economia", summary: "Relacione o modelo de nuvem ao resultado de negócio, não apenas à infraestrutura.", paragraphs: ["A nuvem pode reduzir a necessidade de grandes investimentos iniciais em data centers. Em vez de adquirir capacidade para o pico previsto, uma organização pode consumir recursos sob demanda e ajustar o uso conforme a necessidade.", "O benefício econômico depende da carga de trabalho e de como os recursos são escolhidos e operados. A migração, por si só, não garante redução de custos; compare o custo total e os resultados esperados."], keyPoints: ["Consumo sob demanda pode substituir parte do investimento inicial.", "Ajustar capacidade à demanda pode evitar excesso de provisionamento.", "Avalie custos e benefícios no contexto da carga de trabalho."], examFocus: "Associe a necessidade de negócio ao benefício de nuvem mais relevante." },
      { id: "clf-c02-1-2", title: "Elasticidade, escalabilidade e disponibilidade", summary: "Diferencie capacidade de adaptação, crescimento e continuidade do serviço.", paragraphs: ["Elasticidade (elasticity) permite ajustar recursos quando a demanda varia. Escalabilidade (scalability) é a capacidade de aumentar ou diminuir a capacidade para atender à carga de trabalho.", "Alta disponibilidade (high availability) busca manter um serviço acessível apesar de falhas. Agilidade (agility) descreve a capacidade de experimentar e entregar mudanças com rapidez; esses conceitos atendem a necessidades distintas."], keyPoints: ["Elasticidade acompanha variações de demanda.", "Escalabilidade trata de ajustar capacidade.", "Alta disponibilidade e agilidade descrevem objetivos diferentes."], examFocus: "Observe se o cenário enfatiza variação de demanda, crescimento, continuidade ou velocidade de mudança." },
      { id: "clf-c02-1-3", title: "Migração e adoção da nuvem", summary: "Use objetivos e restrições para orientar a estratégia de migração.", paragraphs: ["Uma migração começa com objetivos de negócio, dependências, riscos e requisitos. As estratégias variam: uma aplicação pode ser movida com poucas alterações, modernizada ou substituída, conforme o caso.", "O AWS Cloud Adoption Framework (AWS CAF) ajuda organizações a estruturar a transformação em nuvem considerando diferentes perspectivas. Ele é uma estrutura de orientação, não um serviço de migração."], keyPoints: ["A estratégia depende do estado da aplicação e dos objetivos.", "Considere dependências e restrições antes de escolher uma abordagem.", "O AWS CAF orienta a adoção organizacional da nuvem."], examFocus: "Escolha a abordagem que melhor atende ao objetivo e às restrições descritos." },
    ],
    comparisons: [{ label: "Elasticidade", value: "Ajusta recursos às mudanças de demanda." }, { label: "Escalabilidade", value: "Aumenta ou reduz a capacidade para atender à carga." }, { label: "Alta disponibilidade", value: "Busca manter o serviço acessível diante de falhas." }],
    traps: ["Confundir elasticidade com alta disponibilidade.", "Supor que migrar para a nuvem reduz custos automaticamente."],
    recall: ["Explique a diferença entre elasticidade e escalabilidade.", "Relacione o AWS CAF à adoção da nuvem.", "Dê um exemplo de benefício econômico da nuvem e uma condição para que ele se concretize."],
  },
  2: {
    title: "Segurança e conformidade",
    overview: "Revise o modelo de responsabilidade compartilhada da AWS, o gerenciamento de identidade, a proteção de dados e os recursos de conformidade.",
    topics: [
      "No modelo de responsabilidade compartilhada, a AWS protege a infraestrutura da nuvem; o cliente protege o que configura e executa na nuvem, conforme o serviço utilizado.",
      "O AWS Identity and Access Management (IAM) controla identidades e permissões. Conceda somente as permissões necessárias, seguindo o princípio do privilégio mínimo (least privilege).",
      "Criptografia, monitoramento, governança e controles de conformidade ajudam a proteger dados e workloads; responsabilidades específicas variam conforme os serviços escolhidos.",
    ],
    theory: [
      { id: "clf-c02-2-1", title: "Modelo de responsabilidade compartilhada", summary: "Identifique quem controla a camada de tecnologia mencionada no cenário.", paragraphs: ["A AWS é responsável pela segurança da nuvem: protege a infraestrutura que executa os serviços. O cliente é responsável pela segurança na nuvem, incluindo dados, identidades, configurações e aplicações, de acordo com os serviços utilizados.", "A divisão exata varia por serviço. Serviços gerenciados podem reduzir tarefas operacionais do cliente, mas não eliminam responsabilidades sobre dados, acesso e configuração."], keyPoints: ["A AWS protege a infraestrutura subjacente.", "O cliente protege seu uso dos serviços e seus dados.", "As responsabilidades variam conforme o serviço."], examFocus: "Atribua cada controle ao responsável pela camada descrita." },
      { id: "clf-c02-2-2", title: "IAM e privilégio mínimo", summary: "Pense em identidade, autenticação, autorização e permissões necessárias.", paragraphs: ["O AWS Identity and Access Management (IAM) ajuda a controlar quem pode acessar recursos da AWS e quais ações pode executar. Políticas definem permissões; usuários, grupos e funções (roles) são formas de organizar o acesso.", "O princípio do privilégio mínimo (least privilege) concede apenas as permissões necessárias para uma tarefa. Prefira credenciais temporárias e funções quando apropriado, em vez de ampliar permissões sem necessidade."], keyPoints: ["Autenticação verifica a identidade; autorização determina as ações permitidas.", "Políticas do IAM definem permissões.", "Privilégio mínimo limita o acesso ao necessário."], examFocus: "Procure a opção que concede o acesso necessário com o menor escopo." },
      { id: "clf-c02-2-3", title: "Proteção de dados e conformidade", summary: "Combine controles técnicos com governança e monitoramento adequados.", paragraphs: ["A proteção de dados pode envolver criptografia em trânsito e em repouso, controle de acesso e práticas de retenção. A escolha dos controles depende da sensibilidade dos dados e dos requisitos da workload.", "A AWS oferece informações e recursos para apoiar programas de conformidade, mas o cliente continua responsável por configurar e operar seus próprios controles. Monitoramento e governança ajudam a identificar e tratar desvios."], keyPoints: ["Proteja dados em trânsito e em repouso conforme o requisito.", "Conformidade depende do uso e da configuração do cliente.", "Monitoramento apoia a detecção de alterações e eventos."], examFocus: "Diferencie recursos de conformidade da AWS das responsabilidades de configuração do cliente." },
    ],
    comparisons: [{ label: "AWS", value: "Protege a infraestrutura que executa os serviços da nuvem." }, { label: "Cliente", value: "Protege dados, identidades, aplicações e configurações na nuvem." }, { label: "IAM", value: "Controla identidades e permissões de acesso aos recursos AWS." }],
    traps: ["Achar que um serviço gerenciado transfere toda a responsabilidade à AWS.", "Conceder permissões amplas quando o cenário pede acesso específico."],
    recall: ["Explique a diferença entre segurança da nuvem e segurança na nuvem.", "Como o IAM aplica o princípio do privilégio mínimo?", "Por que conformidade não é responsabilidade exclusiva da AWS?"],
  },
  3: {
    title: "Tecnologia e serviços de nuvem",
    overview: "Reconheça a infraestrutura global da AWS e associe categorias de serviços aos requisitos de computação, armazenamento, rede e operação.",
    topics: [
      "Regiões (Regions) são áreas geográficas; zonas de disponibilidade (Availability Zones, AZs) são locais isolados dentro de uma Região; pontos de presença incluem localizações de borda (edge locations).",
      "A AWS oferece categorias de computação, contêineres, serviços sem servidor, armazenamento, bancos de dados e redes para diferentes requisitos de workload.",
      "Serviços de implantação, gerenciamento, análise, integração e inteligência artificial/aprendizado de máquina (AI/ML) apoiam diferentes etapas da operação na nuvem.",
    ],
    theory: [
      { id: "clf-c02-3-1", title: "Infraestrutura global da AWS", summary: "Use a hierarquia geográfica para entender alcance e isolamento.", paragraphs: ["Uma Região AWS (AWS Region) é uma área geográfica separada. Cada Região contém várias zonas de disponibilidade (Availability Zones, AZs), que consistem em um ou mais data centers com energia, rede e conectividade redundantes.", "Localizações de borda (edge locations) apoiam a entrega de conteúdo e outros serviços próximos aos usuários. Regiões, AZs e locais de borda têm funções diferentes; a escolha depende de latência, disponibilidade, residência de dados e serviços necessários."], keyPoints: ["Regiões são áreas geográficas separadas.", "AZs são locais isolados dentro de uma Região.", "Locais de borda aproximam determinados serviços dos usuários."], examFocus: "Identifique se o requisito trata de localização geográfica, isolamento entre falhas ou entrega próxima ao usuário." },
      { id: "clf-c02-3-2", title: "Categorias de serviços AWS", summary: "Escolha a categoria de tecnologia pelo requisito, antes de escolher um produto específico.", paragraphs: ["A AWS oferece serviços de computação, contêineres e execução sem servidor (serverless), além de armazenamento, bancos de dados e redes. Cada categoria resolve necessidades distintas e pode oferecer diferentes níveis de gerenciamento.", "A prova pode descrever o resultado necessário em vez do nome do serviço. Parta do requisito — por exemplo, armazenar objetos, executar código ou conectar redes — e então identifique a categoria adequada."], keyPoints: ["Comece pelo requisito da workload.", "Diferencie categorias por função e nível de gerenciamento.", "Não escolha um serviço só porque o nome parece familiar."], examFocus: "Associe o verbo ou requisito principal à categoria de serviço correspondente." },
      { id: "clf-c02-3-3", title: "Implantação, gerenciamento e análise", summary: "Reconheça as categorias que ajudam a operar e integrar workloads.", paragraphs: ["Serviços AWS também apoiam implantação, gerenciamento, monitoramento, análise de dados e integração entre aplicações. Recursos de inteligência artificial e aprendizado de máquina (AI/ML) cobrem tarefas de análise e criação de soluções com modelos.", "A opção mais adequada depende da tarefa descrita e do grau de controle ou gerenciamento desejado. Evite inferir capacidades além das informadas no cenário."], keyPoints: ["Serviços de operação apoiam a gestão das workloads.", "Análise e integração atendem a necessidades distintas.", "Escolha pela função necessária, não por uma associação vaga."], examFocus: "Classifique primeiro a necessidade: implantar, monitorar, analisar, integrar ou aplicar AI/ML." },
    ],
    comparisons: [{ label: "Região", value: "Área geográfica que contém zonas de disponibilidade." }, { label: "Zona de disponibilidade (AZ)", value: "Local isolado dentro de uma Região para desenhar workloads resilientes." }, { label: "Localização de borda", value: "Ponto distribuído que aproxima determinados serviços dos usuários." }],
    traps: ["Tratar Região, AZ e localização de borda como sinônimos.", "Escolher um serviço sem relacioná-lo ao requisito do cenário."],
    recall: ["Como uma Região difere de uma AZ?", "Quando uma localização de borda pode ser relevante?", "Associe computação, armazenamento e rede a um requisito de exemplo."],
  },
  4: {
    title: "Faturamento, preços e suporte",
    overview: "Compare opções de preço, reconheça ferramentas de custos e identifique planos e recursos de suporte da AWS.",
    topics: [
      "Preços sob demanda (On-Demand), Savings Plans, instâncias reservadas (Reserved Instances) e Spot atendem a diferentes padrões de uso, compromisso e flexibilidade.",
      "AWS Pricing Calculator estima custos; Cost Explorer analisa gastos; AWS Budgets ajuda a acompanhar custos e uso; AWS Organizations apoia o gerenciamento de várias contas.",
      "Planos AWS Support e recursos como Trusted Advisor, documentação e parceiros AWS oferecem diferentes formas de orientação e assistência.",
    ],
    theory: [
      { id: "clf-c02-4-1", title: "Modelos de preço AWS", summary: "Compare flexibilidade, compromisso e tolerância a interrupções.", paragraphs: ["Sob demanda (On-Demand) permite pagar pelo uso sem compromisso de longo prazo. Savings Plans e instâncias reservadas (Reserved Instances) podem oferecer preços reduzidos em troca de compromisso, conforme os termos aplicáveis.", "Instâncias Spot usam capacidade disponível com desconto e podem ser interrompidas. A opção adequada depende da previsibilidade de uso, do compromisso aceitável e da capacidade da workload de tolerar interrupções."], keyPoints: ["On-Demand favorece flexibilidade sem compromisso de longo prazo.", "Savings Plans e Reserved Instances envolvem compromisso.", "Spot é indicado para workloads que toleram interrupção."], examFocus: "Compare duração do uso, compromisso e tolerância à interrupção." },
      { id: "clf-c02-4-2", title: "Ferramentas de faturamento e custos", summary: "Escolha a ferramenta pelo trabalho: estimar, analisar, acompanhar ou organizar contas.", paragraphs: ["AWS Pricing Calculator ajuda a estimar custos antes de implantar uma workload. AWS Cost Explorer permite visualizar e analisar custos e uso ao longo do tempo.", "AWS Budgets permite definir orçamentos e acompanhar custos ou uso. AWS Organizations ajuda a gerenciar várias contas e pode apoiar a consolidação do faturamento."], keyPoints: ["Pricing Calculator estima custos.", "Cost Explorer analisa custos e uso registrados.", "Budgets acompanha limites; Organizations ajuda a administrar contas."], examFocus: "Associe o verbo do cenário — estimar, analisar, monitorar ou gerenciar contas — à ferramenta." },
      { id: "clf-c02-4-3", title: "Suporte e orientação AWS", summary: "Identifique o canal de apoio adequado à necessidade descrita.", paragraphs: ["Os planos AWS Support oferecem diferentes níveis de orientação técnica e assistência. Os detalhes e a disponibilidade dependem do plano vigente.", "Trusted Advisor apresenta verificações e recomendações em áreas como otimização de custos, segurança, desempenho, tolerância a falhas e limites de serviço. Documentação AWS e parceiros também podem apoiar o planejamento e a operação."], keyPoints: ["Planos de suporte diferem no nível de assistência.", "Trusted Advisor apresenta recomendações sobre recursos e práticas.", "Documentação é uma fonte de orientação técnica."], examFocus: "Diferencie assistência de suporte, recomendações automatizadas e documentação." },
    ],
    comparisons: [{ label: "Pricing Calculator", value: "Estima custos planejados." }, { label: "Cost Explorer", value: "Analisa custos e uso registrados." }, { label: "AWS Budgets", value: "Acompanha custos ou uso em relação a limites definidos." }, { label: "Trusted Advisor", value: "Apresenta recomendações em áreas de boas práticas." }],
    traps: ["Confundir estimativa de custo com análise de gastos reais.", "Escolher Spot para uma carga que não pode tolerar interrupções."],
    recall: ["Quando escolher On-Demand, Savings Plans ou Spot?", "Qual ferramenta estima custos e qual analisa gastos?", "Que tipo de recurso o Trusted Advisor oferece?"],
  },
};

export function localizedDomainName(certificationId: string, domainId: number, fallback: string): string {
  return localizedDomainNames[`${certificationId}:${domainId}`] ?? fallback;
}

export function localizedDomainSummary(certificationId: string, domainId: number, fallback: string): string {
  return localizedDomainSummaries[`${certificationId}:${domainId}`] ?? fallback;
}

function localizedContentCopy(section: LearnerContentSection): DomainContentCopy | undefined {
  if (section.id === "domain-1-foundations") return AI_FOUNDATIONS_PT_BR;
  if (section.id === "domain-2-genai") return GENAI_PT_BR;
  if (section.id === "domain-3-fm-applications") return FM_APPLICATIONS_PT_BR;
  if (section.id === "domain-4-responsible-ai") return RESPONSIBLE_AI_PT_BR;
  if (section.id === "domain-5-security") return SECURITY_GOVERNANCE_PT_BR;
  if (section.certificationId === "aib-c01") {
    const lesson = AIB_LESSONS_PT_BR[section.id];
    if (lesson) {
      return {
        ...lesson,
        title: localizedDomainName(section.certificationId, section.domainId, section.title),
        overview: localizedDomainSummary(section.certificationId, section.domainId, section.overview),
      };
    }
  }
  if (section.certificationId === "clf-c02") return CLF_PT_BR[section.domainId];
  return undefined;
}

export function hasLocalizedContentSection(section: LearnerContentSection): boolean {
  return localizedContentCopy(section) !== undefined;
}

export function localizeContentSection(section: LearnerContentSection, locale: "en" | "pt-BR"): LearnerContentSection {
  if (locale !== "pt-BR") return section;
  const copy = localizedContentCopy(section);
  return copy ? { ...section, ...copy } : section;
}

export function localizeContentSections(sections: LearnerContentSection[], locale: "en" | "pt-BR"): LearnerContentSection[] {
  return sections.map((section) => localizeContentSection(section, locale));
}
