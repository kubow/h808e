<script>
  import Button from "$lib/ui/Button.svelte";
  import Field from "$lib/ui/Field.svelte";
  import Stat from "$lib/ui/Stat.svelte";
  import { t } from "$lib/i18n";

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
  /** `language` key of the status line, "" for none */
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

    message = "color_hex_hint";
  }

  async function copyHex() {
    try {
      await navigator.clipboard.writeText(selectedColor);
      message = "color_copied";
    } catch {
      message = "color_copy_unavailable";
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


<section class="color-tool" style={`--selected-color: ${selectedColor}`}>
  <div class="preview" role="img" aria-label={$t("color_selected", { hex: selectedColor })}></div>

  <div class="side">
    <div class="controls">
      <Field label={$t("color_picker")}>
        <input type="color" value={selectedColor} oninput={handlePickerInput} />
      </Field>

      <Field label="Hex">
        <input
          class="hex"
          type="text"
          spellcheck="false"
          autocomplete="off"
          value={hexInput}
          oninput={handleHexInput}
        />
      </Field>

      <Button variant="outline" onclick={copyHex}>{$t("color_copy")}</Button>
    </div>

    {#if message}
      <p class={message === "color_copied" ? "ui-muted" : "ui-error"} aria-live="polite">{$t(message)}</p>
    {/if}

    <div class="values" aria-label={$t("color_values")}>
      <Stat label="Hex" value={selectedColor} />
      <Stat label="RGB" value={`${rgb.r}, ${rgb.g}, ${rgb.b}`} />
      <Stat label="HSL" value={`${hsl.h}, ${hsl.s}%, ${hsl.l}%`} />
    </div>

    <div class="swatches" role="group" aria-label={$t("color_swatches")}>
      {#each swatches as swatch}
        <button
          type="button"
          class:active={swatch === selectedColor}
          style={`--swatch: ${swatch}`}
          aria-label={$t("color_select", { hex: swatch })}
          aria-pressed={swatch === selectedColor}
          onclick={() => selectColor(swatch)}
        ></button>
      {/each}
    </div>
  </div>
</section>

<style>
  /* large sample of the colour on the left, readings and presets on the right */
  .color-tool {
    display: grid;
    grid-template-columns: minmax(0, 1.2fr) minmax(18rem, 1fr);
    gap: 1rem;
    align-content: start;
  }

  .preview {
    min-height: clamp(14rem, 50vh, 30rem);
    border-radius: var(--radius);
    background:
      linear-gradient(135deg, rgb(255 255 255 / 0.22), rgb(0 0 0 / 0.18)),
      var(--selected-color);
    box-shadow: inset 0 0 0 1px var(--border-subtle);
  }

  .side {
    display: grid;
    gap: 1rem;
    align-content: start;
  }

  .controls {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: 0.75rem;
    align-items: end;
  }

  .hex {
    font-variant-numeric: tabular-nums;
    text-transform: uppercase;
  }

  .values {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.5rem;
  }

  .swatches {
    display: grid;
    grid-template-columns: repeat(8, minmax(0, 1fr));
    gap: 0.5rem;
  }

  /* a swatch is the colour itself, so it stays its own small control */
  .swatches button {
    min-height: 3rem;
    padding: 0;
    border: 1px solid var(--border-subtle);
    border-radius: calc(var(--radius) - 0.15rem);
    background: var(--swatch);
    cursor: pointer;
  }

  .swatches button:focus-visible {
    outline: 3px solid var(--ui-ring);
    outline-offset: 2px;
  }

  .swatches button.active {
    box-shadow:
      inset 0 0 0 3px rgb(0 0 0 / 0.35),
      0 0 0 2px var(--ui-highlight);
  }

  @media (max-width: 920px) {
    .color-tool {
      grid-template-columns: 1fr;
    }

    .preview {
      min-height: 10rem;
    }
  }

  @media (max-width: 520px) {
    .controls,
    .values {
      grid-template-columns: 1fr;
    }

    .swatches {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }
</style>
