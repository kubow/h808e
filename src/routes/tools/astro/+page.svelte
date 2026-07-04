<script>
  import { untrack } from "svelte";
  import { base } from "$app/paths";
  import Ribbon from "$lib/Ribbon.svelte";
  import "dygraphs/dist/dygraph.css";

  const series = [
    { id: "jup_lon", label: "Jupiter", color: "#f7b267" },
    { id: "sat_lon", label: "Saturn", color: "#f4845f" },
    { id: "urn_lon", label: "Uranus", color: "#6fd6ff" },
    { id: "npt_lon", label: "Neptune", color: "#5b6ee1" },
    { id: "plt_lon", label: "Pluto", color: "#c86bfa" },
  ];

  const LONG_RANGE_DATASETS = [
    { id: "BC2", label: "10000-5000 BC", file: "planets_BC2.csv" },
    { id: "BC1", label: "5000-0 BC", file: "planets_BC1.csv" },
    { id: "AD1", label: "1-5000 AD", file: "planets_AD1.csv" },
    { id: "AD2", label: "5001-10000 AD", file: "planets_AD2.csv" },
  ];

  // Quick jumps into a dataset with the range selector pre-zoomed, rather
  // than a separate file - 2000-2050 is just a window inside AD1.
  const PRESET_RANGES = [
    { id: "2000-2050", label: "2000-2050 AD", dataset: "AD1", window: [2000, 2050] },
  ];

  let selectedDataset = $state(LONG_RANGE_DATASETS[2].id); // 1-5000 AD
  let dateWindow = $state(null);
  let dygraphVisible = $state(series.map(() => true));
  let dygraphChart;
  let dygraphInstance;

  function selectDataset(id) {
    dateWindow = null;
    if (selectedDataset === id) {
      dygraphInstance?.updateOptions({ dateWindow: null });
    } else {
      selectedDataset = id;
    }
  }

  function selectPreset(preset) {
    dateWindow = preset.window;
    if (selectedDataset === preset.dataset) {
      dygraphInstance?.updateOptions({ dateWindow: preset.window });
    } else {
      selectedDataset = preset.dataset;
    }
  }

  $effect(() => {
    const dataset = LONG_RANGE_DATASETS.find((option) => option.id === selectedDataset);
    let cancelled = false;

    (async () => {
      const { default: Dygraph } = await import("dygraphs");
      if (cancelled) return;

      dygraphInstance?.destroy();
      dygraphInstance = new Dygraph(dygraphChart, `${base}/data/planets/${dataset.file}`, {
        showRangeSelector: true,
        rangeSelectorHeight: 40,
        colors: series.map((option) => option.color),
        visibility: untrack(() => dygraphVisible),
        dateWindow: untrack(() => dateWindow),
        legend: "follow",
        labelsSeparateLines: true,
        xlabel: "Year",
        ylabel: "Geocentric longitude (°)",
      });
    })();

    return () => {
      cancelled = true;
      dygraphInstance?.destroy();
      dygraphInstance = undefined;
    };
  });

  function toggleDygraphSeries(index) {
    dygraphVisible[index] = !dygraphVisible[index];
    dygraphInstance?.setVisibility(index, dygraphVisible[index]);
  }
</script>

<svelte:head>
  <title>Tools | Astronomy</title>
</svelte:head>

<section class="page">
  <Ribbon
    kicker={[{ label: "Tools" }]}
    title="Astronomy"
    back={{ href: "/tools", label: "Tools" }}
  />

  <p class="note">
    Historical planet longitude data from precomputed datasets. For live
    positions computed right now instead, see the <a href="/tools/planets">planets tool</a>.
  </p>

  <section class="panel">
    <div class="panel-head">
      <div>
        <h2>Long-range explorer</h2>
        <p>
          20,000 years of monthly longitude data across four datasets, with a
          Dygraphs range selector for scrubbing and zooming. Pick a range and
          the planets to plot.
        </p>
      </div>
      <div class="series-switcher">
        {#each PRESET_RANGES as preset}
          <button
            type="button"
            class:active={selectedDataset === preset.dataset && dateWindow === preset.window}
            onclick={() => selectPreset(preset)}
          >
            {preset.label}
          </button>
        {/each}
        {#each LONG_RANGE_DATASETS as dataset}
          <button
            type="button"
            class:active={selectedDataset === dataset.id && !dateWindow}
            onclick={() => selectDataset(dataset.id)}
          >
            {dataset.label}
          </button>
        {/each}
      </div>
    </div>

    <div class="series-switcher">
      {#each series as option, index}
        <button
          type="button"
          class:active={dygraphVisible[index]}
          style={`--swatch: ${option.color}`}
          onclick={() => toggleDygraphSeries(index)}
        >
          <span class="swatch"></span>
          {option.label}
        </button>
      {/each}
    </div>

    <div class="dygraph-shell" bind:this={dygraphChart}></div>

    <p class="hint">
      Source: `static/data/planets/{LONG_RANGE_DATASETS.find((d) => d.id === selectedDataset)?.file}`,
      a ~2.5MB CSV derived from the matching 30MB JSON via `npm run data:planets:csv`
      - fetched by Dygraphs directly, never bundled or imported.
    </p>
  </section>
</section>

<style>
  .page {
    display: grid;
    gap: 1.5rem;
    padding: 1.5rem;
  }

  .panel {
    display: grid;
    gap: 1rem;
    padding: 1.25rem;
    border-radius: var(--radius);
    color: var(--component-foreground);
    background: var(--component-background);
    box-shadow: inset 0 0 0 1px var(--border-subtle);
  }

  h2,
  p {
    margin: 0;
  }

  .panel-head {
    display: grid;
    gap: 1rem;
  }

  .series-switcher {
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
  }

  .series-switcher button {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    border: 0;
    border-radius: var(--radius);
    padding: 0.55rem 0.9rem;
    color: var(--component-foreground);
    background: color-mix(in srgb, var(--component-foreground) 8%, transparent);
    cursor: pointer;
    font: inherit;
    opacity: 0.5;
  }

  .series-switcher button.active {
    background: color-mix(in srgb, var(--menu-background) 18%, transparent);
    opacity: 1;
  }

  .swatch {
    display: inline-block;
    width: 0.65rem;
    height: 0.65rem;
    border-radius: 50%;
    background: var(--swatch);
  }

  .dygraph-shell {
    min-height: 22rem;
    padding: 1rem;
    border-radius: var(--radius);
    background: hsl(var(--card));
  }

  .hint {
    margin: 0;
    font-size: 0.8rem;
    opacity: 0.64;
  }

  .note {
    padding: 0 0.2rem;
    font-size: 0.9rem;
    opacity: 0.8;
  }

  .note a {
    color: inherit;
  }

</style>
