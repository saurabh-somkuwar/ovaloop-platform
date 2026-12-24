export type ImportSourceApp =
  | 'flo'
  | 'clue'
  | 'maya'
  | 'csv'
  | 'json'
  | 'chat'
  | 'lab_pdf'
  | 'screenshot';

export interface ParsedLogCandidate {
  log_date: string;
  flow_intensity: 'none' | 'spotting' | 'light' | 'medium' | 'heavy';
  bbt_celsius?: number | null;
  energy_level?: number;
  mood_score?: number;
  symptoms: string[];
  confidence: number;
  source_note: string;
}

export interface ImportDiffItem {
  log_date: string;
  action: 'insert' | 'update_conflict' | 'skip_duplicate';
  confidence: number;
  summary: string;
  candidate: ParsedLogCandidate;
}

export interface ThirtyMinOpdBrief {
  targetMinutes: 30;
  cycleStats: {
    loggedDays: number;
    periodStartCount: number;
    medianCycleDays: number | null;
    rangeDays: string;
    irregularityFlag: 'insufficient_data' | 'within_typical_range' | 'variable_or_extended';
    latestBbt: number | null;
  };
  sensitiveFlags: string[];
  followUpQuestions: string[];
  suggestedTests: string[];
  agendaBlocks: {
    minutes: string;
    focus: string;
  }[];
}

const DATE_RE = /\b(\d{4}-\d{2}-\d{2})\b/;

export function parseCsvOrChatLogs(
  input: string,
  sourceApp: ImportSourceApp
): ParsedLogCandidate[] {
  const lines = input
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const candidates: ParsedLogCandidate[] = [];

  for (const line of lines) {
    if (/^date\s*,/i.test(line)) continue;

    const csvParts = line.split(',').map((p) => p.trim());
    if (csvParts.length >= 2 && DATE_RE.test(csvParts[0])) {
      const flowRaw = csvParts[1].toLowerCase();
      const flow = (['none', 'spotting', 'light', 'medium', 'heavy'] as const).includes(
        flowRaw as any
      )
        ? (flowRaw as ParsedLogCandidate['flow_intensity'])
        : 'none';
      const bbtNum = csvParts[2] ? Number(csvParts[2]) : null;
      const symptoms = csvParts[3]
        ? csvParts[3].split('|').map((s) => s.trim()).filter(Boolean)
        : [];

      candidates.push({
        log_date: csvParts[0],
        flow_intensity: flow,
        bbt_celsius: bbtNum && Number.isFinite(bbtNum) ? bbtNum : null,
        symptoms,
        confidence: 0.95,
        source_note: `CSV (${sourceApp})`,
      });
      continue;
    }

    const dateMatch = line.match(DATE_RE);
    if (dateMatch) {
      const lower = line.toLowerCase();
      const symptoms: string[] = [];
      if (lower.includes('cramp')) symptoms.push('Cramps');
      if (lower.includes('bloat')) symptoms.push('Bloating');
      if (lower.includes('acne')) symptoms.push('Acne Flare');
      if (lower.includes('fatigue') || lower.includes('tired')) symptoms.push('Fatigue');
      if (lower.includes('spotting')) symptoms.push('Spotting');

      const flow: ParsedLogCandidate['flow_intensity'] = lower.includes('heavy')
        ? 'heavy'
        : lower.includes('medium')
          ? 'medium'
          : lower.includes('light') || lower.includes('period')
            ? 'light'
            : lower.includes('spotting')
              ? 'spotting'
              : 'none';

      candidates.push({
        log_date: dateMatch[1],
        flow_intensity: flow,
        symptoms,
        confidence: 0.72,
        source_note: `Chat/Text (${sourceApp})`,
      });
    }
  }

  return candidates;
}

export function buildImportDiffPreview(
  candidates: ParsedLogCandidate[],
  existingDates: Set<string>
): ImportDiffItem[] {
  return candidates.map((candidate) => {
    const exists = existingDates.has(candidate.log_date);
    return {
      log_date: candidate.log_date,
      action: exists ? 'update_conflict' : 'insert',
      confidence: candidate.confidence,
      summary: exists
        ? `Overlaps existing log on ${candidate.log_date} (review before overwrite)`
        : `New log: ${candidate.flow_intensity} flow, ${candidate.symptoms.length} signals`,
      candidate,
    };
  });
}

