import { translate } from "../i18n";
import type { Locale } from "../types";
import "./welcome.css";

type GuideDomain = { en: [string, string]; "pt-BR": [string, string] };
type Track = { code: string; icon: "cloud" | "bot" | "business" | "architecture"; name: string; description: Record<Locale, string>; guide: string; domains: GuideDomain[] };

const saaDomains: GuideDomain[] = [
  { en: ["Design Secure Architectures", "Design secure access, applications, and data protection."], "pt-BR": ["Design Secure Architectures", "Design secure access, applications, and data protection."] },
  { en: ["Design Resilient Architectures", "Design resilient, highly available, and recoverable systems."], "pt-BR": ["Design Resilient Architectures", "Design resilient, highly available, and recoverable systems."] },
  { en: ["Design High-Performing Architectures", "Select scalable compute, storage, databases, and networks."], "pt-BR": ["Design High-Performing Architectures", "Select scalable compute, storage, databases, and networks."] },
  { en: ["Design Cost-Optimized Architectures", "Choose cost-efficient services and purchasing options."], "pt-BR": ["Design Cost-Optimized Architectures", "Choose cost-efficient services and purchasing options."] },
];
const tracks: Track[] = [
  { code: "SAA-C03", icon: "architecture", name: "Solutions Architect Associate", description: { en: "Design secure, resilient AWS architectures.", "pt-BR": "Projete arquiteturas AWS seguras e resilientes." }, guide: "https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03.html", domains: saaDomains },
  {
    code: "CLF-C02", icon: "cloud", name: "Cloud Practitioner",
    description: { en: "Build a foundation in the AWS Cloud.", "pt-BR": "Construa uma base em nuvem AWS." },
    guide: "https://docs.aws.amazon.com/aws-certification/latest/cloud-practitioner-02/cloud-practitioner-02.html",
    domains: [
      { en: ["Cloud Concepts", "Cloud value, elasticity, migration, and reliable architecture."], "pt-BR": ["Conceitos de nuvem", "Valor da nuvem, elasticidade, migração e arquitetura confiável."] },
      { en: ["Security and Compliance", "Shared responsibility, identity, encryption, and compliance."], "pt-BR": ["Segurança e conformidade", "Responsabilidade compartilhada, identidade, criptografia e conformidade."] },
      { en: ["Cloud Technology and Services", "AWS infrastructure, compute, storage, databases, and networking."], "pt-BR": ["Tecnologia e serviços de nuvem", "Infraestrutura AWS, computação, armazenamento, bancos de dados e redes."] },
      { en: ["Billing, Pricing, and Support", "Pricing models, cost management, budgets, and support resources."], "pt-BR": ["Faturamento, preços e suporte", "Modelos de preços, gestão de custos, orçamentos e suporte."] },
    ],
  },
  {
    code: "AIF-C01", icon: "bot", name: "AI Practitioner",
    description: { en: "Explore AI, generative AI, and responsible use.", "pt-BR": "Explore IA, IA generativa e uso responsável." },
    guide: "https://docs.aws.amazon.com/aws-certification/latest/ai-practitioner-01/ai-practitioner-01.html",
    domains: [
      { en: ["Fundamentals of AI and ML", "Core concepts, learning methods, use cases, and metrics."], "pt-BR": ["Fundamentos de IA e ML", "Conceitos centrais, métodos de aprendizado, casos de uso e métricas."] },
      { en: ["Fundamentals of GenAI", "Foundation models, tokens, embeddings, and limitations."], "pt-BR": ["Fundamentos de IA generativa", "Modelos de base, tokens, embeddings e limitações."] },
      { en: ["Applications of Foundation Models", "Model selection, prompting, RAG, agents, and evaluation."], "pt-BR": ["Aplicações de modelos de base", "Seleção de modelos, prompts, RAG, agentes e avaliação."] },
      { en: ["Guidelines for Responsible AI", "Fairness, transparency, explainability, and human oversight."], "pt-BR": ["Diretrizes para IA responsável", "Equidade, transparência, explicabilidade e supervisão humana."] },
      { en: ["Security, Compliance, and Governance", "Identity, privacy, encryption, audit, and guardrails."], "pt-BR": ["Segurança, conformidade e governança", "Identidade, privacidade, criptografia, auditoria e guardrails."] },
    ],
  },
  {
    code: "AIB-C01", icon: "business", name: "AI Business Strategist",
    description: { en: "Connect AI strategy with business outcomes.", "pt-BR": "Conecte a estratégia de IA aos resultados do negócio." },
    guide: "https://docs.aws.amazon.com/aws-certification/latest/ai-business-strategist-01/ai-business-strategist-01.html",
    domains: [
      { en: ["AI Fundamentals and Literacy", "AI concepts, solution types, generative AI, and AWS capabilities."], "pt-BR": ["Fundamentos e letramento em IA", "Conceitos de IA, tipos de soluções, IA generativa e recursos da AWS."] },
      { en: ["AI Strategy and Business Value Creation", "Prioritization, business cases, return on investment, and outcomes."], "pt-BR": ["Estratégia de IA e criação de valor", "Priorização, casos de negócio, retorno sobre investimento e resultados."] },
      { en: ["AI Governance and Responsible AI Leadership", "Governance, risk management, compliance, and responsible decisions."], "pt-BR": ["Governança e liderança em IA responsável", "Governança, gestão de riscos, conformidade e decisões responsáveis."] },
      { en: ["Business Readiness, Leadership, and AI Transformation", "Organizational readiness, change, workforce skills, and scaling pilots."], "pt-BR": ["Preparação, liderança e transformação com IA", "Preparação organizacional, mudança, capacitação e escala de projetos piloto."] },
    ],
  },
];

