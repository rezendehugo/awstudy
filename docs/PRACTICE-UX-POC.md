# Practice session UX concept

Open [`/practice-ux-poc.html`](../public/practice-ux-poc.html) from the app's static root to view the standalone prototype. It is intentionally isolated from the live session so the concept can be reviewed without changing existing answer flows or saved data.

## What the current screen already does well

- Keeps direct access to every question in a session.
- Distinguishes the active question, answered questions, and review flags.
- Supports a long-form prompt and multiple question formats.
- Includes answer saving, practice feedback, confidence, language choice, and keyboard navigation.

The supplied screenshot shows the main weakness clearly: the question heading is oversized for an exam prompt, the answer rows are tall, and a vertical 50-question navigator takes space beside the reading area. At the shown zoom, the last answer choices fall below the fold. Source confirms the current session uses a large heading (`clamp(26px, 4vw, 39px)`), generous vertical panel padding, and a 5-column number grid in [`SessionView.tsx`](../src/components/SessionView.tsx) and [`styles.css`](../src/styles.css).

## Benchmark notes

| Product | Useful pattern | Trade-off for this product |
| --- | --- | --- |
| AWS Skill Builder exam prep | Exam-oriented question sets, detailed feedback, resource links, and a choice between reviewing answers and receiving a score. | Strong learning follow-through, but review content belongs after the answer or session, so it should not crowd the active question. [AWS Certification Prep](https://aws.amazon.com/certification/certification-prep/) |
| Quizlet Test Mode | Familiar test framing, configurable question formats, and timer practice. [Quizlet Test Mode](https://quizlet.com/features/test) | Lightweight setup is useful; it does not solve dense long-stem certification questions by itself. |
| Moodle Quiz | Free navigation and a question navigator that exposes quiz progress and question state. [Moodle Quiz documentation](https://docs.moodle.org/401/en/Quiz) | Its compact utility layout is information-dense and can feel more administrative than focused. |

This POC combines AWS-style exam context and feedback readiness, a visible timer/progress line, and Moodle-like free navigation. It retains the app's fast question jumps and flagging while giving the stem and all four options the dominant visual area.

## POC decisions

- **Fit before flourish:** use a restrained heading scale, short metadata line, compact answer rows, and reduced top/bottom padding so a typical long stem and four options fit together.
- **Keep orientation visible:** show question position, session progress, answered count, and elapsed time in a compact header.
- **Preserve the navigator without letting it dominate:** use a fixed-width desktop rail with independently scrollable question controls; switch it to a horizontal strip on small screens.
- **Make the next step predictable:** keep previous/next at the bottom of the content area, with keyboard hints on desktop.
- **Support deliberate review:** expose flagging and confidence at the end of the question, visually separate from answer selection.
- **Respect assistive input:** provide button/radio semantics, visible keyboard focus, labeled progress, reduced-motion handling, and touch-sized navigation targets.

The example is interactive but uses local in-memory state and sample content only. Answer selection, flags, question jumps, progress, timer, previous/next, and keyboard shortcuts are illustrative; nothing is sent to the app server or persisted.

## Review checks for the next iteration

1. At 1440×900 and 1280×720, the example question and all four options should fit without scrolling the page.
2. At 390×844, the prompt and options should remain readable, with question navigation available as a horizontal strip.
3. Verify long option wrapping, keyboard-only navigation, focus visibility, and zoom at 200% before adapting this concept into the production session.

