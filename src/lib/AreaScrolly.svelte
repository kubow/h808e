<script>
  import { onMount, untrack } from "svelte";
  import { Tween } from "svelte/motion";
  import { cubicInOut, cubicOut } from "svelte/easing";
  import { fade, fly } from "svelte/transition";
  import { afterNavigate, goto } from "$app/navigation";
  import { page } from "$app/state";
  import CategoryPanel from "$lib/CategoryPanel.svelte";
  import Icon from "$lib/tools/Icon.svelte";
  import { TOOLS, toolsForCode } from "$lib/tools";
  import { link, nameOf, t } from "$lib/i18n";

  /**
   * Scroll-driven tour of the main areas. One polygon morphs between
   * 4 (square) / 5 / 6 / 7 corners; every section of the active area sits in
   * its own wedge, its topics just outside that wedge (like the paper sketch).
   * `code` is the route code and `areaCode` its main area (via enc.parent_code,
   * so 434 belongs to 600); `section` / `topic` are the popup contents
   * (from $lib/categoryPage) for 2nd and 3rd level codes.
   * `tool` is the app id of an interactive tool shown in place of the text (/724/planets).
   * @type {{ areas: Array<any>, code?: string, tool?: string, areaCode?: string, section?: any, topic?: any }}
   */
  let { areas = [], code = "", tool = "", areaCode = "", section = null, topic = null } = $props();

  const MORPH_MS = 650; // per corner added/removed

  let active = $state(0);
  let reducedMotion = $state(false);
  let width = $state(1200);
  let height = $state(800);
  let headHeight = $state(140);
  /** @type {HTMLElement | undefined} */
  let scroller = $state();
  /** @type {HTMLElement[]} */
  let snaps = $state([]);

  const sides = new Tween(4, {
    duration: (from, to) => Math.max(1, Math.abs(to - from)) * MORPH_MS,
    easing: cubicInOut,
  });
  const counter = new Tween(400, { duration: 900, easing: cubicOut });

  // ---------- popups: driven by the route (/410 section, /411 topic over it) ----------
  let loading = $state("");
  let popupOpen = $derived(Boolean(section || topic));
  /** section whose wedge is highlighted behind the popups */
  let pickedCode = $derived(section?.code ?? "");
  /** @type {Element | null} */
  let returnFocus = null;
  /** links opened from here: closing one walks back in history instead of adding entries */
  let opened = [];
  let walkingBack = false;

  afterNavigate((nav) => {
    loading = "";
    if (nav.type === "popstate" && !walkingBack) opened = []; // user's own Back/Forward
    walkingBack = false;
  });

  /** Open a 2nd level (x y 0) or 3rd level (x y z) category as a popup; `app` opens one of its tools. */
  function openCode(next, event, app = "") {
    if (event && (event.button > 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return;
    event?.preventDefault();
    if (!popupOpen) returnFocus = document.activeElement;
    loading = next;
    const path = $link(app ? `/${next}/${app}` : `/${next}`);
    opened.push({ from: bare(page.url.pathname), to: path });
    goto(`${path}/`, { noScroll: true, keepFocus: true });
  }

  const bare = (path) => path.replace(/\/+$/, "") || "/";

  /** One level up: tool -> its text, topic -> its section -> the area. */
  function closeTop() {
    const target = $link(tool ? `/${code}` : topic ? `/${section.code}` : `/${areas[active]?.code ?? ""}`);
    const last = opened.at(-1);
    // walk back when the previous entry is the parent (or the plain index /cz/, which shows the same tour)
    if (last && last.to === bare(page.url.pathname) && (last.from === target || (!topic && !tool && last.from === bare($link("/"))))) {
      opened.pop();
      walkingBack = true;
      history.back();
    } else {
      opened = [];
      goto(target, { noScroll: true, keepFocus: true, replaceState: true });
    }
  }

  $effect(() => {
    if (!popupOpen && returnFocus instanceof HTMLElement) {
      returnFocus.focus({ preventScroll: true });
      returnFocus = null;
    }
  });

  // Follow the URL: /600 or a popup of another area turns the tour to that area.
  let ready = $state(false);
  let routeArea = $derived(areaCode ? areas.findIndex((a) => a.code === areaCode) : -1);
  $effect(() => {
    const index = routeArea;
    if (!ready || index < 0 || !snaps[index]) return;
    untrack(() => index !== active && goTo(index));
  });

  let current = $derived(areas[active]);
  let shownCode = $derived(String(Math.round(counter.current)).padStart(3, "0"));
  let mobile = $derived(width < 900);

  $effect(() => {
    const opts = reducedMotion ? { duration: 0 } : undefined;
    sides.set(sidesOf(current), opts);
    counter.set(Number(current?.code ?? 400), opts);
  });

  // ---------- geometry ----------
  let geo = $derived.by(() => {
    const avail = height - headHeight;
    const R = mobile
      ? Math.max(70, Math.min(width * 0.34, avail * 0.27))
      : Math.max(90, Math.min(width * 0.17, avail * 0.31));
    const cx = width / 2;
    const cy = mobile ? headHeight + R + 18 : headHeight + avail * 0.5;
    return { R, cx, cy };
  });

  function sidesOf(area) {
    return Math.min(7, Math.max(4, Number(String(area?.code ?? "4")[0])));
  }

  /** Vertices for a (possibly fractional) corner count; vertex 0 always points up. */
  function vertices(n, { R, cx, cy }) {
    const count = Number.isInteger(n) ? n : Math.floor(n) + 1;
    return Array.from({ length: count }, (_, i) => {
      const a = -Math.PI / 2 + (Math.PI * 2 * i) / n;
      return { x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R };
    });
  }

  const pts = (list) => list.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  /** Wedges of a regular n-gon ordered like the sketch: top pair, then down, left before right. */
  function wedges(n) {
    const order = Array.from({ length: n }, (_, i) => {
      const mid = -Math.PI / 2 + (Math.PI * 2 * (i + 0.5)) / n;
      return { i, dx: Math.cos(mid), dy: Math.sin(mid) }; // i = polygon wedge index
    }).sort((a, b) => Math.round(a.dy * 1000) - Math.round(b.dy * 1000) || a.dx - b.dx);

    // order = TL, TR, (L, R | ML, MR), BL, BR, (B)
    // 600 (4 sections): top pair + bottom pair, the left/right side wedges stay free.
    if (n === 6) return [order[0], order[1], order[4], order[5], order[2], order[3]];
    // 700 (5 sections): same layout as 500 (top pair, side pair, bottom),
    // the two wedges flanking the bottom one stay free.
    if (n === 7) return [order[0], order[1], order[2], order[3], order[6], order[4], order[5]];
    return order;
  }

  function starPolys(n, g) {
    const v = vertices(n, g);
    if (n === 6) return [pts(v.filter((_, i) => i % 2 === 0)), pts(v.filter((_, i) => i % 2 === 1))];
    if (n < 5) return [];
    return [pts(Array.from({ length: n }, (_, i) => v[(i * 2) % n]))];
  }

  /**
   * Morph between k and k+1 corners, always growing at the bottom:
   *  - even k (4, 6): the bottom corner splits into two (diamond -> pentagon),
   *  - odd k (5): a new corner pushes out from the middle of the bottom edge.
   * Interpolated in polar coordinates so corners slide along the circle.
   * `alpha` fades the spoke of a corner that is being born.
   */
  function morphVertices(n, { R, cx, cy }) {
    const k = Math.min(7, Math.floor(n + 1e-6));
    const t = k >= 7 ? 0 : n - k;
    const toXY = ({ a, r, alpha = 1 }) => ({
      x: cx + Math.sin(a) * r,
      y: cy - Math.cos(a) * r,
      alpha,
    });
    const ring = (m) => Array.from({ length: m }, (_, i) => ({ a: (Math.PI * 2 * i) / m, r: R }));

    const from = ring(k);
    if (t < 1e-4) return from.map(toXY);

    if (k % 2 === 0) {
      from.splice(k / 2 + 1, 0, { ...from[k / 2] }); // duplicate the bottom corner
    } else {
      from.splice((k + 1) / 2, 0, { a: Math.PI, r: R * Math.cos(Math.PI / k), alpha: t }); // bottom edge midpoint
    }

    return ring(k + 1).map((to, i) =>
      toXY({
        a: from[i].a + (to.a - from[i].a) * t,
        r: from[i].r + (to.r - from[i].r) * t,
        alpha: from[i].alpha ?? 1,
      })
    );
  }

  let poly = $derived(morphVertices(sides.current, geo));
  let pickedWedge = $derived(
    layouts[active]?.slots.find((slot) => slot.section?.code === pickedCode)?.wedge ?? -1
  );

  /** Per-area layout: section i -> wedge i; unused wedges become free slots. */
  let layouts = $derived(
    areas.map((area) => {
      const n = sidesOf(area);
      const { R, cx, cy } = geo;
      const apothem = R * Math.cos(Math.PI / n);
      const used = new Set(area.sections.map((s) => s.code[1]));
      const free = "123456789".split("").filter((d) => !used.has(d));
      const order = wedges(n);
      if (area.code === "400") {
        [order[2], order[3]] = [order[3], order[2]];
      }

      return {
        n,
        stars: starPolys(n, geo),
        slots: order.map((w, i) => {
          const section = area.sections[i];
          return {
            section,
            freeCode: section ? null : `${area.code[0]}${free.shift() ?? "?"}0`,
            wedge: w.i,
            lx: cx + w.dx * apothem * 0.58,
            ly: cy + w.dy * apothem * 0.58,
            // diagonal boxes need extra clearance so their inner corner clears the edge
            tx: cx + w.dx * (apothem + 22 + 70 * Math.abs(w.dx * w.dy)),
            ty: cy + w.dy * (apothem + 22 + 70 * Math.abs(w.dx * w.dy)),
            dx: w.dx,
            dy: w.dy,
          };
        }),
      };
    })
  );

  // ---------- scrolling ----------
  function measure() {
    if (!scroller || !snaps.length) return;
    const step = snaps[1]?.offsetTop || 1;
    active = Math.min(areas.length - 1, Math.max(0, Math.round(scroller.scrollTop / step)));
  }

  function goTo(index) {
    const target = snaps[index];
    if (!scroller || !target) return;
    scroller.scrollTo({ top: target.offsetTop, behavior: reducedMotion ? "auto" : "smooth" });
  }

  function onKey(event) {
    if (event.defaultPrevented) return; // a tool in the popup already used the key
    const target = event.target;
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
    if (popupOpen) {
      // the record detail of ItemList handles its own Escape first
      if (event.key === "Escape" && !document.querySelector(".detail-layer")) closeTop();
      return;
    }
    if (event.key === "PageDown" || (event.key === "ArrowDown" && event.altKey)) {
      event.preventDefault();
      goTo(Math.min(areas.length - 1, active + 1));
    } else if (event.key === "PageUp" || (event.key === "ArrowUp" && event.altKey)) {
      event.preventDefault();
      goTo(Math.max(0, active - 1));
    }
  }

  onMount(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotion = media.matches;
    const onMedia = () => (reducedMotion = media.matches);
    media.addEventListener("change", onMedia);

    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    scroller?.addEventListener("scroll", schedule, { passive: true });

    // Deep links (/600, /611, legacy /#area-600) start on their area without animating.
    const start = routeArea >= 0 ? routeArea : areas.findIndex((a) => location.hash === `#area-${a.code}`);
    if (start > 0 && scroller && snaps[start]) scroller.scrollTop = snaps[start].offsetTop;
    measure();
    ready = true;

    return () => {
      cancelAnimationFrame(frame);
      media.removeEventListener("change", onMedia);
      scroller?.removeEventListener("scroll", schedule);
    };
  });
</script>

<svelte:window onkeydown={onKey} />

<div
  class="frame"
  class:reduced={reducedMotion}
  class:mobile
  class:popup={popupOpen}
  style={`--morph:${MORPH_MS}ms;`}
>
  <section class="scrolly" bind:this={scroller} inert={popupOpen} style={`--steps:${areas.length};`}>
    <div class="runway">
      {#each areas as area, index (area.code)}
        <span class="snap" id={`area-${area.code}`} bind:this={snaps[index]} style={`--i:${index}`}></span>
      {/each}

      <div class="stage" bind:clientWidth={width} bind:clientHeight={height}>
        {#each areas as area, index (area.code)}
          <div
            class="backdrop"
            class:on={index === active}
            style={`--surface:${area.theme.surface}; --glow:${area.theme.glow}; --primary:${area.theme.primary};`}
          ></div>
        {/each}

        <header class="head" bind:clientHeight={headHeight}>
          {#each areas as area, index (area.code)}
            <div class="head-item group" class:on={index === active} inert={index !== active}>
              <h2><a href={$link(area.href)}><span class="area-code">{area.code}</span> · {$nameOf(area)}</a></h2>
              {#if area.intro}<p class="intro" lang={area.introLang === "en" ? "en" : "cs"}>{@html area.intro}</p>{/if}
            </div>
          {/each}
        </header>

        <svg class="shape" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
          <defs>
            <radialGradient id="shape-glow">
              <stop offset="0%" stop-color="white" stop-opacity="0.22"></stop>
              <stop offset="100%" stop-color="white" stop-opacity="0"></stop>
            </radialGradient>
          </defs>
          <circle cx={geo.cx} cy={geo.cy} r={geo.R * 1.35} fill="url(#shape-glow)"></circle>

          {#each poly as v, i}
            <polygon
              class="wedge"
              class:picked={i === pickedWedge}
              class:dimmed={pickedWedge >= 0 && i !== pickedWedge}
              points={pts([{ x: geo.cx, y: geo.cy }, v, poly[(i + 1) % poly.length]])}
              style={`fill:${current?.theme.primary};`}
            ></polygon>
          {/each}

          {#each layouts as layout, index}
            <g class="stars" class:on={index === active}>
              {#each layout.stars as star}
                <polygon points={star} style={`stroke:${areas[index].theme.accent};`}></polygon>
              {/each}
            </g>
          {/each}

          {#each poly as v}
            <line class="spoke" x1={geo.cx} y1={geo.cy} x2={v.x} y2={v.y} style={`stroke:${current?.theme.accent}; stroke-opacity:${0.6 * v.alpha};`}></line>
          {/each}
          <polygon class="outline" points={pts(poly)} style={`stroke:${current?.theme.accent};`}></polygon>

          <circle class="hub" cx={geo.cx} cy={geo.cy} r={geo.R * 0.24} style={`fill:${current?.theme.surface}; stroke:${current?.theme.accent};`}></circle>
          <text class="hub-text" x={geo.cx} y={geo.cy} font-size={geo.R * 0.2} style={`fill:${current?.theme.accent};`}>{shownCode}</text>
        </svg>

        <!-- wedge labels + topics, one layer per area, faded in after the morph -->
        {#each areas as area, index (area.code)}
          <div class="labels group" class:on={index === active} inert={index !== active}>
            {#each layouts[index].slots as slot}
              {#if slot.section}
                <a
                  class="wedge-label"
                  class:picked={slot.section.code === pickedCode}
                  class:loading={loading === slot.section.code}
                  href={$link(slot.section.href)}
                  onclick={(event) => openCode(slot.section.code, event)}
                  style={`left:${slot.lx}px; top:${slot.ly}px;`}>
                  <span class="wl-code">{slot.section.code}{slot.section.element ? ` · ${slot.section.element}` : ""}</span>
                  <span class="wl-name">{$nameOf(slot.section)}</span>
                </a>
                {#if !mobile && slot.section.topics.length}
                  <ul
                    class="topics"
                    class:left={slot.dx < -0.2}
                    class:right={slot.dx > 0.2}
                    style={`left:${slot.tx}px; top:${slot.ty}px; --dx:${slot.dx}; --dy:${slot.dy};`}
                  >
                    {#each slot.section.topics as topic (topic.code)}
                      <li><a href={$link(topic.href)} class:loading={loading === topic.code} onclick={(event) => openCode(topic.code, event)} title={`${topic.code} ${$nameOf(topic)}`}>{$nameOf(topic)}{#each toolsForCode(topic.code) as item (item.app)}<span class="chip-tool" title={$t(item.key, null, item.name)}><Icon name={item.app} size={13} /></span>{/each}</a></li>
                    {/each}
                  </ul>
                {/if}
              {:else}
                <span class="wedge-label free" style={`left:${slot.lx}px; top:${slot.ly}px;`} title={$t("free_slot_title")}>
                  <span class="wl-code">{slot.freeCode}</span>
                  <span class="wl-name">{$t("free_slot")}</span>
                </span>
              {/if}
            {/each}
          </div>

          {#if mobile}
            <div class="mobile-list group" class:on={index === active} inert={index !== active} style={`top:${geo.cy + geo.R + 16}px;`}>
              {#each area.sections as section (section.code)}
                <p>
                  <a class="ml-section" href={$link(section.href)} onclick={(event) => openCode(section.code, event)}>{section.code} {$nameOf(section)}</a>
                  {#each section.topics as topic (topic.code)}
                    <a class="ml-topic" href={$link(topic.href)} onclick={(event) => openCode(topic.code, event)}>{$nameOf(topic)}</a>
                  {/each}
                </p>
              {/each}
            </div>
          {/if}
        {/each}

        {#if active < areas.length - 1}
          <button type="button" class="next" onclick={() => goTo(active + 1)}>
            ↓ {areas[active + 1].code} {$nameOf(areas[active + 1])}
          </button>
        {/if}
      </div>
    </div>
  </section>

  {#if popupOpen}
    <button
      type="button"
      class="scrim"
      aria-label={$t("close")}
      tabindex="-1"
      onclick={closeTop}
      transition:fade={{ duration: reducedMotion ? 0 : 300 }}
    ></button>
  {/if}

  {#if section}
    {@const area = areas[routeArea]}
    <div class="layer" transition:fly={{ y: 40, duration: reducedMotion ? 0 : 400, opacity: 0 }}>
      <CategoryPanel
        data={topic ?? section}
        {tool}
        crumbs={[
          area && { code: area.code, name: $nameOf(area), href: $link(area.href) },
          { code: section.code, name: $nameOf(section.entry), href: $link(`/${section.code}`) },
          topic && { code: topic.code, name: $nameOf(topic.entry), href: $link(`/${topic.code}`) },
          tool && TOOLS[tool] && { code: `${code}/${tool}`, name: TOOLS[tool].name, href: $link(`/${code}/${tool}/`), tool },
        ].filter(Boolean)}
        theme={area?.theme ?? current.theme}
        {loading}
        onopen={openCode}
        onclose={closeTop}
      />
    </div>
  {/if}

  <nav class="rail" aria-label={$t("main_areas")} inert={popupOpen}>
    {#each areas as area, index (area.code)}
      <button
        type="button"
        class:on={index === active}
        aria-current={index === active ? "step" : undefined}
        aria-label={`${area.code} ${$nameOf(area)}`}
        onclick={() => goTo(index)}
        style={`--accent:${area.theme.accent}; --primary:${area.theme.primary};`}
      >
        <span class="rail-name">{$nameOf(area)}</span>
        <span class="rail-num">{area.code[0]}</span>
      </button>
    {/each}
  </nav>
</div>

<style>
  /* Fills the viewport under the static header; only this area scrolls. */
  .frame {
    --step: 30dvh;
    position: relative;
    height: calc(100dvh - var(--header-height));
    overflow: hidden;
    color: white;
  }

  .scrolly {
    height: 100%;
    overflow-y: auto;
    overscroll-behavior: contain;
    scroll-snap-type: y mandatory;
    scrollbar-width: none;
  }

  .scrolly::-webkit-scrollbar {
    display: none;
  }

  /* Short runway: one viewport + one --step per extra area. */
  .runway {
    position: relative;
    height: calc(100% + (var(--steps) - 1) * var(--step));
  }

  .snap {
    position: absolute;
    left: 0;
    top: calc(var(--i) * var(--step));
    width: 1px;
    height: 1px;
    scroll-snap-align: start;
  }

  .stage {
    position: sticky;
    top: 0;
    height: calc(100dvh - var(--header-height));
    overflow: hidden;
  }

  .backdrop {
    position: absolute;
    inset: 0;
    opacity: 0;
    transition: opacity 800ms ease;
    background:
      radial-gradient(circle at 50% 58%, var(--glow), transparent 55%),
      linear-gradient(160deg, var(--surface), color-mix(in srgb, var(--surface) 70%, black));
  }

  .backdrop.on {
    opacity: 1;
  }

  /* ---------- show / hide groups ---------- */
  .group {
    opacity: 0;
    visibility: hidden;
    transition:
      opacity 250ms ease,
      visibility 0s linear 250ms;
  }

  .group.on {
    opacity: 1;
    visibility: visible;
    transition:
      opacity 450ms ease calc(var(--morph) * 0.8),
      visibility 0s;
  }

  /* ---------- header band ---------- */
  .head {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    z-index: 2;
    display: grid;
    padding: 1.1rem 5rem 0.5rem;
    text-align: center;
  }

  .head-item {
    grid-area: 1 / 1;
  }


  .area-code {
    opacity: 0.6;
    font-variant-numeric: tabular-nums;
  }

  h2 {
    margin: 0.2rem 0 0;
    font-size: clamp(1.6rem, 3vw, 2.4rem);
    line-height: 1.1;
  }

  h2 a {
    color: inherit;
    text-decoration: none;
  }

  h2 a:hover {
    text-decoration: underline;
  }


  .intro {
    max-width: 52rem;
    margin: 0.4rem auto 0;
    font-size: var(--font-size-1);
    line-height: 1.5;
    opacity: 0.85;
  }

  /* ---------- shape ---------- */
  .shape {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }

  .wedge {
    fill-opacity: 0.55;
    stroke: none;
    transition:
      fill 800ms ease,
      fill-opacity 400ms ease;
  }


  .spoke,
  .outline {
    fill: none;
    stroke-width: 2.5;
    stroke-linejoin: round;
    stroke-linecap: round;
    transition: stroke 800ms ease;
  }

  .outline {
    stroke-width: 4;
  }


  .stars {
    opacity: 0;
    transition: opacity 250ms ease;
  }

  .stars.on {
    opacity: 0.28;
    transition: opacity 600ms ease calc(var(--morph) * 0.8);
  }

  .stars polygon {
    fill: none;
    stroke-width: 1.5;
  }

  .hub {
    stroke-width: 2;
    transition:
      fill 800ms ease,
      stroke 800ms ease;
  }

  .hub-text {
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    text-anchor: middle;
    dominant-baseline: central;
    transition: fill 800ms ease;
  }

  /* ---------- wedge labels & topics ---------- */
  .labels {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }

  .labels > * {
    pointer-events: auto;
  }

  .wedge-label {
    position: absolute;
    display: grid;
    justify-items: center;
    max-width: 9rem;
    transform: translate(-50%, -50%);
    color: white;
    text-align: center;
    text-decoration: none;
    text-shadow: 0 1px 6px rgb(0 0 0 / 0.55);
    line-height: 1.15;
  }

  .wl-code {
    font-size: var(--font-size-0);
    opacity: 0.7;
  }

  .wl-name {
    font-weight: 700;
    font-size: var(--font-size-1);
  }

  a.wedge-label:hover .wl-name {
    text-decoration: underline;
  }

  .wedge-label.free {
    opacity: 0.45;
    font-style: italic;
  }

  .topics {
    position: absolute;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.3rem;
    width: max-content;
    max-width: 15rem;
    margin: 0;
    padding: 0;
    list-style: none;
    /* push the box outward from the wedge, flush against the edge */
    transform: translate(calc((var(--dx) - 1) * 50%), calc((var(--dy) - 1) * 50%));
  }

  .topics.left {
    justify-content: flex-end;
  }

  .topics.right {
    justify-content: flex-start;
  }

  .topics a {
    display: inline-block;
    padding: 0.18rem 0.55rem;
    border: 1px solid rgb(255 255 255 / 0.22);
    border-radius: 999px;
    background: rgb(255 255 255 / 0.1);
    color: white;
    font-size: var(--font-size-0);
    text-decoration: none;
    white-space: nowrap;
    backdrop-filter: blur(4px);
  }

  .chip-tool {
    display: inline-flex;
    margin-left: 0.3rem;
    vertical-align: -2px;
    opacity: 0.85;
  }

  .topics a:hover {
    background: rgb(255 255 255 / 0.25);
  }

  /* ---------- mobile list under the shape ---------- */
  .mobile-list {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 3rem;
    padding: 0 3.25rem 0 1rem;
    overflow-y: auto;
    font-size: var(--font-size-0);
  }

  .mobile-list p {
    margin: 0 0 0.5rem;
    line-height: 1.8;
  }

  .ml-section {
    margin-right: 0.35rem;
    color: white;
    font-weight: 700;
  }

  .ml-topic {
    display: inline-block;
    margin: 0 0.25rem 0 0;
    padding: 0 0.45rem;
    border-radius: 999px;
    background: rgb(255 255 255 / 0.12);
    color: white;
    line-height: 1.6;
    text-decoration: none;
  }

  /* ---------- next hint & rail ---------- */
  .next {
    position: absolute;
    left: 50%;
    bottom: 0.9rem;
    transform: translateX(-50%);
    padding: 0.3rem 0.8rem;
    border: 1px solid rgb(255 255 255 / 0.3);
    border-radius: 999px;
    background: rgb(0 0 0 / 0.2);
    color: white;
    font-size: var(--font-size-0);
    cursor: pointer;
  }

  .rail {
    position: absolute;
    right: 1rem;
    top: 50%;
    z-index: 5;
    display: grid;
    gap: 0.75rem;
    transform: translateY(-50%);
  }

  .rail button {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 0.5rem;
    padding: 0;
    border: 0;
    background: none;
    color: white;
    cursor: pointer;
  }

  .rail-num {
    display: grid;
    place-items: center;
    width: 1.9rem;
    height: 1.9rem;
    border: 2px solid rgb(255 255 255 / 0.4);
    border-radius: 50%;
    background: rgb(0 0 0 / 0.25);
    font-weight: 700;
    transition: all 300ms ease;
  }

  .rail-name {
    font-size: var(--font-size-0);
    opacity: 0;
    transform: translateX(6px);
    transition: all 250ms ease;
  }

  .rail button:hover .rail-name,
  .rail button:focus-visible .rail-name,
  .rail button.on .rail-name {
    opacity: 1;
    transform: none;
  }

  .rail button.on .rail-num {
    border-color: var(--accent);
    background: var(--primary);
    transform: scale(1.12);
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--accent) 30%, transparent);
  }

  /* ---------- popups ---------- */
  .wedge.picked {
    fill-opacity: 0.9;
  }

  .wedge.dimmed {
    fill-opacity: 0.25;
  }

  .wedge-label.picked .wl-name {
    text-decoration: underline;
    text-decoration-thickness: 2px;
    text-underline-offset: 3px;
  }

  .wedge-label.loading,
  .topics a.loading {
    animation: label-pulse 0.8s ease-in-out infinite alternate;
  }

  @keyframes label-pulse {
    to {
      opacity: 0.45;
    }
  }

  .rail {
    transition: opacity 300ms ease;
  }

  .popup .rail,
  .popup .next {
    opacity: 0;
    pointer-events: none;
  }

  .scrim {
    position: absolute;
    inset: 0;
    z-index: 6;
    padding: 0;
    border: 0;
    background: rgb(0 0 0 / 0.18);
    cursor: default;
  }

  .layer {
    position: absolute;
    inset: 0;
    z-index: 7;
    pointer-events: none;
  }

  .layer > :global(*) {
    pointer-events: auto;
  }

  .mobile .scrim {
    background: rgb(0 0 0 / 0.35);
  }

  /* ---------- reduced motion ---------- */
  .reduced .group,
  .reduced .group.on,
  .reduced .backdrop,
  .reduced .stars,
  .reduced .stars.on {
    transition: none;
  }

  /* ---------- mobile ---------- */
  .mobile .head {
    padding: 0.8rem 3rem 0.25rem 1rem;
  }

  .mobile .intro {
    display: none;
  }

  .mobile .wedge-label {
    max-width: 5.5rem;
  }

  .mobile .wl-name {
    font-size: var(--font-size-0);
  }

  .mobile .rail {
    right: 0.4rem;
  }

  .mobile .rail-name {
    display: none;
  }
</style>
