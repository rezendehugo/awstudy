import type { Attempt, AttemptResult, CertificationId, DomainId } from "../../shared/types.ts";
import type { BootstrapData } from "../api.ts";
import type { View } from "./Shell.tsx";
import type { StudyLocale } from "../../shared/types.ts";
import { localizedDomainName, localizedDomainSummary } from "../localization/content.pt-BR.ts";

const HOME_COPY = {
  en: {
    preparation: "preparation", continue: "Continue where you left off.", ready: "Ready when you are.",
    intro: "Learn the material, practice what needs attention, and build calm exam-day confidence.",
    continueSession: "Continue your session", simulation: "Exam simulation", practiceSession: "Practice session",
    saved: "questions · progress saved", resume: "Resume", nextActivity: "Choose your next study activity",
    practice: "Practice", practiceBody: "Build confidence one question at a time", fullSimulation: "Full simulation",
    simulationBody: "Rehearse the complete exam experience", review: "Review results", reviewBody: "Turn past attempts into your next focus",
    overview: "Study overview", library: "Practice library", available: "Questions ready when you are",
    format: "Exam format", questions: "Questions", minutes: "minutes", latest: "Latest score",
    firstSession: "Complete your first session", topics: "Study topics", explore: "Explore what matters most.",
    allContent: "Open all content →", scored: "of scored content", weather: ["Momentum weather", "A clear path back in"],
    sunrise: ["Sunrise weather", "Confidence is building"], clearing: ["Clearing weather", "A focused review helps"], calm: ["Calm weather", "One small session is enough"],
    readiness: ["Strong readiness signal", "Developing toward readiness", "Review recommended"],
  },
  "pt-BR": {
    preparation: "Preparação", continue: "Continue de onde parou.", ready: "Pronto para começar?",
    intro: "Aprenda o conteúdo, pratique o que precisa de atenção e ganhe confiança para o dia da prova.",
    continueSession: "Continue sua sessão", simulation: "Simulado", practiceSession: "Sessão de prática",
    saved: "questões · progresso salvo", resume: "Retomar", nextActivity: "Escolha sua próxima atividade de estudo",
    practice: "Praticar", practiceBody: "Ganhe confiança, uma questão por vez", fullSimulation: "Simulado completo",
    simulationBody: "Treine com uma experiência completa de prova", review: "Revisar resultados", reviewBody: "Use suas tentativas anteriores para definir o próximo foco",
    overview: "Visão geral dos estudos", library: "Banco de questões", available: "Questões disponíveis para praticar",
    format: "Formato da prova", questions: "questões", minutes: "minutos", latest: "Resultado mais recente",
    firstSession: "Conclua sua primeira sessão", topics: "Temas de estudo", explore: "Explore os temas mais importantes.",
    allContent: "Ver todo o conteúdo →", scored: "do conteúdo pontuado", weather: ["Ritmo de estudo", "Um caminho claro para retomar"],
    sunrise: ["Novos avanços", "Sua confiança está crescendo"], clearing: ["Céu abrindo", "Uma revisão focada pode ajudar"], calm: ["Ritmo tranquilo", "Uma sessão curta já ajuda"],
    readiness: ["Forte sinal de preparo", "Em desenvolvimento", "Revisão recomendada"],
  },
} as const;

