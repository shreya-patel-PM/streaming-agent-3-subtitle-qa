# Streaming Agent #3 — Subtitle QA Agent

**StreamMind 2026 Roadmap · Week 11 · Localization Ops**

An AI-powered subtitle quality assurance agent that monitors a Google Drive folder for new SRT subtitle files, parses them, runs structured quality checks via Claude, logs findings to Airtable, and routes Slack alerts for critical issues.

## What It Does

Drop an SRT file into a Google Drive folder. Within two minutes:

- **Airtable error log** — one row per issue found, with: line number, timestamp range, issue category, severity, suggested fix
- **Slack alert** — fires when critical or warning-level issues are detected
- **Notion QA summary** — overall file health (pass/conditional/fail), stats by category, CPS distribution

## Architecture

```
Google Drive (Search) → Download File → Make Code (SRT Parser) → Claude API (QA Analysis) → Router
                                                                                              ├→ Path 1: JSON Parse → Iterator → Airtable (one row per finding)
                                                                                              ├→ Path 2: Slack alert (if critical/warning findings)
                                                                                              └→ Path 3: Notion database item (QA summary)
```

**Module count:** 12 modules in Make.com

## Tech Stack

| Tool | Role |
|------|------|
| Make.com | Orchestration |
| Google Drive | SRT file ingestion |
| Claude API (Anthropic) | Subtitle quality analysis |
| Airtable | Error log / findings database |
| Slack | Critical issue alerts |
| Notion | QA summary reports |

## QA Rules Applied

### Timing
- Duration too short (< 1 second)
- Duration too long (> 7 seconds)
- Gap too short (< 200ms between subtitles)
- Timing overlap

### Readability
- CPS too high (> 25 characters/second — CRITICAL if sustained 3+ lines)
- CPS too low (< 5 characters/second)
- Line too long (> 42 characters)
- Too many lines (> 2 per subtitle block)

### Accessibility
- Missing sound descriptions (no [BRACKETS] notation)
- Missing speaker identification for off-screen dialogue

### Punctuation
- Inconsistent ellipsis use
- Missing closing punctuation on final subtitle

### Line Break
- Unnatural phrase splits

### Terminology
- Inconsistent proper noun spelling

## Severity Guide

| Severity | Criteria |
|----------|----------|
| **CRITICAL** | Accessibility violations, CPS > 25 sustained, timing drift > 500ms |
| **WARNING** | Style/readability issues affecting viewer experience |
| **NOTE** | Nice-to-have improvements |

## Overall Health

| Status | Criteria |
|--------|----------|
| **PASS** | 0 critical, 0–2 warnings |
| **CONDITIONAL** | 0 critical + 3 warnings, OR 1 critical |
| **FAIL** | 2+ critical issues |

## Key Technical Decisions

### Google Drive Trigger
Used "Search for Files/Folders" with a scheduled trigger instead of "Watch Files in a Folder" — the watch trigger's filename filter is unreliable for `.srt` detection.

### Buffer Decoding
Google Drive's Download module returns a Buffer object, not plain text. The SRT parser decodes byte-by-byte:
```javascript
const bytes = data.data;
let raw = '';
for (let i = 0; i < bytes.length; i++) {
  raw += String.fromCharCode(bytes[i]);
}
```

### Claude API Integration
Used Make's native Anthropic module instead of the HTTP module to avoid JSON body construction and escaping errors when mapping dynamic variables.

### Router Placement
Router placed **before** the Iterator (not after) to ensure Slack alerts and Notion summaries fire once per file, not once per finding.

## Airtable Schema — "Subtitle QA Findings"

| Field | Type | Notes |
|-------|------|-------|
| File Name | Single line text | Auto-populated from trigger |
| Line Number | Number | Which line in the SRT |
| Timestamp Range | Single line text | Format: `00:00:15,000 --> 00:00:20,000` |
| Issue Category | Single select | timing, readability, accessibility, punctuation, line_break, terminology |
| Severity | Single select | critical, warning, note |
| Description | Long text | Plain description of the issue |
| Suggested Fix | Long text | Specific actionable fix |
| File Status | Single select | pass, conditional, fail |
| Date Analyzed | Date | Auto-timestamp |
| Processed | Checkbox | Flag to prevent re-processing |

## Notion Database — "Subtitle QA Reports"

Properties: File Name, Overall Health, Total Lines Reviewed, Total Issues Found, category counts (6), severity counts (3), CPS stats (avg/max/min), Analysis Date.

## Sample Test Files

- `test_clean.srt` — Well-formed file, minimal issues expected
- `test_errors.srt` — Intentional errors across all categories
- `test_production.srt` — Realistic production-quality file

## Lessons Learned

1. **Buffer handling is non-obvious** — Google Drive returns binary, not text. Byte-by-byte decoding is required.
2. **Router placement matters** — Placing the router after an Iterator causes downstream modules to fire per iteration, not per file.
3. **Native modules > HTTP modules** — Make's Anthropic module handles JSON escaping automatically, avoiding the painful manual body construction.
4. **Pre-parse before Claude** — Sending structured data to Claude (with pre-calculated CPS) produces better analysis than sending raw SRT.

## Part of StreamMind

This is agent #3 of 24 in the StreamMind 2026 roadmap — a portfolio of AI-powered automation agents for streaming/media workflows.

---

*Built by Shreya Patel · StreamMind 2026*
