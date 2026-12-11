<script>
  import { getMoonData } from "$lib/moonPhase.js";
  import { toolHref } from "$lib/tools";

  let date = new Date();

  function roundTo(value, places = 1) {
    const power = 10 ** places;
    return Math.round(value * power) / power;
  }

  const moon = getMoonData(date);

  const details = [
    moon.name,
    `${moon.isWaxing ? "Waxing" : "Waning"} phase`,
    `Illumination ${roundTo(moon.illumination)}%`,
    `Lunar age ${roundTo(moon.lunarAge, 2)} days`,
    `Cycle position ${moon.phaseIndex + 1}/8`,
    `Next phase in about ${roundTo(moon.daysUntilNext, 1)} days`,
  ];
</script>

<svelte:head></svelte:head>

<section>
  <div class="moonWrapper">
    <a
      class="moonDisplay"
      href={toolHref("astro")}
      aria-label="Open astronomy tool"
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
    min-width: 10%;
    width: 3.5rem;
  }

  .moonWrapper {
    position: relative;
    display: inline-flex;
    margin: auto;
    width: 100%;
  }

  .moonDisplay {
    position: relative;
    display: block;
    width: 100%;
    min-height: 50px;
    color: var(--menu-foreground);
    text-decoration: none;
    cursor: pointer;
  }

  .moonDisplay::before {
    content: "";
    display: block;
    width: 2.35rem;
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
