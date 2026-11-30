/**
 * Safety policy checker for puzzle topics and hints.
 * Rejects tragedies, politics, elections, violence, adult content, hate, and conspiracies.
 */

const BLOCKED_KEYWORDS = [
  'kill',
  'murder',
  'death',
  'die',
  'suicide',
  'terrorist',
  'terrorism',
  'bomb',
  'war',
  'tragedy',
  'disaster',
  'election',
  'politician',
  'president',
  'senator',
  'democrat',
  'republican',
  'campaign',
  'protest',
  'riot',
  'religion',
  'church',
  'mosque',
  'temple',
  'god',
  'porn',
  'sex',
  'nude',
  'drugs',
  'cocaine',
  'heroin',
  'overdose',
  'conspiracy',
  'covid',
  'vaccine',
  'scam',
  'fraud',
];

export type SafetyResult = {
  isSafe: boolean;
  reasons: string[];
};

export const checkSafetyPolicy = (text: string): SafetyResult => {
  const lower = text.toLowerCase();
  const reasons: string[] = [];

  for (const word of BLOCKED_KEYWORDS) {
    const regex = new RegExp(`\\b${word}\\b`, 'i');
    if (regex.test(lower)) {
      reasons.push(`Contains prohibited keyword: "${word}"`);
    }
  }

  return {
    isSafe: reasons.length === 0,
    reasons,
  };
};
