export type ThemeKey = 'berry' | 'sky' | 'matcha' | 'lavender' | 'crimson' | 'burgundy' | 'obsidian';;

export type Weekday = 'Sun' | 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';

export interface HabitColumn {
  id: string;
  label: string;
  emoji: string;
  activeDays: Weekday[];
  offLabel: string;
  cutoffTime?: string; // Optional "HH:MM" 24h format (e.g., "10:00" = Before 10:00 AM)
  ownerId?: string;    // Used in Buddy Collab mode to lock editing to the habit's owner
  ownerColor?: string; // Custom pastel color chosen by that buddy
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
  user_id: string;
  title: string;
  subtitle: string;
  emoji: string;
  theme_preset: ThemeKey;
  start_date: string;
  strict_lock: boolean;
  is_collab: boolean;
  is_finished?: boolean;
  invite_code?: string | null;
  owner_name?: string;
  owner_color?: string;
  buddy_id?: string | null;
  buddy_name?: string;
  buddy_color?: string;
  habits: HabitColumn[];
  guide: TrackerGuide;
  defaultNotes?: Record<number, string>;
}

export interface DailyLogEntry {
  user_id?: string;
  day_number: number;
  completed_habits: string[];
  daily_note: string;
}