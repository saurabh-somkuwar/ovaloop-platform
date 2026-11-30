export type UserRole = 'patient' | 'doctor' | 'influencer' | 'advisor';

export type PcosPhenotype =
  | 'insulin_resistant'
  | 'inflammatory_androgenic'
  | 'adrenal_stress'
  | 'fertility_ovulatory';

export type VideoCategory =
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
  pcos_phenotypes: PcosPhenotype[];
  verification_badge?: string | null;
  is_verified: boolean;
  created_at: string;
}

export interface ShortVideo {
  id: string;
  creator_id: string;
  stream_playback_id: string;
  title: string;
  caption?: string | null;
  category: VideoCategory;
  evidence_type: EvidenceType;
  target_phenotypes: PcosPhenotype[];
  fact_checked_by?: string | null;
  fact_check_note?: string | null;
  routine_habit_tag?: string | null;
  views_count: number;
  saves_count: number;
  created_at: string;
  creator?: Pick<UserProfile, 'display_name' | 'verification_badge' | 'is_verified'>;
}

export interface DailyHealthLog {
  id?: string;
  user_id: string;
  log_date: string;
  flow_intensity: 'none' | 'spotting' | 'light' | 'medium' | 'heavy';
  bbt_celsius?: number | null;
  symptoms: string[];
  habits_completed: string[];
  mood_score: number;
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
