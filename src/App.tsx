import React, { useMemo, useState } from "react";

export default function App() {
  const DEFAULTS = {
    agency: "Libermoto",
    currency: "EUR",
    marginTarget: 0.25,
    seasonFactor: { bassa: 1.0, alta: 1.3 },
    leadTimeRules: [
      { maxDays: 14, factor: 1.1 },
      { maxDays: 30, factor: 1.05 },
      { maxDays: 90, factor: 1.0 },
      { maxDays: 9999, factor: 0.97 },
    ],
    groupRules: [
      { max: 6, factor: 1.1 },
      { max: 12, factor: 1.0 },
      { max: 9999, factor: 0.95 },
    ],
  } as const;

  // Inputs
  const [destinazione, setDestinazione] = useState("");
  const [durataGiorni, setDurataGiorni] = useState<number | "">(7);
  const [stagione, setStagione] = useState<"bassa" | "alta">("alta");
  const [motoN, setMotoN] = useState<number | "">(12);
  const [dataPrenotazione, setDataPrenotazione] = useState<string>("");
  const [dataPartenza, setDataPartenza] = useState<string>("");
  const [cTrasporto, setCTrasporto] = useState<number | "">(0);
  const [cAlloggio, setCAlloggio] = useState<number | "">(0);
  const [cGuide, setCGuide] = useState<number | "">(0);
  const [cAltri, setCAltri] = useState<number | "">(0);
  const [margineTarget, setMargineTarget] = useState<number>(DEFAULTS.marginTarget);

  const parseN = (v: number | string | ""): number => {
    if (v === "" || v === undefined || v === null) return 0;
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  };

  const fmtMoney = (n: number) =>
    new Intl.NumberFormat("it-IT", { style: "currency", currency: DEFAULTS.currency }).format(
      isFinite(n) ? n : 0
    );

  const diffInDays = (d1: string, d2: string): number | null => {
    if (!d1 || !d2) return null;
    const t1 = new Date(d1);
    const t2 = new Date(d2);
    if (isNaN(t1.getTime()) || isNaN(t2.getTime())) return null;
    const diffMs = t2.getTime() - t1.getTime();
    return Math.round(diffMs / (1000 * 60 * 60 * 24));
  };

  const pickFactorByLeadTime = (lt: number | null) => {
    if (lt === null) return 1;
    for (const rule of DEFAULTS.leadTimeRules) {
      if (lt <= rule.maxDays) return rule.factor;
    }
    return 1;
  };

  const pickFactorByGroup = (n: number) => {
    const x = Math.max(0, n);
    for (const r of DEFAULTS.groupRules) {
      if (x <= r.max) return r.factor;
    }
    return 1;
  };

  const leadTime = useMemo(() => diffInDays(dataPrenotazione, dataPartenza), [dataPrenotazione, dataPartenza]);
  const costsTotal = useMemo(() => parseN(cTrasporto) + parseN(cAlloggio) + parseN(cGuide) + parseN(cAltri), [cTrasporto, cAlloggio, cGuide, cAltri]);

  const fStagione = DEFAULTS.seasonFactor[stagione];
  const fLead = pickFactorByLeadTime(leadTime ?? 0);
  const fGroup = pickFactorByGroup(parseN(motoN));

  const prezzoBasePP = useMemo(() => {
    const m = parseN(motoN);
    if (m <= 0) return 0;
    return (costsTotal * (1 + margineTarget)) / m;
  }, [costsTotal, margineTarget, motoN]);

  const prezzoConsPP = useMemo(() => prezzoBasePP * fStagione * fLead * fGroup, [prezzoBasePP, fStagione, fLead, fGroup]);
  const ricaviTotali = useMemo(() => parseN(motoN) * prezzoConsPP, [motoN, prezzoConsPP]);
  const margineAss = useMemo(() => ricaviTotali - costsTotal, [ricaviTotali, costsTotal]);
  const marginePerc = useMemo(() => (ricaviTotali > 0 ? margineAss / ricaviTotali : 0), [margineAss, ricaviTotali]);

  // Scenario sweep
  const scenarioRows = useMemo(() => {
    const rows: { key: string; moto: number; stagione: string; prezzoPP: number; ricavi: number; margineAss: number; marginePerc: number }[] = [];
    const motoRange = [6, 7, 8, 9, 10, 11, 12];
    (['bassa', 'alta'] as const).forEach((stag) => {
      const stagFactor = DEFAULTS.seasonFactor[stag];
      const leadF = fLead;
      motoRange.forEach((m) => {
        const groupF = pickFactorByGroup(m);
        const basePP = m > 0 ? (costsTotal * (1 + margineTarget)) / m : 0;
        const pricePP = basePP * stagFactor * leadF * groupF;
        const ric = pricePP * m;
        const margA = ric - costsTotal;
        const margP = ric > 0 ? margA / ric : 0;
        rows.push({ key: `${stag}-${m}`, moto: m, stagione: stag, prezzoPP: pricePP, ricavi: ric, margineAss: margA, marginePerc: margP });
      });
    });
    return rows;
  }, [costsTotal, margineTarget, fLead, DEFAULTS.seasonFactor]);

  const resetAll = () => {
    setDestinazione("");
    setDurataGiorni(7);
    setStagione("alta");
    setMotoN(12);
    setDataPrenotazione("");
    setDataPartenza("");
    setCTrasporto(0);
    setCAlloggio(0);
    setCGuide(0);
    setCAltri(0);
    setMargineTarget(DEFAULTS.marginTarget);
  };

  return (
    <div className="min-h-screen w-full bg-gray-50 p-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">{DEFAULTS.agency} • Calcolo rapido prezzi &amp; margini</h1>
            <p className="text-sm text-gray-600">Valuta: {DEFAULTS.currency} • Modello cost-plus + fattori (stagione, lead-time, gruppo)</p>
          </div>
          <button onClick={resetAll} className="px-3 py-2 rounded-xl bg-white shadow hover:shadow-md text-sm">Reset</button>
        </header>

        <section className="bg-white rounded-2xl shadow p-5">
          <h2 className="text-lg font-semibold mb-4">Input viaggio</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Field label="Destinazione">
              <input className="w-full mt-1 rounded-xl border p-2" value={destinazione} onChange={(e) => setDestinazione(e.target.value)} placeholder="Es. Puglia Tour" />
            </Field>
            <Field label="Durata (giorni)">
              <input type="number" className="w-full mt-1 rounded-xl border p-2" value={durataGiorni} onChange={(e) => setDurataGiorni(Number(e.target.value))} min={1} />
            </Field>
            <Field label="Stagione">
              <select className="w-full mt-1 rounded-xl border p-2" value={stagione} onChange={(e) => setStagione(e.target.value as any)}>
                <option value="bassa">Bassa (×{DEFAULTS.seasonFactor.bassa})</option>
                <option value="alta">Alta (×{DEFAULTS.seasonFactor.alta})</option>
              </select>
            </Field>
            <Field label="Moto (max 12)">
              <input type="number" className="w-full mt-1 rounded-xl border p-2" value={motoN} onChange={(e) => setMotoN(Number(e.target.value))} min={1} max={12} />
            </Field>
            <Field label="Data prenotazione">
              <input type="date" className="w-full mt-1 rounded-xl border p-2" value={dataPrenotazione} onChange={(e) => setDataPrenotazione(e.target.value)} />
            </Field>
            <Field label="Data partenza">
              <input type="date" className="w-full mt-1 rounded-xl border p-2" value={dataPartenza} onChange={(e) => setDataPartenza(e.target.value)} />
            </Field>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
            <Field label="Costi trasporto">
              <input type="number" className="w-full mt-1 rounded-xl border p-2" value={cTrasporto} onChange={(e) => setCTrasporto(Number(e.target.value))} min={0} />
            </Field>
            <Field label="Costi alloggio">
              <input type="number" className="w-full mt-1 rounded-xl border p-2" value={cAlloggio} onChange={(e) => setCAlloggio(Number(e.target.value))} min={0} />
            </Field>
            <Field label="Costi guide">
              <input type="number" className="w-full mt-1 rounded-xl border p-2" value={cGuide} onChange={(e) => setCGuide(Number(e.target.value))} min={0} />
            </Field>
            <Field label="Altri costi">
              <input type="number" className="w-full mt-1 rounded-xl border p-2" value={cAltri} onChange={(e) => setCAltri(Number(e.target.value))} min={0} />
            </Field>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
            <Field label="Margine target">
              <input type="number" step="0.01" className="w-full mt-1 rounded-xl border p-2" value={margineTarget} onChange={(e) => setMargineTarget(Number(e.target.value))} min={0} max={2} />
              <p className="text-xs text-gray-500 mt-1">Decimale (es. 0.25 = 25%)</p>
            </Field>
            <Field label="Lead‑time (calcolato)">
              <input className="w-full mt-1 rounded-xl border p-2 bg-gray-50" value={leadTime ?? ""} readOnly />
              <p className="text-xs text-gray-500 mt-1">Giorni tra prenotazione e partenza</p>
            </Field>
            <Field label="Fattore gruppo">
              <input className="w-full mt-1 rounded-xl border p-2 bg-gray-50" value={fGroup.toFixed(2)} readOnly />
            </Field>
            <Field label="Fattore lead‑time">
              <input className="w-full mt-1 rounded-xl border p-2 bg-gray-50" value={fLead.toFixed(2)} readOnly />
            </Field>
          </div>
        </section>

        <section className="bg-white rounded-2xl shadow p-5">
          <h2 className="text-lg font-semibold mb-4">Risultati</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <KPI label="Costi totali" value={fmtMoney(costsTotal)} />
            <KPI label="Prezzo base / persona" value={fmtMoney(prezzoBasePP)} />
            <KPI label="Prezzo consigliato / persona" value={fmtMoney(prezzoConsPP)} />
            <KPI label="Ricavi totali stimati" value={fmtMoney(ricaviTotali)} />
            <KPI label="Margine assoluto stimato" value={fmtMoney(margineAss)} />
            <KPI label="Margine % stimata" value={(marginePerc * 100).toFixed(1) + "%"} />
          </div>
        </section>

        <section className="bg-white rounded-2xl shadow p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Tabella scenari • Tutti i margini</h2>
            <small className="text-gray-500">Varia per #moto (6‑12) e stagione (bassa/alta)</small>
          </div>
          <div className="overflow-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <Th>Stagione</Th>
                  <Th># Moto</Th>
                  <Th>Prezzo / persona</Th>
                  <Th>Ricavi totali</Th>
                  <Th>Margine assoluto</Th>
                  <Th>Margine %</Th>
                </tr>
              </thead>
              <tbody>
                {scenarioRows.map((r) => (
                  <tr key={r.key} className="border-b last:border-0">
                    <Td className="capitalize">{r.stagione}</Td>
                    <Td>{r.moto}</Td>
                    <Td>{fmtMoney(r.prezzoPP)}</Td>
                    <Td>{fmtMoney(r.ricavi)}</Td>
                    <Td>{fmtMoney(r.margineAss)}</Td>
                    <Td>{(r.marginePerc * 100).toFixed(1)}%</Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="text-xs text-gray-500 px-1">
          <p>Formula: Prezzo consigliato / persona = (CostiTotali × (1 + MargineTarget) ÷ N_Moto) × Fstagione × FleetTime × Fgruppo</p>
          <p>Suggerimento: aggiorna periodicamente i fattori in base ai risultati reali e allo storico.</p>
        </section>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-sm text-gray-700">{label}</label>
      {children}
    </div>
  );
}

function KPI({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border p-4 bg-gray-50">
      <div className="text-xs text-gray-500">{label}</div>
      <div className="text-lg font-semibold mt-1">{value}</div>
    </div>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return <th className="text-left font-semibold px-3 py-2">{children}</th>;
}
function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={"px-3 py-2 " + className}>{children}</td>;
}
