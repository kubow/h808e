<script>
  import Ribbon from "$lib/Ribbon.svelte";

  const swatches = [
    "#111827",
    "#1D5F8A",
    "#2F9E44",
    "#F59F00",
    "#E03131",
    "#7048E8",
    "#0CA678",
    "#F8FAFC",
  ];

  const initialColor = "#1D5F8A";

  let selectedColor = $state(initialColor);
  let hexInput = $state(initialColor);
  let message = $state("");

  let rgb = $derived(hexToRgb(selectedColor));
  let hsl = $derived(rgbToHsl(rgb.r, rgb.g, rgb.b));

  function normalizeHex(value) {
    const trimmed = value.trim();
    const candidate = trimmed.startsWith("#") ? trimmed : `#${trimmed}`;

    if (/^#[0-9a-f]{3}$/i.test(candidate)) {
      return `#${candidate
        .slice(1)
        .split("")
        .map((character) => character + character)
        .join("")}`.toUpperCase();
    }

    if (/^#[0-9a-f]{6}$/i.test(candidate)) {
      return candidate.toUpperCase();
    }

    return null;
  }

  function selectColor(color) {
    selectedColor = color.toUpperCase();
    hexInput = selectedColor;
    message = "";
  }

  function handlePickerInput(event) {
    selectColor(event.currentTarget.value);
  }

  function handleHexInput(event) {
    hexInput = event.currentTarget.value.toUpperCase();
    const normalized = normalizeHex(hexInput);

    if (normalized) {
      selectedColor = normalized;
      hexInput = normalized;
      message = "";
      return;
    }

    message = "Use #RGB or #RRGGBB";
  }

  async function copyHex() {
    try {
      await navigator.clipboard.writeText(selectedColor);
      message = "Copied";
    } catch {
      message = "Copy unavailable";
    }
  }

  function hexToRgb(hex) {
    const value = hex.replace("#", "");
    return {
      r: Number.parseInt(value.slice(0, 2), 16),
      g: Number.parseInt(value.slice(2, 4), 16),
      b: Number.parseInt(value.slice(4, 6), 16),
    };
  }

  function rgbToHsl(r, g, b) {
    const red = r / 255;
    const green = g / 255;
    const blue = b / 255;
    const max = Math.max(red, green, blue);
    const min = Math.min(red, green, blue);
    let hue = 0;
    let saturation = 0;
    const lightness = (max + min) / 2;

    if (max !== min) {
      const delta = max - min;
      saturation =
        lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);

      if (max === red) {
        hue = (green - blue) / delta + (green < blue ? 6 : 0);
      } else if (max === green) {
        hue = (blue - red) / delta + 2;
      } else {
        hue = (red - green) / delta + 4;
      }

      hue /= 6;
    }

    return {
      h: Math.round(hue * 360),
      s: Math.round(saturation * 100),
      l: Math.round(lightness * 100),
    };
  }
</script>

<svelte:head>
  <title>Tools | Color Picker</title>
</svelte:head>

<section class="page">
  <Ribbon
    kicker={[{ label: "Tools" }]}
    title="Color Picker"
    back={{ href: "/tools", label: "Tools" }}
  />

  <section class="panel" style={`--selected-color: ${selectedColor}`}>
    <div class="preview" aria-label={`Selected color ${selectedColor}`}></div>

    <div class="controls">
      <label class="picker">
        <span>Picker</span>
        <input type="color" value={selectedColor} oninput={handlePickerInput} />
      </label>

      <label class="hex-field">
        <span>Hex</span>
        <input
          type="text"
          spellcheck="false"
          autocomplete="off"
          inputmode="text"
          value={hexInput}
          oninput={handleHexInput}
        />
      </label>

      <button type="button" onclick={copyHex}>Copy</button>
    </div>

    <div class="values" aria-label="Color values">
      <span>{selectedColor}</span>
      <span>RGB {rgb.r}, {rgb.g}, {rgb.b}</span>
      <span>HSL {hsl.h}, {hsl.s}%, {hsl.l}%</span>
    </div>

    <div class="swatches" aria-label="Preset swatches">
      {#each swatches as swatch}
        <button
          type="button"
          class:active={swatch === selectedColor}
          style={`--swatch: ${swatch}`}
          aria-label={`Select ${swatch}`}
          onclick={() => selectColor(swatch)}
        ></button>
      {/each}
    </div>

    {#if message}
      <p class:warn={message !== "Copied"}>{message}</p>
    {/if}
  </section>
</section>

<style>
  .page {
    display: grid;
    gap: 1.5rem;
    padding: 1.5rem;
  }

  .panel {
    width: min(100%, 42rem);
    display: grid;
    gap: 1rem;
    justify-self: center;
    padding: 1rem;
    border-radius: var(--radius);
    color: var(--component-foreground);
    background: var(--component-background);
    box-shadow:
      inset 0 0 0 1px var(--border-subtle),
      0 1.2rem 2.5rem rgb(15 23 42 / 0.12);
  }

  .preview {
    min-height: 14rem;
    border-radius: calc(var(--radius) - 0.15rem);
    background:
      linear-gradient(135deg, rgb(255 255 255 / 0.32), rgb(0 0 0 / 0.18)),
      var(--selected-color);
    box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.16);
  }

  .controls {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: 0.75rem;
    align-items: end;
  }

  label {
    display: grid;
    gap: 0.35rem;
    min-width: 0;
    font-size: var(--font-size-1);
  }

  label span {
    color: color-mix(in srgb, var(--component-foreground) 68%, transparent);
  }

  input,
  button {
    min-height: 2.85rem;
    border: 1px solid var(--border-subtle);
    border-radius: calc(var(--radius) - 0.15rem);
    color: var(--component-foreground);
    background: hsl(var(--card));
  }

  input[type="color"] {
    width: 4.2rem;
    padding: 0.25rem;
    cursor: pointer;
  }

  input[type="text"] {
    width: 100%;
    padding: 0 0.85rem;
    font-variant-numeric: tabular-nums;
    text-transform: uppercase;
  }

  button {
    padding: 0 1rem;
    cursor: pointer;
    font-weight: 650;
  }

  button:focus-visible,
  input:focus-visible {
    outline: 3px solid hsl(var(--ring) / 0.45);
    outline-offset: 2px;
  }

  .values {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.6rem;
  }

  .values span {
    min-width: 0;
    overflow-wrap: anywhere;
    padding: 0.75rem;
    border-radius: calc(var(--radius) - 0.15rem);
    background: color-mix(in srgb, var(--component-foreground) 7%, transparent);
    font-variant-numeric: tabular-nums;
  }

  .swatches {
    display: grid;
    grid-template-columns: repeat(8, minmax(0, 1fr));
    gap: 0.5rem;
  }

  .swatches button {
    min-height: 3rem;
    padding: 0;
    background: var(--swatch);
  }

  .swatches button.active {
    box-shadow:
      inset 0 0 0 3px hsl(var(--background)),
      0 0 0 2px hsl(var(--ring));
  }

  p {
    margin: 0;
    font-size: var(--font-size-1);
  }

  p.warn {
    color: hsl(var(--destructive));
  }

  @media (max-width: 640px) {
    .controls,
    .values {
      grid-template-columns: 1fr;
    }

    .swatches {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }

    input[type="color"] {
      width: 100%;
    }
  }
</style>
