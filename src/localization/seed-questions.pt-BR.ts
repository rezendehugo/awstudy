import type { SafeQuestion } from "../../shared/types.ts";

interface TopicCopy {
  englishName: string;
  englishDefinition: string;
  englishCue: string;
  englishMisconception: string;
  name: string;
  definition: string;
  cue: string;
  misconception: string;
}

// Authored seed questions are template-generated from these domain concepts.
// Keep English exam labels beside their PT-BR equivalents where recognition matters.
const DOMAIN_ONE: TopicCopy[] = [
  { englishName: "Machine learning", englishDefinition: "systems learn patterns from data to make predictions or decisions", englishCue: "training examples and predictive patterns", englishMisconception: "all AI requires an ML model", name: "Aprendizado de máquina (Machine learning)", definition: "sistemas aprendem padrões a partir de dados para fazer previsões ou tomar decisões", cue: "exemplos de treinamento e padrões preditivos", misconception: "toda IA exige um modelo de aprendizado de máquina" },
  { englishName: "Deep learning", englishDefinition: "machine learning that uses multilayer neural networks", englishCue: "complex image, speech, or language patterns", englishMisconception: "it is separate from machine learning", name: "Aprendizado profundo (Deep learning)", definition: "aprendizado de máquina que usa redes neurais com várias camadas", cue: "padrões complexos em imagens, fala ou linguagem", misconception: "ele é separado do aprendizado de máquina" },
  { englishName: "Generative AI", englishDefinition: "models create new content such as text, images, audio, or code", englishCue: "content generation from prompts", englishMisconception: "every predictive model is generative", name: "IA generativa (Generative AI)", definition: "modelos criam conteúdo, como texto, imagens, áudio ou código", cue: "geração de conteúdo a partir de prompts", misconception: "todo modelo preditivo é generativo" },
  { englishName: "Agentic AI", englishDefinition: "systems plan steps, use tools or memory, and act toward a goal", englishCue: "multi-step orchestration and tool use", englishMisconception: "any chatbot response is an agent", name: "IA agêntica (Agentic AI)", definition: "sistemas planejam etapas, usam ferramentas ou memória e agem em direção a um objetivo", cue: "orquestração em várias etapas e uso de ferramentas", misconception: "qualquer resposta de chatbot caracteriza um agente" },
  { englishName: "Supervised learning", englishDefinition: "models learn from examples that include target labels", englishCue: "known historical outcomes", englishMisconception: "labels are unnecessary", name: "Aprendizado supervisionado (Supervised learning)", definition: "modelos aprendem com exemplos que incluem rótulos-alvo", cue: "resultados históricos conhecidos", misconception: "rótulos são desnecessários" },
  { englishName: "Unsupervised learning", englishDefinition: "models identify structure in data without target labels", englishCue: "discovering natural customer groups", englishMisconception: "it predicts a supplied category", name: "Aprendizado não supervisionado (Unsupervised learning)", definition: "modelos identificam estruturas nos dados sem rótulos-alvo", cue: "descoberta de grupos naturais de clientes", misconception: "ele prevê uma categoria fornecida" },
  { englishName: "Reinforcement learning", englishDefinition: "an agent improves actions using rewards and penalties", englishCue: "sequential decisions and feedback", englishMisconception: "it requires labeled rows", name: "Aprendizado por reforço (Reinforcement learning)", definition: "um agente melhora suas ações usando recompensas e penalidades", cue: "decisões sequenciais e feedback", misconception: "ele exige linhas de dados rotuladas" },
  { englishName: "Classification", englishDefinition: "predicts a discrete category", englishCue: "fraud or not fraud", englishMisconception: "it predicts a continuous value", name: "Classificação (Classification)", definition: "prevê uma categoria discreta", cue: "fraude ou não fraude", misconception: "prevê um valor contínuo" },
  { englishName: "Regression", englishDefinition: "predicts a continuous numeric value", englishCue: "forecasting revenue or delivery time", englishMisconception: "it only groups similar records", name: "Regressão (Regression)", definition: "prevê um valor numérico contínuo", cue: "previsão de receita ou prazo de entrega", misconception: "apenas agrupa registros semelhantes" },
  { englishName: "Batch inference", englishDefinition: "scores many records together when immediate results are unnecessary", englishCue: "overnight dataset processing", englishMisconception: "it is always lower cost than every alternative", name: "Inferência em lote (Batch inference)", definition: "gera previsões para muitos registros em conjunto quando não há necessidade de resultados imediatos", cue: "processamento noturno de um conjunto de dados", misconception: "sempre custa menos do que qualquer alternativa" },
  { englishName: "Real-time inference", englishDefinition: "returns low-latency predictions for interactive requests", englishCue: "instant recommendations at request time", englishMisconception: "it is intended for offline bulk processing", name: "Inferência em tempo real (Real-time inference)", definition: "retorna previsões com baixa latência para solicitações interativas", cue: "recomendações instantâneas no momento da solicitação", misconception: "destina-se ao processamento em massa offline" },
  { englishName: "Precision", englishDefinition: "measures how many predicted positives are actually positive", englishCue: "false positives are especially costly", englishMisconception: "it measures all actual positives found", name: "Precisão (Precision)", definition: "mede, entre as previsões positivas, quantas realmente são positivas", cue: "falsos positivos (false positives) têm custo especialmente alto", misconception: "mede todos os positivos reais encontrados" },
  { englishName: "Recall", englishDefinition: "measures how many actual positives the model finds", englishCue: "false negatives are especially costly", englishMisconception: "it is identical to accuracy", name: "Revocação (Recall)", definition: "mede quantos positivos reais (actual positives) o modelo encontra", cue: "falsos negativos (false negatives) têm custo especialmente alto", misconception: "é idêntica à acurácia (accuracy)" },
];

