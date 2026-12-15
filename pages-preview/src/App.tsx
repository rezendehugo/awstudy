import { useCallback, useEffect, useMemo, useState } from "react";
import d1 from "../../vendor/zghanw/saa-c03/domain1.json";
import d2 from "../../vendor/zghanw/saa-c03/domain2.json";
import d3 from "../../vendor/zghanw/saa-c03/domain3.json";
import d4 from "../../vendor/zghanw/saa-c03/domain4.json";
import { selectSaaExam, saaAttemptKey, shuffleSaaOptions } from "./domain/saa";
import { QuickPractice } from "./components/QuickPractice";
import { Results } from "./components/Results";
import { Simulation } from "./components/Simulation";
import { TopBar } from "./components/TopBar";
import { Welcome } from "./components/Welcome";
import { PublicNotice } from "./components/PublicNotice";
import questionsData from "./data/questions.json";
import portugueseTranslations from "./data/questions.pt-BR.json";
import { localizeQuestion } from "./domain/localization";
import { resultFor } from "./domain/scoring";
import {
  clearAttempt,
  freshAttempt,
  loadAttempt,
  loadLocale,
  loadTheme,
  saveAttempt,
  saveLocale,
  saveTheme,
} from "./domain/storage";
import type { AttemptState, Locale, Question, QuestionTranslations, Theme } from "./types";

const questions = questionsData as Question[];
const saaQuestions: Question[] = [d1,d2,d3,d4].flatMap(pack => pack.questions.map(q => ({
  id: `saa:${q.id}`, domainId: q.d, objective: "", type: q.a.length > 1 ? "multiple_response" as const : "multiple_choice" as const,
  stem: q.q, options: shuffleSaaOptions(q.o.map((text, index) => ({ id: String(index), text })), `saa:${q.id}`), correctAnswer: q.a.map(String),
  explanation: q.r.map((rationale, index) => `${q.o[index]}: ${rationale}`).join("\n\n"), scored: true, source: `${pack.repository}/blob/${pack.commit}/${pack.sourcePath}`,
})));
const translations = portugueseTranslations as QuestionTranslations;

function scrollToTop(): void {
  window.scrollTo({ top: 0 });
}

