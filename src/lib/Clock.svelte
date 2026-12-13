<script>
  import { onDestroy, onMount } from "svelte";
  import calendar from "$lib/store/calendarEntries.json";
  import { calendarMessages } from "$lib/calendar";
  import { toolHref } from "$lib/tools";
  import { intlLocale, link, t } from "$lib/i18n";

  let date = $state(new Date());
  let day = $derived(date.getDate());
  let month = $derived(date.getMonth() + 1);
  let year = $derived(date.getFullYear());
  let hour = $derived(date.getHours());
  let min = $derived(date.getMinutes());
  let sec = $derived(date.getSeconds());
  let dayDesc = $derived(
    $t("clock_day", { weekday: weekDay(date), week: weekNumber(date), day: dayNumber(date) })
  );
  let fullDate = $derived(new Intl.DateTimeFormat($intlLocale, { dateStyle: "medium" }).format(date));

  let today = $derived([
    ...calendarMessages(calendar, year, month, day, { nameDay: (name) => $t("clock_name_day", { name }) }),
    dayDesc,
  ]);
  let dayOrNight = $state("AM");
  let interval;

  function pad(value) {
    return value.toString().padStart(2, "0");
  }

  /**
   * @param {Date} d
   */
  function weekNumber(d) {
    let first = +new Date(d.getFullYear(), 0, 1);
    let today = +new Date(d.getFullYear(), d.getMonth(), d.getDate());
    let dayOfYear = (today - first + 1) / 86400000;
    return Math.ceil(dayOfYear / 7).toString();
  }

  /**
   * @param {Date} d
   */
  function weekDay(d) {
    return new Intl.DateTimeFormat($intlLocale, { weekday: "long" }).format(d);
  }

  /**
   * @param {Date} d
   */
  function dayNumber(d) {
    let first = +new Date(d.getFullYear(), 0, 1);
    let today = +new Date(d.getFullYear(), d.getMonth(), d.getDate());
    let dayOfYear = (today - first + 1) / 86400000;
    return Math.floor(dayOfYear).toString();
  }

  function syncClock() {
    date = new Date();
    dayOrNight = date.getHours() >= 12 ? "PM" : "AM";
  }

  onMount(() => {
    syncClock();
    interval = setInterval(syncClock, 1000);
  });

  onDestroy(() => {
    clearInterval(interval);
  });
</script>

<section>
  <div class="clockWrapper">
    <a class="clockDisplay" href={$link(toolHref("time"))} aria-label={$t("clock_open")}>
      <span>
        {pad(hour)}:{pad(min)}:{pad(sec)}
      </span>
      <span class="meridiem">{dayOrNight}</span>
      <span class="tooltip-wrapper">
        <span class="tooltip">
          <span class="tooltip-line tooltip-date">
            {fullDate}
          </span>
          {#each today as line}
            <span class="tooltip-line">{line}</span>
          {/each}
        </span>
      </span>
    </a>
  </div>
</section>

<style>
  section,
  .clockWrapper,
  .clockDisplay {
    display: flex;
    justify-content: center;
    align-items: center;
  }
  section {
    overflow: visible;
    width: 5.6rem;
  }
  .clockWrapper {
    position: relative;
    display: inline-flex;
    margin: auto;
    width: 100%;
    background: transparent;
  }
  .clockDisplay {
    justify-content: center;
    gap: 0.28rem;
    width: 100%;
    font-size: 0.82rem;
    line-height: 1;
    font-family: ui-monospace, "SFMono-Regular", "SF Mono", Consolas, "Liberation Mono", Menlo, monospace;
    background: color-mix(in srgb, var(--menu-background) 88%, black);
    border-radius: var(--radius);
    color: var(--menu-foreground);
    text-align: center;
    white-space: nowrap;
    height: var(--header-chip-height);
    box-sizing: border-box;
    padding: 0 0.5rem;
    margin: 0;
    min-width: 5.6rem;
    border: 1px solid color-mix(in srgb, var(--menu-foreground) 14%, transparent);
    font-variant-numeric: tabular-nums;
    text-decoration: none;
    cursor: pointer;
  }
  .meridiem {
    font-size: 0.62rem;
    letter-spacing: 0;
    opacity: 0.72;
  }
  .tooltip-wrapper {
    position: absolute;
    visibility: hidden;
    background: var(--component-background);
    color: var(--component-foreground);
    right: 0;
    top: calc(100% + 0.35rem);
    margin: 3px;
    padding: 10px;
    border-radius: var(--radius);
    min-width: max-content;
    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.28);
    pointer-events: none;
  }
  .clockDisplay:hover .tooltip-wrapper {
    visibility: visible;
    opacity: 0.92;
    z-index: 5;
  }
  .tooltip-line {
    display: block;
    text-align: left;
    font-size: var(--font-size-1);
  }
  .tooltip-date {
    margin-bottom: 0.45rem;
    padding-bottom: 0.45rem;
    border-bottom: 1px solid color-mix(in srgb, var(--component-foreground) 16%, transparent);
  }
</style>
