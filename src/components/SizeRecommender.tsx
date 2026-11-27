import React, { useMemo, useState } from 'react';
import {
  clamp,
  cmToFeetInches,
  feetInchesToCm,
  formatGarmentDim,
  formatHeight,
  formatWeight,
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

function handleNumericKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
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

  // Draft strings allow typing freely (including clearing a field) before blur clamping
  const [heightCmDraft, setHeightCmDraft] = useState<string | null>(null);
  const [feetDraft, setFeetDraft] = useState<string | null>(null);
  const [inchesDraft, setInchesDraft] = useState<string | null>(null);
  const [weightDraft, setWeightDraft] = useState<string | null>(null);

  const recommendation = useMemo(
    () => recommendSize(gender, heightCm, weightKg),
    [gender, heightCm, weightKg]
  );

  const { feet, inches } = cmToFeetInches(heightCm);
  const weightDisplay = weightUnit === 'kg' ? Math.round(weightKg) : kgToLbs(weightKg);

  const heightPct =
    ((heightCm - HEIGHT_BOUNDS_CM.min) /
      (HEIGHT_BOUNDS_CM.max - HEIGHT_BOUNDS_CM.min)) *
    100;
  const weightPct =
    ((weightKg - WEIGHT_BOUNDS_KG.min) /
      (WEIGHT_BOUNDS_KG.max - WEIGHT_BOUNDS_KG.min)) *
    100;

  // Height cm input
  const onHeightCmChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const clean = digitsOnly(e.target.value).slice(0, 3);
    setHeightCmDraft(clean);
    if (clean !== '') {
      const parsed = Number(clean);
      if (parsed >= HEIGHT_BOUNDS_CM.min && parsed <= HEIGHT_BOUNDS_CM.max) {
        setHeightCm(parsed);
      }
    }
  };

  const commitHeightCm = () => {
    if (heightCmDraft !== null && heightCmDraft !== '') {
      setHeightCm(clamp(Number(heightCmDraft), HEIGHT_BOUNDS_CM.min, HEIGHT_BOUNDS_CM.max));
    }
    setHeightCmDraft(null);
  };

  // Height ft / in inputs
  const onFeetChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const clean = digitsOnly(e.target.value).slice(0, 1);
    setFeetDraft(clean);
    if (clean !== '') {
      const ft = Number(clean);
      const curIn = inchesDraft !== null && inchesDraft !== '' ? Number(inchesDraft) : inches;
      const cm = feetInchesToCm(ft, curIn);
      if (cm >= HEIGHT_BOUNDS_CM.min && cm <= HEIGHT_BOUNDS_CM.max) {
        setHeightCm(cm);
      }
    }
  };

  const onInchesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const clean = digitsOnly(e.target.value).slice(0, 2);
    setInchesDraft(clean);
    if (clean !== '') {
      const inc = Math.min(11, Number(clean));
      const curFt = feetDraft !== null && feetDraft !== '' ? Number(feetDraft) : feet;
      const cm = feetInchesToCm(curFt, inc);
      if (cm >= HEIGHT_BOUNDS_CM.min && cm <= HEIGHT_BOUNDS_CM.max) {
        setHeightCm(cm);
      }
    }
  };

  const commitFeetInches = () => {
    const ft = feetDraft !== null && feetDraft !== '' ? Number(feetDraft) : feet;
    const inc =
      inchesDraft !== null && inchesDraft !== '' ? clamp(Number(inchesDraft), 0, 11) : inches;
    setHeightCm(clamp(feetInchesToCm(ft, inc), HEIGHT_BOUNDS_CM.min, HEIGHT_BOUNDS_CM.max));
    setFeetDraft(null);
    setInchesDraft(null);
  };

  // Weight input
  const onWeightChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const clean = digitsOnly(e.target.value).slice(0, 3);
    setWeightDraft(clean);
    if (clean !== '') {
      const parsed = Number(clean);
      const kg = weightUnit === 'kg' ? parsed : lbsToKg(parsed);
      if (kg >= WEIGHT_BOUNDS_KG.min && kg <= WEIGHT_BOUNDS_KG.max) {
        setWeightKg(kg);
      }
    }
  };

  const commitWeight = () => {
    if (weightDraft !== null && weightDraft !== '') {
      const parsed = Number(weightDraft);
      const kg = weightUnit === 'kg' ? parsed : lbsToKg(parsed);
      setWeightKg(clamp(kg, WEIGHT_BOUNDS_KG.min, WEIGHT_BOUNDS_KG.max));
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
        <h1 className="sr-title">Size Finder</h1>

        <div className="sr-tabs" role="radiogroup" aria-label="Fit profile">
          <button
            type="button"
            role="radio"
            aria-checked={gender === 'men'}
            className={`sr-tab ${gender === 'men' ? 'is-active' : ''}`}
            onClick={() => setGender('men')}
          >
            Men
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={gender === 'women'}
            className={`sr-tab ${gender === 'women' ? 'is-active' : ''}`}
            onClick={() => setGender('women')}
          >
            Women
          </button>
        </div>
      </div>

      {/* Sliders & Numeric Inputs */}
      <div className="sr-controls">
        {/* Height */}
        <div className="sr-field">
          <div className="sr-field-head">
            <label htmlFor="sr-height-input" className="sr-label">
              Height
            </label>

            <div className="sr-input-row">
              {heightUnit === 'cm' ? (
                <div className="sr-num-box">
                  <input
                    id="sr-height-input"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    aria-label="Height in centimeters"
                    className="sr-num-input"
                    value={heightCmDraft ?? String(Math.round(heightCm))}
                    onKeyDown={(e) => {
                      handleNumericKeyDown(e);
                      if (e.key === 'Enter') e.currentTarget.blur();
                    }}
                    onChange={onHeightCmChange}
                    onBlur={commitHeightCm}
                  />
                  <span className="sr-num-suffix">cm</span>
                </div>
              ) : (
                <div className="sr-ft-group">
                  <div className="sr-num-box sr-num-box-sm">
                    <input
                      id="sr-height-input"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      aria-label="Height feet"
                      className="sr-num-input"
                      value={feetDraft ?? String(feet)}
                      onKeyDown={(e) => {
                        handleNumericKeyDown(e);
                        if (e.key === 'Enter') e.currentTarget.blur();
                      }}
                      onChange={onFeetChange}
                      onBlur={commitFeetInches}
                    />
                    <span className="sr-num-suffix">ft</span>
                  </div>
                  <div className="sr-num-box sr-num-box-sm">
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      aria-label="Height inches"
                      className="sr-num-input"
                      value={inchesDraft ?? String(inches)}
                      onKeyDown={(e) => {
                        handleNumericKeyDown(e);
                        if (e.key === 'Enter') e.currentTarget.blur();
                      }}
                      onChange={onInchesChange}
                      onBlur={commitFeetInches}
                    />
                    <span className="sr-num-suffix">in</span>
                  </div>
                </div>
              )}

              <div className="sr-unit-tabs" role="group" aria-label="Height unit">
                <button
                  type="button"
                  className={`sr-unit-tab ${heightUnit === 'cm' ? 'is-active' : ''}`}
                  onClick={() => switchHeightUnit('cm')}
                >
                  cm
                </button>
                <button
                  type="button"
                  className={`sr-unit-tab ${heightUnit === 'ft' ? 'is-active' : ''}`}
                  onClick={() => switchHeightUnit('ft')}
                >
                  ft
                </button>
              </div>
            </div>
          </div>

          <input
            type="range"
            aria-label="Height slider"
            min={HEIGHT_BOUNDS_CM.min}
            max={HEIGHT_BOUNDS_CM.max}
            step={1}
            value={heightCm}
            onChange={(e) => {
              setHeightCmDraft(null);
              setFeetDraft(null);
              setInchesDraft(null);
              setHeightCm(Number(e.target.value));
            }}
            className="sr-range"
            style={{ '--fill': `${heightPct}%` } as React.CSSProperties}
          />

          <div className="sr-ticks">
            <span>{formatHeight(HEIGHT_BOUNDS_CM.min, heightUnit)}</span>
            <span>{formatHeight(HEIGHT_BOUNDS_CM.max, heightUnit)}</span>
          </div>
        </div>

        {/* Weight */}
        <div className="sr-field">
          <div className="sr-field-head">
            <label htmlFor="sr-weight-input" className="sr-label">
              Weight
            </label>

            <div className="sr-input-row">
              <div className="sr-num-box">
                <input
                  id="sr-weight-input"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  aria-label={`Weight in ${weightUnit}`}
                  className="sr-num-input"
                  value={weightDraft ?? String(weightDisplay)}
                  onKeyDown={(e) => {
                    handleNumericKeyDown(e);
                    if (e.key === 'Enter') e.currentTarget.blur();
                  }}
                  onChange={onWeightChange}
                  onBlur={commitWeight}
                />
                <span className="sr-num-suffix">{weightUnit}</span>
              </div>

              <div className="sr-unit-tabs" role="group" aria-label="Weight unit">
                <button
                  type="button"
                  className={`sr-unit-tab ${weightUnit === 'kg' ? 'is-active' : ''}`}
                  onClick={() => switchWeightUnit('kg')}
                >
                  kg
                </button>
                <button
                  type="button"
                  className={`sr-unit-tab ${weightUnit === 'lbs' ? 'is-active' : ''}`}
                  onClick={() => switchWeightUnit('lbs')}
                >
                  lbs
                </button>
              </div>
            </div>
          </div>

          <input
            type="range"
            aria-label="Weight slider"
            min={WEIGHT_BOUNDS_KG.min}
            max={WEIGHT_BOUNDS_KG.max}
            step={1}
            value={weightKg}
            onChange={(e) => {
              setWeightDraft(null);
              setWeightKg(Number(e.target.value));
            }}
            className="sr-range"
            style={{ '--fill': `${weightPct}%` } as React.CSSProperties}
          />

          <div className="sr-ticks">
            <span>{formatWeight(WEIGHT_BOUNDS_KG.min, weightUnit)}</span>
            <span>{formatWeight(WEIGHT_BOUNDS_KG.max, weightUnit)}</span>
          </div>
        </div>
      </div>

      {/* Recommendation */}
      <div className="sr-footer" aria-live="polite">
        <div className="sr-rec-row">
          <div>
            <div className="sr-rec-label">Recommended size</div>
            <p className="sr-rec-hint">{recommendation.fitHint}</p>
          </div>
          <div className="sr-rec-size">{recommendation.size}</div>
        </div>

        <div className="sr-size-grid" role="list" aria-label="Available sizes">
          {SIZES.map((sz) => {
            const isRec = sz === recommendation.size;
            const isAlt = sz === recommendation.alternateSize;
            return (
              <div
                key={sz}
                role="listitem"
                aria-current={isRec ? 'true' : undefined}
                className={`sr-size-cell ${
                  isRec ? 'is-active' : isAlt ? 'is-alt' : ''
                }`}
              >
                {sz}
              </div>
            );
          })}
        </div>

        <div className="sr-specs">
          <div className="sr-spec">
            <span className="sr-spec-label">Chest</span>
            <span className="sr-spec-val">
              {formatGarmentDim(recommendation.measurements.chestCm, heightUnit)}
            </span>
          </div>
          <div className="sr-spec">
            <span className="sr-spec-label">Length</span>
            <span className="sr-spec-val">
              {formatGarmentDim(recommendation.measurements.lengthCm, heightUnit)}
            </span>
          </div>
          <div className="sr-spec">
            <span className="sr-spec-label">Shoulder</span>
            <span className="sr-spec-val">
              {formatGarmentDim(recommendation.measurements.shoulderCm, heightUnit)}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