export function App() {
  const [track, setTrack] = useState<"aif" | "saa">(() => sessionStorage.getItem("awstudy-preview-track") === "saa" ? "saa" : "aif");
  const [attempt, setAttempt] = useState<AttemptState>(() => loadAttempt(sessionStorage.getItem("awstudy-preview-track") === "saa" ? saaAttemptKey : undefined));
  const [page, setPage] = useState<"hub" | "exam" | "practice">(() => sessionStorage.getItem("awstudy-preview-page") === "practice" ? "practice" : loadAttempt(sessionStorage.getItem("awstudy-preview-track") === "saa" ? saaAttemptKey : undefined).status === "ready" ? "hub" : "exam");
  const [locale, setLocale] = useState<Locale>(loadLocale);
  const [theme, setTheme] = useState<Theme>(loadTheme);

  useEffect(() => {
    sessionStorage.setItem("awstudy-preview-page", page);
    sessionStorage.setItem("awstudy-preview-track", track);
  }, [page, track]);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = locale === "pt-BR" ? "Estudos para certificações AWS" : "AWS Certification Study Hub";
    document.querySelector('meta[name="description"]')?.setAttribute(
      "content",
      locale === "pt-BR"
        ? "Guias independentes para certificações AWS e prática para AI Practitioner."
        : "Independent AWS certification guides and AI Practitioner practice.",
    );
    saveLocale(locale);
  }, [locale]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    scrollToTop();
  }, [attempt.status]);

  function update(next: AttemptState): void {
    setAttempt(next);
    saveAttempt(next, track === "saa" ? saaAttemptKey : undefined);
  }

  function start(): void {
    setPage("exam");
    if (attempt.status !== "ready") return;
    const now = new Date();
    update({
      ...freshAttempt(),
      ...(track === "saa" ? { selectedQuestions: selectSaaExam(saaQuestions) } : {}),
      status: "active",
      startedAt: now.toISOString(),
      deadlineAt: new Date(now.getTime() + (track === "saa" ? 130 : 90) * 60 * 1000).toISOString(),
    });
    scrollToTop();
  }

  const submit = useCallback(() => {
    setAttempt((current) => {
      if (current.status !== "active" || !current.startedAt) return current;
      const next = {
        ...current,
        status: "submitted" as const,
        submittedAt: new Date().toISOString(),
      };
      saveAttempt(next, track === "saa" ? saaAttemptKey : undefined);
      return next;
    });
    scrollToTop();
  }, [track]);

  function reset(): void {
    const message =
      locale === "pt-BR"
        ? "Excluir a tentativa salva e começar novamente?"
        : "Delete the saved attempt and start again?";
    if (attempt.status !== "ready" && !window.confirm(message)) return;
    clearAttempt(track === "saa" ? saaAttemptKey : undefined);
    setAttempt(freshAttempt());
    setPage("hub");
    scrollToTop();
  }

  const result = useMemo(
    () =>
      attempt.status === "submitted" && attempt.startedAt && attempt.submittedAt
        ? resultFor(track === "saa" ? (attempt.selectedQuestions ?? []) : questions, attempt.answers, attempt.startedAt, attempt.submittedAt)
        : null,
    [attempt, track],
  );
  const localizedQuestions = useMemo(
    () => track === "saa" ? (page === "exam" ? (attempt.selectedQuestions ?? []) : saaQuestions) : questions.map((question) => localizeQuestion(question, locale, translations)),
    [locale, track, page, attempt.selectedQuestions],
  );

  return (
    <>
      <TopBar locale={locale} theme={theme} onLocale={setLocale} onTheme={setTheme} onHome={() => { setPage("hub"); window.scrollTo({ top: 0 }); }} onSection={(section) => { setPage("hub"); requestAnimationFrame(() => document.getElementById(section)?.scrollIntoView()); }}>
        {page === "exam" && attempt.status === "active" && (
          <span>{Object.values(attempt.answers).filter((answer) => answer.response).length}/65</span>
        )}
      </TopBar>
      {page !== "exam" && attempt.status === "active" && <div className="hub-navigation" role="status"><span>{locale === "pt-BR" ? "O cronômetro do simulado continua. Suas respostas estão salvas." : "Your simulation timer is still running. Your answers are saved."}</span><button onClick={() => setPage("exam")}>{locale === "pt-BR" ? "Voltar ao simulado" : "Return to simulation"}</button></div>}
      {page === "exam" && <nav className="hub-navigation" aria-label={locale === "pt-BR" ? "Navegação" : "Navigation"}><button onClick={() => setPage("hub")}>← {locale === "pt-BR" ? "Início" : "Home"}</button>{attempt.status === "active" && <span>{locale === "pt-BR" ? "O cronômetro continua enquanto você navega." : "The timer continues while you browse."}</span>}</nav>}
      {page === "hub" ? (
        <Welcome track={track} onTrack={(next) => { setTrack(next); setAttempt(loadAttempt(next === "saa" ? saaAttemptKey : undefined)); }} locale={locale} resumable={attempt.status !== "ready"} onStart={start} onReset={reset} onPractice={() => setPage("practice")} />
      ) : page === "practice" ? (
        <QuickPractice key={track} track={track} questions={localizedQuestions} locale={locale} onExit={() => setPage("hub")} />
      ) : attempt.status === "active" ? (
        <Simulation
          track={track}
          questions={localizedQuestions}
          attempt={attempt}
          locale={locale}
          onUpdate={update}
          onSubmit={submit}
        />
      ) : (
        result && (
          <Results
            track={track}
            questions={localizedQuestions}
            answers={attempt.answers}
            result={result}
            locale={locale}
            onReset={reset}
            onDelete={reset}
          />
        )
      )}
      <PublicNotice locale={locale} />
    </>
  );
}
