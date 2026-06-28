# Streaming Agent #3 — Subtitle QA Agent

## Case Study · StreamMind 2026

---

### The Problem

Localization QA teams manually review subtitle files in text editors — scrolling through hundreds of lines checking for timing issues, accessibility violations, and readability problems. A single file review takes 30–45 minutes. Errors slip through because human attention drops after the first 50 lines. There's no structured error log, no severity triage, and no way to track quality trends across the catalog.

---

### The Solution

An AI-powered QA agent that processes SRT subtitle files automatically. Drop a file into a Google Drive folder; within two minutes, every issue is logged, categorized, and severity-rated — with specific suggested fixes. Critical issues trigger immediate Slack alerts. A Notion summary gives the QA lead a pass/conditional/fail verdict at a glance.

---

### Architecture

**Trigger:** Google Drive — Search for new .srt files (scheduled)

**Pre-processing:** Make Code module parses raw SRT into structured JSON with pre-calculated characters-per-second (CPS) metrics. Google Drive returns binary Buffer data, not text — required byte-by-byte decoding.

**Analysis:** Claude API analyzes structured data against a defined rule set:
- 6 QA categories: timing, readability, accessibility, punctuation, line breaks, terminology
- 3 severity levels: critical, warning, note
- Explicit calibration: most files should produce fewer than 10 findings

**Output routing (Router with 3 paths):**
- Path 1: Iterator → Airtable (one row per finding)
- Path 2: Slack alert (conditional — only on critical/warning findings)
- Path 3: Notion database item (QA summary with full stats)

**Total modules:** 12 in Make.com

---

### Key Technical Decisions

**1. Pre-parse before Claude**
The spec warned against sending raw SRT to Claude. Pre-calculating CPS, duration, and character counts in the Make Code module means Claude focuses on analysis, not parsing. This produced more accurate and consistent findings.

**2. Buffer decoding**
Google Drive's Download module returns a Buffer object, not plain text. Required a byte-by-byte conversion loop — a non-obvious gotcha that cost 45 minutes to debug.

**3. Native Anthropic module over HTTP**
Early attempts to use Make's HTTP module for the Claude API call failed repeatedly due to JSON escaping issues when mapping dynamic variables into the request body. Switching to Make's native Anthropic module solved this instantly.

**4. Router before Iterator**
Initial design placed the Router after the Iterator loop, causing Slack alerts to fire once per finding (3 findings = 3 Slack messages). Moving the Router before the Iterator and splitting into 3 parallel paths ensured alerts and Notion summaries fire exactly once per file.

**5. Controlled rule set**
Instead of letting Claude invent QA rules, the prompt specifies exactly which rules to apply — with explicit severity thresholds (e.g., CPS > 25 = CRITICAL). This prevents hallucinated violations and keeps findings actionable.

---

### Results

**Test file: test_clean.srt (5 subtitle blocks)**
- Overall health: PASS
- Findings: 2 warnings (timing), 1 warning (punctuation)
- CPS stats: avg 17.5, max 22.8, min 12.8

**Test file: test_errors.srt (11 subtitle blocks with intentional errors)**
- Overall health: FAIL
- Findings: Multiple critical (timing overlap, CPS violation, accessibility) + warnings
- Correctly identified all seeded errors

**Processing time:** Under 30 seconds per file (trigger to Slack alert)

---

### What I'd Do Differently

- **Start with the Buffer decoding.** The spec warned about SRT parsing edge cases but the real blocker was the Google Drive output format. Testing the data pipeline first would have saved debugging time.
- **Test the Router position early.** The per-finding Slack alert issue was a structural problem, not a config problem. Sketching the data flow on paper before building would have caught this.

---

### Lessons Learned

1. **Buffer objects are the real parsing challenge** — not the SRT format itself
2. **Router placement determines per-file vs. per-finding behavior** — architecture, not config
3. **Native API modules beat HTTP modules** — especially when mapping dynamic content
4. **Pre-processing improves Claude's output quality** — structured input produces structured output
5. **Explicit rule sets prevent hallucinated violations** — Claude should analyze, not invent rules

---

### Stack

| Tool | Role |
|------|------|
| Make.com | Orchestration (12 modules) |
| Google Drive | SRT file ingestion |
| Claude API | Subtitle quality analysis |
| Airtable | Error log (findings database) |
| Slack | Critical issue alerts |
| Notion | QA summary reports |

---

### What's Next

- Test with 2 additional SRT files (production-quality + multi-error)
- Record Loom walkthrough showing the drop → analysis → fix → re-run loop
- Explore stretch goal: subtitle quality score (0–100) per file for catalog-wide tracking

---

*Streaming Agent #3 of 24 · StreamMind 2026 Roadmap*
*Built by Shreya Patel*
