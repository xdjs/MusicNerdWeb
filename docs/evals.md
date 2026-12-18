# LLM evals — contract

> **History (#1778).** Evals run in [MusicNerdAPI](https://github.com/xdjs/MusicNerdAPI), beside the
> code that calls the models. The files and the workflow described here are deleted.

A benchmark every model or workflow change runs through before it ships, so "this model is
good" is a number against a pinned baseline rather than a read of one artist. Asked for by
Carl at the [2026-09-22 standup](rnd/transcripts/2026-09-22-standup-6c8487105fdd.md)
(00:04:59); delivery is tracked on
[#1329](https://github.com/xdjs/MusicNerdWeb/issues/1329). The sites being measured and their
budgets are in [llm.md](llm.md); the model *choice* stays on
[#1259](https://github.com/xdjs/MusicNerdWeb/issues/1259).

> **Decision 2026-09-22 (Sweetman, on the call and on #1329).** Evals run **on demand, never
> on every push**: they spend model tokens, and a suite that runs on every PR becomes expensive
> noise (Recoup added one in January 2026 and removed it two weeks later). They run at decision
> points: a model swap, a prompt change, a research-flow change. **[Braintrust](https://www.braintrust.dev/)**
> holds the datasets and experiments; nothing else was clearly better for this stack, and the
> team knows it from Recoup.

## What a suite is

One file `evals/<suite>.eval.ts`, one Braintrust `Eval("music-nerd", …)` call: a **dataset**
(inputs with expected values), a **task** (the code under test) and **scorers**. The task calls
the app's own functions, never HTTP: the same wrapper the routes use
(`src/server/lib/ai/generateText.ts`), or the same research functions the workers use. No preview
URL, no login, and the suite survives the research endpoint moving to another repo.

| Piece | Where | Rule |
| --- | --- | --- |
| Suite | `evals/<suite>.eval.ts` | One `Eval` per file; the file name is the suite name and the workflow's `suite` option. |
| Scorer | `src/lib/evals/scorers/score<Thing>.ts` | Pure: domain values in, `Score` out (`{ name, score: 0–1, metadata }`), with the evidence for the number in `metadata`. One exported function per file, named after it, with a test in `__tests__/`. The eval file adapts Braintrust's `{ input, output, expected }` into the scorer's arguments. |
| Dataset | `src/lib/evals/<suite>Cases.ts` | Hand-verified cases as data, with a note per case saying what it tests. |
| Task adapter | `src/server/utils/evals/<verb><Thing>.ts` | Server I/O: reads real data and calls the code under test. The only files that know where that code lives and how the page reads its results. One function per file, with a test that mocks the database and the pipeline. |
| Experiment name | `src/lib/evals/experimentName.ts` | `<suite> · <model> · <short sha>`. |

**Deterministic scorers first.** Research has ground truth (handles, namesakes, where a profile
URL was stored); Ask has structure (citation markers, a four-item schema, a time budget). Those
score for free and catch most regressions. An LLM judge is used only where the question is prose
quality, and always through the gateway on the wrapper's default model so judge spend lands in
the same budget as production.

Scorers in the repo:

| Scorer | Scores | Used by |
| --- | --- | --- |
| `scoreExactMatch` | output equals expected after trimming | smoke |
| `scoreWithinBudget` | the call finished inside the site's timeout ([llm.md](llm.md)) | ask, about |
| `scoreCitations` | citation markers resolve to sources the answer was given, read as the route reads them | ask |

## The model under test

The model is the wrapper's default in `src/server/lib/ai/models.ts` (`MODEL_FLASH` today;
[#1324](https://github.com/xdjs/MusicNerdWeb/pull/1324) renames it `MODEL_DEFAULT`) at the commit
that ran. There is no runtime switch: to compare models, run the suite on two branches and compare
the two experiments in Braintrust. The experiment name and metadata (`suite`, `model`, `sha`)
record which was which.

## Baselines

Each suite has a **baseline experiment** on `google/gemini-2.5-flash` at the commit that landed
the suite, linked from #1329. A change is judged by comparing its experiment to that baseline in
Braintrust's experiment diff, and the diff link goes on the PR that makes the change. A baseline
is an experiment, not a number in a doc.

## Running

**GitHub Actions**, the normal way: the **Evals** workflow (`.github/workflows/evals.yml`),
*Run workflow*, pick the branch and the `suite`. One run at a time (a concurrency group). Secrets
it reads: `BRAINTRUST_API_KEY` and `AI_GATEWAY_API_KEY`. Names only here; nothing in this repo
holds a value.

**Locally**, for whoever has the same variables in `.env.local`:

```bash
npm run eval -- evals/smoke.eval.ts
```

`braintrust eval` bundles the file with esbuild (path aliases from `tsconfig.json`), runs it,
and prints the experiment link. The script passes `--external-packages=next` because the
research path imports `next/server`, which esbuild cannot bundle; anything else the suites
reach is bundled. `--no-send-logs` runs a suite without recording an experiment; `--list`
bundles and loads every suite without running one, which is the cheap check that a new
import still works outside Next.

Run the **smoke** suite first after touching the runner, the gateway credential or the
Braintrust credential: one model call, scored without a model, proving the wiring and nothing
about quality.

## Suites

> **Removed 2026-12-16 ([#1628](https://github.com/xdjs/MusicNerdWeb/issues/1628)).** The `research`
> suite measured this repository's old copy of the research code. Research runs in MusicNerdAPI, so a
> new research suite belongs there. The cases and scorers are in git history before this change.

| Suite | Data | Scorers | Status |
| --- | --- | --- | --- |
| `smoke` | one fixed prompt | `scoreExactMatch` | in this PR |
| `ask`, `about` | Dutchyyy own-source and open-web questions; About regeneration | `scoreCitations`, `scoreWithinBudget`, one judge each | #1329 row 3 |

A site not listed gets a suite when its flow changes, in the PR that changes it. No suite is
written ahead of a change.
