/**
 * SRT Parser for Make.com Code Module
 * 
 * Streaming Agent #3 — Subtitle QA Agent
 * StreamMind 2026 Roadmap
 * 
 * Parses raw SRT subtitle files into structured JSON for Claude QA analysis.
 * Handles Buffer objects from Google Drive's Download module.
 * 
 * Input: input.srtContent (Buffer object from Google Drive Download)
 * Output: { parsedData: JSON string of parsed subtitle blocks }
 */

// Google Drive Download returns a Buffer object, not text
// Decode byte-by-byte to get raw text
const data = input.srtContent;
const bytes = data.data;
let raw = '';
for (let i = 0; i < bytes.length; i++) {
  raw += String.fromCharCode(bytes[i]);
}

// Split into subtitle blocks (separated by blank lines)
const blocks = raw.trim().split(/\r?\n\r?\n+/);
const parsed = [];

for (let i = 0; i < blocks.length; i++) {
  const lines = blocks[i].trim().split(/\r?\n/);
  if (lines.length < 3) continue;
  
  // Line 1: subtitle number
  const lineNumber = parseInt(lines[0].trim());
  if (isNaN(lineNumber)) continue;
  
  // Line 2: timestamp range (00:00:01,000 --> 00:00:04,000)
  const timeParts = lines[1].trim().split('-->');
  if (timeParts.length < 2) continue;
  
  const startTime = timeParts[0].trim();
  const endTime = timeParts[1].trim();
  
  // Lines 3+: subtitle text (may span multiple lines)
  const text = lines.slice(2).join(' ').trim();
  
  // Parse timestamp to seconds for CPS calculation
  const parseTime = function(t) {
    const parts = t.split(':');
    const h = parseInt(parts[0]);
    const m = parseInt(parts[1]);
    const secParts = parts[2].split(',');
    const s = parseInt(secParts[0]);
    const ms = parseInt(secParts[1] || 0);
    return (h * 3600) + (m * 60) + s + (ms / 1000);
  };
  
  const startSec = parseTime(startTime);
  const endSec = parseTime(endTime);
  const duration = endSec - startSec;
  
  // Characters per second (key readability metric)
  const cps = duration > 0 ? Math.round(text.length / duration * 10) / 10 : 0;
  
  parsed.push({
    line: lineNumber,
    start: startTime,
    end: endTime,
    duration_sec: Math.round(duration * 100) / 100,
    text: text,
    char_count: text.length,
    cps: cps,
    has_line_break: lines.length > 3
  });
}

return { parsedData: JSON.stringify(parsed) };
