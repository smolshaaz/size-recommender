import React, { useMemo, useRef, useState } from 'react';
import {
  clamp,
  cmToFeetInches,
  feetInchesToCm,
  formatGarmentDim,
  formatHeight,
  formatWeight,
  GARMENT_CHART,
  GarmentSize,
  Gender,
  HEIGHT_BOUNDS_CM,
  HeightUnit,
  kgToLbs,
  lbsToKg,
  recommendSize,
  SIZES,
  WEIGHT_BOUNDS_KG,
  WeightUnit,
} from '../lib/recommendSize';

export interface SizeRecommenderProps {
  defaultGender?: Gender;
  defaultHeightCm?: number;
  defaultWeightKg?: number;
  defaultHeightUnit?: HeightUnit;
  defaultWeightUnit?: WeightUnit;
}

const ALLOWED_KEYS = new Set([
  'Backspace',
  'Delete',
  'Tab',
  'Enter',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
]);

function handleNumericKeyDown(
  e: React.KeyboardEvent<HTMLInputElement>,
  onStep?: (delta: number) => void
) {
  if (e.key === 'ArrowUp' && onStep) {
    e.preventDefault();
    onStep(1);
    return;
  }
  if (e.key === 'ArrowDown' && onStep) {
    e.preventDefault();
    onStep(-1);
    return;
  }
  if (e.key === 'Enter') {
    e.currentTarget.blur();
    return;
  }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (ALLOWED_KEYS.has(e.key)) return;
  if (!/^[0-9]$/.test(e.key)) {
    e.preventDefault();
  }
}

function digitsOnly(raw: string): string {
  return raw.replace(/\D/g, '');
}

