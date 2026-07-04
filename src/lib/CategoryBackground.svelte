<script>
  import { getCategoryTheme } from "$lib/h808";

  let {
    code = "400",
    title = "",
    subtitle = "",
    compact = false,
    showLegend = undefined,
  } = $props();

  function polygonPoints(sides, radius, cx, cy, rotation = 0) {
    return Array.from({ length: sides }, (_, index) => {
      const angle = ((Math.PI * 2) / sides) * index - Math.PI / 2 + rotation;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    }).join(" ");
  }

  function starPoints(sides, radius, cx, cy, step = 2, rotation = 0) {
    const vertices = Array.from({ length: sides }, (_, index) => {
      const angle = ((Math.PI * 2) / sides) * index - Math.PI / 2 + rotation;
      return {
        x: cx + Math.cos(angle) * radius,
        y: cy + Math.sin(angle) * radius,
      };
    });
    const points = [];
    let current = 0;

    for (let index = 0; index < sides; index += 1) {
      points.push(vertices[current]);
      current = (current + step) % sides;
    }

    points.push(points[0]);
    return points.map((point) => `${point.x.toFixed(2)},${point.y.toFixed(2)}`).join(" ");
  }

  function getSymbol(mainArea) {
    if (mainArea === 4) return "square";
    if (mainArea === 5) return "pentagram";
    if (mainArea === 6) return "hexagram";
    if (mainArea === 7) return "heptagram";
    return "square";
  }

  let theme = $derived(getCategoryTheme(code));
  let legendVisible = $derived(showLegend ?? !compact);
  let symbol = $derived(getSymbol(theme.mainArea));
</script>

<div
  class:compact
  class="background"
  style={`--category-primary:${theme.primary}; --category-secondary:${theme.secondary}; --category-accent:${theme.accent}; --category-surface:${theme.surface}; --category-glow:${theme.glow}; --rotation:${theme.rotationOffset}deg; --spin-duration:${theme.animationSeconds}s;`}
>
  <svg
    class="scene"
    viewBox="0 0 240 240"
    aria-hidden="true"
    preserveAspectRatio="xMidYMid meet"
  >
    <defs>
      <radialGradient id={`glow-${theme.code}`}>
        <stop offset="0%" stop-color={theme.accent} stop-opacity="0.95"></stop>
        <stop offset="55%" stop-color={theme.secondary} stop-opacity="0.35"></stop>
        <stop offset="100%" stop-color={theme.primary} stop-opacity="0"></stop>
      </radialGradient>
    </defs>

    <circle
      class="halo"
      cx="120"
      cy="120"
      r={compact ? 58 : 76}
      fill={`url(#glow-${theme.code})`}
    ></circle>

    <g class="spinner">
      {#if symbol === "square"}
        <rect
          class="symbol-fill"
          x={compact ? 78 : 68}
          y={compact ? 78 : 68}
          width={compact ? 84 : 104}
          height={compact ? 84 : 104}
          rx="2"
        ></rect>
        <rect
          class="symbol-line"
          x={compact ? 78 : 68}
          y={compact ? 78 : 68}
          width={compact ? 84 : 104}
          height={compact ? 84 : 104}
          rx="2"
        ></rect>
      {:else if symbol === "pentagram"}
        <polygon
          class="symbol-fill"
          points={polygonPoints(5, compact ? 50 : 62, 120, 120)}
        ></polygon>
        <polyline
          class="symbol-line star-line"
          points={starPoints(5, compact ? 50 : 62, 120, 120, 2)}
        ></polyline>
      {:else if symbol === "hexagram"}
        <polygon
          class="symbol-fill"
          points={polygonPoints(3, compact ? 52 : 64, 120, 120)}
        ></polygon>
        <polygon
          class="symbol-fill secondary"
          points={polygonPoints(3, compact ? 52 : 64, 120, 120, Math.PI)}
        ></polygon>
        <polygon
          class="symbol-line"
          points={polygonPoints(3, compact ? 52 : 64, 120, 120)}
        ></polygon>
        <polygon
          class="symbol-line"
          points={polygonPoints(3, compact ? 52 : 64, 120, 120, Math.PI)}
        ></polygon>
      {:else}
        <polygon
          class="symbol-fill"
          points={polygonPoints(7, compact ? 52 : 64, 120, 120)}
        ></polygon>
        <polyline
          class="symbol-line star-line"
          points={starPoints(7, compact ? 52 : 64, 120, 120, 2)}
        ></polyline>
      {/if}
    </g>
  </svg>

  {#if legendVisible}
    <div class="legend">
      <span class="code">{theme.code}</span>
      {#if title}
        <h1>{title}</h1>
      {/if}
      {#if subtitle}
        <p>{subtitle}</p>
      {/if}
    </div>
  {/if}
</div>

<style>
  .background {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    overflow: hidden;
    background:
      radial-gradient(circle at center, var(--category-glow), transparent 36%),
      linear-gradient(
        145deg,
        color-mix(in srgb, var(--category-surface) 82%, hsl(var(--background))),
        hsl(var(--background))
      );
  }

  .compact {
    border-radius: var(--radius);
  }

  .scene {
    position: relative;
    z-index: 0;
    width: min(94vmin, 58rem);
    height: min(94vmin, 58rem);
    opacity: 0.9;
    filter: drop-shadow(0 24px 44px rgba(0, 0, 0, 0.24));
  }

  .compact .scene {
    width: 118%;
    height: 118%;
    opacity: 0.86;
  }

  .halo {
    opacity: 0.72;
  }

  .spinner {
    transform-origin: center;
    animation: spin var(--spin-duration) linear infinite;
  }

  .symbol-fill {
    fill: color-mix(in srgb, var(--category-primary) 30%, transparent);
    stroke: none;
  }

  .symbol-fill.secondary {
    fill: color-mix(in srgb, var(--category-secondary) 24%, transparent);
  }

  .symbol-line {
    fill: none;
    stroke: color-mix(in srgb, var(--category-accent) 88%, white);
    stroke-width: 5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .star-line {
    stroke-width: 4.5;
  }

  .legend {
    position: absolute;
    inset: auto 0 0 0;
    padding: 1.5rem;
    background: linear-gradient(180deg, transparent, rgb(0 0 0 / 0.5));
    color: var(--ribbon-foreground);
  }

  .legend h1,
  .legend p {
    margin: 0;
  }

  .code {
    display: inline-flex;
    margin-bottom: 0.5rem;
    padding: 0.35rem 0.65rem;
    border: 1px solid color-mix(in srgb, var(--category-accent) 40%, white);
    border-radius: var(--radius);
    background: rgb(0 0 0 / 0.24);
    letter-spacing: 0;
    font-size: 0.78rem;
  }

  @keyframes spin {
    from {
      transform: scale(1.35) rotate(0deg);
    }
    to {
      transform: scale(1.35) rotate(360deg);
    }
  }
</style>
