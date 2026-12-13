<script>
  import { toolHref } from "$lib/tools";
  import { onDestroy, onMount } from "svelte";
  import { getAllGeocentricLongitudes } from "$lib/planetPositions";
  import { getMoonData } from "$lib/moonPhase";
  import Card from "$lib/ui/Card.svelte";
  import Stat from "$lib/ui/Stat.svelte";
  import { intlLocale, link, t } from "$lib/i18n";

  // names of the signs as returned by planetPositions, in `language` as zodiac_<sign>
  const sign = (name) => `zodiac_${name.toLowerCase()}`;

  const REFRESH_MS = 60_000;

  let now = $state(new Date());
  let timer;

  let planets = $derived(getAllGeocentricLongitudes(now));
  let moon = $derived(getMoonData(now));
  let computedAt = $derived(
    new Intl.DateTimeFormat($intlLocale, { dateStyle: "long", timeStyle: "short", timeZone: "UTC" }).format(now)
  );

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

<div class="planets-tool">
  <div class="top">
    <Card variant="panel" eyebrow={$t("planets_moon")} title={$t(`moon_phase_${moon.phaseIndex}`)} class="moon">
      <div class="moon-row">
        <img src={moon.image} alt="" class="moon-icon" />
        <div class="moon-stats">
          <Stat label={$t("planets_illumination")} value={`${roundTo(moon.illumination)} %`} note={$t(moon.isWaxing ? "planets_waxing" : "planets_waning")} />
          <Stat label={$t("planets_lunar_age")} value={$t("planets_days", { n: roundTo(moon.lunarAge, 2) })} />
        </div>
      </div>
    </Card>

    <div class="about">
      <Stat label={$t("planets_computed_for")} value={`${computedAt} UTC`} />
      <p class="ui-muted">
        {$t("planets_note")}
        <a href={$link(toolHref("astro"))}>{$t("planets_see_astro")}</a>
      </p>
    </div>
  </div>

  <Card variant="panel" title={$t("planet")} eyebrow={$t("planets_longitude")}>
    <div class="planet-grid">
      {#each planets as planet (planet.id)}
        <Stat label={$t(`planet_${planet.id}`)} value={`${roundTo(planet.longitude, 2)}°`} note={$t(sign(planet.sign))} />
      {/each}
    </div>
  </Card>
</div>

<style>
  .planets-tool {
    display: grid;
    gap: 1rem;
    align-content: start;
  }

  .top {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 1rem;
  }

  .about {
    display: grid;
    gap: 0.75rem;
    align-content: start;
  }

  .moon-row {
    display: flex;
    align-items: center;
    gap: 1rem;
  }

  .moon-icon {
    width: 4.5rem;
    height: 4.5rem;
    flex: none;
  }

  .moon-stats {
    flex: 1;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.5rem;
  }

  .planet-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr));
    gap: 0.5rem;
  }

  @media (max-width: 920px) {
    .top {
      grid-template-columns: 1fr;
    }
  }

  @media (max-width: 520px) {
    .moon-stats {
      grid-template-columns: 1fr;
    }
  }
</style>