const DOMAIN_TWO: TopicCopy[] = [
  { englishName: "Token", englishDefinition: "a unit a model processes in its input or output", englishCue: "usage-based inference cost and context size", englishMisconception: "one token always equals one word", name: "Token", definition: "unidade que o modelo processa na entrada ou na saída", cue: "custo de inferência por uso e tamanho do contexto", misconception: "um token sempre equivale a uma palavra" },
  { englishName: "Embedding", englishDefinition: "a numeric vector representing semantic meaning", englishCue: "semantic similarity search", englishMisconception: "it is the original document text", name: "Representação vetorial (Embedding)", definition: "vetor numérico que representa significado semântico", cue: "busca por similaridade semântica", misconception: "é o texto original do documento" },
  { englishName: "Chunking", englishDefinition: "splitting source material into retrievable units", englishCue: "RAG ingestion and retrieval quality", englishMisconception: "larger chunks are always better", name: "Divisão em blocos (Chunking)", definition: "divisão do material de origem em partes que podem ser recuperadas", cue: "ingestão de dados no RAG e qualidade da recuperação", misconception: "blocos maiores são sempre melhores" },
  { englishName: "Foundation model", englishDefinition: "a broadly trained model adaptable to many downstream tasks", englishCue: "general capabilities and transfer to new use cases", englishMisconception: "it is trained only for one narrow label", name: "Modelo de base (Foundation model)", definition: "modelo treinado com dados amplos e adaptável a várias tarefas posteriores (downstream tasks)", cue: "capacidades gerais e adaptação a novos casos de uso", misconception: "é treinado apenas para um rótulo específico" },
  { englishName: "Transformer", englishDefinition: "a neural architecture using attention to model relationships in sequences", englishCue: "many modern language models", englishMisconception: "it is a vector database", name: "Arquitetura Transformer (Transformer)", definition: "arquitetura neural que usa atenção para modelar relações em sequências", cue: "muitos modelos de linguagem modernos", misconception: "é um banco de dados vetorial" },
  { englishName: "Diffusion model", englishDefinition: "a model that generates media through iterative denoising", englishCue: "image generation", englishMisconception: "it is the same as a classifier", name: "Modelo de difusão (Diffusion model)", definition: "modelo que gera mídia removendo ruído de forma iterativa", cue: "geração de imagens", misconception: "é igual a um classificador" },
  { englishName: "Context window", englishDefinition: "the limit on tokens a model can consider for a request", englishCue: "long prompts and retrieved documents", englishMisconception: "a larger window guarantees truth", name: "Janela de contexto (Context window)", definition: "limite de tokens que o modelo pode considerar em uma solicitação", cue: "prompts longos e documentos recuperados", misconception: "uma janela maior garante respostas verdadeiras" },
  { englishName: "Temperature", englishDefinition: "a generation setting that influences output randomness", englishCue: "more deterministic versus more varied responses", englishMisconception: "it validates factual accuracy", name: "Temperatura (Temperature)", definition: "configuração de geração que influencia a aleatoriedade da saída", cue: "respostas mais determinísticas ou mais variadas", misconception: "valida a exatidão factual" },
  { englishName: "Prompt engineering", englishDefinition: "designing instructions and examples to guide model output", englishCue: "zero-shot and few-shot requests", englishMisconception: "it changes model weights", name: "Engenharia de prompts (Prompt engineering)", definition: "elaboração de instruções e exemplos para orientar a saída do modelo", cue: "solicitações zero-shot e few-shot", misconception: "altera os pesos do modelo" },
  { englishName: "Context engineering", englishDefinition: "managing instructions, retrieved data, memory, tools, and other model context", englishCue: "complete information architecture around an FM", englishMisconception: "it only rewrites one prompt sentence", name: "Engenharia de contexto (Context engineering)", definition: "gestão de instruções, dados recuperados, memória, ferramentas e outras informações fornecidas ao modelo", cue: "arquitetura completa de informações ao redor de um modelo de base (FM)", misconception: "reescreve apenas uma frase do prompt" },
  { englishName: "MCP", englishDefinition: "a protocol pattern for connecting AI agents with tools and external systems", englishCue: "standardized agent-tool connectivity", englishMisconception: "it is a model evaluation score", name: "Protocolo MCP (Model Context Protocol)", definition: "padrão de protocolo para conectar agentes de IA a ferramentas e sistemas externos", cue: "conexão padronizada entre agentes e ferramentas", misconception: "é uma métrica de avaliação de modelos" },
  { englishName: "Multi-agent system", englishDefinition: "multiple specialized agents coordinate on a complex workflow", englishCue: "delegation and agent communication", englishMisconception: "more agents always improve quality", name: "Sistema multiagente (Multi-agent system)", definition: "vários agentes especializados coordenam um fluxo de trabalho complexo", cue: "delegação e comunicação entre agentes", misconception: "mais agentes sempre melhoram a qualidade" },
  { englishName: "Hallucination", englishDefinition: "plausible-sounding model output that is unsupported or false", englishCue: "need for grounding and validation", englishMisconception: "high confidence means the answer is true", name: "Alucinação (Hallucination)", definition: "saída do modelo que parece plausível, mas não tem apoio em evidências ou é falsa", cue: "necessidade de fundamentação (grounding) e validação", misconception: "alta confiança significa que a resposta é verdadeira" },
  { englishName: "Token pricing", englishDefinition: "inference cost commonly depends on input and output token volume", englishCue: "long context and verbose output raise cost", englishMisconception: "only model training creates cost", name: "Cobrança por tokens (Token pricing)", definition: "o custo de inferência costuma depender do volume de tokens de entrada e saída", cue: "contexto longo e respostas extensas aumentam o custo", misconception: "somente o treinamento do modelo gera custos" },
  { englishName: "GenAI limitations", englishDefinition: "nondeterminism, hallucination, bias, privacy, latency, and cost require controls", englishCue: "business fit and risk analysis", englishMisconception: "a foundation model is optimal for every task", name: "Limitações da IA generativa (GenAI limitations)", definition: "não determinismo, alucinações, viés, privacidade, latência e custo exigem controles", cue: "adequação ao negócio e análise de riscos", misconception: "um modelo de base é ideal para qualquer tarefa" },
];

