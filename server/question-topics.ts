import type { DomainId } from "../shared/types.ts";

export interface Topic {
  domainId: DomainId;
  objective: string;
  name: string;
  definition: string;
  cue: string;
  misconception: string;
}

function topics(
  domainId: DomainId,
  objective: string,
  rows: Array<[string, string, string, string]>,
): Topic[] {
  return rows.map(([name, definition, cue, misconception]) => ({
    domainId,
    objective,
    name,
    definition,
    cue,
    misconception,
  }));
}

export const TOPICS: Topic[] = [
  ...topics(1, "1.1", [
    ["Machine learning", "systems learn patterns from data to make predictions or decisions", "training examples and predictive patterns", "all AI requires an ML model"],
    ["Deep learning", "machine learning that uses multilayer neural networks", "complex image, speech, or language patterns", "it is separate from machine learning"],
    ["Generative AI", "models create new content such as text, images, audio, or code", "content generation from prompts", "every predictive model is generative"],
    ["Agentic AI", "systems plan steps, use tools or memory, and act toward a goal", "multi-step orchestration and tool use", "any chatbot response is an agent"],
    ["Supervised learning", "models learn from examples that include target labels", "known historical outcomes", "labels are unnecessary"],
    ["Unsupervised learning", "models identify structure in data without target labels", "discovering natural customer groups", "it predicts a supplied category"],
    ["Reinforcement learning", "an agent improves actions using rewards and penalties", "sequential decisions and feedback", "it requires labeled rows"],
    ["Classification", "predicts a discrete category", "fraud or not fraud", "it predicts a continuous value"],
    ["Regression", "predicts a continuous numeric value", "forecasting revenue or delivery time", "it only groups similar records"],
    ["Batch inference", "scores many records together when immediate results are unnecessary", "overnight dataset processing", "it is always lower cost than every alternative"],
    ["Real-time inference", "returns low-latency predictions for interactive requests", "instant recommendations at request time", "it is intended for offline bulk processing"],
    ["Precision", "measures how many predicted positives are actually positive", "false positives are especially costly", "it measures all actual positives found"],
    ["Recall", "measures how many actual positives the model finds", "false negatives are especially costly", "it is identical to accuracy"],
  ]),
  ...topics(2, "2.1", [
    ["Token", "a unit a model processes in its input or output", "usage-based inference cost and context size", "one token always equals one word"],
    ["Embedding", "a numeric vector representing semantic meaning", "semantic similarity search", "it is the original document text"],
    ["Chunking", "splitting source material into retrievable units", "RAG ingestion and retrieval quality", "larger chunks are always better"],
    ["Foundation model", "a broadly trained model adaptable to many downstream tasks", "general capabilities and transfer to new use cases", "it is trained only for one narrow label"],
    ["Transformer", "a neural architecture using attention to model relationships in sequences", "many modern language models", "it is a vector database"],
    ["Diffusion model", "a model that generates media through iterative denoising", "image generation", "it is the same as a classifier"],
    ["Context window", "the limit on tokens a model can consider for a request", "long prompts and retrieved documents", "a larger window guarantees truth"],
    ["Temperature", "a generation setting that influences output randomness", "more deterministic versus more varied responses", "it validates factual accuracy"],
    ["Prompt engineering", "designing instructions and examples to guide model output", "zero-shot and few-shot requests", "it changes model weights"],
    ["Context engineering", "managing instructions, retrieved data, memory, tools, and other model context", "complete information architecture around an FM", "it only rewrites one prompt sentence"],
    ["MCP", "a protocol pattern for connecting AI agents with tools and external systems", "standardized agent-tool connectivity", "it is a model evaluation score"],
    ["Multi-agent system", "multiple specialized agents coordinate on a complex workflow", "delegation and agent communication", "more agents always improve quality"],
    ["Hallucination", "plausible-sounding model output that is unsupported or false", "need for grounding and validation", "high confidence means the answer is true"],
    ["Token pricing", "inference cost commonly depends on input and output token volume", "long context and verbose output raise cost", "only model training creates cost"],
    ["GenAI limitations", "nondeterminism, hallucination, bias, privacy, latency, and cost require controls", "business fit and risk analysis", "a foundation model is optimal for every task"],
  ]),
  ...topics(3, "3.1", [
    ["Model selection", "choosing an FM by modality, quality, context, latency, cost, license, and region", "business constraints drive the choice", "the largest model is always best"],
    ["Retrieval Augmented Generation", "retrieving relevant external knowledge and supplying it to a model at inference", "grounding answers in current private data", "it retrains model weights"],
    ["Vector database", "stores and searches embeddings by semantic similarity", "retrieving meaning-related chunks", "it stores only relational joins"],
    ["Knowledge Bases for Amazon Bedrock", "a managed capability for RAG over enterprise data", "managed ingestion, retrieval, and grounding", "it is an IAM policy editor"],
    ["Amazon OpenSearch Service", "can store and search vector embeddings for retrieval", "semantic search at scale", "it converts speech to text"],
    ["Few-shot prompting", "providing examples in a prompt to demonstrate the desired pattern", "format or style guidance from examples", "it fine-tunes model weights"],
    ["Zero-shot prompting", "asking a model to perform a task without examples", "clear instruction with no demonstrations", "it requires a training dataset"],
    ["Prompt templates", "reusable prompt structures with variables", "consistent application prompts", "they guarantee safe output"],
    ["Bedrock Prompt Management", "versions and manages prompts for reuse and controlled iteration", "prompt lifecycle and versioning", "it trains a new FM"],
    ["Bedrock Agents", "orchestrates FM reasoning, actions, and knowledge for multi-step tasks", "tool use and workflows", "it is a vector embedding model"],
    ["Bedrock AgentCore", "provides infrastructure and controls for operating agents", "agent runtime, identity, and policy concerns", "it is only a text translation service"],
    ["Fine-tuning", "updates model weights with task-specific examples", "specialized behavior or style", "best for facts that change every day"],
    ["Continued pre-training", "extends an FM using substantial domain-specific unlabeled data", "deep domain language adaptation", "it is identical to a prompt template"],
    ["Human evaluation", "people judge qualities that automated metrics may miss", "helpfulness, tone, and task fit", "it is unnecessary when a benchmark exists"],
    ["ROUGE", "compares overlap between generated and reference text, often for summaries", "automated text evaluation", "it measures infrastructure latency"],
    ["Business alignment", "evaluates task completion, satisfaction, cost, and business outcomes", "application value beyond model accuracy", "technical metrics alone prove success"],
    ["Grounding", "constrains responses using trusted relevant evidence", "citations, retrieved context, and validation", "it eliminates every hallucination"],
  ]),
  ...topics(4, "4.1", [
    ["Fairness", "examining whether outcomes create unjustified disparities across groups", "bias analysis across relevant populations", "equal aggregate accuracy proves fairness"],
    ["Bias", "systematic skew that can enter through data, design, measurement, or deployment", "unrepresentative data and proxy variables", "removing one field removes all bias"],
    ["Explainability", "making contributing factors or model behavior understandable", "high-impact decisions need reasons", "it is the same as publishing source code"],
    ["Transparency", "communicating intended use, data, limitations, ownership, and behavior", "model cards and disclosure", "it guarantees a fair model"],
    ["Robustness", "maintaining reliable behavior across changing or adversarial conditions", "stress tests and distribution shifts", "it only means high average accuracy"],
    ["Human oversight", "giving qualified people meaningful review and intervention authority", "high-impact or ambiguous decisions", "a decorative approval button is sufficient"],
    ["SageMaker Clarify", "helps detect bias and explain model predictions", "bias metrics and feature attribution", "it is a translation service"],
    ["Model Cards", "document intended use, risk, performance, and limitations", "transparent model documentation", "they replace production monitoring"],
    ["Bedrock Guardrails", "applies configurable content and topic controls to FM applications", "denied topics and harmful content filtering", "it replaces IAM and encryption"],
    ["Responsible AI lifecycle", "defines, tests, documents, monitors, and improves responsible behavior continuously", "pre-launch and post-launch controls", "responsibility ends at deployment"],
  ]),
  ...topics(5, "5.1", [
    ["Least privilege", "grants only the permissions required for a task", "narrow IAM roles and policies", "broad administrator access is simpler and equally safe"],
    ["AWS KMS", "manages keys used to protect data with encryption", "customer-controlled encryption keys", "it discovers sensitive S3 objects"],
    ["Amazon Macie", "discovers and helps classify sensitive data in Amazon S3", "PII discovery in data lakes", "it records all API calls"],
    ["AWS CloudTrail", "records API activity for auditing and investigation", "who called which AWS API and when", "it filters model output"],
    ["AWS Artifact", "provides AWS compliance reports and agreements", "download a SOC report", "it continuously scores model accuracy"],
    ["AWS Audit Manager", "collects and organizes evidence for audits", "control evidence and audit preparation", "it serves low-latency inference"],
    ["AWS PrivateLink", "enables private connectivity to supported services without public internet paths", "private service access", "it is an identity provider"],
    ["Shared responsibility", "AWS secures the cloud while customers secure data, identities, configuration, and use", "responsibility changes with managed service level", "AWS owns every AI security decision"],
    ["AI governance", "defines ownership, acceptable use, risk, approval, monitoring, and incident response", "policies and accountability", "a single technical filter is complete governance"],
    ["Hallucination controls", "use grounding, validation, confidence signals, citations, and human review to reduce unsupported output", "RAG and output checking", "model confidence alone proves correctness"],
  ]),
];