function TrackIcon({ kind }: { kind: Track["icon"] }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kind === "cloud" ? <path d="M6.5 18h11.2a3.8 3.8 0 0 0 .2-7.6 6.2 6.2 0 0 0-12-1.2A4.5 4.5 0 0 0 6.5 18Z" /> : kind === "bot" ? <><rect x="4" y="7" width="16" height="13" rx="4" /><path d="M12 4v3M9 12h.01M15 12h.01M9 16h6M2 12h2m16 0h2" /><circle cx="12" cy="3" r="1" /></> : <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 12h18M10 12v2h4v-2" /></>}
  </svg>;
}

export function Welcome({ locale, resumable, onStart, onReset, onPractice, track, onTrack }: { locale: Locale; resumable: boolean; onStart: () => void; onReset: () => void; onPractice: () => void; track: "aif" | "saa"; onTrack: (value: "aif" | "saa") => void }) {
  const pt = locale === "pt-BR";
  return <main className="study-hub">
    <section className="hub-hero" aria-labelledby="hub-title">
      <div className="hub-hero-copy"><span className="hub-eyebrow">{pt ? "ESTUDO PARA CERTIFICAÇÕES AWS" : "AWS CERTIFICATION STUDY"}</span>
        <h1 id="hub-title">{pt ? "Pronto para começar?" : "Ready when you are."}</h1>
        <p>{pt ? "Estude de graça para certificações AWS. Explore os guias, pratique com questões comentadas e faça um simulado cronometrado. Você pode começar sem criar uma conta." : "Study for AWS certifications for free. Explore guides, practice with explanations, and try a timed exam simulation. No account needed."}</p>
        <div className="hub-hero-actions"><a className="hub-main-link" href="#study-tracks">{pt ? "Explorar certificações" : "Explore certifications"} <span aria-hidden="true">→</span></a><a className="hub-sub-link" href="#practice">{pt ? "Ir para a prática" : "Go to practice"} <span aria-hidden="true">↗</span></a></div>
      </div>
      <aside className="hub-hero-aside"><span className="hub-aside-icon" aria-hidden="true" /><div><p className="hub-aside-label">{pt ? "RITMO TRANQUILO" : "CALM WEATHER"}</p><strong>{pt ? "Uma sessão curta já ajuda" : "One small session is enough"}</strong></div></aside>
    </section>
    <section id="study-tracks" className="hub-section" aria-labelledby="tracks-title"><div className="hub-section-heading"><div><span className="hub-eyebrow">{pt ? "ENCONTRE SEU CAMINHO" : "FIND YOUR PATH"}</span><h2 id="tracks-title">{pt ? "Escolha uma certificação" : "Choose a certification"}</h2><p>{pt ? "Três caminhos, um ponto de partida. Abra um guia para conhecer os temas de cada certificação." : "Three paths, one place to start. Open a guide to explore each certification’s topics."}</p></div><span className="hub-count">04 / {pt ? "GUIAS" : "GUIDES"}</span></div>
      <div className="track-grid">{tracks.map((track) => <article className={`track-card track-${track.icon}`} key={track.code}><div className="track-card-head"><span className="track-icon"><TrackIcon kind={track.icon} /></span><span className="track-code">{track.code}</span></div><h3>{track.name}</h3><p>{track.description[locale]}</p><details><summary>{pt ? "Ver guia de estudos" : "View study guide"}<span aria-hidden="true">↗</span></summary><div className="track-guide">{track.code === "SAA-C03" && pt && <p>Guia disponível em inglês.</p>}<p>{pt ? "Explore os domínios e conceitos principais:" : "Explore the domains and key concepts:"}</p><ol>{track.domains.map((domain) => <li key={domain.en[0]} lang={track.code === "SAA-C03" ? "en" : locale}><strong>{domain[locale][0]}</strong><span>{domain[locale][1]}</span></li>)}</ol><a href={track.guide} target="_blank" rel="noreferrer">{pt ? "Consultar guia oficial AWS" : "Read the official AWS guide"} ↗</a></div></details></article>)}</div>
    </section>
    <section id="practice" className="hub-section hub-practice" aria-labelledby="practice-title"><div className="hub-section-heading"><div><span className="hub-eyebrow">{pt ? "COLOQUE EM PRÁTICA" : "PUT IT INTO PRACTICE"}</span><h2 id="practice-title">{pt ? "Pronto para testar o que sabe?" : "Ready to test what you know?"}</h2><p>{pt ? "As sessões de prática estão disponíveis para AI Practitioner (AIF-C01) e Solutions Architect Associate (SAA-C03)." : "Practice sessions are available for AI Practitioner (AIF-C01) and Solutions Architect Associate (SAA-C03)."}</p></div></div>
      <label>{pt ? "Certificação" : "Certification"} <select aria-label={pt ? "Certificação" : "Certification"} value={track} onChange={event => onTrack(event.target.value as "aif" | "saa")}><option value="aif">AIF-C01</option><option value="saa">SAA-C03</option></select></label><div className="practice-grid"><article className="practice-card practice-quick"><span className="practice-tag">{pt ? "SEM CRONÔMETRO" : "NO TIMER"}</span><h3>{pt ? "Prática rápida" : "Quick practice"}</h3><p>{pt ? "20 questões para revisar conceitos. Veja seus resultados e explicações ao terminar." : "20 questions to review key concepts. See your results and explanations when you finish."}</p><button className="practice-launch" onClick={onPractice}>{pt ? "Iniciar prática" : "Start practice"} <span aria-hidden="true">→</span></button></article>
      <article className="practice-card practice-exam"><span className="practice-tag">{pt ? "SIMULAÇÃO COMPLETA" : "FULL SIMULATION"}</span><h3>{pt ? "Prepare-se para o exame" : "Get exam ready"}</h3><p>{pt ? `65 questões em ${track === "saa" ? 130 : 90} minutos, com revisão e relatório para orientar seus estudos.` : `65 questions in ${track === "saa" ? 130 : 90} minutes, with a review and report to guide your next steps.`}</p><div className="welcome-actions"><button className="primary" onClick={onStart}>{resumable ? translate(locale, "resume") : translate(locale, "start")}</button>{resumable && <button onClick={onReset}>{translate(locale, "restart")}</button>}</div></article></div>
      <p className="hub-disclaimer">{track === "saa" ? (pt ? "Questões disponíveis em inglês." : "Questions are in English.") : translate(locale, "english")} {translate(locale, "staticWarning")}</p>
    </section>
  </main>;
}
