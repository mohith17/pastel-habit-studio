export type ThemeKey = 'berry' | 'sky' | 'matcha' | 'lavender';

export type Weekday = 'Sun' | 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';

export interface HabitColumn {
  id: string;
  label: string;
  emoji: string;
  activeDays: Weekday[];
  offLabel: string;
}

export interface KitItem {
  name: string;
  actives: string;
  dosage: string;
  warning: string;
  synergy: string;
}

export interface CadenceRow {
  day: Weekday;
  morning: string;
  daytime: string;
  evening: string;
}

export interface TimelinePhase {
  phase: string;
  milestone: string;
  focus: string;
}

export interface TrackerGuide {
  kit: KitItem[];
  cadence: CadenceRow[];
  deepResetTitle: string;
  deepResetSteps: string[];
  timeline: TimelinePhase[];
  goldenRules: string[];
}

export interface TrackerRecord {
  id: string;
  user_id?: string;
  title: string;
  subtitle: string;
  emoji: string;
  theme_preset: ThemeKey;
  start_date: string;
  habits: HabitColumn[];
  guide: TrackerGuide;
  defaultNotes?: Record<number, string>;
}

export interface DailyLogEntry {
  day_number: number;
  completed_habits: string[];
  daily_note: string;
}