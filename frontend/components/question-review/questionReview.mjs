export const QUESTION_DOMAINS = Object.freeze({
  physics: "Physics",
  mathematics: "Mathematics",
  coding: "Coding",
  unknown: "Unknown",
});

export function normalizeDomain(engineHint) {
  const hint = typeof engineHint === "string" ? engineHint.trim().toLowerCase() : "";
  if (hint === "physics" || hint.startsWith("physics/")) return "physics";
  if (["math", "mathematics", "mathematical"].includes(hint)) return "mathematics";
  if (["code", "coding", "programming", "computer science"].includes(hint)) return "coding";
  return "unknown";
}

export function normalizeWarnings(warnings) {
  if (!Array.isArray(warnings)) return [];
  return warnings
    .map((warning) => {
      if (typeof warning === "string") return warning.trim();
      if (warning && typeof warning.message === "string") return warning.message.trim();
      return "";
    })
    .filter(Boolean);
}

export function getConfidencePercent(confidence) {
  if (typeof confidence !== "number" || !Number.isFinite(confidence) || confidence < 0) {
    return null;
  }
  const percent = confidence <= 1 ? confidence * 100 : confidence;
  return percent <= 100 ? Math.round(percent) : null;
}

export function getExtractionNotice(response, draftText) {
  const status = typeof response?.status === "string" ? response.status.toLowerCase() : "";
  if (["failed", "error", "unavailable"].includes(status)) {
    return {
      kind: "error",
      message: "We couldn't read a question from this image. Type or paste the question below to continue.",
    };
  }
  if (typeof draftText !== "string" || !draftText.trim()) {
    return {
      kind: "empty",
      message: "No question text was detected. Type or paste it below to continue.",
    };
  }
  return {
    kind: "review",
    message: "Check the extracted text and correct any OCR mistakes before continuing.",
  };
}
