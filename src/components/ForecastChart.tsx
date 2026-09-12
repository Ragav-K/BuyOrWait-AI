import React, { useState } from 'react';
import { ForecastDay } from '../types';
import { Shield, TrendingDown, Calendar, AlertCircle, CheckCircle2 } from 'lucide-react';

interface ForecastChartProps {
  data: ForecastDay[];
  minimumBuffer: number;
  itemName: string;
}

export const ForecastChart: React.FC<ForecastChartProps> = ({
  data,
  minimumBuffer,
  itemName,
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="p-8 text-center text-stone-500 bg-stone-50 rounded-xl border border-stone-200">
        No forecast projection data available.
      </div>
    );
  }

  // Calculate scales
  const allBalances = data.flatMap((d) => [
    d.balanceWithoutPurchase,
    d.balanceWithPurchase,
    d.minimumBuffer,
  ]);
  const minVal = Math.min(...allBalances, 0);
  const maxVal = Math.max(...allBalances, minimumBuffer * 1.5, 1000);
  const range = maxVal - minVal || 1;

  const width = 800;
  const height = 240;
  const padding = { top: 20, right: 30, bottom: 40, left: 60 };
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;

  const getY = (val: number) => {
    return padding.top + innerHeight - ((val - minVal) / range) * innerHeight;
  };

  const getX = (index: number) => {
    return padding.left + (index / (data.length - 1)) * innerWidth;
  };

  // Build SVG path strings
  const withoutPurchasePath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(d.balanceWithoutPurchase)}`)
    .join(' ');

  const withPurchasePath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(d.balanceWithPurchase)}`)
    .join(' ');

  const bufferY = getY(minimumBuffer);

  // Check if buffer is ever breached in withPurchase
  const lowestWithPurchase = Math.min(...data.map((d) => d.balanceWithPurchase));
  const isBufferPreserved = lowestWithPurchase >= minimumBuffer;

  const activePoint = hoveredIndex !== null ? data[hoveredIndex] : null;

  return (
    <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-5 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <h4 className="font-semibold text-stone-900 dark:text-stone-100 text-sm">
              60-Day Cashflow Projection & Buffer Protection
            </h4>
            {isBufferPreserved ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                <CheckCircle2 className="w-3 h-3" /> Safe Buffer Intact
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                <AlertCircle className="w-3 h-3" /> Buffer Breach Risk
              </span>
            )}
          </div>
          <p className="text-xs text-stone-700 dark:text-stone-400 mt-0.5">
            Simulates daily liquidity against your ${minimumBuffer.toLocaleString()} emergency reserve.
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-4 text-xs text-stone-700 dark:text-stone-400">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-emerald-600 dark:bg-emerald-400 rounded-full" />
            <span>With Plan ({itemName})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-stone-300 dark:bg-stone-600 rounded-full" />
            <span>Baseline (No Purchase)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 border-b border-dashed border-amber-500" />
            <span>${minimumBuffer} Cushion Reserve</span>
          </div>
        </div>
      </div>

      <div className="relative w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-56 select-none"
          onMouseLeave={() => setHoveredIndex(null)}
        >
          {[0, 0.25, 0.5, 0.75, 1].map((pct, i) => {
            const y = padding.top + innerHeight * (1 - pct);
            const val = Math.round(minVal + range * pct);
            return (
              <g key={i}>
                <line
                  x1={padding.left}
                  y1={y}
                  x2={width - padding.right}
                  y2={y}
                  stroke="currentColor"
                  strokeWidth="1"
                  className="text-stone-100 dark:text-stone-800"
                />
                <text
                  x={padding.left - 8}
                  y={y + 4}
                  fontSize="10"
                  textAnchor="end"
                  fill="currentColor"
                  className="text-stone-400 dark:text-stone-500"
                >
                  ${val.toLocaleString()}
                </text>
              </g>
            );
          })}

          <line
            x1={padding.left}
            y1={bufferY}
            x2={width - padding.right}
            y2={bufferY}
            stroke="#f59e0b"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          <text
            x={width - padding.right}
            y={bufferY - 4}
            fontSize="10"
            textAnchor="end"
            fill="#d97706"
            fontWeight="500"
          >
            Buffer: ${minimumBuffer.toLocaleString()}
          </text>

          <path
            d={withoutPurchasePath}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="2 2"
            className="text-stone-300 dark:text-stone-600"
          />

          <path
            d={withPurchasePath}
            fill="none"
            stroke={isBufferPreserved ? '#059669' : '#e11d48'}
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {data.map((d, i) => {
            if (d.events.length > 0) {
              const cx = getX(i);
              const cy = getY(d.balanceWithPurchase);
              const isIncome = d.events.some((e) => e.includes('Income'));
              return (
                <circle
                  key={i}
                  cx={cx}
                  cy={cy}
                  r="3.5"
                  fill={isIncome ? '#10b981' : '#f43f5e'}
                  stroke="#ffffff"
                  strokeWidth="1.5"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIndex(i)}
                />
              );
            }
            return null;
          })}

          {hoveredIndex !== null && (
            <g>
              <line
                x1={getX(hoveredIndex)}
                y1={padding.top}
                x2={getX(hoveredIndex)}
                y2={height - padding.bottom}
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="2 2"
                className="text-stone-400 dark:text-stone-500"
              />
              <circle
                cx={getX(hoveredIndex)}
                cy={getY(data[hoveredIndex].balanceWithPurchase)}
                r="5"
                fill="#0f172a"
                stroke="#ffffff"
                strokeWidth="2"
              />
            </g>
          )}

          {[0, Math.floor(data.length / 3), Math.floor((data.length * 2) / 3), data.length - 1].map(
            (idx) => {
              if (!data[idx]) return null;
              return (
                <text
                  key={idx}
                  x={getX(idx)}
                  y={height - padding.bottom + 16}
                  fontSize="10"
                  textAnchor="middle"
                  fill="currentColor"
                  className="text-stone-400 dark:text-stone-500"
                >
                  {data[idx].date.slice(5)}
                </text>
              );
            }
          )}

          {data.map((_, i) => {
            const step = innerWidth / data.length;
            return (
              <rect
                key={i}
                x={getX(i) - step / 2}
                y={padding.top}
                width={step}
                height={innerHeight}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoveredIndex(i)}
              />
            );
          })}
        </svg>

        {activePoint && hoveredIndex !== null && (
          <div
            className="absolute top-2 bg-stone-900/95 dark:bg-stone-850/95 text-white text-xs rounded-xl p-3 shadow-lg pointer-events-none transition-all z-10 border border-stone-800 dark:border-stone-700"
            style={{
              left: `${Math.min(Math.max(getX(hoveredIndex) - 90, 10), width - 200)}px`,
            }}
          >
            <div className="flex items-center gap-1.5 text-stone-300 font-medium mb-1">
              <Calendar className="w-3.5 h-3.5" />
              <span>{activePoint.date}</span>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between gap-3">
                <span className="text-stone-400">Balance w/ Plan:</span>
                <span
                  className={`font-semibold ${
                    activePoint.balanceWithPurchase >= minimumBuffer
                      ? 'text-emerald-400'
                      : 'text-rose-400'
                  }`}
                >
                  ${activePoint.balanceWithPurchase.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-stone-400">Baseline Balance:</span>
                <span className="text-stone-300">
                  ${activePoint.balanceWithoutPurchase.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-stone-400">Buffer Cushion:</span>
                <span className="text-amber-300">${minimumBuffer.toLocaleString()}</span>
              </div>
              {activePoint.events.length > 0 && (
                <div className="pt-1.5 mt-1.5 border-t border-stone-800 text-[11px] text-sky-300">
                  {activePoint.events.map((e, idx) => (
                    <div key={idx}>• {e}</div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="mt-3 pt-3 border-t border-stone-100 dark:border-stone-800 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
        <div className="p-2 rounded-lg bg-stone-50 dark:bg-stone-800/60">
          <span className="text-stone-700 dark:text-stone-400 block">Lowest Projected Balance</span>
          <span
            className={`font-semibold text-sm ${
              lowestWithPurchase >= minimumBuffer ? 'text-stone-900 dark:text-stone-100' : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            ${lowestWithPurchase.toLocaleString()}
          </span>
        </div>
        <div className="p-2 rounded-lg bg-stone-50 dark:bg-stone-800/60">
          <span className="text-stone-700 dark:text-stone-400 block">Minimum Buffer Buffer</span>
          <span className="font-semibold text-sm text-amber-600 dark:text-amber-400">
            ${minimumBuffer.toLocaleString()}
          </span>
        </div>
        <div className="p-2 rounded-lg bg-stone-50 dark:bg-stone-800/60">
          <span className="text-stone-700 dark:text-stone-400 block">Net Liquidity Margin</span>
          <span
            className={`font-semibold text-sm ${
              lowestWithPurchase - minimumBuffer >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {lowestWithPurchase - minimumBuffer >= 0 ? '+' : ''}$
            {(lowestWithPurchase - minimumBuffer).toLocaleString()}
          </span>
        </div>
        <div className="p-2 rounded-lg bg-stone-50 dark:bg-stone-800/60">
          <span className="text-stone-700 dark:text-stone-400 block">Forecast Horizon</span>
          <span className="font-semibold text-sm text-stone-900 dark:text-stone-100">
            {data.length} Days
          </span>
        </div>
      </div>
    </div>
  );
};
