import type { QuestionCopy } from "./questions.pt-BR.ts";

/** Adjustments for Lite drafts whose current main-app source wording or answer explanation has changed. */
export const LITE_AIF_CURRENT_SOURCE_REVISION = "9367b00d9f5b39676f4ec3413304d91a7dccbbfb";

type LiteCopyUpdate = Partial<QuestionCopy> & {
  options?: Record<string, string>;
};

export const LITE_AIF_CURRENT_SOURCE_UPDATES: Record<string, LiteCopyUpdate> = {
  "aif-q008": {
    stem: "Um fabricante precisa de um conjunto de imagens rotuladas com alta precisão para treinar um modelo de detecção de defeitos e quer minimizar exemplos rotulados incorretamente. Qual abordagem atende melhor a esses requisitos?",
    options: {
      A: "Anotação automatizada com o Amazon Rekognition Custom Labels",
      B: "Validação com intervenção humana usando o Amazon SageMaker Ground Truth Plus",
      C: "Geração de imagens sintéticas com um modelo de base do Amazon Bedrock",
      D: "Rotulagem automatizada com aprendizado ativo usando o Amazon SageMaker Ground Truth",
    },
    explanation: "A validação com intervenção humana pelo Amazon SageMaker Ground Truth Plus encaminha os rótulos para revisão especializada, permitindo que as pessoas verifiquem e corrijam as anotações. Isso atende ao objetivo de manter a precisão alta e reduzir erros de rotulagem.\nO Amazon Rekognition Custom Labels automatiza a anotação, mas pode propagar erros sem revisão humana. A geração de imagens sintéticas cria dados, mas não valida os rótulos das imagens reais. O aprendizado ativo automatizado pode reduzir o esforço de rotulagem, mas não oferece a mesma revisão especializada para minimizar rótulos incorretos.",
  },
  "aif-q009": {
    stem: "Uma startup executa um chatbot baseado em um modelo de base (foundation model, FM) do Amazon Bedrock. O chatbot precisa ler arquivos de um bucket do Amazon S3 protegido com chaves gerenciadas pelo Amazon S3 (SSE-S3), mas todas as tentativas de leitura falham. O que pode resolver o problema?",
    options: {
      C: "Conceder à função do IAM assumida pelo Amazon Bedrock permissão para ler os objetos do S3",
    },
    explanation: "O Amazon Bedrock precisa acessar os objetos usando a função de serviço configurada para essa finalidade. Verifique se essa função — e a política do bucket, quando aplicável — permite a leitura dos objetos, incluindo s3:GetObject. Com SSE-S3, o Amazon S3 descriptografa os objetos de forma transparente; não é necessária uma permissão adicional de descriptografia do AWS KMS.\nEngenharia de prompts não concede acesso a arquivos. Remover dados confidenciais não corrige uma falha de autorização. Tornar o bucket público é uma alteração insegura e desnecessária.",
  },
  "aif-q011": {
    stem: "Uma empresa está desenvolvendo um modelo de aprendizado de máquina (machine learning, ML) com o Amazon SageMaker e precisa compartilhar e gerenciar atributos (features) usados no desenvolvimento de modelos entre várias equipes. Qual recurso do SageMaker atende a esse requisito?",
    explanation: "O Amazon SageMaker Feature Store é um repositório centralizado para armazenar, compartilhar e reutilizar atributos (features), permitindo que várias equipes gerenciem as mesmas variáveis no desenvolvimento de modelos.\nO Amazon SageMaker Data Wrangler prepara e transforma dados; o Amazon SageMaker Clarify ajuda a detectar viés e avaliar a explicabilidade; e o Amazon SageMaker Model Cards documenta informações sobre modelos. Esses recursos não foram projetados para compartilhar e gerenciar features entre equipes.",
  },
  "aif-q016": {
    stem: "Uma equipe de suporte de uma empresa de telecomunicações quer analisar o que os clientes dizem em chamadas gravadas e identificar os pontos importantes. Qual solução atende a esses requisitos?",
  },
  "aif-q025": {
    options: {
      B: "Forneça somente o novo trecho a ser classificado, sem exemplos nem contexto adicional (zero-shot)",
    },
    explanation: "Incluir alguns trechos de exemplo, cada um rotulado como positivo ou negativo, caracteriza few-shot prompting: os exemplos mostram ao modelo o padrão de entrada e rótulo e podem melhorar a classificação de um novo trecho.\nUma explicação sobre análise de sentimento ou sobre LLMs apresenta teoria, mas não demonstra o padrão de classificação. Fornecer apenas o novo trecho, sem exemplos nem contexto adicional, é zero-shot e oferece menos orientação. Exemplos de tarefas não relacionadas, como resumo ou tradução, desviam o modelo da classificação de sentimento.",
  },
  "aif-q026": {
    explanation: "O AWS CloudTrail registra atividades de API na AWS e pode ajudar a identificar quem tentou invocar o Amazon Bedrock e quando, para que a empresa investigue tentativas não autorizadas e refine funções e políticas do IAM. Em chamadas de inferência pelo endpoint bedrock-runtime, as operações InvokeModel e Converse são registradas como eventos de gerenciamento; no endpoint bedrock-mantle, as chamadas de inferência são eventos de dados e precisam ser habilitadas explicitamente nos seletores avançados do CloudTrail.\nO AWS Trusted Advisor oferece recomendações de práticas recomendadas, mas não registra tentativas de acesso individuais. O Amazon Inspector verifica cargas de trabalho em busca de vulnerabilidades de software. O AWS Audit Manager automatiza a coleta de evidências para auditorias, em vez de rastrear tentativas de acesso a um serviço.",
  },
  "aif-q028": {
    stem: "Uma empresa audita regularmente suas operações junto com fornecedores independentes de software (independent software vendors, ISVs) e quer receber um alerta por e-mail sempre que um novo relatório de conformidade de um ISV for publicado. Qual serviço da AWS atende a esse requisito?",
  },
  "aif-q039": {
    stem: "Um banco está adaptando um modelo de base (foundation model, FM) para apoiar decisões de crédito. Os órgãos reguladores exigem transparência e explicabilidade do modelo. Qual solução atende a esses requisitos?",
    options: {
      A: "Configurar segurança e conformidade com o Amazon Inspector",
      B: "Proteger e criptografar os dados de treinamento com o Amazon Macie",
      C: "Gerar métricas, relatórios e exemplos de explicações com o Amazon SageMaker Clarify",
      D: "Coletar mais dados e adicionar rótulos personalizados com o Amazon Rekognition",
    },
    explanation: "O Amazon SageMaker Clarify apoia a transparência e a explicabilidade ao gerar métricas, relatórios e exemplos de explicações que ajudam a mostrar como o modelo chega às decisões.\nO Amazon Inspector procura vulnerabilidades de software, e o Amazon Macie ajuda a proteger dados confidenciais; nenhum dos dois explica o comportamento de um modelo. Coletar dados e adicionar rótulos com o Amazon Rekognition trata de rotulagem de imagens, não de explicabilidade.",
  },
  "aif-q040": {
    stem: "Um chatbot criado com um modelo do Amazon SageMaker JumpStart que passou por ajuste fino (fine-tuning) precisa atender a várias estruturas regulatórias. Quais duas capacidades ajudam a empresa a demonstrar conformidade?",
    explanation: "A proteção de dados ajuda a salvaguardar informações confidenciais, e a detecção de ameaças ajuda a identificar riscos de segurança. Essas capacidades apoiam os controles necessários para demonstrar conformidade com estruturas regulatórias.\nOtimização de custos, escalabilidade automática e redução do tempo de lançamento são benefícios operacionais ou comerciais; por si só, não demonstram conformidade regulatória.",
  },
  "aif-q041": {
    stem: "Uma equipe de aprendizado de máquina (machine learning, ML) está treinando um modelo de base (foundation model, FM) e quer elevar sua acurácia até um limite exigido. O que deve fazer?",
    explanation: "Aumentar o número de épocas (epochs) permite que o modelo percorra os dados de treinamento mais vezes e, em geral, pode elevar a acurácia até o limite desejado.\nReduzir o número de épocas oferece menos treinamento e tende a diminuir a acurácia. O tamanho do lote afeta a dinâmica do treinamento e o uso de memória, mas não é um meio confiável de elevar a acurácia até um limite. Temperature é um parâmetro de inferência que controla a aleatoriedade das saídas; não altera a acurácia do treinamento.",
  },
  "aif-q046": {
    stem: "Um fabricante de eletrodomésticos quer oferecer uma interface de conversa sobre os manuais de produto em PDF usando grandes modelos de linguagem (large language models, LLMs) no Amazon Bedrock, com o menor custo possível. Qual abordagem é mais adequada?",
    explanation: "Uma base de conhecimento do Amazon Bedrock recupera apenas as passagens relevantes para cada pergunta, fornecendo contexto útil ao modelo sem enviar todos os manuais a cada solicitação nem treinar novamente o modelo. Isso costuma reduzir o consumo de tokens para esse tipo de consulta; o custo total também depende da ingestão, do armazenamento e do volume de uso.\nIncluir todos os manuais em cada prompt aumenta o contexto enviado. O ajuste fino acrescenta custo de treinamento e precisa ser refeito quando o conteúdo muda. O pré-treinamento contínuo é desnecessário para responder perguntas recuperando conteúdo de documentos.",
  },
  "aif-q050": {
    stem: "Uma empresa resume contratos com um modelo de base do Amazon Bedrock e treinou um modelo personalizado para melhorar a qualidade. O que precisa fazer para usar esse modelo personalizado no Amazon Bedrock?",
    explanation: "Para executar no Amazon Bedrock um modelo personalizado (fine-tuned), a empresa precisa adquirir Provisioned Throughput para esse modelo. Isso aloca a capacidade dedicada necessária para disponibilizá-lo para inferência.\nImplantar o modelo em um endpoint do Amazon SageMaker AI ou registrá-lo no SageMaker Model Registry são fluxos de trabalho do SageMaker, não a forma de executar um modelo personalizado no Bedrock. Solicitar acesso se aplica a modelos de base do Bedrock, não substitui a implantação do modelo personalizado.",
  },
  "aif-q053": {
    stem: "Uma empresa farmacêutica vai treinar seu próprio grande modelo de linguagem (large language model, LLM) com dados privados e quer limitar a pegada de carbono do treinamento. Qual tipo de instância do Amazon EC2 tem o MENOR impacto ambiental para treinar LLMs?",
    explanation: "As instâncias Trn do Amazon EC2 usam processadores AWS Trainium, projetados para treinamento eficiente de modelos grandes; entre as opções apresentadas, são a escolha com menor impacto ambiental para essa carga.\nAs instâncias C são otimizadas para computação de uso geral e não para treinamento eficiente de LLMs. As famílias G e P usam GPUs voltadas ao desempenho; para a carga descrita, não são a opção de menor impacto ambiental.",
  },
  "aif-q055": {
    stem: "Uma empresa está desenvolvendo uma aplicação que precisa gerar dados sintéticos com base em seus dados existentes. Que tipo de modelo pode atender a esse requisito?",
    explanation: "Uma rede adversária generativa (generative adversarial network, GAN) é formada por duas redes neurais que competem: o gerador cria amostras sintéticas, e o discriminador tenta distinguir amostras reais das geradas. Essa competição permite aprender a produzir dados sintéticos com características semelhantes às dos dados existentes.\nXGBoost é um algoritmo de boosting para classificação e regressão supervisionadas, não para gerar novos dados. WaveNet é um modelo generativo especializado em áudio, como fala. Uma rede neural residual (ResNet) é usada principalmente em tarefas como reconhecimento e classificação de imagens.",
  },
  "aif-q057": {
    stem: "Uma loja instalou câmeras e usa um modelo de aprendizado de máquina (machine learning, ML) para analisar as gravações em busca de possíveis furtos. O modelo sinaliza pessoas de um grupo étnico muito mais do que as de outros grupos. Que tipo de viés influencia a saída do modelo?",
    explanation: "Viés de amostragem ocorre quando os dados usados para treinar o modelo não representam adequadamente toda a população. Essa falta de representatividade pode levar o modelo a sinalizar um grupo muito mais do que os demais.\nViés de medição decorre de erros sistemáticos na forma como os dados são registrados. Viés de confirmação e viés do observador se relacionam à interpretação ou à rotulagem humana dos resultados, não à representatividade da amostra de treinamento.",
  },
  "aif-q064": {
    stem: "O chatbot de uma empresa de biotecnologia responde a perguntas sobre artigos densos de pesquisa clínica, mas, mesmo após vários ajustes no prompt, o modelo continua tendo dificuldade com a terminologia especializada. O que tende a melhorá-lo?",
  },
  "aif-q074": {
    explanation: "O Amazon Q in Amazon QuickSight permite que pessoas façam perguntas em linguagem natural e cria visualizações, como gráficos de vendas dos principais produtos.\nNota de nomenclatura atual: a AWS rebatizou o serviço mais amplo como Amazon Quick; os recursos de visualização de dados continuam como Amazon Quick Sight, um componente do Quick. A questão mantém o nome da fonte para que você reconheça a terminologia do material de prova.\nO Amazon Q Developer auxilia em tarefas de desenvolvimento de software. O Amazon Q in AWS Chatbot ajuda a operar recursos da AWS por canais de chat. O Amazon Q in Amazon EC2 fornece orientação sobre o EC2. Essas opções não geram visualizações de dados de negócio.",
  },
  "aif-q078": {
    stem: "Um profissional de IA (AI practitioner) fez ajuste fino (fine-tuning) de um modelo personalizado no Amazon Bedrock usando um conjunto de dados com registros confidenciais. Ele precisa garantir que as respostas de inferência do modelo nunca se baseiem nesses dados. O que deve fazer?",
    options: {
      A: "Mascarar os dados confidenciais nas respostas de inferência com mascaramento dinâmico de dados",
      B: "Criptografar os dados confidenciais nas respostas de inferência com o Amazon SageMaker AI",
      C: "Excluir o modelo personalizado, remover os dados confidenciais do conjunto de treinamento e treinar o modelo novamente",
      D: "Criptografar os dados confidenciais no modelo personalizado com o AWS Key Management Service (AWS KMS)",
    },
    explanation: "Como os registros confidenciais fizeram parte dos dados de treinamento, a forma confiável de garantir que não influenciem a inferência é excluir o modelo personalizado, removê-los do conjunto de treinamento e treinar o modelo novamente.\nO mascaramento ou a criptografia das respostas atua depois que o modelo já aprendeu com os dados; portanto, não impede que eles influenciem a geração. Criptografar o modelo em repouso com o AWS KMS protege os dados armazenados, mas não impede que o modelo gere respostas baseadas no que aprendeu.",
  },
  "aif-q080": {
    explanation: "O Agents for Amazon Bedrock automatiza tarefas repetitivas e orquestra fluxos de trabalho complexos com várias etapas, permitindo que a empresa processe um grande volume de consultas com mais agilidade.\nNota de nomenclatura atual: o serviço passou a se chamar Amazon Bedrock Agents Classic e deixou de aceitar novos clientes em 30 de julho de 2026. Para capacidades semelhantes, a AWS indica o Amazon Bedrock AgentCore. A questão conserva o nome original da fonte para reconhecimento do conteúdo do exame.\nEsse serviço não gera modelos de base personalizados, não escolhe modelos por critérios predefinidos e não tem como benefício principal combinar as respostas de vários modelos.",
  },
};

export function liteAifQuestionCopy(questionId: string, source: QuestionCopy & { options: Record<string, string> }): QuestionCopy & { options: Record<string, string> } {
  const update = LITE_AIF_CURRENT_SOURCE_UPDATES[questionId];
  if (!update) return source;
  return {
    ...source,
    ...update,
    options: { ...source.options, ...update.options },
  };
}