const DOMAIN_THREE: TopicCopy[] = [
  { englishName: "Model selection", englishDefinition: "choosing an FM by modality, quality, context, latency, cost, license, and region", englishCue: "business constraints drive the choice", englishMisconception: "the largest model is always best", name: "Seleção de modelos (Model selection)", definition: "escolha de um modelo de base (FM) considerando modalidade, qualidade, contexto, latência, custo, licença e Região", cue: "as restrições de negócio orientam a escolha", misconception: "o maior modelo é sempre o melhor" },
  { englishName: "Retrieval Augmented Generation", englishDefinition: "retrieving relevant external knowledge and supplying it to a model at inference", englishCue: "grounding answers in current private data", englishMisconception: "it retrains model weights", name: "Geração aumentada via recuperação (Retrieval-Augmented Generation, RAG)", definition: "recuperação de conhecimento externo relevante e inclusão desse contexto no modelo durante a inferência", cue: "fundamentar respostas em dados privados e atualizados", misconception: "retreina os pesos do modelo" },
  { englishName: "Vector database", englishDefinition: "stores and searches embeddings by semantic similarity", englishCue: "retrieving meaning-related chunks", englishMisconception: "it stores only relational joins", name: "Banco de dados vetorial (Vector database)", definition: "armazena e pesquisa incorporações vetoriais (embeddings) por similaridade semântica", cue: "recuperação de blocos relacionados pelo significado", misconception: "armazena apenas junções relacionais" },
  { englishName: "Knowledge Bases for Amazon Bedrock", englishDefinition: "a managed capability for RAG over enterprise data", englishCue: "managed ingestion, retrieval, and grounding", englishMisconception: "it is an IAM policy editor", name: "Bases de Conhecimento do Amazon Bedrock (Knowledge Bases)", definition: "recurso gerenciado para implementar RAG sobre dados corporativos", cue: "ingestão, recuperação e fundamentação gerenciadas", misconception: "é um editor de políticas do IAM" },
  { englishName: "Amazon OpenSearch Service", englishDefinition: "can store and search vector embeddings for retrieval", englishCue: "semantic search at scale", englishMisconception: "it converts speech to text", name: "Amazon OpenSearch Service", definition: "pode armazenar e pesquisar embeddings vetoriais para recuperação", cue: "busca semântica em grande escala", misconception: "converte fala em texto" },
  { englishName: "Few-shot prompting", englishDefinition: "providing examples in a prompt to demonstrate the desired pattern", englishCue: "format or style guidance from examples", englishMisconception: "it fine-tunes model weights", name: "Prompt com poucos exemplos (few-shot prompting)", definition: "inclusão de exemplos no prompt para demonstrar o padrão desejado", cue: "orientação de formato ou estilo por meio de exemplos", misconception: "ajusta os pesos do modelo" },
  { englishName: "Zero-shot prompting", englishDefinition: "asking a model to perform a task without examples", englishCue: "clear instruction with no demonstrations", englishMisconception: "it requires a training dataset", name: "Prompt sem exemplos (zero-shot prompting)", definition: "solicitação para que o modelo execute uma tarefa sem exemplos", cue: "instrução clara sem demonstrações", misconception: "exige um conjunto de dados de treinamento" },
  { englishName: "Prompt templates", englishDefinition: "reusable prompt structures with variables", englishCue: "consistent application prompts", englishMisconception: "they guarantee safe output", name: "Modelos de prompt (Prompt templates)", definition: "estruturas reutilizáveis de prompt com variáveis", cue: "prompts consistentes em uma aplicação", misconception: "garantem saídas seguras" },
  { englishName: "Bedrock Prompt Management", englishDefinition: "versions and manages prompts for reuse and controlled iteration", englishCue: "prompt lifecycle and versioning", englishMisconception: "it trains a new FM", name: "Amazon Bedrock Prompt Management", definition: "versiona e gerencia prompts para reutilização e iteração controlada", cue: "ciclo de vida e versionamento de prompts", misconception: "treina um novo modelo de base (FM)" },
  { englishName: "Bedrock Agents", englishDefinition: "orchestrates FM reasoning, actions, and knowledge for multi-step tasks", englishCue: "tool use and workflows", englishMisconception: "it is a vector embedding model", name: "Agentes do Amazon Bedrock (Bedrock Agents)", definition: "orquestra raciocínio, ações e conhecimento de modelos de base em tarefas com várias etapas", cue: "uso de ferramentas e fluxos de trabalho", misconception: "é um modelo de embeddings vetoriais" },
  { englishName: "Bedrock AgentCore", englishDefinition: "provides infrastructure and controls for operating agents", englishCue: "agent runtime, identity, and policy concerns", englishMisconception: "it is only a text translation service", name: "Amazon Bedrock AgentCore", definition: "fornece infraestrutura e controles para operar agentes", cue: "ambiente de execução, identidade e políticas de agentes", misconception: "é apenas um serviço de tradução de texto" },
  { englishName: "Fine-tuning", englishDefinition: "updates model weights with task-specific examples", englishCue: "specialized behavior or style", englishMisconception: "best for facts that change every day", name: "Ajuste fino (Fine-tuning)", definition: "atualiza os pesos do modelo usando exemplos específicos da tarefa", cue: "comportamento ou estilo especializado", misconception: "é a melhor opção para fatos que mudam todos os dias" },
  { englishName: "Continued pre-training", englishDefinition: "extends an FM using substantial domain-specific unlabeled data", englishCue: "deep domain language adaptation", englishMisconception: "it is identical to a prompt template", name: "Pré-treinamento contínuo (Continued pre-training)", definition: "continua o treinamento de um modelo de base com grande volume de dados não rotulados e específicos do domínio", cue: "adaptação aprofundada à linguagem de um domínio", misconception: "é igual a um modelo de prompt" },
  { englishName: "Human evaluation", englishDefinition: "people judge qualities that automated metrics may miss", englishCue: "helpfulness, tone, and task fit", englishMisconception: "it is unnecessary when a benchmark exists", name: "Avaliação humana (Human evaluation)", definition: "pessoas avaliam qualidades que métricas automatizadas podem não captar", cue: "utilidade, tom e adequação à tarefa", misconception: "é desnecessária quando existe um benchmark" },
  { englishName: "ROUGE", englishDefinition: "compares overlap between generated and reference text, often for summaries", englishCue: "automated text evaluation", englishMisconception: "it measures infrastructure latency", name: "ROUGE", definition: "compara a sobreposição entre o texto gerado e um texto de referência, frequentemente em resumos", cue: "avaliação automatizada de texto", misconception: "mede a latência da infraestrutura" },
  { englishName: "Business alignment", englishDefinition: "evaluates task completion, satisfaction, cost, and business outcomes", englishCue: "application value beyond model accuracy", englishMisconception: "technical metrics alone prove success", name: "Alinhamento ao negócio (Business alignment)", definition: "avalia conclusão de tarefas, satisfação, custo e resultados de negócio", cue: "valor da aplicação além da acurácia do modelo", misconception: "métricas técnicas, por si só, comprovam o sucesso" },
  { englishName: "Grounding", englishDefinition: "constrains responses using trusted relevant evidence", englishCue: "citations, retrieved context, and validation", englishMisconception: "it eliminates every hallucination", name: "Fundamentação (Grounding)", definition: "restringe as respostas com evidências relevantes e confiáveis", cue: "citações, contexto recuperado e validação", misconception: "elimina todas as alucinações" },
];

