<script>
  import { getMoonData } from "$lib/moonPhase.js";
  import { toolHref } from "$lib/tools";
  import { link, t } from "$lib/i18n";

  let date = new Date();

  function roundTo(value, places = 1) {
    const power = 10 ** places;
    return Math.round(value * power) / power;
  }

  const moon = getMoonData(date);

  let details = $derived([
    $t(`moon_phase_${moon.phaseIndex}`),
    $t(moon.isWaxing ? "moon_waxing_phase" : "moon_waning_phase"),
    $t("moon_illumination", { n: roundTo(moon.illumination) }),
    $t("moon_age", { n: roundTo(moon.lunarAge, 2) }),
    $t("moon_cycle", { n: moon.phaseIndex + 1 }),
    $t("moon_next", { n: roundTo(moon.daysUntilNext, 1) }),
  ]);
</script>

<svelte:head></svelte:head>

<section>
  <div class="moonWrapper">
    <a
      class="moonDisplay"
      href={$link(toolHref("astro"))}
      aria-label={$t("moon_open")}
      style={`--moon-mask: url("${moon.image}")`}
    >
      <span class="moonTip">
        {#each details as line}
          <span class="tooltip-line">{line}</span>
        {/each}
      </span>
    </a>
  </div>
</section>

<style>
  section,
  .moonWrapper,
  .moonDisplay {
    display: flex;
    justify-content: center;
    align-items: center;
  }

  section {
    overflow: visible;
  }

  .moonWrapper {
    position: relative;
    display: inline-flex;
    margin: auto;
    width: 100%;
  }

  /* same chip as the clock next to it: height, frame and background */
  .moonDisplay {
    position: relative;
    width: var(--header-chip-height);
    height: var(--header-chip-height);
    box-sizing: border-box;
    border: 1px solid color-mix(in srgb, var(--menu-foreground) 14%, transparent);
    border-radius: var(--radius);
    background: color-mix(in srgb, var(--menu-background) 88%, black);
    color: var(--menu-foreground);
    text-decoration: none;
    cursor: pointer;
  }

  .moonDisplay::before {
    content: "";
    display: block;
    width: 1.5rem;
    aspect-ratio: 1;
    background: currentColor;
    -webkit-mask: var(--moon-mask) center / contain no-repeat;
    mask: var(--moon-mask) center / contain no-repeat;
  }

  .moonTip {
    position: absolute;
    visibility: hidden;
    right: 0;
    top: calc(100% + 0.35rem);
    margin: 3px;
    padding: 10px;
    border-radius: var(--radius);
    min-width: max-content;
    background: var(--component-background);
    color: var(--component-foreground);
    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.28);
    pointer-events: none;
    border: 1px solid color-mix(in srgb, var(--component-foreground) 14%, transparent);
  }

  .moonDisplay:hover .moonTip {
    visibility: visible;
    opacity: 0.92;
    z-index: 5;
  }

  .tooltip-line {
    display: block;
    text-align: left;
    font-size: var(--font-size-1);
  }
</style>
