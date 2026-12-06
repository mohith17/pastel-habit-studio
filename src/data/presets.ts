import type { TrackerRecord, Weekday } from '../types/tracker';

const ALL_DAYS: Weekday[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const BUDDY_COLORS = [
  { name: 'Royal Crimson', hex: '#9B111E', soft: '#FCE3E6' },
  { name: 'Imperial Burgundy', hex: '#5E0B22', soft: '#F3DCE3' },
  { name: 'Velvet Obsidian', hex: '#1C1B22', soft: '#E5E4EA' },
  { name: 'Berry Plum', hex: '#8B4A63', soft: '#FFE4EC' },
  { name: 'Ocean Sky', hex: '#4A7BB7', soft: '#E0F0FF' },
  { name: 'Matcha Mint', hex: '#3E7B56', soft: '#DFF5E7' },
  { name: 'Lavender', hex: '#6D599A', soft: '#EDE7FF' },
];

export const LIMITS = {
  MAX_UNFINISHED_TRACKERS: 10,
  MAX_HABITS_PER_TRACKER: 25,
  MAX_BUDDIES_PER_COLLAB: 2,
  MAX_COLLABS_PER_USER: 2,
} as const;

export const STARTER_PRESETS: Omit<TrackerRecord, 'id' | 'user_id'>[] = [
  {
    title: 'Hair & Scalp Restoration',
    subtitle: 'Follicle stimulation, barrier reset & tapered-fade prep',
    emoji: '🧴',
    theme_preset: 'berry',
    start_date: new Date().toISOString().split('T')[0],
    strict_lock: false,
    is_collab: false,
    habits: [
      { id: 'rosemary', label: 'Rosemary Scalp Serum', emoji: '🌿', activeDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], offLabel: 'SKIP (24h Reset)' },
      { id: 'massage', label: '5-Min Inversion Massage', emoji: '💆', activeDays: ALL_DAYS, offLabel: 'Rest' },
      { id: 'wash', label: 'Ketoconazole / Bond Wash', emoji: '🫧', activeDays: ['Mon', 'Wed', 'Sat'], offLabel: 'Rest / NA' },
      { id: 'derma', label: '0.5mm Derma Roller', emoji: '🪡', activeDays: ['Sun'], offLabel: 'Rest / Weekly' },
      { id: 'protein', label: '120g+ Protein + Biotin', emoji: '🥚', activeDays: ALL_DAYS, offLabel: 'Rest' },
    ],
    defaultNotes: {
      1: '📸 Day 1 Baseline Photo (crown + hairline under bright indoor light)',
      7: '✨ Week 1 complete — scalp oil balance stabilizing',
      14: '📸 Day 14 Midway Check — compare temple density',
      21: '💎 Week 3 — zero irritation, steady circulation',
      28: '💈 Day 28 Barber Taper + clean fade maintenance',
      30: '👑 Day 30 Final Comparison Photo',
    },
    guide: {
      kit: [
        { name: 'Rosemary + Peptide Serum', actives: '3% Rosemary Oil, Redensyl, Caffeine', dosage: '1 ml across 5 scalp parts at night', warning: 'Skip for 24h after Sunday microneedling', synergy: 'Boosts micro-circulation without greasiness' },
        { name: '0.5mm Titanium Derma Roller', actives: '540 fine microneedles', dosage: 'Roll 4x vertical, horizontal, diagonal on Sunday night', warning: 'Sanitize in 70% isopropyl alcohol 10 mins before & after', synergy: 'Triggers growth-factor cascade' },
        { name: '2% Ketoconazole / Bond Shampoo', actives: 'Ketoconazole + Amino Acids', dosage: 'Leave lather on scalp for 4 minutes, rinse cool', warning: 'Max 3x/week to avoid drying hair shaft', synergy: 'Clears DHT buildup and flakes' },
      ],
      cadence: [
        { day: 'Mon', morning: 'Cool water rinse + leave-in mist', daytime: 'UV protection outdoors', evening: 'Medicated Wash + Rosemary Serum' },
        { day: 'Tue', morning: 'Wide-tooth detangle', daytime: 'High-protein meals + hydration', evening: 'Rosemary Serum + 5-min massage' },
        { day: 'Wed', morning: 'Light scalp refresh', daytime: 'Avoid tight caps', evening: 'Pre-wash oil + Bond Cleanse' },
        { day: 'Thu', morning: 'Silk/clean pillowcase check', daytime: 'Omega-3 + eggs/fish intake', evening: 'Rosemary Serum + 5-min massage' },
        { day: 'Fri', morning: 'Gentle brush', daytime: '2.5L water goal', evening: 'Rosemary Serum + 5-min massage' },
        { day: 'Sat', morning: 'Clarifying rinse', daytime: 'Sunlight Vitamin D (15m)', evening: 'Bond Cleanse + Light Conditioner' },
        { day: 'Sun', morning: 'Rest scalp (no styling products)', daytime: 'Sanitize roller', evening: '0.5mm Derma Roller Reset (NO serum)' },
      ],
      deepResetTitle: 'Sunday Night Microneedling Reset Protocol',
      deepResetSteps: [
        'Soak 0.5mm titanium derma roller in 70% isopropyl alcohol for 10 minutes and air dry.',
        'Wash scalp with gentle sulfate-free cleanser and pat completely dry with a fresh towel.',
        'Roll gently with light pressure (4 passes per zone) across hairline and crown — never press until bleeding.',
        'Apply pure soothing aloe/panthenol mist only; skip rosemary/alcohol serums for 24 hours.',
      ],
      timeline: [
        { phase: 'Week 1 (Days 1–7)', milestone: 'Sebum & Flake Control', focus: 'Calming scalp inflammation and locking in nightly massage habit.' },
        { phase: 'Week 2 (Days 8–14)', milestone: 'Shedding Normalization', focus: 'Fewer strands in shower drain; stronger root anchor.' },
        { phase: 'Week 3 (Days 15–21)', milestone: 'Follicle Awakening', focus: 'Tiny vellus baby hairs visible along front hairline under bright light.' },
        { phase: 'Week 4 (Days 22–30)', milestone: 'Density & Taper Polish', focus: 'Day 28 fresh fade + Day 30 side-by-side baseline comparison.' },
      ],
      goldenRules: [
        'Never apply alcohol-based or essential-oil serums immediately after microneedling — wait a full 24 hours.',
        'Wash with lukewarm or cool water only; hot water strips scalp lipids and triggers rebound oiliness.',
        'Replace or wash pillowcases every 3 days to prevent bacterial buildup around open follicles.',
      ],
    },
  },
  {
    title: 'Glass Skin & Lip Renewal',
    subtitle: 'Barrier hydration, gentle exfoliation & SPF discipline',
    emoji: '💧',
    theme_preset: 'sky',
    start_date: new Date().toISOString().split('T')[0],
    strict_lock: false,
    is_collab: false,
    habits: [
      { id: 'cleanser', label: 'AM/PM Gentle Hydrating Cleanse', emoji: '🫧', activeDays: ALL_DAYS, offLabel: 'Rest' },
      { id: 'spf', label: 'SPF 50+ PA++++ (2-Finger Rule)', emoji: '☀️', activeDays: ALL_DAYS, offLabel: 'Rest', cutoffTime: '11:00' },
      { id: 'actives', label: 'Niacinamide / Barrier Serum', emoji: '✨', activeDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], offLabel: 'SKIP (Sunday Peel)' },
      { id: 'peel', label: 'Sunday AHA/BHA + Clay Reset', emoji: '🧖', activeDays: ['Sun'], offLabel: 'Rest / Weekly' },
      { id: 'lip', label: 'Overnight Peptide Lip Mask', emoji: '💋', activeDays: ALL_DAYS, offLabel: 'Rest' },
    ],
    defaultNotes: {
      1: '📸 Day 1 Bare-Face Morning Photo in natural window light',
      14: '📸 Day 14 Hydration & Texture Check',
      21: '💎 Pores visibly refined; zero dry lip flaking',
      30: '👑 Day 30 Glass-Skin Final Comparison',
    },
    guide: {
      kit: [
        { name: '5% Niacinamide + Panthenol Serum', actives: 'Niacinamide, B5, Centella', dosage: '3 drops on damp skin AM & PM', warning: 'Pause on Sunday evening during weekly peel', synergy: 'Strengthens ceramide barrier & evens tone' },
        { name: 'Invisible Gel Sunscreen SPF 50+', actives: 'Uvinul A Plus, Tinosorb S', dosage: '2 full finger-lengths every morning', warning: 'Reapply if outdoors past 2 PM', synergy: 'Prevents UV pigmentation & collagen breakdown' },
        { name: 'Lactic + Mandelic Sunday Peel', actives: '5% Lactic Acid, 2% Salicylic', dosage: '8 minutes max on dry skin Sunday PM', warning: 'Never combine with retinoids or scrubs', synergy: 'Dissolves dull dead cells overnight' },
      ],
      cadence: [
        { day: 'Mon', morning: 'Cleanse + Niacinamide + SPF 50', daytime: '2.5L water + lip balm', evening: 'Double cleanse + Ceramide cream + Lip mask' },
        { day: 'Tue', morning: 'Cleanse + Niacinamide + SPF 50', daytime: 'Sunglasses outdoors', evening: 'Cleanse + Barrier serum + Lip mask' },
        { day: 'Wed', morning: 'Cleanse + Niacinamide + SPF 50', daytime: 'Zero added sugar', evening: 'Cleanse + Hydration slugging + Lip mask' },
        { day: 'Thu', morning: 'Cleanse + Niacinamide + SPF 50', daytime: 'Antioxidant green tea', evening: 'Cleanse + Barrier serum + Lip mask' },
        { day: 'Fri', morning: 'Cleanse + Niacinamide + SPF 50', daytime: 'Midday SPF touch-up', evening: 'Cleanse + Ceramide cream + Lip mask' },
        { day: 'Sat', morning: 'Cleanse + Niacinamide + SPF 50', daytime: 'Clean towel swap', evening: 'Cleanse + Recovery moisturizer' },
        { day: 'Sun', morning: 'Water rinse + SPF 50', daytime: 'Rest skin from makeup/actives', evening: 'Sunday Peel (8m) + Rich Barrier Cream' },
      ],
      deepResetTitle: 'Sunday Evening Glow & Pore Reset',
      deepResetSteps: [
        'Double cleanse with micellar water followed by gentle amino-acid cleanser; pat completely dry.',
        'Apply thin layer of gentle AHA/BHA peel for 6–8 minutes avoiding eye and lip corners.',
        'Rinse thoroughly with cool water and immediately press in hyaluronic + ceramide moisturizer.',
        'Seal lips with thick peptide sleeping mask.',
      ],
      timeline: [
        { phase: 'Week 1', milestone: 'Barrier Comfort', focus: 'Eliminating tightness and establishing daily SPF habit.' },
        { phase: 'Week 2', milestone: 'Smooth Texture', focus: 'Flaky patches vanish; lips stay soft all day.' },
        { phase: 'Week 3', milestone: 'Even Luminosity', focus: 'Post-blemish marks fade faster; natural dewiness.' },
        { phase: 'Week 4', milestone: 'Peak Glass Radiance', focus: 'Consistent bouncy hydration without heavy products.' },
      ],
      goldenRules: [
        'Skip active serums on Sunday night so the weekly peel works without over-exfoliating.',
        'Apply moisturizer within 60 seconds of washing while skin is still slightly damp.',
        'Never lick dry lips — apply ceramide balm before brushing teeth to protect from mint toothpaste.',
      ],
    },
  },
];