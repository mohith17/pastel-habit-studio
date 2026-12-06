import type { TrackerGuide } from '../../types/tracker';

interface PlaybookViewProps {
  guide: TrackerGuide;
}

export function PlaybookView({ guide }: PlaybookViewProps) {
  return (
    <div className="space-y-6">
      {/* Section 1: Item / Product Kit Directory */}
      <section
        className="rounded-3xl border overflow-hidden bg-white shadow-xs"
        style={{ borderColor: 'var(--border-soft)' }}
      >
        <div
          className="px-6 py-4 font-extrabold text-sm text-white flex items-center gap-2"
          style={{ backgroundColor: 'var(--primary)' }}
        >
          <span>🧴</span> 1. Item / Product Kit Directory
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr style={{ backgroundColor: 'var(--sub)', color: 'var(--sub-text)' }}>
                <th className="py-3 px-4 font-extrabold">Item / Tool</th>
                <th className="py-3 px-4 font-extrabold">Key Actives / Mechanism</th>
                <th className="py-3 px-4 font-extrabold">Exact Dosage & Usage</th>
                <th className="py-3 px-4 font-extrabold">Safety Warning</th>
                <th className="py-3 px-4 font-extrabold">Goal Synergy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {guide.kit.map((item, idx) => (
                <tr
                  key={item.name}
                  style={{ backgroundColor: idx % 2 === 0 ? '#FFFFFF' : 'var(--card-bg)' }}
                >
                  <td className="py-3 px-4 font-bold text-gray-900">{item.name}</td>
                  <td className="py-3 px-4 text-gray-700">{item.actives}</td>
                  <td className="py-3 px-4 text-gray-700">{item.dosage}</td>
                  <td className="py-3 px-4 font-semibold text-amber-800">{item.warning}</td>
                  <td className="py-3 px-4 text-gray-700">{item.synergy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 2: 7-Day Weekly Cadence Matrix */}
      <section
        className="rounded-3xl border overflow-hidden bg-white shadow-xs"
        style={{ borderColor: 'var(--border-soft)' }}
      >
        <div
          className="px-6 py-4 font-extrabold text-sm text-white flex items-center gap-2"
          style={{ backgroundColor: 'var(--primary)' }}
        >
          <span>📅</span> 2. 7-Day Weekly Cadence Matrix (Mon–Sun)
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr style={{ backgroundColor: 'var(--sub)', color: 'var(--sub-text)' }}>
                <th className="py-3 px-4 font-extrabold">Day</th>
                <th className="py-3 px-4 font-extrabold">🌅 Morning</th>
                <th className="py-3 px-4 font-extrabold">☀️ Daytime</th>
                <th className="py-3 px-4 font-extrabold">🌙 Evening</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {guide.cadence.map((row, idx) => (
                <tr
                  key={row.day}
                  style={{ backgroundColor: idx % 2 === 0 ? '#FFFFFF' : 'var(--card-bg)' }}
                >
                  <td className="py-3 px-4 font-extrabold" style={{ color: 'var(--primary)' }}>
                    {row.day}
                  </td>
                  <td className="py-3 px-4 text-gray-700">{row.morning}</td>
                  <td className="py-3 px-4 text-gray-700">{row.daytime}</td>
                  <td className="py-3 px-4 font-medium text-gray-800">{row.evening}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Sections 3 & 4 Side-by-Side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Section 3: Weekly Deep-Reset Protocol */}
        <section
          className="rounded-3xl border overflow-hidden bg-white shadow-xs"
          style={{ borderColor: 'var(--border-soft)' }}
        >
          <div
            className="px-6 py-4 font-extrabold text-sm text-white flex items-center gap-2"
            style={{ backgroundColor: 'var(--primary)' }}
          >
            <span>🧖</span> 3. {guide.deepResetTitle}
          </div>
          <ol className="p-6 space-y-3 text-xs text-gray-700 list-decimal list-inside">
            {guide.deepResetSteps.map((step, i) => (
              <li key={i} className="leading-relaxed">
                {step}
              </li>
            ))}
          </ol>
        </section>

        {/* Section 4: Transformation Timeline & Golden Rules */}
        <section
          className="rounded-3xl border overflow-hidden bg-white shadow-xs"
          style={{ borderColor: 'var(--border-soft)' }}
        >
          <div
            className="px-6 py-4 font-extrabold text-sm text-white flex items-center gap-2"
            style={{ backgroundColor: 'var(--primary)' }}
          >
            <span>👑</span> 4. Transformation Timeline & Golden Rules
          </div>
          <div className="p-6 space-y-4">
            <div className="space-y-2">
              {guide.timeline.map((t) => (
                <div
                  key={t.phase}
                  className="p-3 rounded-2xl text-xs"
                  style={{ backgroundColor: 'var(--card-bg)' }}
                >
                  <div className="font-extrabold" style={{ color: 'var(--primary)' }}>
                    {t.phase} — {t.milestone}
                  </div>
                  <div className="text-gray-600 mt-0.5">{t.focus}</div>
                </div>
              ))}
            </div>

            <div
              className="p-4 rounded-2xl border"
              style={{ backgroundColor: 'var(--amber-bg)', borderColor: '#FDE68A' }}
            >
              <div className="text-xs font-extrabold text-amber-900 mb-2">
                ⚡ Unbreakable Golden Rules
              </div>
              <ul className="space-y-1.5 text-xs text-amber-950 list-disc list-inside">
                {guide.goldenRules.map((rule, i) => (
                  <li key={i}>{rule}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}