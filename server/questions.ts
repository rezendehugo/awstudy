import {
  OFFICIAL_GUIDE,
  VERIFIED_AT,
} from "../shared/constants.ts";
import type {
  MatchChoice,
  MatchPrompt,
  Question,
} from "../shared/types.ts";
import { TOPICS, type Topic } from "./question-topics.ts";

const LETTERS = ["a", "b", "c", "d", "e"];

function rotate<T>(items: T[], amount: number): T[] {
  const offset = amount % items.length;
  return [...items.slice(offset), ...items.slice(0, offset)];
}

function domainPeers(topic: Topic): Topic[] {
  return TOPICS.filter(
    (candidate) =>
      candidate.domainId === topic.domainId && candidate.name !== topic.name,
  );
}

function sourceFor(topic: Topic): string[] {
  return [
    `AI-BOOK-2025; domain ${topic.domainId} supporting chapters`,
    `${OFFICIAL_GUIDE}#domain${topic.domainId}`,
  ];
}

function multipleChoice(topic: Topic, index: number): Question {
  const peers = rotate(domainPeers(topic), index).slice(0, 3);
  const raw = [
    { text: topic.definition, correct: true, why: `This is the definition of ${topic.name}.` },
    ...peers.map((peer) => ({
      text: peer.definition,
      correct: false,
      why: `This describes ${peer.name}, not ${topic.name}.`,
    })),
  ];
  const shuffled = rotate(raw, index % raw.length);
  const options = shuffled.map((item, optionIndex) => ({
    id: LETTERS[optionIndex] ?? String(optionIndex),
    text: item.text,
  }));
  const answerIndex = shuffled.findIndex((item) => item.correct);
  const correctId = options[answerIndex]?.id ?? "a";
  return {
    id: `aif-d${topic.domainId}-${String(index + 1).padStart(3, "0")}-a`,
    certificationId: "aif-c01",
    packId: "built-in-aif-c01",
    domainId: topic.domainId,
    objective: topic.objective,
    type: "multiple_choice",
    difficulty: index % 3 === 0 ? "recall" : "application",
    stem: `Which description best matches ${topic.name}?`,
    options,
    correctAnswer: [correctId],
    explanation: `${topic.name} refers to ${topic.definition}. Look for the exam cue: ${topic.cue}.`,
    distractorExplanations: Object.fromEntries(
      options.map((option, optionIndex) => [
        option.id,
        shuffled[optionIndex]?.why ?? "This option does not match the concept.",
      ]),
    ),
    sources: sourceFor(topic),
    verifiedAt: VERIFIED_AT,
  };
}

function multipleResponse(topic: Topic, index: number): Question {
  const peers = rotate(domainPeers(topic), index + 2).slice(0, 2);
  const raw = [
    { text: `${topic.name} means ${topic.definition}.`, correct: true },
    { text: `A likely scenario cue is ${topic.cue}.`, correct: true },
    { text: `It is correct to assume that ${topic.misconception}.`, correct: false },
    { text: `It is best defined as ${peers[0]?.definition ?? "an unrelated service capability"}.`, correct: false },
    { text: `Its primary cue is ${peers[1]?.cue ?? "an unrelated architecture requirement"}.`, correct: false },
  ];
  const shuffled = rotate(raw, (index + 1) % raw.length);
  const options = shuffled.map((item, optionIndex) => ({
    id: LETTERS[optionIndex] ?? String(optionIndex),
    text: item.text,
  }));
  return {
    id: `aif-d${topic.domainId}-${String(index + 1).padStart(3, "0")}-b`,
    certificationId: "aif-c01",
    packId: "built-in-aif-c01",
    domainId: topic.domainId,
    objective: topic.objective,
    type: "multiple_response",
    difficulty: index % 2 === 0 ? "application" : "discrimination",
    stem: `Which TWO statements about ${topic.name} are correct?`,
    options,
    correctAnswer: options
      .filter((_, optionIndex) => shuffled[optionIndex]?.correct)
      .map((option) => option.id),
    explanation: `${topic.name} means ${topic.definition}, and ${topic.cue} is a strong scenario cue. The common trap is assuming ${topic.misconception}.`,
    distractorExplanations: Object.fromEntries(
      options.map((option, optionIndex) => [
        option.id,
        shuffled[optionIndex]?.correct
          ? "This statement correctly describes the concept."
          : "This statement either repeats the common misconception or describes a different concept.",
      ]),
    ),
    sources: sourceFor(topic),
    verifiedAt: VERIFIED_AT,
  };
}

function orderingQuestion(
  base: Question,
  stem: string,
  steps: string[],
): Question {
  const options = rotate(
    steps.map((text, index) => ({ id: `s${index + 1}`, text })),
    2,
  );
  return {
    ...base,
    type: "ordering",
    stem,
    options,
    correctAnswer: steps.map((_, index) => `s${index + 1}`),
    explanation: `The correct order is: ${steps.join(" → ")}.`,
    distractorExplanations: {},
  };
}

