/**
 * Claude Response Parser for Make.com Code Module
 * 
 * Streaming Agent #3 — Subtitle QA Agent
 * StreamMind 2026 Roadmap
 * 
 * Strips markdown fences from Claude's JSON response and extracts
 * all fields as named outputs for downstream Make modules.
 * 
 * Input: input.claudeText (raw text from Claude API response)
 * Output: Named fields for Airtable, Slack, and Notion mapping
 */

const raw = String(input.claudeText);

// Strip markdown fences (Claude sometimes wraps JSON in ```json ... ```)
const cleaned = raw.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
const parsed = JSON.parse(cleaned);

return {
  // Findings array (stringified for JSON Parse module)
  findings: JSON.stringify(parsed.findings),
  findingsCount: parsed.findings.length,
  
  // Overall health status
  overallHealth: parsed.overall_health,
  
  // Statistics
  totalLinesReviewed: parsed.stats.total_lines_reviewed,
  totalIssuesFound: parsed.stats.total_issues_found,
  
  // Issues by category
  timingCount: parsed.stats.issues_by_category.timing,
  readabilityCount: parsed.stats.issues_by_category.readability,
  accessibilityCount: parsed.stats.issues_by_category.accessibility,
  punctuationCount: parsed.stats.issues_by_category.punctuation,
  lineBreakCount: parsed.stats.issues_by_category.line_break,
  terminologyCount: parsed.stats.issues_by_category.terminology,
  
  // Severity breakdown
  criticalCount: parsed.stats.severity_breakdown.critical,
  warningCount: parsed.stats.severity_breakdown.warning,
  noteCount: parsed.stats.severity_breakdown.note,
  
  // CPS statistics
  avgCps: parsed.stats.avg_cps,
  maxCps: parsed.stats.max_cps,
  minCps: parsed.stats.min_cps,
  
  // Alert flag
  hasCritical: parsed.stats.severity_breakdown.critical > 0
};