const DOMAIN_FOUR: TopicCopy[] = [
  { englishName: "Fairness", englishDefinition: "examining whether outcomes create unjustified disparities across groups", englishCue: "bias analysis across relevant populations", englishMisconception: "equal aggregate accuracy proves fairness", name: "Equidade (Fairness)", definition: "análise para identificar disparidades injustificadas nos resultados entre grupos", cue: "análise de viés entre as populações relevantes", misconception: "a mesma acurácia geral comprova equidade" },
  { englishName: "Bias", englishDefinition: "systematic skew that can enter through data, design, measurement, or deployment", englishCue: "unrepresentative data and proxy variables", englishMisconception: "removing one field removes all bias", name: "Viés (Bias)", definition: "distorção sistemática que pode surgir nos dados, no projeto, na medição ou na implantação", cue: "dados não representativos e variáveis proxy", misconception: "remover um campo elimina todo o viés" },
  { englishName: "Explainability", englishDefinition: "making contributing factors or model behavior understandable", englishCue: "high-impact decisions need reasons", englishMisconception: "it is the same as publishing source code", name: "Explicabilidade (Explainability)", definition: "tornar compreensíveis os fatores que contribuem para uma saída ou o comportamento do modelo", cue: "decisões de alto impacto exigem justificativas", misconception: "é o mesmo que publicar o código-fonte" },
  { englishName: "Transparency", englishDefinition: "communicating intended use, data, limitations, ownership, and behavior", englishCue: "model cards and disclosure", englishMisconception: "it guarantees a fair model", name: "Transparência (Transparency)", definition: "comunicação sobre uso pretendido, dados, limitações, responsáveis e comportamento", cue: "cartões de modelo (Model Cards) e divulgação de informações", misconception: "garante que o modelo seja justo" },
  { englishName: "Robustness", englishDefinition: "maintaining reliable behavior across changing or adversarial conditions", englishCue: "stress tests and distribution shifts", englishMisconception: "it only means high average accuracy", name: "Robustez (Robustness)", definition: "manutenção de um comportamento confiável diante de mudanças ou condições adversariais", cue: "testes de estresse e mudanças na distribuição dos dados", misconception: "significa apenas obter alta acurácia média" },
  { englishName: "Human oversight", englishDefinition: "giving qualified people meaningful review and intervention authority", englishCue: "high-impact or ambiguous decisions", englishMisconception: "a decorative approval button is sufficient", name: "Supervisão humana (Human oversight)", definition: "conceder a pessoas qualificadas autoridade efetiva para revisar e intervir", cue: "decisões ambíguas ou de alto impacto", misconception: "um botão decorativo de aprovação é suficiente" },
  { englishName: "SageMaker Clarify", englishDefinition: "helps detect bias and explain model predictions", englishCue: "bias metrics and feature attribution", englishMisconception: "it is a translation service", name: "Amazon SageMaker Clarify", definition: "ajuda a detectar viés e explicar previsões de modelos", cue: "métricas de viés e atribuição de importância a atributos (feature attribution)", misconception: "é um serviço de tradução" },
  { englishName: "Model Cards", englishDefinition: "document intended use, risk, performance, and limitations", englishCue: "transparent model documentation", englishMisconception: "they replace production monitoring", name: "Cartões de modelo (Model Cards)", definition: "documentam uso pretendido, riscos, desempenho e limitações", cue: "documentação transparente do modelo", misconception: "substituem o monitoramento em produção" },
  { englishName: "Bedrock Guardrails", englishDefinition: "applies configurable content and topic controls to FM applications", englishCue: "denied topics and harmful content filtering", englishMisconception: "it replaces IAM and encryption", name: "Guardrails do Amazon Bedrock (Bedrock Guardrails)", definition: "aplicam controles configuráveis de conteúdo e tópicos a aplicações com modelos de base (FM)", cue: "tópicos negados e filtragem de conteúdo nocivo", misconception: "substituem IAM e criptografia" },
  { englishName: "Responsible AI lifecycle", englishDefinition: "defines, tests, documents, monitors, and improves responsible behavior continuously", englishCue: "pre-launch and post-launch controls", englishMisconception: "responsibility ends at deployment", name: "Ciclo de vida de IA responsável (Responsible AI lifecycle)", definition: "define, testa, documenta, monitora e aprimora continuamente práticas responsáveis", cue: "controles antes e depois da implantação", misconception: "a responsabilidade termina na implantação" },
];

