export type Gender = 'men' | 'women';
export type HeightUnit = 'cm' | 'ft';
export type WeightUnit = 'kg' | 'lbs';
export type GarmentSize = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';

export const SIZES: GarmentSize[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export interface SizeMeasurements {
  chestCm: number;
  lengthCm: number;
  shoulderCm: number;
}

export const GARMENT_CHART: Record<GarmentSize, SizeMeasurements> = {
  XS: { chestCm: 94, lengthCm: 66, shoulderCm: 43 },
  S: { chestCm: 100, lengthCm: 69, shoulderCm: 45 },
  M: { chestCm: 106, lengthCm: 71, shoulderCm: 47 },
  L: { chestCm: 112, lengthCm: 74, shoulderCm: 49 },
  XL: { chestCm: 118, lengthCm: 76, shoulderCm: 51 },
  XXL: { chestCm: 124, lengthCm: 79, shoulderCm: 53 },
};

export interface SizeRecommendation {
  size: GarmentSize;
  sizeIndex: number;
  score: number;
  offset: number;
  fitLabel: string;
  fitHint: string;
  alternateSize: GarmentSize | null;
  measurements: SizeMeasurements;
}

export const HEIGHT_BOUNDS_CM = { min: 145, max: 205 } as const;
export const WEIGHT_BOUNDS_KG = { min: 40, max: 130 } as const;

interface FitProfile {
  heightAnchors: [number, number, number, number, number, number];
  weightAnchors: [number, number, number, number, number, number];
  heightWeightRatio: number;
}

const FIT_PROFILES: Record<Gender, FitProfile> = {
  men: {
    heightAnchors: [162, 169, 176, 183, 190, 197],
    weightAnchors: [54, 63, 73, 83, 95, 110],
    heightWeightRatio: 0.36,
  },
  women: {
    heightAnchors: [154, 161, 168, 175, 182, 189],
    weightAnchors: [46, 54, 63, 73, 85, 99],
    heightWeightRatio: 0.34,
  },
};

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function interpolateScore(value: number, anchors: readonly number[]): number {
  if (value <= anchors[0]) {
    const step = anchors[1] - anchors[0];
    return Math.max(-0.5, (value - anchors[0]) / step);
  }
  const last = anchors.length - 1;
  if (value >= anchors[last]) {
    const step = anchors[last] - anchors[last - 1];
    return Math.min(last + 0.5, last + (value - anchors[last]) / step);
  }
  for (let i = 0; i < last; i++) {
    if (value >= anchors[i] && value <= anchors[i + 1]) {
      return i + (value - anchors[i]) / (anchors[i + 1] - anchors[i]);
    }
  }
  return 2;
}

export function recommendSize(
  gender: Gender,
  heightCm: number,
  weightKg: number
): SizeRecommendation {
  const profile = FIT_PROFILES[gender];
  const hScore = interpolateScore(heightCm, profile.heightAnchors);
  const wScore = interpolateScore(weightKg, profile.weightAnchors);

  const baseScore =
    hScore * profile.heightWeightRatio +
    wScore * (1 - profile.heightWeightRatio);
  const dominanceBoost = Math.max(0, Math.max(hScore, wScore) - baseScore) * 0.22;

  const rawScore = baseScore + dominanceBoost;
  const score = clamp(rawScore, 0, SIZES.length - 1);
  const sizeIndex = Math.round(score);
  const size = SIZES[sizeIndex];
  const offset = score - sizeIndex;

  let fitLabel = 'True to size';
  let fitHint = `Standard fit in ${size}.`;
  let alternateSize: GarmentSize | null = null;

  if (rawScore <= -0.15) {
    fitLabel = 'Smallest size';
    fitHint = 'Below typical range — XS is the closest fit.';
  } else if (rawScore >= SIZES.length - 1 + 0.15) {
    fitLabel = 'Largest size';
    fitHint = 'Above typical range — XXL is the closest fit.';
  } else if (offset > 0.26 && sizeIndex < SIZES.length - 1) {
    alternateSize = SIZES[sizeIndex + 1];
    fitLabel = 'Closer fit';
    fitHint = `Between ${size} and ${alternateSize}. Size up to ${alternateSize} for a looser fit.`;
  } else if (offset < -0.26 && sizeIndex > 0) {
    alternateSize = SIZES[sizeIndex - 1];
    fitLabel = 'Relaxed fit';
    fitHint = `Between ${alternateSize} and ${size}. Size down to ${alternateSize} for a closer fit.`;
  }

  return {
    size,
    sizeIndex,
    score,
    offset,
    fitLabel,
    fitHint,
    alternateSize,
    measurements: GARMENT_CHART[size],
  };
}

export function cmToFeetInches(cm: number): { feet: number; inches: number } {
  const totalInches = Math.max(0, Math.round(cm / 2.54));
  return {
    feet: Math.floor(totalInches / 12),
    inches: totalInches % 12,
  };
}

export function feetInchesToCm(feet: number, inches: number): number {
  return Math.round((feet * 12 + inches) * 2.54);
}

export function kgToLbs(kg: number): number {
  return Math.round(kg * 2.20462);
}

export function lbsToKg(lbs: number): number {
  return Math.round(lbs / 2.20462);
}

export function formatHeight(heightCm: number, unit: HeightUnit): string {
  if (unit === 'cm') return `${Math.round(heightCm)} cm`;
  const { feet, inches } = cmToFeetInches(heightCm);
  return `${feet}'${inches}"`;
}

export function formatWeight(weightKg: number, unit: WeightUnit): string {
  if (unit === 'kg') return `${Math.round(weightKg)} kg`;
  return `${kgToLbs(weightKg)} lbs`;
}

export function formatGarmentDim(cm: number, unit: HeightUnit): string {
  if (unit === 'cm') return `${cm} cm`;
  return `${(cm / 2.54).toFixed(1)} in`;
}