function matchingQuestion(
  base: Question,
  stem: string,
  pairs: Array<[string, string]>,
): Question {
  const prompts: MatchPrompt[] = pairs.map(([text], index) => ({
    id: `p${index + 1}`,
    text,
  }));
  const choices: MatchChoice[] = rotate(
    pairs.map(([, text], index) => ({ id: `m${index + 1}`, text })),
    1,
  );
  return {
    ...base,
    type: "matching",
    stem,
    options: [],
    matchPrompts: prompts,
    matchChoices: choices,
    correctAnswer: Object.fromEntries(
      pairs.map((_, index) => [`p${index + 1}`, `m${index + 1}`]),
    ),
    explanation: `Each concept maps to its defining use or property.`,
    distractorExplanations: {},
  };
}

function applyFormatOverrides(questions: Question[]): Question[] {
  const overrides = new Map<string, Question>();
  const find = (id: string): Question => {
    const question = questions.find((candidate) => candidate.id === id);
    if (!question) throw new Error(`Missing seed question ${id}`);
    return question;
  };

  overrides.set(
    "aif-d1-001-b",
    orderingQuestion(find("aif-d1-001-b"), "Order the core ML lifecycle stages.", [
      "Define the business goal",
      "Prepare the data",
      "Train and evaluate the model",
      "Deploy for inference",
      "Monitor and retrain",
    ]),
  );
  overrides.set(
    "aif-d1-002-b",
    matchingQuestion(find("aif-d1-002-b"), "Match each learning method to its use.", [
      ["Supervised learning", "Learn from labeled outcomes"],
      ["Unsupervised learning", "Discover structure without labels"],
      ["Reinforcement learning", "Improve actions through rewards"],
    ]),
  );
  overrides.set(
    "aif-d2-001-b",
    orderingQuestion(find("aif-d2-001-b"), "Order a simplified foundation-model lifecycle.", [
      "Select and prepare data",
      "Pre-train the model",
      "Evaluate and adapt the model",
      "Deploy for inference",
      "Collect feedback",
    ]),
  );
  overrides.set(
    "aif-d2-002-b",
    matchingQuestion(find("aif-d2-002-b"), "Match each GenAI term to its role.", [
      ["Token", "Unit processed by a model"],
      ["Embedding", "Vector representation of meaning"],
      ["Chunk", "Retrievable section of source material"],
      ["Context window", "Limit on information considered in a request"],
    ]),
  );
  overrides.set(
    "aif-d3-001-b",
    orderingQuestion(find("aif-d3-001-b"), "Order the main RAG flow.", [
      "Split source documents into chunks",
      "Create embeddings",
      "Store embeddings in a vector store",
      "Retrieve relevant chunks for a question",
      "Send grounded context to the model",
    ]),
  );
  overrides.set(
    "aif-d3-002-b",
    matchingQuestion(find("aif-d3-002-b"), "Match each adaptation method to its effect.", [
      ["Prompt engineering", "Guides behavior through instructions"],
      ["RAG", "Adds retrieved knowledge at inference"],
      ["Fine-tuning", "Updates weights with examples"],
      ["Continued pre-training", "Extends domain knowledge with substantial data"],
    ]),
  );
  overrides.set(
    "aif-d4-001-b",
    orderingQuestion(find("aif-d4-001-b"), "Order a responsible-AI control cycle.", [
      "Define intended use and risk",
      "Assess data and baseline outcomes",
      "Test controls and document limitations",
      "Deploy with oversight",
      "Monitor outcomes and improve",
    ]),
  );
  overrides.set(
    "aif-d4-002-b",
    matchingQuestion(find("aif-d4-002-b"), "Match each responsible-AI principle.", [
      ["Fairness", "Examine unjustified outcome disparities"],
      ["Explainability", "Make contributing factors understandable"],
      ["Transparency", "Communicate use, data, and limitations"],
      ["Robustness", "Maintain reliable behavior under change"],
    ]),
  );
  overrides.set(
    "aif-d5-001-b",
    orderingQuestion(find("aif-d5-001-b"), "Order a basic AI security response workflow.", [
      "Detect and record the event",
      "Contain affected access or workload",
      "Investigate evidence and impact",
      "Remediate the cause",
      "Review controls and lessons learned",
    ]),
  );
  overrides.set(
    "aif-d5-002-b",
    matchingQuestion(find("aif-d5-002-b"), "Match each AWS service to its governance use.", [
      ["Amazon Macie", "Discover sensitive data in S3"],
      ["AWS CloudTrail", "Record API activity"],
      ["AWS Artifact", "Access compliance reports"],
      ["AWS Audit Manager", "Collect audit evidence"],
    ]),
  );

  return questions.map((question) => overrides.get(question.id) ?? question);
}

export function buildQuestionBank(): Question[] {
  const byDomainIndex = new Map<number, number>();
  const questions = TOPICS.flatMap((topic) => {
    const index = byDomainIndex.get(topic.domainId) ?? 0;
    byDomainIndex.set(topic.domainId, index + 1);
    return [multipleChoice(topic, index), multipleResponse(topic, index)];
  });
  return applyFormatOverrides(questions);
}

export const SEEDED_QUESTIONS = buildQuestionBank();
