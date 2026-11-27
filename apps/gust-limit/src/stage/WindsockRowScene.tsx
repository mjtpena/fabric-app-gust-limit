import { useId } from 'react';
import { useThemeColors } from '@x10/shared/ui';

import type { StructureAssessment } from '../domain/rules';
import type { WindHour } from '../model';

export type WindsockLens = 'utilisation' | 'fs' | 'callby' | 'dir' | 'kind';

interface WindsockRowSceneProps {
  assessments: StructureAssessment[];
  windHour: WindHour;
  lens: WindsockLens;
  selectedId: string | null;
  onSelect: (structureId: string) => void;
}

const VB_W = 1040;
const VB_H = 560;
const HORIZON_Y = 390;
const PAD_L = 48;
const PAD_R = 48;

export function WindsockRowScene({
  assessments,
  windHour,
  lens,
  selectedId,
  onSelect,
}: WindsockRowSceneProps) {
  const uid = useId().replace(/:/g, '');
  const colors = useThemeColors();
  const dark = colors.dark;

  if (assessments.length === 0) return null;

  // Sort by kind/height so the skyline silhouette reads naturally
  const items = [...assessments].sort((a, b) => a.structure.label.localeCompare(b.structure.label));
  const stepX = (VB_W - PAD_L - PAD_R) / Math.max(1, items.length - 1);

  // First-light winter field palette (light dawn vs dark twilight)
  const skyTop = dark ? '#0b1624' : '#b8d3e8';
  const skyMid = dark ? '#16293e' : '#dbe8f3';
  const skyHor = dark ? '#243c54' : '#f4ece4';
  const fieldTop = dark ? '#111d2b' : '#cad7e2';
  const fieldBot = dark ? '#0a121c' : '#9fb4c7';
  const poleColor = dark ? '#8ba5bd' : '#4a6278';
  const silColor = dark ? '#1b2c3e' : '#6c8296';
  const textFg = dark ? '#e4eff8' : '#142536';
  const mutedFg = dark ? '#8ea8bf' : '#4d657b';

  const sockPalette = (a: StructureAssessment) => {
    if (a.utilisation >= 1 || a.meanClosed || a.overturningFs < 1) {
      return { primary: dark ? '#1e293b' : '#1e293b', stripe: '#f59e0b', ring: '#d97706' };
    }
    if (a.utilisation >= 0.85 || a.overturningFs < 1.5) {
      return { primary: '#e09f3e', stripe: '#f8fafc', ring: '#d97706' };
    }
    return { primary: dark ? '#cbd5e1' : '#f8fafc', stripe: dark ? '#64748b' : '#94a3b8', ring: dark ? '#7dd3fc' : '#0284c7' };
  };

  const lensValue = (a: StructureAssessment) => {
    switch (lens) {
      case 'utilisation':
        return `${Math.round(a.utilisation * 100)}%`;
      case 'fs':
        return `${Math.min(9.9, a.overturningFs).toFixed(1)}`;
      case 'callby':
        return a.callByIso ? a.callByIso.slice(11, 16) : '—';
      case 'dir':
        return `${a.structure.openFaceDeg}°`;
      case 'kind':
        return a.structure.kind.slice(0, 5);
    }
  };

  return (
    <div
      className="relative h-full w-[calc(100%-var(--side-w,0px))] select-none overflow-hidden"
      data-testid="windsock-row-stage"
    >
      <svg
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        role="img"
        aria-label={`Windsock row showing ${items.length} winter market structures at ${windHour.gustKmh} km/h gust`}
      >
        <defs>
          <linearGradient id={`sky-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={skyTop} />
            <stop offset="68%" stopColor={skyMid} />
            <stop offset="100%" stopColor={skyHor} />
          </linearGradient>
          <linearGradient id={`field-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={fieldTop} />
            <stop offset="100%" stopColor={fieldBot} />
          </linearGradient>
        </defs>

        {/* Sky & winter field */}
        <rect x="0" y="0" width={VB_W} height={HORIZON_Y} fill={`url(#sky-${uid})`} />
        <rect x="0" y={HORIZON_Y} width={VB_W} height={VB_H - HORIZON_Y} fill={`url(#field-${uid})`} />
        <line x1="0" y1={HORIZON_Y} x2={VB_W} y2={HORIZON_Y} stroke={poleColor} strokeOpacity="0.35" />

        {/* Wind compass readout */}
        <g transform="translate(880, 95)">
          <circle cx="0" cy="0" r="24" fill={dark ? 'rgba(15,28,44,0.75)' : 'rgba(255,255,255,0.75)'} stroke={poleColor} strokeOpacity="0.4" />
          <g transform={`rotate(${windHour.dirDeg})`}>
            <line x1="0" y1="12" x2="0" y2="-14" stroke={dark ? '#7dd3fc' : '#0284c7'} strokeWidth="2" />
            <polygon points="0,-16 -4,-9 4,-9" fill={dark ? '#7dd3fc' : '#0284c7'} />
          </g>
          <text x="0" y="38" textAnchor="middle" fontSize="10" fontFamily="var(--font-mono)" fill={mutedFg}>
            {windHour.dirDeg}° · G{windHour.gustKmh} / M{windHour.meanKmh}
          </text>
        </g>

        {/* Horizon silhouettes in true proportional height (scale: 4 px per metre) */}
        {items.map((a, idx) => {
          const x = PAD_L + idx * stepX;
          const hPx = Math.max(10, a.structure.heightM * 4.2);
          const wPx = Math.max(12, Math.min(34, a.structure.widthM * 2.8));
          return (
            <g key={`sil-${a.structure.id}`} transform={`translate(${x}, ${HORIZON_Y})`} opacity="0.55">
              {a.structure.kind === 'observation-wheel' ? (
                <g stroke={silColor} strokeWidth="2" fill="none">
                  <circle cx="0" cy={-hPx + wPx / 2} r={wPx / 2} />
                  <line x1="-8" y1="0" x2="0" y2={-hPx + wPx / 2} />
                  <line x1="8" y1="0" x2="0" y2={-hPx + wPx / 2} />
                </g>
              ) : a.structure.kind === 'lighting-mast' ? (
                <g stroke={silColor} strokeWidth="2">
                  <line x1="0" y1="0" x2="0" y2={-hPx} />
                  <line x1="-6" y1={-hPx} x2="6" y2={-hPx} />
                </g>
              ) : (
                <rect x={-wPx / 2} y={-hPx} width={wPx} height={hPx} rx="2" fill={silColor} />
              )}
            </g>
          );
        })}

        {/* Windsock poles in foreground row */}
        {items.map((a, idx) => {
          const x = PAD_L + idx * stepX;
          const poleTopY = idx % 2 === 0 ? 220 : 252;
          const poleBaseY = HORIZON_Y + 42;
          const isSelected = a.structure.id === selectedId;
          const pal = sockPalette(a);
          // Angle from vertical downward (0° = limp down, 90° = horizontal right)
          // SVG rotation: 0° = pointing right, +90° = pointing down -> rot = 90 - sockAngleDeg
          const rotDeg = 90 - a.sockAngleDeg;

          return (
            <g
              key={a.structure.id}
              transform={`translate(${x}, 0)`}
              className="cursor-pointer"
              data-testid={`windsock-${a.structure.id}`}
              data-angle={a.sockAngleDeg.toFixed(1)}
              onClick={() => onSelect(a.structure.id)}
              role="button"
              tabIndex={0}
              aria-label={`${a.structure.label}: ${Math.round(a.utilisation * 100)}% utilisation, angle ${Math.round(a.sockAngleDeg)}°`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(a.structure.id);
                }
              }}
            >
              {/* Pole */}
              <line
                x1="0"
                y1={poleTopY}
                x2="0"
                y2={poleBaseY}
                stroke={isSelected ? pal.ring : poleColor}
                strokeWidth={isSelected ? '2.5' : '1.6'}
              />

              {/* Call-by pennant flag on pole if call-by is active */}
              {a.callByIso && (
                <polygon
                  points={`0,${poleTopY + 18} -12,${poleTopY + 23} 0,${poleTopY + 28}`}
                  fill={a.callByOverdue ? '#dc2626' : '#f59e0b'}
                />
              )}

              {/* Calibrated tapered windsock */}
              <g transform={`translate(0, ${poleTopY + 4}) rotate(${rotDeg})`}>
                <polygon points="0,-6 38,-3 38,3 0,6" fill={pal.primary} stroke={pal.ring} strokeWidth="0.9" />
                <polygon points="10,-5.2 18,-4.6 18,4.6 10,5.2" fill={pal.stripe} />
                <polygon points="26,-3.9 32,-3.4 32,3.4 26,3.9" fill={pal.stripe} />
              </g>

              {/* Readout badge at pole base */}
              <g transform={`translate(0, ${poleBaseY + (idx % 2 === 0 ? 18 : 42)})`}>
                <rect
                  x="-22"
                  y="-10"
                  width="44"
                  height="20"
                  rx="5"
                  fill={dark ? 'rgba(14, 26, 40, 0.9)' : 'rgba(255, 255, 255, 0.92)'}
                  stroke={isSelected ? pal.ring : poleColor}
                  strokeWidth={isSelected ? '1.8' : '0.8'}
                />
                <text
                  x="0"
                  y="3.5"
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="600"
                  fontFamily="var(--font-mono)"
                  fill={textFg}
                >
                  {lensValue(a)}
                </text>
              </g>

              {/* Short structure label */}
              <text
                x="0"
                y={poleBaseY + (idx % 2 === 0 ? 38 : 62)}
                textAnchor="middle"
                fontSize="9"
                fill={dark ? '#b6cde0' : '#1e3448'}
                fontWeight={isSelected ? '700' : '500'}
              >
                {a.structure.label.split(' ')[0]}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
