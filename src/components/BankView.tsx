import { useRef, useState } from "react";
import type { BankImport, CertificationId, SourcePack } from "../../shared/types.ts";
import type { BootstrapData, LearnerCertification } from "../api.ts";

export function BankView({
  bank,
  onImport,
  certification,
  packs,
  onTogglePack,
}: {
  bank: BootstrapData["banks"][CertificationId];
  certification: LearnerCertification;
  packs: SourcePack[];
  onImport: (value: BankImport) => Promise<void>;
  onTogglePack: (id: string, enabled: boolean) => Promise<void>;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [packBusy, setPackBusy] = useState<string | null>(null);

  async function importFile(file: File) {
    setBusy(true);
    setMessage(null);
    try {
      const parsed = JSON.parse(await file.text()) as BankImport;
      await onImport(parsed);
      setMessage("Question bank imported and validated.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Import failed");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function togglePack(id: string, enabled: boolean) {
    setPackBusy(id);
    setMessage(null);
    try {
      await onTogglePack(id, enabled);
      setMessage(`Source pack ${enabled ? "enabled" : "disabled"}.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update this source pack.");
    } finally {
      setPackBusy(null);
    }
  }

  return (
    <div className="page narrow">
      <header className="page-header">
        <span className="eyebrow">Question bank</span>
        <h1>Portable questions. Durable attempt history.</h1>
        <p>
          Export the complete source-mapped bank or replace it with a validated
          validated JSON file. Historical attempts keep their original snapshots.
        </p>
      </header>
      <section className="bank-card">
        <div className="bank-total">
          <span>Active bank</span>
          <strong>{bank.total}</strong>
          <small>enabled questions for {certification.shortName}</small>
        </div>
        <div className="bank-breakdown">
          {certification.domains.map((domain) => (
            <div key={domain.id}>
              <span>{domain.title}</span>
              <strong>{bank.domains.find((item) => item.domainId === domain.id)?.count ?? 0}</strong>
            </div>
          ))}
        </div>
      </section>
      <section className="pack-list" aria-label="Question source packs">
        {packs.map((pack) => (
          <article key={pack.id} className="pack-card">
            <div><span className="eyebrow">Source pack</span><h2>{pack.name}</h2><p>{pack.questionCount} questions · {pack.license ?? "Project-owned"}</p></div>
            <label className="toggle-row"><input type="checkbox" checked={pack.enabled} disabled={packBusy === pack.id} onChange={(event) => void togglePack(pack.id, event.target.checked)} /><span><strong>{packBusy === pack.id ? "Saving…" : pack.enabled ? "Enabled" : "Disabled"}</strong><small>Use in new sessions</small></span></label>
            {pack.repository && <a href={pack.repository} target="_blank" rel="noreferrer">Repository and attribution ↗</a>}
          </article>
        ))}
      </section>
      <section className="import-export-grid">
        <article>
          <span className="eyebrow">Export</span>
          <h2>Back up or edit the bank</h2>
          <p>The JSON includes correct answers, explanations, and source references.</p>
          <a className="button primary" href="/api/bank/export" download>
            Download question bank
          </a>
        </article>
        <article>
          <span className="eyebrow">Import</span>
          <h2>Validate before replacing</h2>
          <p>Malformed questions, duplicate IDs, invalid answers, and missing sources are rejected.</p>
          <input
            ref={inputRef}
            className="sr-only"
            id="bank-file"
            type="file"
            accept="application/json,.json"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void importFile(file);
            }}
          />
          <label className="button secondary" htmlFor="bank-file">
            {busy ? "Validating…" : "Choose JSON file"}
          </label>
        </article>
      </section>
      {message && <p className="bank-message" role="status">{message}</p>}
      <p className="attribution">CloudCertPrep content is MIT licensed, Copyright © 2026 Alex Santonastaso. This study app and CloudCertPrep are not affiliated with or endorsed by Amazon Web Services. <a href="/licenses/cloudcertprep-mit.txt" target="_blank" rel="noreferrer">License</a>.</p>
      {certification.id === "aib-c01" && <p className="attribution">This bank includes 340 questions from <a href="https://github.com/zghanw/aws-ai-business-strategist/tree/233c7725dc9ff2e6e04158337d52632b80afa8f9" target="_blank" rel="noreferrer">zghanw/aws-ai-business-strategist</a>, MIT licensed, Copyright © 2026 zghanw. <a href="/licenses/aib-c01-source-attribution.txt" target="_blank" rel="noreferrer">Attribution notice</a> · <a href="/licenses/zghanw-aib-mit.txt" target="_blank" rel="noreferrer">MIT License</a>.</p>}
    </div>
  );
}
