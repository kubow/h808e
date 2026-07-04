<script>
  import Ribbon from "$lib/Ribbon.svelte";
  import Button from "$lib/ui/Button.svelte";
  import Card from "$lib/ui/Card.svelte";

  const MAP_URL =
    "https://umap.openstreetmap.fr/en/map/czech_places_435461?scaleControl=false&miniMap=false&scrollWheelZoom=false&zoomControl=true&allowEdit=false&moreControl=true&searchControl=null&tilelayersControl=null&embedControl=null&datalayersControl=true&onLoadPanel=undefined&captionBar=false";

  let embedLoaded = $state(false);
  let topologySummary = $state(null);
  let topologyLoading = $state(false);
  let topologyError = $state("");

  function loadEmbed() {
    embedLoaded = true;
  }

  async function loadTopologySummary() {
    if (topologyLoading || topologySummary) return;

    topologyLoading = true;
    topologyError = "";

    try {
      const module = await import("$lib/store/model.json");
      const topology = module.default;
      const collections = Object.entries(topology.objects ?? {});
      const geometryCount = collections.reduce(
        (total, [, collection]) => total + (collection.geometries?.length ?? 0),
        0
      );

      topologySummary = {
        collections: collections.length,
        geometries: geometryCount,
        arcs: topology.arcs?.length ?? 0,
      };
    } catch (error) {
      topologyError = error.message || "Unable to load topology data.";
    } finally {
      topologyLoading = false;
    }
  }
</script>

<svelte:head>
  <title>Tools | Maps</title>
</svelte:head>

<section class="page">
  <Ribbon
    kicker={[{ label: "Tools" }]}
    title="Maps"
    back={{ href: "/tools", label: "Tools" }}
  />

  <div class="layout">
    <Card class="map-card" variant="panel" padding="none">
      <div class="map-shell">
        {#if embedLoaded}
          <iframe
            title="Czech places map"
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
            allowfullscreen
            src={MAP_URL}
          ></iframe>
        {:else}
          <div class="map-placeholder">
            <div>
              <p class="eyebrow">External Map</p>
              <h2>Czech Places</h2>
            </div>
            <div class="map-actions">
              <Button onclick={loadEmbed}>Load Map</Button>
              <Button variant="outline" href={MAP_URL} target="_blank">Open Full Map</Button>
            </div>
          </div>
        {/if}
      </div>
    </Card>

    <aside class="sidebar">
      <Card class="info-card" variant="panel">
        <div>
          <p class="eyebrow">Local Data</p>
          <h2>Topology Model</h2>
        </div>

        {#if topologySummary}
          <dl class="stats">
            <div>
              <dt>Collections</dt>
              <dd>{topologySummary.collections}</dd>
            </div>
            <div>
              <dt>Geometries</dt>
              <dd>{topologySummary.geometries}</dd>
            </div>
            <div>
              <dt>Arcs</dt>
              <dd>{topologySummary.arcs}</dd>
            </div>
          </dl>
        {:else}
          <p class="muted">Deferred until requested.</p>
        {/if}

        {#if topologyError}
          <p class="error">{topologyError}</p>
        {/if}

        <Button variant="outline" disabled={topologyLoading || topologySummary} onclick={loadTopologySummary}>
          {topologyLoading ? "Loading..." : topologySummary ? "Loaded" : "Load Summary"}
        </Button>
      </Card>

      <Card class="info-card" variant="panel">
        <div>
          <p class="eyebrow">Renderer</p>
          <h2>D3 Experiment</h2>
        </div>
        <p class="muted">Disabled: missing renderer libraries.</p>
      </Card>
    </aside>
  </div>
</section>

<style>
  .page {
    display: grid;
    gap: 1.5rem;
    padding: 1.5rem;
  }

  .layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(18rem, 24rem);
    gap: 1rem;
    align-items: start;
  }

  :global(.map-card),
  :global(.info-card) {
    min-width: 0;
  }

  .map-shell {
    position: relative;
    min-height: clamp(24rem, 64vh, 46rem);
    overflow: hidden;
    border-radius: var(--radius);
    background:
      linear-gradient(90deg, color-mix(in srgb, hsl(var(--primary)) 14%, transparent) 1px, transparent 1px),
      linear-gradient(color-mix(in srgb, hsl(var(--primary)) 12%, transparent) 1px, transparent 1px),
      color-mix(in srgb, var(--component-background) 88%, hsl(var(--primary)) 12%);
    background-size: 42px 42px;
  }

  iframe {
    width: 100%;
    height: clamp(24rem, 64vh, 46rem);
    border: 0;
    display: block;
  }

  .map-placeholder {
    min-height: inherit;
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 1rem;
    padding: clamp(1rem, 3vw, 2rem);
    color: var(--component-foreground);
    background: linear-gradient(
      135deg,
      transparent 0 48%,
      color-mix(in srgb, hsl(var(--accent)) 28%, transparent) 48% 52%,
      transparent 52%
    );
  }

  .map-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 0.5rem;
  }

  .sidebar,
  :global(.info-card) {
    display: grid;
    gap: 1rem;
  }

  h2,
  p,
  dl {
    margin: 0;
  }

  h2 {
    font-size: clamp(1.35rem, 2vw, 2rem);
    letter-spacing: 0;
  }

  .eyebrow {
    color: hsl(var(--primary));
    font-size: var(--font-size-1);
    font-weight: 750;
    text-transform: uppercase;
  }

  .muted {
    color: color-mix(in srgb, var(--component-foreground) 68%, transparent);
    line-height: 1.55;
  }

  .error {
    color: hsl(var(--destructive));
  }

  .stats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.5rem;
  }

  .stats div {
    display: grid;
    gap: 0.25rem;
    padding: 0.75rem;
    border-radius: calc(var(--radius) - 0.2rem);
    background: color-mix(in srgb, var(--component-foreground) 6%, transparent);
  }

  dt {
    color: color-mix(in srgb, var(--component-foreground) 58%, transparent);
    font-size: var(--font-size-0);
  }

  dd {
    margin: 0;
    font-size: var(--font-size-4);
    font-weight: 750;
  }

  @media (max-width: 920px) {
    .page {
      padding: 1rem;
    }

    .layout {
      grid-template-columns: 1fr;
    }

    .map-placeholder {
      align-items: flex-start;
      flex-direction: column;
      justify-content: flex-end;
    }

    .map-actions {
      justify-content: flex-start;
    }
  }

  @media (max-width: 520px) {
    .stats {
      grid-template-columns: 1fr;
    }
  }
</style>