const DOMAIN_FIVE: TopicCopy[] = [
  { englishName: "Least privilege", englishDefinition: "grants only the permissions required for a task", englishCue: "narrow IAM roles and policies", englishMisconception: "broad administrator access is simpler and equally safe", name: "Princípio do privilégio mínimo (Least privilege)", definition: "concede somente as permissões necessárias para uma tarefa", cue: "funções e políticas do IAM com escopo restrito", misconception: "acesso amplo de administrador é mais simples e igualmente seguro" },
  { englishName: "AWS KMS", englishDefinition: "manages keys used to protect data with encryption", englishCue: "customer-controlled encryption keys", englishMisconception: "it discovers sensitive S3 objects", name: "AWS Key Management Service (AWS KMS)", definition: "gerencia chaves usadas para proteger dados com criptografia", cue: "chaves de criptografia controladas pelo cliente", misconception: "descobre objetos confidenciais no S3" },
  { englishName: "Amazon Macie", englishDefinition: "discovers and helps classify sensitive data in Amazon S3", englishCue: "PII discovery in data lakes", englishMisconception: "it records all API calls", name: "Amazon Macie", definition: "descobre e ajuda a classificar dados confidenciais no Amazon S3", cue: "descoberta de informações de identificação pessoal (PII) em data lakes", misconception: "registra todas as chamadas de API" },
  { englishName: "AWS CloudTrail", englishDefinition: "records API activity for auditing and investigation", englishCue: "who called which AWS API and when", englishMisconception: "it filters model output", name: "AWS CloudTrail", definition: "registra atividades de API para auditoria e investigação", cue: "quem chamou qual API da AWS e quando", misconception: "filtra as saídas do modelo" },
  { englishName: "AWS Artifact", englishDefinition: "provides AWS compliance reports and agreements", englishCue: "download a SOC report", englishMisconception: "it continuously scores model accuracy", name: "AWS Artifact", definition: "disponibiliza relatórios de conformidade e contratos da AWS", cue: "baixar um relatório SOC", misconception: "avalia continuamente a acurácia do modelo" },
  { englishName: "AWS Audit Manager", englishDefinition: "collects and organizes evidence for audits", englishCue: "control evidence and audit preparation", englishMisconception: "it serves low-latency inference", name: "AWS Audit Manager", definition: "coleta e organiza evidências para auditorias", cue: "evidências de controle e preparação para auditorias", misconception: "fornece inferência de baixa latência" },
  { englishName: "AWS PrivateLink", englishDefinition: "enables private connectivity to supported services without public internet paths", englishCue: "private service access", englishMisconception: "it is an identity provider", name: "AWS PrivateLink", definition: "permite conectividade privada a serviços compatíveis sem usar caminhos pela internet pública", cue: "acesso privado a serviços", misconception: "é um provedor de identidade" },
  { englishName: "Shared responsibility", englishDefinition: "AWS secures the cloud while customers secure data, identities, configuration, and use", englishCue: "responsibility changes with managed service level", englishMisconception: "AWS owns every AI security decision", name: "Modelo de responsabilidade compartilhada (Shared responsibility)", definition: "a AWS protege a infraestrutura da nuvem; os clientes protegem dados, identidades, configurações e seu uso dos serviços", cue: "as responsabilidades variam conforme o nível de gerenciamento do serviço", misconception: "a AWS é responsável por todas as decisões de segurança em IA" },
  { englishName: "AI governance", englishDefinition: "defines ownership, acceptable use, risk, approval, monitoring, and incident response", englishCue: "policies and accountability", englishMisconception: "a single technical filter is complete governance", name: "Governança de IA (AI governance)", definition: "define responsáveis, usos aceitáveis, riscos, aprovações, monitoramento e resposta a incidentes", cue: "políticas e responsabilização", misconception: "um único filtro técnico constitui governança completa" },
  { englishName: "Hallucination controls", englishDefinition: "use grounding, validation, confidence signals, citations, and human review to reduce unsupported output", englishCue: "RAG and output checking", englishMisconception: "model confidence alone proves correctness", name: "Controles contra alucinações (Hallucination controls)", definition: "usam fundamentação, validação, sinais de confiança, citações e revisão humana para reduzir saídas sem respaldo", cue: "RAG e verificação das saídas", misconception: "a confiança indicada pelo modelo, por si só, comprova a correção" },
];

