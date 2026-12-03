"use client";

import { useId, useState } from "react";

import {
  getConfidencePercent,
  getExtractionNotice,
  normalizeDomain,
  normalizeWarnings,
  QUESTION_DOMAINS,
} from "./questionReview.mjs";
import styles from "./ExtractedQuestionReview.module.css";

function getExtractedText(extraction) {
  return typeof extraction?.extracted_text === "string"
    ? extraction.extracted_text
    : "";
}

/**
 * Reviews extracted question text without owning image upload or API requests.
 *
 * Props:
 * - extraction: the OCR response object or null.
 * - onContinue(text, domain): receives trimmed, approved text and a normalized domain key.
 * - isContinuing: disables the action while the parent advances the learning flow.
 */
export default function ExtractedQuestionReview({
  extraction,
  onContinue,
  isContinuing = false,
}) {
  const extractedText = getExtractedText(extraction);
  const extractionSignature = JSON.stringify([
    extraction?.status ?? "",
    extractedText,
    extraction?.confidence ?? null,
    extraction?.engine_hint ?? "",
    Array.isArray(extraction?.warnings) ? extraction.warnings : [],
  ]);
  const [lastSignature, setLastSignature] = useState(extractionSignature);
  const [draftText, setDraftText] = useState(extractedText);
  const textareaId = useId();

  if (lastSignature !== extractionSignature) {
    setLastSignature(extractionSignature);
    setDraftText(extractedText);
  }

  const domain = normalizeDomain(extraction?.engine_hint);
  const warnings = normalizeWarnings(extraction?.warnings);
  const confidence = getConfidencePercent(extraction?.confidence);
  const notice = getExtractionNotice(extraction, draftText);
  const canContinue =
    typeof onContinue === "function" &&
    draftText.trim().length > 0 &&
    !isContinuing;

  const handleContinue = () => {
    if (!canContinue) return;
    onContinue(draftText.trim(), domain);
  };

  return (
    <section className={styles.card} aria-labelledby={"review-title-" + textareaId}>
      <header className={styles.header}>
        <div className={styles.heading}>
          <span className={styles.eyebrow}>QUESTION REVIEW</span>
          <h2 id={"review-title-" + textareaId}>Check the extracted question</h2>
          <p>Correct any reading mistakes before moving on.</p>
        </div>
        <div className={styles.domainWrap}>
          <span className={styles.domainCaption}>Detected domain</span>
          <span className={[styles.domain, styles["domain-" + domain]].join(" ")}>
            {QUESTION_DOMAINS[domain]}
          </span>
        </div>
      </header>

      <div className={[styles.notice, styles["notice-" + notice.kind]].join(" ")} role={notice.kind === "error" ? "alert" : "status"}>
        <span className={styles.noticeIcon} aria-hidden="true">
          {notice.kind === "error" ? "!" : notice.kind === "empty" ? "↳" : "✎"}
        </span>
        <span>{notice.message}</span>
      </div>

      {confidence !== null && (
        <div className={[styles.confidence, confidence < 70 ? styles.confidenceLow : ""].filter(Boolean).join(" ")}>
          <div className={styles.confidenceTopline}>
            <span>OCR confidence</span>
            <strong>{confidence}%</strong>
          </div>
          <div
            className={styles.confidenceTrack}
            role="meter"
            aria-label="OCR confidence"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={confidence}
          >
            <span style={{ width: confidence + "%" }} />
          </div>
          {confidence < 70 && (
            <p>Some text may be inaccurate. Review it carefully.</p>
          )}
        </div>
      )}

      {warnings.length > 0 && (
        <div className={styles.warnings}>
          <h3>OCR notes</h3>
          <ul>
            {warnings.map((warning, index) => (
              <li key={index}>{warning}</li>
            ))}
          </ul>
        </div>
      )}

      <div className={styles.editor}>
        <div className={styles.editorHeading}>
          <label htmlFor={textareaId}>Extracted question text</label>
          {extractedText && draftText !== extractedText ? (
            <button
              className={styles.restoreButton}
              type="button"
              onClick={() => setDraftText(extractedText)}
            >
              Restore detected text
            </button>
          ) : (
            <span>Edit freely</span>
          )}
        </div>
        <textarea
          id={textareaId}
          value={draftText}
          onChange={(event) => setDraftText(event.target.value)}
          placeholder="Type or paste the question here..."
          rows={7}
          spellCheck
        />
        <div className={styles.editorFooter}>
          <span>{draftText.trim().length} characters</span>
          <span>Your edits will be used for the next step.</span>
        </div>
      </div>

      <footer className={styles.footer}>
        <span className={styles.footerHint}>
          {draftText.trim()
            ? "You can still edit the question after reviewing it."
            : "Add the question text to enable continue."}
        </span>
        <button
          className={styles.continueButton}
          type="button"
          onClick={handleContinue}
          disabled={!canContinue}
        >
          {isContinuing ? "Continuing…" : "Confirm and continue"}
          <span aria-hidden="true">→</span>
        </button>
      </footer>
    </section>
  );
}
