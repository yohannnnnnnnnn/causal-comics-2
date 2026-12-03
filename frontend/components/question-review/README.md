# Extracted question review

Import ExtractedQuestionReview from ExtractedQuestionReview.jsx. The component receives the image-processing response and lets the student correct its text before continuing.

    <ExtractedQuestionReview
      extraction={{
        status: "needs_review",
        extracted_text: "A ball is launched at 20 m/s...",
        confidence: null,
        engine_hint: "physics",
        warnings: [],
      }}
      onContinue={(correctedText, domain) => {
        continueToLearning({ question: correctedText, domain });
      }}
    />

Props:
- extraction: the OCR response object, or null while unavailable.
- onContinue(correctedText, domain): receives trimmed student-approved text and the normalized domain key (physics, mathematics, coding, or unknown).
- isContinuing: optionally disables the action and shows a busy label.

The component does not upload images or call the API. The upload owner passes the response here. Unknown engine hints are displayed as Unknown. A failed or empty response leaves an editable text box so the student can enter the question manually; continuing stays disabled until there is non-empty text.

Run the domain and extraction-state tests from the repository root:

    node --test frontend/components/question-review/questionReview.test.mjs