const EXTRA: Record<string, string> = {
  "Order the core ML lifecycle stages.": "Organize as etapas principais do ciclo de vida de ML.",
  "Define the business goal": "Definir o objetivo de negócio",
  "Prepare the data": "Preparar os dados",
  "Train and evaluate the model": "Treinar e avaliar o modelo",
  "Deploy for inference": "Implantar para inferência",
  "Monitor and retrain": "Monitorar e treinar novamente",
  "Match each learning method to its use.": "Associe cada método de aprendizado ao seu uso.",
  "Supervised learning": "Aprendizado supervisionado (Supervised learning)",
  "Learn from labeled outcomes": "Aprender com resultados rotulados",
  "Unsupervised learning": "Aprendizado não supervisionado (Unsupervised learning)",
  "Discover structure without labels": "Descobrir estruturas sem rótulos",
  "Reinforcement learning": "Aprendizado por reforço (Reinforcement learning)",
  "Improve actions through rewards": "Melhorar ações por meio de recompensas",
  "Order a simplified foundation-model lifecycle.": "Organize um ciclo de vida simplificado de um modelo de base.",
  "Select and prepare data": "Selecionar e preparar os dados",
  "Pre-train the model": "Pré-treinar o modelo (pre-training)",
  "Evaluate and adapt the model": "Avaliar e adaptar o modelo",
  "Collect feedback": "Coletar feedback",
  "Match each GenAI term to its role.": "Associe cada termo de IA generativa (GenAI) à sua função.",
  "Unit processed by a model": "Unidade processada pelo modelo",
  Embedding: "Representação vetorial (Embedding)",
  "Vector representation of meaning": "Representação vetorial de significado",
  Chunk: "Bloco recuperável (Chunk)",
  "Retrievable section of source material": "Parte do material de origem que pode ser recuperada",
  "Context window": "Janela de contexto (Context window)",
  "Limit on information considered in a request": "Limite de informações consideradas em uma solicitação",
  "Order the main RAG flow.": "Organize o fluxo principal de RAG.",
  "Split source documents into chunks": "Dividir os documentos de origem em blocos (chunks)",
  "Create embeddings": "Gerar incorporações vetoriais (embeddings)",
  "Store embeddings in a vector store": "Armazenar embeddings em um banco vetorial (vector store)",
  "Retrieve relevant chunks for a question": "Recuperar blocos relevantes para uma pergunta",
  "Send grounded context to the model": "Enviar contexto fundamentado ao modelo",
  "Match each adaptation method to its effect.": "Associe cada método de adaptação ao seu efeito.",
  "Prompt engineering": "Engenharia de prompts (Prompt engineering)",
  "Guides behavior through instructions": "Orienta o comportamento por meio de instruções",
  RAG: "Geração aumentada via recuperação (RAG)",
  "Adds retrieved knowledge at inference": "Acrescenta conhecimento recuperado durante a inferência",
  "Fine-tuning": "Ajuste fino (Fine-tuning)",
  "Updates weights with examples": "Atualiza os pesos com exemplos",
  "Continued pre-training": "Pré-treinamento contínuo (Continued pre-training)",
  "Extends domain knowledge with substantial data": "Amplia o conhecimento do domínio com grande volume de dados",
  "Order a responsible-AI control cycle.": "Organize o ciclo de controles de IA responsável.",
  "Define intended use and risk": "Definir o uso pretendido e os riscos",
  "Assess data and baseline outcomes": "Avaliar os dados e os resultados de referência",
  "Test controls and document limitations": "Testar controles e documentar limitações",
  "Deploy with oversight": "Implantar com supervisão",
  "Monitor outcomes and improve": "Monitorar resultados e aprimorar os controles",
  "Match each responsible-AI principle.": "Associe cada princípio de IA responsável à sua definição.",
  Fairness: "Equidade (Fairness)",
  "Examine unjustified outcome disparities": "Examinar disparidades injustificadas nos resultados",
  Explainability: "Explicabilidade (Explainability)",
  "Make contributing factors understandable": "Tornar compreensíveis os fatores que influenciam as saídas",
  Transparency: "Transparência (Transparency)",
  "Communicate use, data, and limitations": "Comunicar uso, dados e limitações",
  Robustness: "Robustez (Robustness)",
  "Maintain reliable behavior under change": "Manter comportamento confiável diante de mudanças",
  "Order a basic AI security response workflow.": "Organize um fluxo básico de resposta a incidentes de segurança em IA.",
  "Detect and record the event": "Detectar e registrar o evento",
  "Contain affected access or workload": "Conter o acesso ou a carga de trabalho afetada",
  "Investigate evidence and impact": "Investigar evidências e impactos",
  "Remediate the cause": "Corrigir a causa",
  "Review controls and lessons learned": "Revisar os controles e as lições aprendidas",
  "Match each AWS service to its governance use.": "Associe cada serviço AWS à sua função de governança.",
  "Amazon Macie": "Amazon Macie",
  "Discover sensitive data in S3": "Descobrir dados confidenciais no S3",
  "AWS CloudTrail": "AWS CloudTrail",
  "Record API activity": "Registrar atividades de API",
  "AWS Artifact": "AWS Artifact",
  "Access compliance reports": "Acessar relatórios de conformidade",
  "AWS Audit Manager": "AWS Audit Manager",
  "Collect audit evidence": "Coletar evidências de auditoria",
};

