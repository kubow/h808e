<script>
  import { onDestroy, onMount } from "svelte";
  import Ribbon from "$lib/Ribbon.svelte";
  import { getAllGeocentricLongitudes } from "$lib/planetPositions";
  import { getMoonData } from "$lib/moonPhase";

  const REFRESH_MS = 60_000;

  let now = $state(new Date());
  let timer;

  let planets = $derived(getAllGeocentricLongitudes(now));
  let moon = $derived(getMoonData(now));

  function roundTo(value, places = 1) {
    const power = 10 ** places;
    return Math.round(value * power) / power;
  }

  onMount(() => {
    timer = setInterval(() => {
      now = new Date();
    }, REFRESH_MS);
  });

  onDestroy(() => {
    clearInterval(timer);
  });
</script>

<svelte:head>
  <title>Tools | Planets</title>
</svelte:head>

<section class="page">
  <Ribbon
    kicker={[{ label: "Tools" }]}
    title="Planets"
    back={{ href: "/tools", label: "Tools" }}
  >
    <div class="hero-meta">
      <span>Computed for</span>
      <strong>{now.toUTCString()}</strong>
    </div>
  </Ribbon>

  <p class="note">
    Geocentric ecliptic longitude for each planet, computed right now from
    Keplerian orbital elements - no dataset file involved. Accurate to
    roughly 1 arcminute for 1800-2050 AD. For the deep-history view (BC/AD
    ranges), see the <a href="/tools/astro">astro tool</a>, which reads
    precomputed data instead since no cheap formula holds up over millennia.
  </p>

  <section class="panel">
    <h2>Moon</h2>
    <div class="moon-row">
      <img src={moon.image} alt={moon.name} class="moon-icon" />
      <div class="moon-copy">
        <strong>{moon.name}</strong>
        <span>{moon.isWaxing ? "Waxing" : "Waning"} - {roundTo(moon.illumination)}% illuminated</span>
        <span>Lunar age {roundTo(moon.lunarAge, 2)} days</span>
      </div>
    </div>
  </section>

  <section class="panel">
    <h2>Planets</h2>
    <div class="planet-grid">
      {#each planets as planet}
        <div class="planet-card">
          <span class="planet-name">{planet.label}</span>
          <span class="planet-longitude">{roundTo(planet.longitude, 2)}&deg;</span>
          <span class="planet-sign">{planet.sign}</span>
        </div>
      {/each}
    </div>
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

  h2 {
    margin: 0;
  }

  .note {
    margin: 0;
    padding: 0 0.2rem;
    font-size: 0.9rem;
    opacity: 0.8;
  }

  .note a {
    color: inherit;
  }

  .hero-meta {
    display: grid;
    justify-items: end;
    gap: 0.15rem;
    white-space: nowrap;
  }

  .hero-meta span {
    font-size: var(--font-size-1);
    opacity: 0.68;
  }

  .moon-row {
    display: flex;
    align-items: center;
    gap: 1rem;
  }

  .moon-icon {
    width: 3.5rem;
    height: 3.5rem;
  }

  .moon-copy {
    display: grid;
    gap: 0.2rem;
  }

  .planet-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
    gap: 0.75rem;
  }

  .planet-card {
    display: grid;
    gap: 0.3rem;
    padding: 0.9rem;
    border-radius: var(--radius);
    background: color-mix(in srgb, var(--component-foreground) 6%, transparent);
  }

  .planet-name {
    font-size: var(--font-size-1);
    text-transform: uppercase;
    letter-spacing: 0;
    opacity: 0.68;
  }

  .planet-longitude {
    font-size: 1.4rem;
    font-variant-numeric: tabular-nums;
  }

  .planet-sign {
    font-size: var(--font-size-1);
    opacity: 0.72;
  }

  @media (max-width: 720px) {
    .hero-meta {
      justify-items: start;
    }
  }
</style>
