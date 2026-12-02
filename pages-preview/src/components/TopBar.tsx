import type { Locale, Theme } from "../types";
import { translate } from "../i18n";

export function TopBar({ locale, theme, onLocale, onTheme, onHome, onSection, children }: {
  locale: Locale; theme: Theme; onLocale: (value: Locale) => void; onTheme: (value: Theme) => void;
  onHome: () => void; onSection: (section: "study-tracks" | "practice") => void; children?: React.ReactNode;
}) {
  const pt = locale === "pt-BR";
  return <header className="topbar">
    <button className="brand hub-brand" onClick={onHome} aria-label={pt ? "Início do Cloud Certification Lab" : "Cloud Certification Lab home"}>
      <span className="hub-brand-mark"><img src={`${import.meta.env.BASE_URL}images/cloud-certification-lab-mark.png`} alt="" /></span>
      <span className="hub-brand-copy"><strong>Cloud Certification Lab</strong><small>{pt ? "Estude no seu ritmo" : "Study at your own pace"}</small></span>
    </button>
    <nav className="hub-primary-nav" aria-label={pt ? "Navegação principal" : "Primary navigation"}>
      <button onClick={onHome}><span aria-hidden="true">⌂</span>{pt ? "Início" : "Home"}</button>
      <button onClick={() => onSection("study-tracks")}><span aria-hidden="true">▣</span>{pt ? "Aprender" : "Learn"}</button>
      <button onClick={() => onSection("practice")}><span aria-hidden="true">✦</span>{pt ? "Praticar" : "Practice"}</button>
    </nav>
    <div className="top-status">{children}</div>
    <div className="preferences">
      <button className="preview-language" data-locale={locale} aria-label={pt ? "Mudar idioma para English" : "Switch language to Português (Brasil)"} onClick={() => onLocale(pt ? "en" : "pt-BR")}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18M5 7.5h14M5 16.5h14"/></svg><span>{pt ? "PT · EN" : "EN · PT"}</span></button>
      <label><span>{translate(locale, "theme")}</span><select aria-label={translate(locale, "theme")} value={theme} onChange={(event) => onTheme(event.target.value as Theme)}><option value="system">{translate(locale, "system")}</option><option value="light">{translate(locale, "light")}</option><option value="dark">{translate(locale, "dark")}</option></select></label>
    </div>
  </header>;
}
