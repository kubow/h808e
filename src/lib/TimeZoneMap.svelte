<script>
  import { onDestroy, onMount } from "svelte";
  import Button from "$lib/ui/Button.svelte";
  import Card from "$lib/ui/Card.svelte";
  import Stat from "$lib/ui/Stat.svelte";
  import { t, intlLocale } from "$lib/i18n";

  // `label` / `region` are translation keys; `zone` is the IANA id and stays as is
  const ZONE_OVERLAYS = [
    { zone: "America/Los_Angeles", label: "time_zone_pacific", region: "time_region_na_west", offsetHint: "UTC-8 / UTC-7", points: "38,76 86,66 95,96 58,111 34,97", badgeX: 66, badgeY: 88 },
    { zone: "America/Denver", label: "time_zone_mountain", region: "time_region_na_interior", offsetHint: "UTC-7 / UTC-6", points: "88,64 134,58 140,94 98,106 94,95", badgeX: 114, badgeY: 82 },
    { zone: "America/Chicago", label: "time_zone_central", region: "time_region_na_central", offsetHint: "UTC-6 / UTC-5", points: "136,60 176,56 184,92 142,104", badgeX: 160, badgeY: 80 },
    { zone: "America/New_York", label: "time_zone_eastern", region: "time_region_na_east", offsetHint: "UTC-5 / UTC-4", points: "176,58 212,64 220,96 184,90", badgeX: 198, badgeY: 82 },
    { zone: "America/Sao_Paulo", label: "time_zone_brazil", region: "time_region_south_america", offsetHint: "UTC-3", points: "168,124 222,132 232,198 180,212 154,168", badgeX: 198, badgeY: 166 },
    { zone: "UTC", label: "time_zone_utc", region: "time_region_atlantic", offsetHint: "UTC+0", points: "244,62 278,58 282,198 246,208", badgeX: 262, badgeY: 136 },
    { zone: "Europe/London", label: "time_zone_london", region: "time_region_western_europe", offsetHint: "UTC+0 / UTC+1", points: "292,48 316,44 318,76 294,80", badgeX: 306, badgeY: 62 },
    { zone: "Europe/Berlin", label: "time_zone_berlin", region: "time_region_central_europe", offsetHint: "UTC+1 / UTC+2", points: "318,48 348,46 350,82 320,84", badgeX: 334, badgeY: 64 },
    { zone: "Europe/Prague", label: "time_zone_prague", region: "time_region_czech_republic", offsetHint: "UTC+1 / UTC+2", points: "328,56 340,55 342,68 330,70", badgeX: 336, badgeY: 63 },
    { zone: "Africa/Johannesburg", label: "time_zone_johannesburg", region: "time_region_southern_africa", offsetHint: "UTC+2", points: "308,112 360,118 370,206 322,214 292,170", badgeX: 336, badgeY: 168 },
    { zone: "Asia/Dubai", label: "time_zone_dubai", region: "time_region_arabian_peninsula", offsetHint: "UTC+4", points: "372,64 410,66 416,102 380,106", badgeX: 394, badgeY: 84 },
    { zone: "Asia/Kolkata", label: "time_zone_india", region: "time_region_indian_subcontinent", offsetHint: "UTC+5:30", points: "420,72 456,78 460,122 426,126 412,96", badgeX: 438, badgeY: 98 },
    { zone: "Asia/Bangkok", label: "time_zone_bangkok", region: "time_region_southeast_asia", offsetHint: "UTC+7", points: "462,70 520,78 520,130 466,130", badgeX: 492, badgeY: 100 },
    { zone: "Asia/Tokyo", label: "time_zone_tokyo", region: "time_region_japan", offsetHint: "UTC+9", points: "542,62 582,70 586,120 548,116", badgeX: 564, badgeY: 90 },
    { zone: "Australia/Sydney", label: "time_zone_sydney", region: "time_region_australia_east", offsetHint: "UTC+10 / UTC+11", points: "534,156 604,162 612,214 546,222 520,186", badgeX: 572, badgeY: 190 },
    { zone: "Pacific/Auckland", label: "time_zone_auckland", region: "time_region_new_zealand", offsetHint: "UTC+12 / UTC+13", points: "620,178 654,188 646,230 616,220", badgeX: 636, badgeY: 206 },
  ];

  let now = $state(new Date());
  let timer;
  let selectedZone = $state("Europe/Prague");

  // en-US only to read the numeric offset ("GMT+2"), never shown as a date
  function getOffsetLabel(zone, date) {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      timeZoneName: "shortOffset",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });

    const offsetPart = formatter
      .formatToParts(date)
      .find((part) => part.type === "timeZoneName")?.value;

    return offsetPart?.replace("GMT", "UTC") ?? "UTC";
  }

  function formatTime(zone, date, locale) {
    return new Intl.DateTimeFormat(locale, {
      timeZone: zone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(date);
  }

  function formatDate(zone, date, locale) {
    return new Intl.DateTimeFormat(locale, {
      timeZone: zone,
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  }

  let overlays = $derived(ZONE_OVERLAYS.map((overlay) => ({
    ...overlay,
    name: $t(overlay.label),
    regionName: $t(overlay.region),
    time: formatTime(overlay.zone, now, $intlLocale),
    date: formatDate(overlay.zone, now, $intlLocale),
    offset: getOffsetLabel(overlay.zone, now),
  })));

  let activeOverlay = $derived(
    overlays.find((overlay) => overlay.zone === selectedZone) ?? overlays[0]);

  let localZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  let localTime = $derived(formatTime(localZone, now, $intlLocale));

  onMount(() => {
    timer = setInterval(() => {
      now = new Date();
    }, 1000);
  });

  onDestroy(() => {
    clearInterval(timer);
  });
</script>

<div class="time-tool">
  <Card class="map-card" variant="panel" padding="sm">
    <svg class="zone-map" viewBox="0 0 680 260" role="group" aria-label={$t("time_map_label")}>
      <rect class="ocean" x="0" y="0" width="680" height="260" rx="8"></rect>

      <g class="graticule" aria-hidden="true">
        {#each [85, 170, 255, 340, 425, 510, 595] as x}
          <line x1={x} y1="18" x2={x} y2="242"></line>
        {/each}
        {#each [65, 130, 195] as y}
          <line x1="20" y1={y} x2="660" y2={y}></line>
        {/each}
      </g>

      <g class="landmass" aria-hidden="true">
        <path d="M42,74 C70,42 124,40 162,52 C180,58 198,68 210,84 C188,98 172,108 148,112 C114,118 76,116 48,104 Z"></path>
        <path d="M168,126 C196,118 224,126 238,146 C236,178 228,202 204,216 C182,204 172,184 166,158 Z"></path>
        <path d="M294,44 C330,34 374,38 406,56 C392,70 374,80 350,84 C326,88 308,80 294,68 Z"></path>
        <path d="M318,98 C346,92 374,100 392,124 C394,158 380,196 350,220 C328,202 312,172 304,140 Z"></path>
        <path d="M404,76 C444,54 504,52 556,72 C574,86 586,102 594,120 C566,126 540,126 514,120 C482,112 448,106 418,100 Z"></path>
        <path d="M532,162 C564,156 596,162 614,178 C608,208 590,222 560,224 C540,210 530,190 528,172 Z"></path>
      </g>

      {#each overlays as overlay (overlay.zone)}
        <g class="zone-overlay">
          <polygon
            class:selected={overlay.zone === activeOverlay.zone}
            points={overlay.points}
            onclick={() => (selectedZone = overlay.zone)}
            onkeydown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                selectedZone = overlay.zone;
              }
            }}
            tabindex="0"
            role="button"
            aria-pressed={overlay.zone === activeOverlay.zone}
            aria-label={$t("time_show_zone", { zone: overlay.name })}
          ></polygon>
          <text x={overlay.badgeX} y={overlay.badgeY}>{overlay.name}</text>
        </g>
      {/each}
    </svg>
  </Card>

  <aside class="side">
    <Card variant="panel" eyebrow={$t("time_selected_zone")} title={activeOverlay.name}>
      <div class="detail">
        <p class="ui-muted">{activeOverlay.regionName}</p>

        <div class="reading">
          <div class="time">{activeOverlay.time}</div>
          <div class="ui-muted">{activeOverlay.date}</div>
        </div>

        <div class="stats">
          <Stat label={$t("time_offset")} value={activeOverlay.offset} />
          <Stat label={$t("time_typical_range")} value={activeOverlay.offsetHint} />
          <Stat label={$t("time_iana_zone")} value={activeOverlay.zone} />
          <Stat label={$t("time_local_time")} value={localTime} note={localZone} />
        </div>
      </div>
    </Card>

    <Card variant="panel" title={$t("time_zones")}>
      <div class="chips" role="group" aria-label={$t("time_zones")}>
        {#each overlays as overlay (overlay.zone)}
          <Button
            variant="secondary"
            size="sm"
            pressed={overlay.zone === activeOverlay.zone}
            onclick={() => (selectedZone = overlay.zone)}
          >
            {overlay.name}
          </Button>
        {/each}
      </div>
    </Card>
  </aside>
</div>

<style>
  .time-tool {
    display: grid;
    grid-template-columns: minmax(0, 1.65fr) minmax(18rem, 1fr);
    gap: 1rem;
    align-items: start;
  }

  .side,
  .detail,
  .reading {
    display: grid;
    gap: 1rem;
  }

  .reading {
    gap: 0.35rem;
  }

  .stats {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.5rem;
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  p {
    margin: 0;
  }

  .time {
    font-family: ui-monospace, "SFMono-Regular", "SF Mono", Consolas, "Liberation Mono", Menlo, monospace;
    font-variant-numeric: tabular-nums;
    font-size: clamp(2.25rem, 5vw, 3.5rem);
    font-weight: 700;
    line-height: 1;
  }

  /* map: transparent whites on the glass, the selected zone in the area highlight */
  .zone-map {
    display: block;
    width: 100%;
    height: auto;
  }

  .ocean {
    fill: rgb(0 0 0 / 0.22);
  }

  .graticule line {
    stroke: var(--border-subtle);
    stroke-width: 1;
  }

  .landmass path {
    fill: color-mix(in srgb, var(--component-foreground) 14%, transparent);
  }

  .zone-overlay polygon {
    fill: color-mix(in srgb, var(--ui-action) 22%, transparent);
    stroke: color-mix(in srgb, var(--component-foreground) 45%, transparent);
    stroke-width: 1.5;
    cursor: pointer;
    transition:
      fill 0.2s ease,
      stroke 0.2s ease;
  }

  .zone-overlay polygon:hover,
  .zone-overlay polygon:focus-visible,
  .zone-overlay polygon.selected {
    fill: color-mix(in srgb, var(--ui-highlight) 40%, transparent);
    stroke: var(--ui-highlight);
    outline: none;
  }

  .zone-overlay text {
    fill: var(--component-foreground);
    font-size: 11px;
    text-anchor: middle;
    pointer-events: none;
    paint-order: stroke;
    stroke: rgb(0 0 0 / 0.45);
    stroke-width: 2.5px;
  }

  @media (max-width: 920px) {
    .time-tool {
      grid-template-columns: 1fr;
    }
  }
</style>
