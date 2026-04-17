"use client";

import { useMemo, useState } from "react";

type ProviderName = "admetlab3" | "rdkit" | "molmim_qed";

type PredictResponse = {
  canonical_smiles: string;
  providers_used: ProviderName[];
  admet: Record<string, unknown>;
  scores: Record<string, unknown>;
  warnings: string[];
  raw?: Record<string, unknown> | null;
};

export default function Home() {
  const [smiles, setSmiles] = useState<string>("CC(=O)OC1=CC=CC=C1C(=O)O");
  const [providers, setProviders] = useState<Record<ProviderName, boolean>>({
    admetlab3: true,
    rdkit: true,
    molmim_qed: false,
  });
  const [returnIntermediates, setReturnIntermediates] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PredictResponse | null>(null);

  const selectedProviders = useMemo(() => {
    return (Object.keys(providers) as ProviderName[]).filter((p) => providers[p]);
  }, [providers]);

  async function runPrediction() {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const resp = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          smiles,
          options: {
            providers: selectedProviders,
            return_intermediates: returnIntermediates,
          },
        }),
      });

      if (!resp.ok) {
        const text = await resp.text();
        throw new Error(text || `Request failed with status ${resp.status}`);
      }

      const data = (await resp.json()) as PredictResponse;
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col flex-1 items-center justify-start bg-zinc-50 text-zinc-950 dark:bg-black dark:text-zinc-50">
      <main className="flex w-full max-w-4xl flex-col gap-6 px-6 py-10">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">Molecule Safety Screener</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Hybrid ADMET pipeline: ADMETlab 3.0 (optional), RDKit descriptors (optional), and
            scoring hooks.
          </p>
        </header>

        <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <div className="flex flex-col gap-3">
            <label className="text-sm font-medium">SMILES</label>
            <textarea
              value={smiles}
              onChange={(e) => setSmiles(e.target.value)}
              className="min-h-24 w-full rounded-lg border border-zinc-200 bg-transparent p-3 text-sm outline-none focus:ring-2 focus:ring-zinc-400 dark:border-zinc-800 dark:focus:ring-zinc-600"
              placeholder="Paste SMILES here"
            />

            <div className="flex flex-col gap-2">
              <div className="text-sm font-medium">Providers</div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {(Object.keys(providers) as ProviderName[]).map((p) => (
                  <label
                    key={p}
                    className="flex items-center gap-2 rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800"
                  >
                    <input
                      type="checkbox"
                      checked={providers[p]}
                      onChange={(e) => setProviders((prev) => ({ ...prev, [p]: e.target.checked }))}
                    />
                    <span className="font-medium">{p}</span>
                  </label>
                ))}
              </div>

              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={returnIntermediates}
                  onChange={(e) => setReturnIntermediates(e.target.checked)}
                />
                Return raw provider outputs
              </label>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={runPrediction}
                disabled={loading || selectedProviders.length === 0}
                className="rounded-lg bg-zinc-950 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-black"
              >
                {loading ? "Running..." : "Run ADMET"}
              </button>
              <div className="text-xs text-zinc-600 dark:text-zinc-400">
                Backend: <span className="font-mono">via /api/predict</span>
              </div>
            </div>

            {error ? (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900 dark:border-red-900/40 dark:bg-red-950/40 dark:text-red-100">
                {error}
              </div>
            ) : null}
          </div>
        </section>

        {result ? (
          <section className="grid grid-cols-1 gap-4">
            <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
              <div className="text-sm text-zinc-600 dark:text-zinc-400">Canonical SMILES</div>
              <div className="mt-1 break-all font-mono text-sm">{result.canonical_smiles}</div>
              <div className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">Providers used</div>
              <div className="mt-1 font-mono text-sm">{result.providers_used.join(", ")}</div>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
              <div className="text-sm font-medium">Scores</div>
              <pre className="mt-2 overflow-auto rounded-lg bg-zinc-50 p-3 text-xs dark:bg-black">
                {JSON.stringify(result.scores, null, 2)}
              </pre>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
              <div className="text-sm font-medium">ADMET</div>
              <pre className="mt-2 overflow-auto rounded-lg bg-zinc-50 p-3 text-xs dark:bg-black">
                {JSON.stringify(result.admet, null, 2)}
              </pre>
            </div>

            {result.warnings?.length ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 shadow-sm dark:border-amber-900/40 dark:bg-amber-950/40">
                <div className="text-sm font-medium">Warnings</div>
                <ul className="mt-2 list-disc pl-5 text-sm">
                  {result.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            {returnIntermediates && result.raw ? (
              <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
                <div className="text-sm font-medium">Raw</div>
                <pre className="mt-2 overflow-auto rounded-lg bg-zinc-50 p-3 text-xs dark:bg-black">
                  {JSON.stringify(result.raw, null, 2)}
                </pre>
              </div>
            ) : null}
          </section>
        ) : null}
      </main>
    </div>
  );
}
