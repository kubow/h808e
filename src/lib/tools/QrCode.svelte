<script>
  import Button from "$lib/ui/Button.svelte";
  import Card from "$lib/ui/Card.svelte";
  import Field from "$lib/ui/Field.svelte";
  import Stat from "$lib/ui/Stat.svelte";
  import { t } from "$lib/i18n";

  const QR_VERSIONS = [
    null,
    { version: 1, size: 21, totalCodewords: 26, dataCodewords: 16, eccCodewords: 10, blocks: 1 },
    { version: 2, size: 25, totalCodewords: 44, dataCodewords: 28, eccCodewords: 16, blocks: 1 },
    { version: 3, size: 29, totalCodewords: 70, dataCodewords: 44, eccCodewords: 26, blocks: 1 },
    { version: 4, size: 33, totalCodewords: 100, dataCodewords: 64, eccCodewords: 18, blocks: 2 },
    { version: 5, size: 37, totalCodewords: 134, dataCodewords: 86, eccCodewords: 24, blocks: 2 },
    { version: 6, size: 41, totalCodewords: 172, dataCodewords: 108, eccCodewords: 16, blocks: 4 },
  ];

  const ALIGNMENT_CENTERS = {
    2: [6, 18],
    3: [6, 22],
    4: [6, 26],
    5: [6, 30],
    6: [6, 34],
  };

  const types = [
    { id: "text", label: "qr_type_text" },
    { id: "url", label: "qr_type_url" },
    { id: "email", label: "qr_type_email" },
    { id: "tel", label: "qr_type_tel" },
    { id: "sms", label: "qr_type_sms" },
    { id: "wifi", label: "qr_type_wifi" },
  ];

  let type = $state("text");
  let size = $state(256);
  let foreground = $state("#000000");
  let background = $state("#FFFFFF");
  /** translation key of the message shown when there is no QR code */
  let errorKey = $state("");
  let qr = $state(null);

  let fields = $state({
    text: "https://h808e.local/tools",
    url: "https://example.com",
    email: "",
    subject: "",
    tel: "",
    smsPhone: "",
    smsMessage: "",
    ssid: "",
    password: "",
    encryption: "WPA",
  });

  function updateField(name, event) {
    fields[name] = event.currentTarget.value;
  }

  function getPayload() {
    switch (type) {
      case "text":
        return fields.text.trim();
      case "url":
        return fields.url.trim();
      case "email": {
        const email = fields.email.trim();
        const subject = fields.subject.trim();
        return email ? `mailto:${email}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}` : "";
      }
      case "tel":
        return fields.tel.trim() ? `tel:${fields.tel.trim()}` : "";
      case "sms": {
        const phone = fields.smsPhone.trim();
        const body = fields.smsMessage.trim();
        return phone ? `sms:${phone}${body ? `?body=${encodeURIComponent(body)}` : ""}` : "";
      }
      case "wifi": {
        const ssid = escapeWifi(fields.ssid.trim());
        const password = escapeWifi(fields.password);
        if (!ssid) return "";
        return fields.encryption === "nopass"
          ? `WIFI:T:nopass;S:${ssid};;`
          : `WIFI:T:${fields.encryption};S:${ssid};P:${password};;`;
      }
      default:
        return "";
    }
  }

  function escapeWifi(value) {
    return value.replace(/([\\;,":])/g, "\\$1");
  }

  function generateQr() {
    const payload = getPayload();

    if (!payload) {
      qr = null;
      errorKey = "qr_error_required";
      return;
    }

    try {
      const encoded = encodeQr(payload);
      qr = encoded;
      errorKey = "";
    } catch (error) {
      qr = null;
      errorKey = error.message;
    }
  }

  function downloadPng() {
    if (!qr) return;

    const quietZone = 4;
    const moduleCount = qr.size + quietZone * 2;
    const canvasSize = Number(size);
    const scale = canvasSize / moduleCount;
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");

    if (!context) return;

    canvas.width = canvasSize;
    canvas.height = canvasSize;

    context.fillStyle = background;
    context.fillRect(0, 0, canvasSize, canvasSize);
    context.fillStyle = foreground;

    for (let y = 0; y < qr.size; y += 1) {
      for (let x = 0; x < qr.size; x += 1) {
        if (qr.modules[y][x]) {
          context.fillRect((x + quietZone) * scale, (y + quietZone) * scale, scale, scale);
        }
      }
    }

    const link = document.createElement("a");
    link.download = "qrcode.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  function encodeQr(text) {
    const bytes = [...new TextEncoder().encode(text)];
    const config = QR_VERSIONS.find((entry) => entry && canFitBytes(entry, bytes.length));

    if (!config) {
      throw new Error("qr_error_too_long");
    }

    const dataCodewords = makeDataCodewords(bytes, config.dataCodewords, config.version);
    const finalCodewords = addErrorCorrection(dataCodewords, config);
    if (finalCodewords.length !== config.totalCodewords) {
      throw new Error("qr_error_failed");
    }
    const modules = buildMatrix(finalCodewords, config);

    return {
      version: config.version,
      size: config.size,
      byteLength: bytes.length,
      modules,
    };
  }

  function canFitBytes(config, byteLength) {
    const capacityBits = config.dataCodewords * 8;
    const requiredBits = 4 + 8 + byteLength * 8;
    return requiredBits <= capacityBits;
  }

  function makeDataCodewords(bytes, capacity, version) {
    const bits = [];
    appendBits(bits, 0b0100, 4);
    appendBits(bits, bytes.length, version < 10 ? 8 : 16);

    for (const byte of bytes) {
      appendBits(bits, byte, 8);
    }

    const capacityBits = capacity * 8;
    appendBits(bits, 0, Math.min(4, capacityBits - bits.length));

    while (bits.length % 8 !== 0) {
      bits.push(0);
    }

    const codewords = [];
    for (let index = 0; index < bits.length; index += 8) {
      codewords.push(bits.slice(index, index + 8).reduce((value, bit) => (value << 1) | bit, 0));
    }

    for (let pad = 0; codewords.length < capacity; pad += 1) {
      codewords.push(pad % 2 === 0 ? 0xec : 0x11);
    }

    return codewords;
  }

  function appendBits(bits, value, length) {
    for (let index = length - 1; index >= 0; index -= 1) {
      bits.push((value >>> index) & 1);
    }
  }

  function addErrorCorrection(dataCodewords, config) {
    const dataBlocks = splitBlocks(dataCodewords, config.blocks);
    const eccBlocks = dataBlocks.map((block) => reedSolomonRemainder(block, config.eccCodewords));
    const result = [];
    const maxDataLength = Math.max(...dataBlocks.map((block) => block.length));

    for (let index = 0; index < maxDataLength; index += 1) {
      for (const block of dataBlocks) {
        if (index < block.length) result.push(block[index]);
      }
    }

    for (let index = 0; index < config.eccCodewords; index += 1) {
      for (const block of eccBlocks) {
        result.push(block[index]);
      }
    }

    return result;
  }

  function splitBlocks(codewords, count) {
    const blockSize = codewords.length / count;
    return Array.from({ length: count }, (_, index) =>
      codewords.slice(index * blockSize, (index + 1) * blockSize)
    );
  }

  function reedSolomonRemainder(data, degree) {
    const generator = reedSolomonGenerator(degree);
    const result = Array(degree).fill(0);

    for (const byte of data) {
      const factor = byte ^ result.shift();
      result.push(0);

      generator.forEach((coefficient, index) => {
        result[index] ^= gfMultiply(coefficient, factor);
      });
    }

    return result;
  }

  function reedSolomonGenerator(degree) {
    const result = Array(degree).fill(0);
    result[degree - 1] = 1;
    let root = 1;

    for (let index = 0; index < degree; index += 1) {
      for (let coefficient = 0; coefficient < degree; coefficient += 1) {
        result[coefficient] = gfMultiply(result[coefficient], root);
        if (coefficient + 1 < degree) {
          result[coefficient] ^= result[coefficient + 1];
        }
      }
      root = gfMultiply(root, 0x02);
    }

    return result;
  }

  const gfExp = [];
  const gfLog = [];
  let gfValue = 1;
  for (let index = 0; index < 255; index += 1) {
    gfExp[index] = gfValue;
    gfLog[gfValue] = index;
    gfValue <<= 1;
    if (gfValue & 0x100) gfValue ^= 0x11d;
  }
  for (let index = 255; index < 512; index += 1) {
    gfExp[index] = gfExp[index - 255];
  }

  function gfMultiply(left, right) {
    if (left === 0 || right === 0) return 0;
    return gfExp[gfLog[left] + gfLog[right]];
  }

  function buildMatrix(codewords, config) {
    const modules = Array.from({ length: config.size }, () => Array(config.size).fill(false));
    const reserved = Array.from({ length: config.size }, () => Array(config.size).fill(false));

    function set(x, y, value, reserve = true) {
      if (x < 0 || y < 0 || x >= config.size || y >= config.size) return;
      modules[y][x] = Boolean(value);
      if (reserve) reserved[y][x] = true;
    }

    drawFinder(set, 0, 0);
    drawFinder(set, config.size - 7, 0);
    drawFinder(set, 0, config.size - 7);
    drawAlignmentPatterns(set, reserved, config);
    drawTimingPatterns(set, reserved, config.size);
    reserveFormatAreas(reserved, config.size);
    set(8, config.size - 8, true);

    placeData(modules, reserved, codewords, config.size);
    drawFormatBits(set, config.size, 0);

    return modules;
  }

  function drawFinder(set, x, y) {
    for (let dy = -1; dy <= 7; dy += 1) {
      for (let dx = -1; dx <= 7; dx += 1) {
        const inPattern = dx >= 0 && dx <= 6 && dy >= 0 && dy <= 6;
        const dark =
          inPattern &&
          (dx === 0 ||
            dx === 6 ||
            dy === 0 ||
            dy === 6 ||
            (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4));
        set(x + dx, y + dy, dark);
      }
    }
  }

  function drawAlignmentPatterns(set, reserved, config) {
    const centers = ALIGNMENT_CENTERS[config.version] || [];

    for (const y of centers) {
      for (const x of centers) {
        if (reserved[y]?.[x]) continue;

        for (let dy = -2; dy <= 2; dy += 1) {
          for (let dx = -2; dx <= 2; dx += 1) {
            set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
          }
        }
      }
    }
  }

  function drawTimingPatterns(set, reserved, size) {
    for (let index = 8; index < size - 8; index += 1) {
      if (!reserved[6][index]) set(index, 6, index % 2 === 0);
      if (!reserved[index][6]) set(6, index, index % 2 === 0);
    }
  }

  function reserveFormatAreas(reserved, size) {
    for (let index = 0; index <= 8; index += 1) {
      if (index !== 6) {
        reserved[8][index] = true;
        reserved[index][8] = true;
      }
    }

    for (let index = 0; index < 8; index += 1) {
      reserved[8][size - 1 - index] = true;
      reserved[size - 1 - index][8] = true;
    }
  }

  function placeData(modules, reserved, codewords, size) {
    const bits = [];
    for (const codeword of codewords) appendBits(bits, codeword, 8);

    let bitIndex = 0;
    let upward = true;

    for (let x = size - 1; x >= 1; x -= 2) {
      if (x === 6) x -= 1;

      for (let vertical = 0; vertical < size; vertical += 1) {
        const y = upward ? size - 1 - vertical : vertical;

        for (let dx = 0; dx < 2; dx += 1) {
          const xx = x - dx;
          if (reserved[y][xx]) continue;

          const raw = bitIndex < bits.length ? bits[bitIndex] === 1 : false;
          const masked = raw !== ((xx + y) % 2 === 0);
          modules[y][xx] = masked;
          bitIndex += 1;
        }
      }

      upward = !upward;
    }
  }

  function drawFormatBits(set, size, mask) {
    const errorCorrectionMedium = 0b00;
    const data = (errorCorrectionMedium << 3) | mask;
    let bits = data << 10;

    for (let index = 14; index >= 10; index -= 1) {
      if ((bits >>> index) & 1) {
        bits ^= 0x537 << (index - 10);
      }
    }

    bits = ((data << 10) | bits) ^ 0x5412;

    for (let index = 0; index <= 5; index += 1) set(8, index, getFormatBit(bits, index));
    set(8, 7, getFormatBit(bits, 6));
    set(8, 8, getFormatBit(bits, 7));
    set(7, 8, getFormatBit(bits, 8));
    for (let index = 9; index < 15; index += 1) set(14 - index, 8, getFormatBit(bits, index));

    for (let index = 0; index < 8; index += 1) set(size - 1 - index, 8, getFormatBit(bits, index));
    for (let index = 8; index < 15; index += 1) set(8, size - 15 + index, getFormatBit(bits, index));
    set(8, size - 8, true);
  }

  function getFormatBit(bits, index) {
    return ((bits >>> index) & 1) !== 0;
  }

  $effect(() => {
    generateQr();
  });
</script>

<div class="qr-tool">
  <div class="controls">
    <Card variant="panel" title={$t("qr_content")}>
      <div class="stack">
        <Field label={$t("qr_type")}>
          <select bind:value={type}>
            {#each types as option}
              <option value={option.id}>{$t(option.label)}</option>
            {/each}
          </select>
        </Field>

        {#if type === "text"}
          <Field label={$t("qr_field_text")}>
            <textarea rows="5" value={fields.text} oninput={(event) => updateField("text", event)}></textarea>
          </Field>
        {:else if type === "url"}
          <Field label={$t("qr_field_url")}>
            <input type="url" value={fields.url} oninput={(event) => updateField("url", event)} />
          </Field>
        {:else if type === "email"}
          <Field label={$t("qr_field_email")}>
            <input type="email" value={fields.email} oninput={(event) => updateField("email", event)} />
          </Field>
          <Field label={$t("qr_field_subject")}>
            <input value={fields.subject} oninput={(event) => updateField("subject", event)} />
          </Field>
        {:else if type === "tel"}
          <Field label={$t("qr_field_phone")}>
            <input type="tel" value={fields.tel} oninput={(event) => updateField("tel", event)} />
          </Field>
        {:else if type === "sms"}
          <Field label={$t("qr_field_phone")}>
            <input type="tel" value={fields.smsPhone} oninput={(event) => updateField("smsPhone", event)} />
          </Field>
          <Field label={$t("qr_field_message")}>
            <input value={fields.smsMessage} oninput={(event) => updateField("smsMessage", event)} />
          </Field>
        {:else if type === "wifi"}
          <Field label={$t("qr_field_ssid")}>
            <input value={fields.ssid} oninput={(event) => updateField("ssid", event)} />
          </Field>
          <Field label={$t("qr_field_password")}>
            <input type="password" value={fields.password} oninput={(event) => updateField("password", event)} />
          </Field>
          <Field label={$t("qr_field_encryption")}>
            <select value={fields.encryption} oninput={(event) => updateField("encryption", event)}>
              <option value="WPA">WPA/WPA2</option>
              <option value="WEP">WEP</option>
              <option value="nopass">{$t("qr_encryption_none")}</option>
            </select>
          </Field>
        {/if}
      </div>
    </Card>

    <Card variant="panel" title={$t("qr_appearance")}>
      <div class="settings">
        <Field label={$t("qr_size")}>
          <select bind:value={size}>
            <option value={128}>{$t("qr_size_small")}</option>
            <option value={256}>{$t("qr_size_medium")}</option>
            <option value={512}>{$t("qr_size_large")}</option>
          </select>
        </Field>
        <Field label={$t("qr_foreground")}>
          <input type="color" bind:value={foreground} />
        </Field>
        <Field label={$t("qr_background")}>
          <input type="color" bind:value={background} />
        </Field>
      </div>
    </Card>
  </div>

  <Card class="qr-preview" variant="panel" title={$t("qr_preview")}>
    <div class="preview-body">
      <div class="qr-frame" class:has-code={qr} style={`--qr-size: ${size}px; --qr-background: ${background};`}>
        {#if qr}
          <svg
            viewBox={`0 0 ${qr.size + 8} ${qr.size + 8}`}
            role="img"
            aria-label={$t("qr_generated_alt")}
            shape-rendering="crispEdges"
          >
            <rect width={qr.size + 8} height={qr.size + 8} fill={background}></rect>
            {#each qr.modules as row, y}
              {#each row as cell, x}
                {#if cell}
                  <rect x={x + 4} y={y + 4} width="1" height="1" fill={foreground}></rect>
                {/if}
              {/each}
            {/each}
          </svg>
        {:else}
          <div class="empty-preview ui-muted">{$t("qr_empty")}</div>
        {/if}
      </div>

      {#if qr}
        <div class="stats">
          <Stat label={$t("qr_stat_bytes")} value={qr.byteLength} />
          <Stat label={$t("qr_stat_version")} value={qr.version} />
          <Stat label={$t("qr_stat_modules")} value={`${qr.size} × ${qr.size}`} />
        </div>
      {:else if errorKey}
        <p class="ui-error">{$t(errorKey)}</p>
      {/if}

      <div class="actions">
        <Button onclick={generateQr}>{$t("qr_generate")}</Button>
        <Button variant="outline" disabled={!qr} onclick={downloadPng}>{$t("qr_download_png")}</Button>
      </div>
    </div>
  </Card>
</div>

<style>
  /* controls on the left, the code itself takes the rest of the popup */
  .qr-tool {
    display: grid;
    grid-template-columns: minmax(18rem, 26rem) minmax(0, 1fr);
    gap: 1rem;
    align-items: start;
    min-height: 100%;
  }

  .controls,
  .stack {
    display: grid;
    gap: 1rem;
  }

  .stack {
    gap: 0.75rem;
  }

  .settings {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto auto;
    gap: 0.75rem;
    align-items: end;
  }

  .qr-tool :global(.qr-preview) {
    align-self: stretch;
  }

  .preview-body {
    display: grid;
    gap: 1rem;
    justify-items: center;
    align-content: center;
    min-height: calc(100% - 2.5rem);
  }

  /* a QR needs contrast, so the frame keeps the chosen (usually light) background */
  .qr-frame {
    width: min(100%, calc(var(--qr-size) + 2rem));
    display: grid;
    place-items: center;
    padding: 1rem;
    border-radius: var(--radius);
    background: var(--ui-field);
    box-shadow:
      inset 0 0 0 1px var(--border-subtle),
      var(--ui-shadow);
  }

  .qr-frame.has-code {
    background: var(--qr-background);
  }

  svg,
  .empty-preview {
    width: var(--qr-size);
    max-width: 100%;
    aspect-ratio: 1;
  }

  .empty-preview {
    display: grid;
    place-items: center;
  }

  .stats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.5rem;
    width: min(100%, 28rem);
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.5rem;
  }

  p {
    margin: 0;
    text-align: center;
  }

  @media (max-width: 920px) {
    .qr-tool {
      grid-template-columns: 1fr;
    }
  }
</style>
