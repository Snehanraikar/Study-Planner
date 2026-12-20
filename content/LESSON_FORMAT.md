# Lesson format

Every topic in the plan has a lesson in `content/lessons/<id>.md`. The id is the topic id the app uses: `c0`…`c1009` for the core plan (in plan order), `a0`…`a117` for the AI track. After adding or editing lessons, run:

```
node tools/build-lessons.js          # bundle lessons into js/lessons/*.js
node tools/build-lessons.js --check  # list topics without a lesson
```

Lessons are original writing. Do not copy text from other sites.

## Markdown that the app renders

- `# Title`: first line, the topic name exactly. The app shows the title itself, so the `#` line is hidden on the page.
- `## Section` and `### Subsection`. `##` headings become the "On this page" list.
- Paragraphs, `**bold**`, `*italic*`, `` `inline code` ``, `[text](https://link)`.
- Lists: `- item` and `1. item`; indent 2–3 spaces for one nested level.
- Tables: `| a | b |` with a `|---|---|` line under the header.
- `> text`: a highlighted callout box. Start with `> **In short:**` for a one-line summary.
- Fenced code with a language: `cpp`, `java`, `python`, `sql`, `pseudo`, `text`, `bash`, `js`, `json`.
  Code blocks that follow each other with only blank lines between them become **one tabbed block** (C++ / Java / Python). Always put them in the order cpp, java, python.
- `---`: a divider.

No HTML, no images, no headings deeper than `###`.

## Theory lessons

Reference: `content/lessons/c0.md`. About 500–1100 words.

1. `# <topic name>`
2. `> **In short:** …` one or two sentences.
3. 3–6 `##` sections that teach the concept: definitions, how it works, a worked example, a comparison table where useful. Include code (C++/Java/Python tabs, or `sql`) when the topic is about programming; diagrams as `text` blocks when useful (for networks, OS, system design).
4. `## Key takeaways` with 3–5 bullets.
5. `## Check yourself` or `## Interview questions`: 2–4 numbered questions, each with a short **bold** question and its answer.

## Practice lessons (DSA)

Reference: `content/lessons/c127.md`.

1. `# <problem name>`
2. `## Problem statement`, then examples in `text` blocks (Input / Output / Explanation), and **Constraints**.
3. One `##` per approach, from brute force to optimal (`## Approach 1: Brute force`, `## Approach 2: Better …`, `## Approach 3: Optimal …`; skip "Better" when there is no meaningful middle step). Each has `### Intuition`, `### Algorithm` (numbered steps), code in C++, Java and Python (in that order, one tabbed block), and `### Complexity` (time and space with a reason).
4. A `### Dry run` on a small example for the optimal approach.
5. `## Edge cases` and `## Key takeaways`.

Write function-style solutions (LeetCode style). Code must be correct and compile/run as written.

## Practice lessons (SQL)

1. `# <problem name>`
2. `## Problem statement`: the tables as `text` blocks (columns and types), what to return, an example input and output.
3. `## Approach`: the idea in a few sentences, then the query in a `sql` block (standard SQL that runs on MySQL 8 and PostgreSQL; note it when they differ).
4. `## How it works`, step by step through the clauses. Optionally `## Alternative solution`.
5. `## Common mistakes` and `## Key takeaways`.

## OOPS / LLD practice

Treat like a DSA practice lesson: a concrete exercise, a step-by-step solution, code in C++/Java/Python tabs, and takeaways.
