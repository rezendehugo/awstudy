import { saaPracticeKey } from "../domain/saa";
import { useState } from "react";
import { answersEqual } from "../domain/scoring";
import { newPractice, readPractice, writePractice, type QuickPracticeState } from "../domain/quickPractice";
import { domainNames, translate } from "../i18n";
import type { Locale, Question, Response } from "../types";
import { QuestionInput } from "./QuestionInput";
import "./quick-practice.css";

export function QuickPractice({ questions, locale, onExit, track = "aif" }: { questions: Question[]; locale: Locale; onExit: () => void; track?: "aif" | "saa" }) {
  const [state, setState] = useState<QuickPracticeState>(() => readPractice(window.localStorage, questions, track === "saa" ? saaPracticeKey : undefined) ?? newPractice(questions, track));
  const [expanded, setExpanded] = useState<string | null>(null);
  const pt = locale === "pt-BR";
  const text = (en: string, br: string) => pt ? br : en;
  const items = state.questionIds.map((id) => questions.find((question) => question.id === id)!).filter(Boolean);
  const question = items[state.position]!;
  const update = (next: QuickPracticeState) => { setState(next); writePractice(window.localStorage, next, track === "saa" ? saaPracticeKey : undefined); };
  const response = (value: Response) => update({ ...state, answers: { ...state.answers, [question.id]: value } });
  const answered = items.filter((item) => state.answers[item.id] != null).length;
  const correct = items.filter((item) => answersEqual(item, state.answers[item.id] ?? null)).length;
  const restart = () => { if (window.confirm(text("Start a new practice session? Your current practice will be replaced.", "Iniciar uma nova prática? Sua prática atual será substituída."))) update(newPractice(questions, track)); };

  if (state.status === "submitted") return <main className="quick-practice quick-results">
    <div className="quick-heading"><div><span className="eyebrow">{track === "saa" ? "SAA-C03" : "AIF-C01"} · {text("Untimed practice", "Prática sem tempo")}</span><h1>{text("Practice results", "Resultado da prática")}</h1><p>{text("Review your answers and explanations below.", "Revise suas respostas e explicações abaixo.")}</p></div><div className="quick-score"><strong>{correct}/20</strong><span>{text("correct", "corretas")}</span></div></div>
    <p className="quick-note">{text("Practice score only; not an AWS scaled score.", "Pontuação apenas para prática; não equivale à pontuação em escala da AWS.")}</p>
    <section className="quick-review" aria-label={text("Review questions", "Revisar questões")}>{items.map((item, index) => {
      const isCorrect = answersEqual(item, state.answers[item.id] ?? null);
      return <article className="quick-review-item" key={item.id}><button type="button" onClick={() => setExpanded(expanded === item.id ? null : item.id)} aria-expanded={expanded === item.id}><span aria-hidden="true">{isCorrect ? "✓" : "×"}</span><span><strong>{text("Question", "Questão")} {index + 1} · {isCorrect ? text("Correct", "Correta") : text("Review", "Revisar")}</strong><small lang={track === "saa" ? "en" : locale}>{item.stem}</small></span><span aria-hidden="true">{expanded === item.id ? "−" : "+"}</span></button>{expanded === item.id && <div><p><strong>{text("Your answer", "Sua resposta")}:</strong> <span lang={track === "saa" && state.answers[item.id] ? "en" : locale}>{describeAnswer(item, state.answers[item.id] ?? null, text("Not answered", "Sem resposta"))}</span></p><p><strong>{text("Correct answer", "Resposta correta")}:</strong> <span lang={track === "saa" ? "en" : locale}>{describeAnswer(item, item.correctAnswer, "—")}</span></p><p lang={track === "saa" ? "en" : locale}>{item.explanation}</p><a href={item.source} target="_blank" rel="noreferrer">{translate(locale, "source")} ↗</a></div>}</article>;
    })}</section>
    <div className="quick-actions"><button type="button" onClick={onExit}>{text("Back to study hub", "Voltar ao início")}</button><button className="primary" type="button" onClick={restart}>{text("Start new practice", "Iniciar nova prática")}</button></div>
  </main>;

  return <main className="quick-practice"><div className="quick-topline"><button className="quick-back" type="button" onClick={onExit}>← {text("Back to study hub", "Voltar ao início")}</button><span>{text("Untimed practice", "Prática sem tempo")} · {track === "saa" ? "SAA-C03" : "AIF-C01"}</span></div>
    <div className="quick-progress"><span>{text("Question", "Questão")} {state.position + 1} {text("of", "de")} 20</span><span>{answered}/20 {text("answered", "respondidas")}</span></div><progress value={state.position + 1} max={20} aria-label={text("Practice progress", "Progresso da prática")} />
    <article className="quick-card">{track === "saa" && <p className="language-note">{pt ? "Questões disponíveis em inglês." : "Questions are in English."}</p>}<span className="eyebrow">{track === "saa" ? ["", "Design Secure Architectures", "Design Resilient Architectures", "Design High-Performing Architectures", "Design Cost-Optimized Architectures"][question.domainId] : domainNames[locale][question.domainId]}</span><h1 lang={track === "saa" ? "en" : locale}>{question.stem}</h1><p className="instruction">{question.type === "multiple_response" ? translate(locale, "selectTwo") : question.type === "ordering" ? translate(locale, "arrange") : question.type === "matching" ? translate(locale, "match") : text("Select one answer.", "Selecione uma resposta.")}</p><div lang={track === "saa" ? "en" : locale}><QuestionInput question={question} response={state.answers[question.id] ?? null} onChange={response} locale={locale} /></div>
      <div className="quick-actions"><button type="button" disabled={state.position === 0} onClick={() => update({ ...state, position: state.position - 1 })}>← {text("Previous", "Anterior")}</button>{state.position < 19 && <button type="button" className="primary" onClick={() => update({ ...state, position: state.position + 1 })}>{text("Next", "Próxima")} →</button>}<button type="button" onClick={() => { if (window.confirm(text(`Finish practice? ${20 - answered} questions are unanswered.`, `Finalizar prática? ${20 - answered} questões estão sem resposta.`))) update({ ...state, status: "submitted" }); }}>{text("Finish practice", "Finalizar prática")}</button></div>
    </article></main>;
}

function describeAnswer(question: Question, answer: Response | null, empty: string): string {
  if (!answer || (Array.isArray(answer) && answer.length === 0)) return empty;
  if (Array.isArray(answer)) return answer.map((id) => question.options.find((option) => option.id === id)?.text ?? id).join(question.type === "ordering" ? " → " : "; ");
  return Object.entries(answer).map(([prompt, choice]) => `${question.options.find((option) => option.id === prompt)?.text ?? prompt}: ${question.matchChoices?.find((option) => option.id === choice)?.text ?? choice}`).join("; ") || empty;
}
