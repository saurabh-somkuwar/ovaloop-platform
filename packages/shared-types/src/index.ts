export type UserRole = 'patient' | 'doctor' | 'influencer' | 'advisor';

export type ReproductiveTrack =
  | 'general_wellness'
  | 'irregular_pcos'
  | 'fertility_ovulation'
  | 'pain_pms';

export type PcosPhenotype =
  | 'insulin_resistant'
  | 'inflammatory_androgenic'
  | 'adrenal_stress'
  | 'fertility_ovulatory';

export type VideoCategory =
  | 'cycle_basics'
  | 'nutrition'
  | 'movement'
  | 'fertility'
  | 'mental_health'
  | 'myths';

export type EvidenceType = 'clinical_guidance' | 'personal_experience';

export interface UserProfile {
  id: string;
  role: UserRole;
  display_name: string;
  reproductive_track: ReproductiveTrack;
  pcos_phenotypes: PcosPhenotype[];
  verification_badge?: string | null;
  medical_reg_number?: string | null;
  is_verified: boolean;
  created_at: string;
}

export interface ShortVideo {
  id: string;
  creator_id: string;
  stream_playback_id: string;
  video_url?: string | null;
  title: string;
  caption?: string | null;
  category: VideoCategory;
  evidence_type: EvidenceType;
  target_tracks?: ReproductiveTrack[];
  target_phenotypes: PcosPhenotype[];
  fact_checked_by?: string | null;
  fact_check_note?: string | null;
  routine_habit_tag?: string | null;
  views_count: number;
  saves_count: number;
  created_at: string;
  creator?: Pick<UserProfile, 'display_name' | 'verification_badge' | 'is_verified'>;
}

export interface HealthSnapshot {
  statusLabel: 'Steady Rhythm' | 'Watch & Track' | 'Worth an OB/GYN Check';
  tone: 'emerald' | 'amber' | 'rose';
  headline: string;
  guidance: string;
}

export function assessReproductiveHealth(params: {
  track: ReproductiveTrack;
  symptoms: string[];
  energyLevel: number;
}): HealthSnapshot {
  const { track, symptoms, energyLevel } = params;
  const highAlertSymptoms = ['Severe Cramps', 'Heavy Bleeding', 'Skipped Period (>45d)'];
  const hasAlert = symptoms.some((s) => highAlertSymptoms.includes(s));

  if (hasAlert || symptoms.length >= 4) {
    return {
      statusLabel: 'Worth an OB/GYN Check',
      tone: 'rose',
      headline: 'Notable cycle or symptom load detected',
      guidance:
        'Logging 2-3 weeks of symptoms and generating your 1-Page OPD Summary will help an OB/GYN evaluate hormones, thyroid, or iron levels.',
    };
  }

  if (track === 'irregular_pcos' || symptoms.length >= 2 || energyLevel <= 2) {
    return {
      statusLabel: 'Watch & Track',
      tone: 'amber',
      headline: 'Mild hormonal or metabolic fluctuations',
      guidance:
        'Keep tracking daily energy, post-meal walks, and cycle shifts to spot patterns across your follicular and luteal phases.',
    };
  }

  return {
    statusLabel: 'Steady Rhythm',
    tone: 'emerald',
    headline: 'Your reproductive wellness markers look balanced',
    guidance:
      'Consistent daily check-ins build your personal baseline so you notice subtle cycle shifts early.',
  };
}

export function classifyPhenotype(
  symptoms: string[],
  primaryGoal: string
): PcosPhenotype {
  if (primaryGoal === 'fertility') return 'fertility_ovulatory';
  if (symptoms.includes('sugar_cravings') || symptoms.includes('fatigue')) {
    return 'insulin_resistant';
  }
  if (symptoms.includes('acne_flare') || symptoms.includes('hirsutism')) {
    return 'inflammatory_androgenic';
  }
  return 'adrenal_stress';
}

export * from './importBridge';