export function HomeView({
  data,
  onNavigate,
  onLearn,
  onResume,
  certificationId,
  locale,
}: {
  data: BootstrapData;
  onNavigate: (view: View) => void;
  onLearn: (domainId?: DomainId) => void;
  onResume: (attempt: Attempt) => void;
  certificationId: CertificationId;
  locale: StudyLocale;
}) {
  const copy = HOME_COPY[locale];
  const certification = data.certifications.find((item) => item.id === certificationId)!;
  const bank = data.banks[certificationId];
  const latest = data.recentResults.find((item) => item.certificationId === certificationId);
  const weather = studyWeather(data.activeAttempt, latest, locale);
  return (
    <div className="page">
      <header className="home-intro">
        <div className="hero-copy">
          <span className="eyebrow">{locale === "pt-BR" ? `${copy.preparation} para ${certification.shortName}` : `${certification.shortName} ${copy.preparation}`}</span>
          <h1>{data.activeAttempt ? copy.continue : copy.ready}</h1>
          <p>{copy.intro}</p>
        </div>
        <aside className={`study-weather ${weather.tone}`} aria-label={`${locale === "pt-BR" ? "Clima de estudo" : "Study weather"}: ${weather.label}`}>
          <span className="weather-orb" aria-hidden="true" />
          <div><span>{weather.label}</span><strong>{weather.message}</strong></div>
        </aside>
      </header>

      {data.activeAttempt && (
        <section className="resume-card">
          <div>
            <span className="eyebrow">{copy.continueSession}</span>
            <strong>
              {data.activeAttempt.mode === "simulation" ? copy.simulation : copy.practiceSession}
            </strong>
            <small>{data.activeAttempt.questionCount} {copy.saved}</small>
          </div>
          <button className="button primary compact" onClick={() => onResume(data.activeAttempt!)}>{copy.resume}</button>
        </section>
      )}

      {!data.activeAttempt && (
        <section className="jump-back-grid" aria-label={copy.nextActivity}>
          <button onClick={() => onNavigate("practice")}><span>{copy.practice}</span><strong>{copy.practiceBody}</strong></button>
          <button onClick={() => onNavigate("simulation")}><span>{copy.fullSimulation}</span><strong>{copy.simulationBody}</strong></button>
          <button onClick={() => onNavigate("results")}><span>{copy.review}</span><strong>{copy.reviewBody}</strong></button>
        </section>
      )}

      <section className="metric-grid" aria-label={copy.overview}>
        <article className="metric">
          <span>{copy.library}</span>
          <strong>{bank.total}</strong>
          <small>{copy.available}</small>
        </article>
        <article className="metric">
          <span>{copy.format}</span>
          <strong>{certification.examQuestionCount} / {certification.examDurationMinutes}</strong>
          <small>{copy.questions} / {copy.minutes}</small>
        </article>
        <article className="metric">
          <span>{copy.latest}</span>
          <strong>{latest ? `${latest.percentage}%` : "—"}</strong>
          <small>{latest ? readinessLabel(latest, locale) : copy.firstSession}</small>
        </article>
      </section>

      <section>
        <div className="section-heading">
          <div>
            <span className="eyebrow">{copy.topics}</span>
            <h2>{copy.explore}</h2>
          </div>
          <button className="text-button" onClick={() => onLearn()}>
            {copy.allContent}
          </button>
        </div>
        <div className="domain-grid">
          {certification.domains.map((domain) => (
            <button
              key={domain.id}
              className="domain-card"
              onClick={() => onLearn(domain.id)}
              style={{ "--domain-color": domain.color } as React.CSSProperties}
            >
              <strong>{locale === "pt-BR" ? localizedDomainName(certification.id, domain.id, domain.title) : domain.title}</strong>
              <p lang={locale === "pt-BR" ? "pt-BR" : undefined}>{locale === "pt-BR" ? localizedDomainSummary(certification.id, domain.id, domain.summary) : domain.summary}</p>
              <span className="weight">{domain.weight}% {copy.scored}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

function studyWeather(active: Attempt | null, latest: AttemptResult | undefined, locale: StudyLocale) {
  const copy = HOME_COPY[locale];
  const pair = active ? copy.weather : latest?.readiness === "strong" ? copy.sunrise : latest ? copy.clearing : copy.calm;
  return { tone: active ? "momentum" : latest?.readiness === "strong" ? "sunrise" : latest ? "clearing" : "calm", label: pair[0], message: pair[1] };
}

function readinessLabel(result: AttemptResult, locale: StudyLocale): string {
  const labels = HOME_COPY[locale].readiness;
  if (result.readiness === "strong") return labels[0];
  if (result.readiness === "developing") return labels[1];
  return labels[2];
}
