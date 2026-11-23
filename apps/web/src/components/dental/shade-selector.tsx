'use client';

import React from 'react';
import { VITA_SHADES } from '@labo/shared';

interface ShadeSelectorProps {
  value: string;
  onChange: (shade: string) => void;
}

export function ShadeSelector({ value, onChange }: ShadeSelectorProps) {
  return (
    <div>
      <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase block mb-1.5">
        Bảng so màu răng (Vita Classical)
      </label>
      <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg transition-colors">
        {VITA_SHADES.map((s) => {
          const isSelected = value === s;
          return (
            <button
              key={s}
              type="button"
              onClick={() => onChange(s)}
              className={`px-2.5 py-1 text-xs font-mono font-bold rounded border transition-all ${
                isSelected
                  ? 'bg-sky-600 text-white border-sky-700 dark:border-sky-500 shadow-xs scale-105'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-sky-300 dark:hover:border-sky-500 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              {s}
            </button>
          );
        })}
      </div>
    </div>
  );
}

