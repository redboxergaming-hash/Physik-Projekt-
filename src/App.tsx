import { useMemo, useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { defaultParams, freeFallReference, runSimulation, toCsv, type SimulationParams, validateInputs } from './simulation';

function num(v: number) {
  return Number.isFinite(v) ? v.toFixed(3) : '-';
}

export default function App() {
  const [params, setParams] = useState<SimulationParams>(defaultParams);
  const [showAll, setShowAll] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [computed, setComputed] = useState(() => runSimulation(defaultParams));

  const displayedRows = useMemo(
    () => (showAll ? computed.points : computed.points.filter((_, i) => i % Math.max(1, Math.round(0.1 / params.dt)) === 0)),
    [computed.points, showAll, params.dt],
  );

  const freeFall = freeFallReference(params.y0, params.duration);
  const dragStrong = Math.abs(computed.end.v) < Math.abs(freeFall.v) * 0.9;

  const onSimulate = () => {
    const validation = validateInputs(params);
    setErrors(validation);
    if (validation.length > 0) return;
    setComputed(runSimulation(params));
  };

  const exportCsv = () => {
    const blob = new Blob([toCsv(computed.points)], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'fallsimulation.csv';
    a.click();
  };

  const copyData = async () => {
    await navigator.clipboard.writeText(toCsv(computed.points));
    alert('Daten wurden als CSV in die Zwischenablage kopiert.');
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(computed.points, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'fallsimulation.json';
    a.click();
  };

  return (
    <main className="mx-auto max-w-7xl space-y-6 p-4 md:p-8">
      <header className="rounded-2xl bg-white p-6 shadow">
        <h1 className="text-2xl font-bold text-slate-800 md:text-3xl">Methode der kleinen Schritte – Freier Fall mit Luftwiderstand</h1>
        <p className="mt-3 rounded-xl bg-blue-50 p-4 text-slate-700">
          Die Fallbewegung wird in kleine Zeitabschnitte zerlegt. In jedem Schritt werden aus der resultierenden Kraft die
          Beschleunigung, dann die Geschwindigkeit und danach die Höhe neu berechnet.
        </p>
      </header>

      <section className="grid gap-4 rounded-2xl bg-white p-6 shadow md:grid-cols-4">
        {Object.entries(params).map(([k, v]) => (
          <label key={k} className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-slate-700">{k}</span>
            <input
              type="number"
              className="rounded-lg border border-slate-300 px-3 py-2"
              value={v}
              onChange={(e) => setParams((prev) => ({ ...prev, [k]: Number(e.target.value) }))}
            />
          </label>
        ))}
        <div className="md:col-span-4 flex flex-wrap gap-3">
          <button onClick={onSimulate} className="rounded-xl bg-blue-600 px-4 py-2 font-semibold text-white">Simulation berechnen</button>
          <button onClick={() => setParams(defaultParams)} className="rounded-xl bg-slate-200 px-4 py-2">Standardwerte laden</button>
          <button onClick={exportCsv} className="rounded-xl bg-emerald-600 px-4 py-2 text-white">CSV exportieren</button>
          <button onClick={copyData} className="rounded-xl bg-indigo-600 px-4 py-2 text-white">Daten kopieren</button>
          <button onClick={exportJson} className="rounded-xl bg-violet-600 px-4 py-2 text-white">Als JSON exportieren</button>
        </div>
        {errors.length > 0 && <ul className="md:col-span-4 list-disc pl-5 text-red-600">{errors.map((e) => <li key={e}>{e}</li>)}</ul>}
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {[
          ['Geschwindigkeit nach Ende', `${num(computed.end.v)} m/s`],
          ['Höhe nach Ende', `${num(computed.end.y)} m`],
          ['Beschleunigung nach Ende', `${num(computed.end.a)} m/s²`],
          ['Resultierende Kraft nach Ende', `${num(computed.end.F)} N`],
          ['Maximale Geschwindigkeit', `${num(computed.maxSpeedPoint.v)} m/s`],
          ['Zeitpunkt der max. Geschwindigkeit', `${num(computed.maxSpeedPoint.t)} s`],
        ].map(([title, value]) => (
          <article key={title} className="rounded-2xl bg-white p-5 shadow">
            <h3 className="text-sm text-slate-500">{title}</h3>
            <p className="mt-2 text-2xl font-bold text-slate-800">{value}</p>
          </article>
        ))}
      </section>

      <section className="rounded-2xl bg-white p-6 shadow">
        <h2 className="mb-3 text-xl font-semibold">Vergleich: Freier Fall ohne Luftwiderstand</h2>
        <p>v({params.duration}s) = {num(freeFall.v)} m/s, y({params.duration}s) = {num(freeFall.y)} m.</p>
        <p className="mt-2 font-medium">Bewertung: {dragStrong ? 'Ja, der Luftwiderstand ist bereits deutlich bemerkbar.' : 'Der Luftwiderstand ist nach 5 s eher noch moderat.'}</p>
      </section>

      <section className="grid gap-4 rounded-2xl bg-white p-6 shadow lg:grid-cols-2">
        <div className="h-72">
          <h2 className="mb-2 font-semibold">t-v-Diagramm</h2>
          <ResponsiveContainer width="100%" height="100%"><LineChart data={computed.points}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="t"/><YAxis/><Tooltip/><Line type="monotone" dataKey="v" stroke="#2563eb" dot={false}/></LineChart></ResponsiveContainer>
        </div>
        <div className="h-72">
          <h2 className="mb-2 font-semibold">t-y-Diagramm</h2>
          <ResponsiveContainer width="100%" height="100%"><LineChart data={computed.points}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="t"/><YAxis/><Tooltip/><Line type="monotone" dataKey="y" stroke="#0d9488" dot={false}/></LineChart></ResponsiveContainer>
        </div>
      </section>

      <section className="rounded-2xl bg-white p-6 shadow">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-semibold">Wertetabelle</h2>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} />Alle Werte anzeigen</label>
        </div>
        <div className="max-h-[420px] overflow-auto rounded-xl border">
          <table className="min-w-full text-sm">
            <thead className="sticky top-0 bg-sky-100 text-slate-700">
              <tr>{['t (s)', 'F (N)', 'a (m/s²)', 'v (m/s)', 'y (m)'].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr>
            </thead>
            <tbody>
              {displayedRows.map((r, idx) => (
                <tr key={idx} className="odd:bg-white even:bg-slate-50">
                  <td className="px-3 py-1">{num(r.t)}</td><td className="px-3 py-1">{num(r.F)}</td><td className="px-3 py-1">{num(r.a)}</td><td className="px-3 py-1 font-semibold text-blue-700">{num(r.v)}</td><td className="px-3 py-1">{num(r.y)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
