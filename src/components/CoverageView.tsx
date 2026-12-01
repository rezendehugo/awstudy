import type { LearnerCertification, LearnerCoverage } from "../api.ts";

export function CoverageView({
  certification,
  coverage,
}: {
  certification: LearnerCertification;
  coverage: LearnerCoverage[];
}) {
  const rows = coverage.filter((item) => item.certificationId === certification.id);
  const covered = rows.filter((item) => item.learnSections > 0 && item.questionCount > 0).length;
  const questionTotal = rows.reduce((total, item) => total + item.questionCount, 0);

  return (
    <div className="page">
      <header className="page-header compact-page-header">
        <span className="eyebrow">Coverage</span>
        <h1>See what your study plan covers.</h1>
        <p>
          See how your learning material and practice library support {certification.shortName} topics.
        </p>
      </header>

      <section className="coverage-summary" aria-label="Coverage summary">
        <article>
          <span>Topics covered</span>
          <strong>{rows.length}</strong>
        </article>
        <article>
          <span>Learn + questions</span>
          <strong>{covered}</strong>
        </article>
        <article>
          <span>Targeted questions</span>
          <strong>{questionTotal}</strong>
        </article>
      </section>

      <section className="coverage-table" aria-label={`${certification.shortName} study coverage`}>
        <div className="coverage-row heading">
          <span>Domain</span>
          <span>Topic</span>
          <span>Coverage</span>
          <span>Learn</span>
          <span>Questions</span>
          <span>Source</span>
        </div>
        {rows.map((item) => {
          const domain = certification.domains.find((candidate) => candidate.id === item.domainId);
          return (
            <article key={item.label} className="coverage-row">
              <span>{domain?.title ?? "Study topic"}</span>
              <strong>
                {item.label}
              </strong>
              <span className={`coverage-status ${item.status}`}>{item.status}</span>
              <span className={item.learnSections > 0 ? "coverage-good" : "coverage-gap"}>
                {item.learnSections} section{item.learnSections === 1 ? "" : "s"}
              </span>
              <span className={item.questionCount > 0 ? "coverage-good" : "coverage-gap"}>
                {item.questionCount}
              </span>
              <a href={item.source} target="_blank" rel="noreferrer">
                AWS revision
              </a>
            </article>
          );
        })}
      </section>
    </div>
  );
}
