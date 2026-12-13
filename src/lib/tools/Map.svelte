<script>
  import Button from "$lib/ui/Button.svelte";
  import Card from "$lib/ui/Card.svelte";
  import Stat from "$lib/ui/Stat.svelte";
  import { t } from "$lib/i18n";

  const MAP_URL =
    "https://umap.openstreetmap.fr/en/map/czech_places_435461?scaleControl=false&miniMap=false&scrollWheelZoom=false&zoomControl=true&allowEdit=false&moreControl=true&searchControl=null&tilelayersControl=null&embedControl=null&datalayersControl=true&onLoadPanel=undefined&captionBar=false";

  let embedLoaded = $state(false);
  let topologySummary = $state(null);
  let topologyLoading = $state(false);
  let topologyError = $state(false);

  async function loadTopologySummary() {
    if (topologyLoading || topologySummary) return;

    topologyLoading = true;
    topologyError = false;

    try {
      const module = await import("$lib/store/model.json");
      const topology = module.default;
      const collections = Object.entries(topology.objects ?? {});

      topologySummary = {
        collections: collections.length,
        geometries: collections.reduce((total, [, collection]) => total + (collection.geometries?.length ?? 0), 0),
        arcs: topology.arcs?.length ?? 0,
      };
    } catch {
      topologyError = true;
    } finally {
      topologyLoading = false;
    }
  }
</script>

<div class="map-tool">
  <Card class="map-card" variant="panel" padding="none">
    {#if embedLoaded}
      <iframe
        title={$t("map_title")}
        loading="lazy"
        referrerpolicy="no-referrer-when-downgrade"
        allowfullscreen
        src={MAP_URL}
      ></iframe>
    {:else}
      <div class="map-placeholder">
        <div class="intro">
          <p class="ui-eyebrow">{$t("map_source")}</p>
          <p class="lead">{$t("map_title")}</p>
          <p class="ui-muted">{$t("map_privacy")}</p>
        </div>
        <div class="actions">
          <Button onclick={() => (embedLoaded = true)}>{$t("map_load")}</Button>
          <Button variant="outline" href={MAP_URL} target="_blank">{$t("map_open_full")}</Button>
        </div>
      </div>
    {/if}
  </Card>

  <aside class="side">
    <Card variant="panel" eyebrow={$t("map_local_data")} title={$t("map_topology")}>
      <div class="side-body">
        {#if topologySummary}
          <div class="stats">
            <Stat label={$t("map_collections")} value={topologySummary.collections} />
            <Stat label={$t("map_geometries")} value={topologySummary.geometries} />
            <Stat label={$t("map_arcs")} value={topologySummary.arcs} />
          </div>
        {:else}
          <p class="ui-muted">{$t("map_deferred")}</p>
        {/if}

        {#if topologyError}
          <p class="ui-error">{$t("map_load_error")}</p>
        {/if}

        <Button variant="outline" size="sm" disabled={topologyLoading || Boolean(topologySummary)} onclick={loadTopologySummary}>
          {topologyLoading ? $t("tool_working") : topologySummary ? $t("tool_loaded") : $t("map_load_summary")}
        </Button>
      </div>
    </Card>
  </aside>
</div>

<style>
  /* the map takes the whole height of the popup body, the summary sits beside it */
  .map-tool {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(16rem, 20rem);
    gap: 1rem;
    min-height: min(100%, 52rem);
  }

  .map-tool :global(.map-card) {
    display: grid;
    min-height: 24rem;
    overflow: hidden;
  }

  iframe {
    display: block;
    width: 100%;
    height: 100%;
    min-height: 24rem;
    border: 0;
  }

  /* grid paper standing in for the map until it is loaded */
  .map-placeholder {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 1rem;
    padding: clamp(1rem, 3vw, 2rem);
    background:
      linear-gradient(90deg, var(--border-subtle) 1px, transparent 1px),
      linear-gradient(var(--border-subtle) 1px, transparent 1px);
    background-size: 42px 42px;
  }

  .intro {
    display: grid;
    gap: 0.3rem;
    max-width: 30rem;
  }

  .lead {
    font-size: clamp(1.35rem, 2vw, 1.8rem);
    font-weight: 700;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .side-body {
    display: grid;
    gap: 0.75rem;
    justify-items: start;
  }

  .stats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.5rem;
    width: 100%;
  }

  p {
    margin: 0;
  }

  @media (max-width: 920px) {
    .map-tool {
      grid-template-columns: 1fr;
    }
  }
</style>