export const SizeRecommender: React.FC<SizeRecommenderProps> = ({
  defaultGender = 'men',
  defaultHeightCm = 175,
  defaultWeightKg = 72,
  defaultHeightUnit = 'cm',
  defaultWeightUnit = 'kg',
}) => {
  const [gender, setGender] = useState<Gender>(defaultGender);
  const [heightCm, setHeightCm] = useState<number>(defaultHeightCm);
  const [weightKg, setWeightKg] = useState<number>(defaultWeightKg);
  const [heightUnit, setHeightUnit] = useState<HeightUnit>(defaultHeightUnit);
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(defaultWeightUnit);
  const [inspectedSize, setInspectedSize] = useState<GarmentSize | null>(null);

  const [heightCmDraft, setHeightCmDraft] = useState<string | null>(null);
  const [feetDraft, setFeetDraft] = useState<string | null>(null);
  const [inchesDraft, setInchesDraft] = useState<string | null>(null);
  const [weightDraft, setWeightDraft] = useState<string | null>(null);

  const heightInputRef = useRef<HTMLInputElement>(null);
  const weightInputRef = useRef<HTMLInputElement>(null);

  const recommendation = useMemo(
    () => recommendSize(gender, heightCm, weightKg),
    [gender, heightCm, weightKg]
  );

  const activeSize = inspectedSize ?? recommendation.size;
  const activeSpecs = GARMENT_CHART[activeSize];

  const { feet, inches } = cmToFeetInches(heightCm);
  const weightDisplay =
    weightUnit === 'kg' ? Math.round(weightKg) : kgToLbs(weightKg);

  // Slider visually pins to [min, max] while typed values outside bounds are preserved
  const clampedHeight = clamp(heightCm, HEIGHT_BOUNDS_CM.min, HEIGHT_BOUNDS_CM.max);
  const clampedWeight = clamp(weightKg, WEIGHT_BOUNDS_KG.min, WEIGHT_BOUNDS_KG.max);

  const heightPct =
    ((clampedHeight - HEIGHT_BOUNDS_CM.min) /
      (HEIGHT_BOUNDS_CM.max - HEIGHT_BOUNDS_CM.min)) *
    100;
  const weightPct =
    ((clampedWeight - WEIGHT_BOUNDS_KG.min) /
      (WEIGHT_BOUNDS_KG.max - WEIGHT_BOUNDS_KG.min)) *
    100;

  const heightBelowMin = heightCm < HEIGHT_BOUNDS_CM.min;
  const heightAboveMax = heightCm > HEIGHT_BOUNDS_CM.max;
  const weightBelowMin = weightKg < WEIGHT_BOUNDS_KG.min;
  const weightAboveMax = weightKg > WEIGHT_BOUNDS_KG.max;

  const markerPct = (recommendation.score / (SIZES.length - 1)) * 100;

  const updateHeight = (nextCm: number) => {
    setInspectedSize(null);
    setHeightCm(Math.max(1, nextCm));
  };

  const updateWeight = (nextKg: number) => {
    setInspectedSize(null);
    setWeightKg(Math.max(1, nextKg));
  };

  // Height cm input — preserves values below min or above max
  const onHeightCmChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const clean = digitsOnly(e.target.value).slice(0, 3);
    setHeightCmDraft(clean);
    if (clean !== '') {
      const parsed = Number(clean);
      if (parsed >= 50) {
        updateHeight(parsed);
      }
    }
  };

  const commitHeightCm = () => {
    if (heightCmDraft !== null && heightCmDraft !== '') {
      const parsed = Number(heightCmDraft);
      if (parsed > 0) updateHeight(parsed);
    }
    setHeightCmDraft(null);
  };

  // Height ft / in inputs — preserves values below min or above max
  const onFeetChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const clean = digitsOnly(e.target.value).slice(0, 1);
    setFeetDraft(clean);
    if (clean !== '') {
      const ft = Number(clean);
      const curIn =
        inchesDraft !== null && inchesDraft !== ''
          ? clamp(Number(inchesDraft), 0, 11)
          : inches;
      if (ft > 0) updateHeight(feetInchesToCm(ft, curIn));
    }
  };

  const onInchesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const clean = digitsOnly(e.target.value).slice(0, 2);
    setInchesDraft(clean);
    if (clean !== '') {
      const inc = clamp(Number(clean), 0, 11);
      const curFt =
        feetDraft !== null && feetDraft !== '' ? Number(feetDraft) : feet;
      if (curFt > 0) updateHeight(feetInchesToCm(curFt, inc));
    }
  };

  const commitFeetInches = () => {
    const ft =
      feetDraft !== null && feetDraft !== '' ? Number(feetDraft) : feet;
    const inc =
      inchesDraft !== null && inchesDraft !== ''
        ? clamp(Number(inchesDraft), 0, 11)
        : inches;
    if (ft > 0 || inc > 0) {
      updateHeight(feetInchesToCm(ft, inc));
    }
    setFeetDraft(null);
    setInchesDraft(null);
  };

  // Weight input — preserves values below min or above max
  const onWeightChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const clean = digitsOnly(e.target.value).slice(0, 3);
    setWeightDraft(clean);
    if (clean !== '') {
      const parsed = Number(clean);
      const kg = weightUnit === 'kg' ? parsed : lbsToKg(parsed);
      if (kg >= 20) updateWeight(kg);
    }
  };

  const commitWeight = () => {
    if (weightDraft !== null && weightDraft !== '') {
      const parsed = Number(weightDraft);
      if (parsed > 0) {
        const kg = weightUnit === 'kg' ? parsed : lbsToKg(parsed);
        updateWeight(Math.max(1, kg));
      }
    }
    setWeightDraft(null);
  };

  const switchHeightUnit = (unit: HeightUnit) => {
    setHeightCmDraft(null);
    setFeetDraft(null);
    setInchesDraft(null);
    setHeightUnit(unit);
  };

  const switchWeightUnit = (unit: WeightUnit) => {
    setWeightDraft(null);
    setWeightUnit(unit);
  };

  return (
    <section className="sr-card" aria-label="Size Recommender">
      {/* Header */}
      <div className="sr-header">
        <div className="sr-heading">
          <h1 className="sr-title">Size finder</h1>
          <span className="sr-meta">Same product · Men &amp; Women fit</span>
        </div>

        <div className="sr-tabs" role="radiogroup" aria-label="Fit profile">
          <button
            type="button"
            role="radio"
            aria-checked={gender === 'men'}
            className={`sr-tab ${gender === 'men' ? 'is-active' : ''}`}
            onClick={() => {
              setInspectedSize(null);
              setGender('men');
            }}
          >
            Men
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={gender === 'women'}
            className={`sr-tab ${gender === 'women' ? 'is-active' : ''}`}
            onClick={() => {
              setInspectedSize(null);
              setGender('women');
            }}
          >
            Women
          </button>
        </div>
      </div>

      {/* Inputs */}
      <div className="sr-controls">
        {/* Height */}
        <div className="sr-field">
          <div className="sr-field-head">
            <label htmlFor="sr-height-input" className="sr-label">
              Height
            </label>

            <div className="sr-input-group">
              {heightUnit === 'cm' ? (
                <div
                  className="sr-input-slot"
                  onClick={() => heightInputRef.current?.focus()}
                >
                  <input
                    ref={heightInputRef}
                    id="sr-height-input"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    aria-label="Height in centimeters"
                    className="sr-num-input"
                    value={heightCmDraft ?? String(Math.round(heightCm))}
                    onFocus={(e) => e.currentTarget.select()}
                    onKeyDown={(e) =>
                      handleNumericKeyDown(e, (d) => {
                        setHeightCmDraft(null);
                        updateHeight(heightCm + d);
                      })
                    }
                    onChange={onHeightCmChange}
                    onBlur={commitHeightCm}
                  />
                </div>
              ) : (
                <div className="sr-input-slot sr-input-slot-ft">
                  <input
                    ref={heightInputRef}
                    id="sr-height-input"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    aria-label="Height feet"
                    className="sr-num-input sr-num-input-xs"
                    value={feetDraft ?? String(feet)}
                    onFocus={(e) => e.currentTarget.select()}
                    onKeyDown={(e) =>
                      handleNumericKeyDown(e, (d) => {
                        setFeetDraft(null);
                        setInchesDraft(null);
                        updateHeight(feetInchesToCm(clamp(feet + d, 1, 9), inches));
                      })
                    }
                    onChange={onFeetChange}
                    onBlur={commitFeetInches}
                  />
                  <span className="sr-sep">&prime;</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    aria-label="Height inches"
                    className="sr-num-input sr-num-input-xs"
                    value={inchesDraft ?? String(inches)}
                    onFocus={(e) => e.currentTarget.select()}
                    onKeyDown={(e) =>
                      handleNumericKeyDown(e, (d) => {
                        setFeetDraft(null);
                        setInchesDraft(null);
                        const total = Math.max(12, feet * 12 + inches + d);
                        updateHeight(
                          feetInchesToCm(Math.floor(total / 12), total % 12)
                        );
                      })
                    }
                    onChange={onInchesChange}
                    onBlur={commitFeetInches}
                  />
                  <span className="sr-sep">&Prime;</span>
                </div>
              )}

              <div className="sr-unit-switch" role="group" aria-label="Height unit">
                <button
                  type="button"
                  className={`sr-unit-btn ${heightUnit === 'cm' ? 'is-active' : ''}`}
                  onClick={() => switchHeightUnit('cm')}
                >
                  cm
                </button>
                <button
                  type="button"
                  className={`sr-unit-btn ${heightUnit === 'ft' ? 'is-active' : ''}`}
                  onClick={() => switchHeightUnit('ft')}
                >
                  ft
                </button>
              </div>
            </div>
          </div>

          <div className="sr-slider-hit">
            <input
              type="range"
              aria-label="Height slider"
              min={HEIGHT_BOUNDS_CM.min}
              max={HEIGHT_BOUNDS_CM.max}
              step={1}
              value={clampedHeight}
              onChange={(e) => {
                setHeightCmDraft(null);
                setFeetDraft(null);
                setInchesDraft(null);
                updateHeight(Number(e.target.value));
              }}
              className="sr-range"
              style={{ '--fill': `${heightPct}%` } as React.CSSProperties}
            />
          </div>

          <div className="sr-ticks">
            <span className={heightBelowMin ? 'is-bound' : ''}>
              {formatHeight(HEIGHT_BOUNDS_CM.min, heightUnit)}
              {heightBelowMin ? ' (min)' : ''}
            </span>
            <span className={heightAboveMax ? 'is-bound' : ''}>
              {formatHeight(HEIGHT_BOUNDS_CM.max, heightUnit)}
              {heightAboveMax ? ' (max)' : ''}
            </span>
          </div>
        </div>

        {/* Weight */}
        <div className="sr-field">
          <div className="sr-field-head">
            <label htmlFor="sr-weight-input" className="sr-label">
              Weight
            </label>

            <div className="sr-input-group">
              <div
                className="sr-input-slot"
                onClick={() => weightInputRef.current?.focus()}
              >
                <input
                  ref={weightInputRef}
                  id="sr-weight-input"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  aria-label={`Weight in ${weightUnit}`}
                  className="sr-num-input"
                  value={weightDraft ?? String(weightDisplay)}
                  onFocus={(e) => e.currentTarget.select()}
                  onKeyDown={(e) =>
                    handleNumericKeyDown(e, (d) => {
                      setWeightDraft(null);
                      const nextDisplay = Math.max(1, weightDisplay + d);
                      updateWeight(
                        weightUnit === 'kg' ? nextDisplay : lbsToKg(nextDisplay)
                      );
                    })
                  }
                  onChange={onWeightChange}
                  onBlur={commitWeight}
                />
              </div>

              <div className="sr-unit-switch" role="group" aria-label="Weight unit">
                <button
                  type="button"
                  className={`sr-unit-btn ${weightUnit === 'kg' ? 'is-active' : ''}`}
                  onClick={() => switchWeightUnit('kg')}
                >
                  kg
                </button>
                <button
                  type="button"
                  className={`sr-unit-btn ${weightUnit === 'lbs' ? 'is-active' : ''}`}
                  onClick={() => switchWeightUnit('lbs')}
                >
                  lbs
                </button>
              </div>
            </div>
          </div>

          <div className="sr-slider-hit">
            <input
              type="range"
              aria-label="Weight slider"
              min={WEIGHT_BOUNDS_KG.min}
              max={WEIGHT_BOUNDS_KG.max}
              step={1}
              value={clampedWeight}
              onChange={(e) => {
                setWeightDraft(null);
                updateWeight(Number(e.target.value));
              }}
              className="sr-range"
              style={{ '--fill': `${weightPct}%` } as React.CSSProperties}
            />
          </div>

          <div className="sr-ticks">
            <span className={weightBelowMin ? 'is-bound' : ''}>
              {formatWeight(WEIGHT_BOUNDS_KG.min, weightUnit)}
              {weightBelowMin ? ' (min)' : ''}
            </span>
            <span className={weightAboveMax ? 'is-bound' : ''}>
              {formatWeight(WEIGHT_BOUNDS_KG.max, weightUnit)}
              {weightAboveMax ? ' (max)' : ''}
            </span>
          </div>
        </div>
      </div>

      {/* Recommendation + Interactive Size Chart */}
      <div className="sr-output" aria-live="polite">
        <div className="sr-rec-header">
          <div className="sr-rec-copy">
            <div className="sr-rec-title">
              <span>Recommended</span>
              <span className="sr-rec-tag">{recommendation.fitLabel}</span>
            </div>
            <p className="sr-rec-hint">{recommendation.fitHint}</p>
          </div>
          <div className="sr-rec-size">{recommendation.size}</div>
        </div>

        {/* Continuous fit position bar */}
        <div className="sr-meter" aria-hidden="true">
          <div className="sr-meter-dot" style={{ left: `${markerPct}%` }} />
        </div>

        {/* Interactive size selector to compare chart specs */}
        <div className="sr-size-grid" role="group" aria-label="Size chart">
          {SIZES.map((sz) => {
            const isRec = sz === recommendation.size;
            const isSelected = sz === activeSize;
            return (
              <button
                key={sz}
                type="button"
                aria-pressed={isSelected}
                className={`sr-size-btn ${isSelected ? 'is-selected' : ''} ${
                  isRec ? 'is-recommended' : ''
                }`}
                onClick={() => setInspectedSize(sz === recommendation.size ? null : sz)}
              >
                <span>{sz}</span>
                {isRec && <span className="sr-rec-dot" aria-hidden="true" />}
              </button>
            );
          })}
        </div>

        {/* Garment measurements for selected / recommended size */}
        <div className="sr-specs">
          <div className="sr-specs-head">
            <span>
              Size {activeSize} measurements
              {activeSize !== recommendation.size ? ' (preview)' : ''}
            </span>
            {activeSize !== recommendation.size && (
              <button
                type="button"
                className="sr-reset-link"
                onClick={() => setInspectedSize(null)}
              >
                Back to {recommendation.size}
              </button>
            )}
          </div>
          <div className="sr-specs-grid">
            <div className="sr-spec">
              <span className="sr-spec-label">Chest</span>
              <span className="sr-spec-val">
                {formatGarmentDim(activeSpecs.chestCm, heightUnit)}
              </span>
            </div>
            <div className="sr-spec">
              <span className="sr-spec-label">Length</span>
              <span className="sr-spec-val">
                {formatGarmentDim(activeSpecs.lengthCm, heightUnit)}
              </span>
            </div>
            <div className="sr-spec">
              <span className="sr-spec-label">Shoulder</span>
              <span className="sr-spec-val">
                {formatGarmentDim(activeSpecs.shoulderCm, heightUnit)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
