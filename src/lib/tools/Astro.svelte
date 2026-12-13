<script>
  import { toolHref } from "$lib/tools";
  import { untrack } from "svelte";
  import { base } from "$app/paths";
  import "dygraphs/dist/dygraph.css";
  import Button from "$lib/ui/Button.svelte";
  import Card from "$lib/ui/Card.svelte";
  import { link, t } from "$lib/i18n";

  const series = [
    { id: "jup_lon", key: "planet_jupiter", color: "#f7b267" },
    { id: "sat_lon", key: "planet_saturn", color: "#f4845f" },
    { id: "urn_lon", key: "planet_uranus", color: "#6fd6ff" },
    { id: "npt_lon", key: "planet_neptune", color: "#5b6ee1" },
    { id: "plt_lon", key: "planet_pluto", color: "#c86bfa" },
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
        xlabel: untrack(() => $t("astro_axis_year")),
        ylabel: untrack(() => $t("astro_axis_longitude")),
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

<div class="astro-tool">
  <Card variant="panel" padding="md" class="chart-card">
    <div class="controls">
      <div class="group" role="group" aria-label={$t("astro_range")}>
        {#each PRESET_RANGES as preset}
          <Button
            variant="secondary"
            size="sm"
            pressed={selectedDataset === preset.dataset && dateWindow === preset.window}
            onclick={() => selectPreset(preset)}
          >{preset.label}</Button>
        {/each}
        {#each LONG_RANGE_DATASETS as dataset}
          <Button
            variant="secondary"
            size="sm"
            pressed={selectedDataset === dataset.id && !dateWindow}
            onclick={() => selectDataset(dataset.id)}
          >{dataset.label}</Button>
        {/each}
      </div>

      <div class="group" role="group" aria-label={$t("astro_series")}>
        {#each series as option, index}
          <Button variant="outline" size="sm" pressed={dygraphVisible[index]} onclick={() => toggleDygraphSeries(index)}>
            <span class="swatch" style={`--swatch: ${option.color}`}></span>
            {$t(option.key)}
          </Button>
        {/each}
      </div>
    </div>

    <!-- Dygraphs draws dark text on a light plot, so the plot keeps a light frame -->
    <div class="dygraph-frame"><div class="dygraph-shell" bind:this={dygraphChart}></div></div>
  </Card>

  <p class="ui-muted">
    {$t("astro_note")}
    <a href={$link(toolHref("planets"))}>{$t("astro_see_planets")}</a>
  </p>
</div>

<style>
  .astro-tool {
    display: grid;
    grid-template-rows: 1fr auto;
    gap: 0.75rem;
    min-height: min(100%, 48rem);
  }

  .astro-tool :global(.chart-card) {
    display: grid;
    grid-template-rows: auto 1fr;
    gap: 0.75rem;
  }

  .controls {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0.75rem;
  }

  .group {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }

  .swatch {
    display: inline-block;
    width: 0.65rem;
    height: 0.65rem;
    border-radius: 50%;
    background: var(--swatch);
  }

  .dygraph-frame {
    min-height: 24rem;
    padding: 1rem;
    border-radius: calc(var(--radius) - 0.15rem);
    color: rgb(15 23 42);
    background: rgb(255 255 255 / 0.92);
  }

  .dygraph-shell {
    height: 100%;
    min-height: 22rem;
  }
</style>