export function hasLocalizedSeedQuestion(question: Pick<SafeQuestion, "id">): boolean {
  return /^aif-d[1-5]-\d{3}-[ab]$/.test(question.id);
}

export function localizeSeedQuestion(question: SafeQuestion): SafeQuestion {
  const match = /^aif-d([1-5])-(\d{3})-([ab])$/.exec(question.id);
  const topicBank = match?.[1] === "1" ? DOMAIN_ONE : match?.[1] === "2" ? DOMAIN_TWO : match?.[1] === "3" ? DOMAIN_THREE : match?.[1] === "4" ? DOMAIN_FOUR : DOMAIN_FIVE;
  const topic = match ? topicBank[Number(match[2]) - 1] : undefined;
  if (!topic) return question;
  const otherTopics = topicBank;
  const translate = (value: string): string => {
    if (EXTRA[value]) return EXTRA[value]!;
    if (value === `Which description best matches ${topic.englishName}?`) return `Qual descrição melhor define ${topic.name}?`;
    if (value === `Which TWO statements about ${topic.englishName} are correct?`) return `Quais DUAS afirmações sobre ${topic.name} estão corretas?`;
    for (const candidate of otherTopics) {
      if (value === candidate.englishDefinition) return candidate.definition;
      if (value === candidate.englishCue) return candidate.cue;
      if (value === candidate.englishMisconception) return candidate.misconception;
      if (value === `${candidate.englishName} means ${candidate.englishDefinition}.`) return `O conceito de ${candidate.name} é: ${candidate.definition}.`;
      if (value === `A likely scenario cue is ${candidate.englishCue}.`) return `Uma pista provável no cenário é: ${candidate.cue}.`;
      if (value === `It is correct to assume that ${candidate.englishMisconception}.`) return `É correto presumir que ${candidate.misconception}.`;
      if (value === `It is best defined as ${candidate.englishDefinition}.`) return `Sua melhor definição é: ${candidate.definition}.`;
      if (value === `Its primary cue is ${candidate.englishCue}.`) return `Sua principal pista é: ${candidate.cue}.`;
      if (value === `This is the definition of ${candidate.englishName}.`) return `Esta é a definição de ${candidate.name}.`;
      if (value === `This describes ${candidate.englishName}, not ${topic.englishName}.`) return `Isto descreve ${candidate.name}, não ${topic.name}.`;
    }
    if (value === `${topic.englishName} refers to ${topic.englishDefinition}. Look for the exam cue: ${topic.englishCue}.`) {
      return `${topic.name} se refere a ${topic.definition}. Na prova, procure a pista: ${topic.cue}.`;
    }
    if (value === `${topic.englishName} means ${topic.englishDefinition}, and ${topic.englishCue} is a strong scenario cue. The common trap is assuming ${topic.englishMisconception}.`) {
      return `${topic.name} significa que ${topic.definition}; ${topic.cue} é uma pista útil no cenário. Uma armadilha comum é presumir que ${topic.misconception}.`;
    }
    if (value === "This option does not match the concept.") return "Esta alternativa não corresponde ao conceito.";
    if (value === "This statement correctly describes the concept.") return "Esta afirmação descreve corretamente o conceito.";
    if (value === "This statement either repeats the common misconception or describes a different concept.") return "Esta afirmação repete uma ideia equivocada comum ou descreve outro conceito.";
    if (value === "The correct order is: Define the business goal → Prepare the data → Train and evaluate the model → Deploy for inference → Monitor and retrain.") return "A ordem correta é: definir o objetivo de negócio → preparar os dados → treinar e avaliar o modelo → implantar para inferência → monitorar e treinar novamente.";
    if (value === "The correct order is: Select and prepare data → Pre-train the model → Evaluate and adapt the model → Deploy for inference → Collect feedback.") return "A ordem correta é: selecionar e preparar os dados → pré-treinar o modelo → avaliar e adaptar o modelo → implantá-lo para inferência → coletar feedback.";
    if (value === "The correct order is: Split source documents into chunks → Create embeddings → Store embeddings in a vector store → Retrieve relevant chunks for a question → Send grounded context to the model.") return "A ordem correta é: dividir os documentos de origem em blocos → gerar embeddings → armazená-los em um banco vetorial → recuperar blocos relevantes para a pergunta → enviar o contexto fundamentado ao modelo.";
    if (value === "The correct order is: Define intended use and risk → Assess data and baseline outcomes → Test controls and document limitations → Deploy with oversight → Monitor outcomes and improve.") return "A ordem correta é: definir o uso pretendido e os riscos → avaliar os dados e os resultados de referência → testar controles e documentar limitações → implantar com supervisão → monitorar resultados e aprimorar os controles.";
    if (value === "The correct order is: Detect and record the event → Contain affected access or workload → Investigate evidence and impact → Remediate the cause → Review controls and lessons learned.") return "A ordem correta é: detectar e registrar o evento → conter o acesso ou a carga de trabalho afetada → investigar evidências e impactos → corrigir a causa → revisar os controles e as lições aprendidas.";
    if (value === "Each concept maps to its defining use or property.") return "Cada conceito corresponde ao uso ou à propriedade que o define.";
    return value;
  };

  return {
    ...question,
    stem: translate(question.stem),
    options: question.options.map((option) => ({ ...option, text: translate(option.text) })),
    matchPrompts: question.matchPrompts?.map((item) => ({ ...item, text: translate(item.text) })),
    matchChoices: question.matchChoices?.map((item) => ({ ...item, text: translate(item.text) })),
    feedback: question.feedback ? {
      ...question.feedback,
      explanation: translate(question.feedback.explanation),
      distractorExplanations: Object.fromEntries(Object.entries(question.feedback.distractorExplanations).map(([id, value]) => [id, translate(value)])),
    } : undefined,
  };
}