export function buildThirtyMinOpdBrief(params: {
  logs: {
    log_date: string;
    flow_intensity: string;
    bbt_celsius?: number | null;
    symptoms?: string[];
  }[];
  sensitiveFlags: string[];
  hasImportedHistory: boolean;
}): ThirtyMinOpdBrief {
  const sorted = [...params.logs].sort((a, b) => a.log_date.localeCompare(b.log_date));
  const periodStarts = sorted
    .filter((l) => l.flow_intensity === 'medium' || l.flow_intensity === 'heavy' || l.flow_intensity === 'light')
    .map((l) => l.log_date)
    .filter((date, idx, arr) => {
      if (idx === 0) return true;
      const prevMs = Date.parse(arr[idx - 1]);
      const currMs = Date.parse(date);
      return (currMs - prevMs) / (1000 * 60 * 60 * 24) > 10;
    });

  const intervals: number[] = [];
  for (let i = 1; i < periodStarts.length; i++) {
    const days = Math.round(
      (Date.parse(periodStarts[i]) - Date.parse(periodStarts[i - 1])) / (1000 * 60 * 60 * 24)
    );
    if (days >= 14 && days <= 120) intervals.push(days);
  }

  intervals.sort((a, b) => a - b);
  const medianCycleDays =
    intervals.length === 0 ? null : intervals[Math.floor(intervals.length / 2)];

  const minCycle = intervals[0];
  const maxCycle = intervals[intervals.length - 1];
  const rangeDays = intervals.length > 0 ? `${minCycle}-${maxCycle}d` : 'Need >=2 cycles';

  const irregularityFlag: ThirtyMinOpdBrief['cycleStats']['irregularityFlag'] =
    intervals.length === 0
      ? 'insufficient_data'
      : minCycle < 21 || maxCycle > 38 || maxCycle - minCycle > 9
        ? 'variable_or_extended'
        : 'within_typical_range';

  const bbtEntries = sorted.filter((l) => typeof l.bbt_celsius === 'number');
  const latestBbt =
    bbtEntries.length > 0 ? (bbtEntries[bbtEntries.length - 1].bbt_celsius ?? null) : null;

  const allSymptoms = new Set<string>([
    ...params.sensitiveFlags,
    ...sorted.flatMap((l) => l.symptoms ?? []),
  ]);

  const followUpQuestions: string[] = [];
  const suggestedTests: string[] = [];

  if (irregularityFlag === 'variable_or_extended' || allSymptoms.has('Skipped Period (>45d)')) {
    followUpQuestions.push('Confirm pregnancy exclusion and any recent weight, travel, or medication shifts.');
    suggestedTests.push('TSH, Prolactin, Fasting Glucose/Insulin (or OGTT), LH/FSH (cycle-day context)');
  }
  if (allSymptoms.has('Heavy Bleeding') || allSymptoms.has('Severe Cramps')) {
    followUpQuestions.push('Clarify clot size, pad/tampon changes per hour, and pain response to NSAIDs.');
    suggestedTests.push('CBC, Serum Ferritin, Pelvic Ultrasound (if clinically indicated)');
  }
  if (allSymptoms.has('Acne Flare') || allSymptoms.has('Hair Shedding')) {
    followUpQuestions.push('Check onset timeline and whether family members have androgenic traits.');
    suggestedTests.push('Total/Free Testosterone (as advised by clinician)');
  }
  if (followUpQuestions.length === 0) {
    followUpQuestions.push('Verify whether current baseline energy and sleep support your 12-month goal.');
    suggestedTests.push('Baseline Vitamin D3 / B12 if symptomatic');
  }

  return {
    targetMinutes: 30,
    cycleStats: {
      loggedDays: sorted.length,
      periodStartCount: periodStarts.length,
      medianCycleDays,
      rangeDays,
      irregularityFlag,
      latestBbt,
    },
    sensitiveFlags: params.sensitiveFlags,
    followUpQuestions,
    suggestedTests,
    agendaBlocks: [
      { minutes: '0-5m', focus: 'Review 1-Page OPD Brief & confirm shy/sensitive flags (no re-telling)' },
      { minutes: '5-15m', focus: 'Targeted clinical follow-ups, differential check & red-flag screening' },
      { minutes: '15-23m', focus: 'Approve diagnostic tests / lab panel & explain expected timelines' },
      { minutes: '23-30m', focus: 'Care plan, next check-in window & push routine tags to app' },
    ],
  };
}