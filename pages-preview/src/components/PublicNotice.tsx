import type { Locale } from "../types";
import { translate } from "../i18n";

export function PublicNotice({ locale }: { locale: Locale }) {
  return (
    <footer className="public-notice" aria-label={locale === "pt-BR" ? "Avisos legais" : "Legal notices"}>
      <p>{translate(locale, "legalIndependent")}</p>
      <p>
        {translate(locale, "legalAttribution")} {" "}
        <a href="https://github.com/nastaso/cloudcertprep" target="_blank" rel="noreferrer">
          {translate(locale, "legalSource")}
        </a>
      </p>
      <p> SAA-C03: Copyright © 2026 zghanw · <a href="https://github.com/zghanw/aws-solutions-architect-associate/tree/68976650414b8465af0383ef51fc88d5618310ae">Source</a> · <a href={`${import.meta.env.BASE_URL}licenses/zghanw-saa-mit.txt`}>MIT License</a></p>
      <p>
        <a href={`${import.meta.env.BASE_URL}licenses/cloudcertprep-mit.txt`}>CloudCertPrep MIT License</a>{" · "}
        <a href="https://github.com/rezendehugo/aws-certification-simulation-demo">Original AIF-C01 demo</a>
      </p>
    </footer>
  );
}
