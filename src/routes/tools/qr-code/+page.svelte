<script>
  import Ribbon from "$lib/Ribbon.svelte";
  import Button from "$lib/ui/Button.svelte";
  import Card from "$lib/ui/Card.svelte";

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
    { id: "text", label: "Text" },
    { id: "url", label: "URL" },
    { id: "email", label: "Email" },
    { id: "tel", label: "Phone Number" },
    { id: "sms", label: "SMS" },
    { id: "wifi", label: "WiFi Network" },
  ];

  let type = $state("text");
  let size = $state(256);
  let foreground = $state("#000000");
  let background = $state("#FFFFFF");
  let message = $state("");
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
      message = "Fill in the required fields.";
      return;
    }

    try {
      const encoded = encodeQr(payload);
      qr = encoded;
      message = `${encoded.byteLength} bytes, version ${encoded.version}, ${encoded.size} modules`;
    } catch (error) {
      qr = null;
      message = error.message;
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
      throw new Error("Content is too long for this compact generator. Keep it under about 100 bytes.");
    }

    const dataCodewords = makeDataCodewords(bytes, config.dataCodewords, config.version);
    const finalCodewords = addErrorCorrection(dataCodewords, config);
    if (finalCodewords.length !== config.totalCodewords) {
      throw new Error("QR code generation failed.");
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

<svelte:head>
  <title>Tools | QR Code Generator</title>
</svelte:head>

<section class="page">
  <Ribbon
    kicker={[{ label: "Tools" }]}
    title="QR Code Generator"
    back={{ href: "/tools", label: "Tools" }}
  />

  <div class="layout">
    <Card class="controls" variant="panel">
      <div class="field">
        <label for="qr-type">QR Code Type</label>
        <select id="qr-type" bind:value={type}>
          {#each types as option}
            <option value={option.id}>{option.label}</option>
          {/each}
        </select>
      </div>

      {#if type === "text"}
        <div class="field">
          <label for="qr-text">Text</label>
          <textarea id="qr-text" rows="5" value={fields.text} oninput={(event) => updateField("text", event)}></textarea>
        </div>
      {:else if type === "url"}
        <div class="field">
          <label for="qr-url">URL</label>
          <input id="qr-url" type="url" value={fields.url} oninput={(event) => updateField("url", event)} />
        </div>
      {:else if type === "email"}
        <div class="field">
          <label for="qr-email">Email</label>
          <input id="qr-email" type="email" value={fields.email} oninput={(event) => updateField("email", event)} />
        </div>
        <div class="field">
          <label for="qr-subject">Subject</label>
          <input id="qr-subject" value={fields.subject} oninput={(event) => updateField("subject", event)} />
        </div>
      {:else if type === "tel"}
        <div class="field">
          <label for="qr-tel">Phone Number</label>
          <input id="qr-tel" type="tel" value={fields.tel} oninput={(event) => updateField("tel", event)} />
        </div>
      {:else if type === "sms"}
        <div class="field">
          <label for="qr-sms-phone">Phone Number</label>
          <input id="qr-sms-phone" type="tel" value={fields.smsPhone} oninput={(event) => updateField("smsPhone", event)} />
        </div>
        <div class="field">
          <label for="qr-sms-message">Message</label>
          <input id="qr-sms-message" value={fields.smsMessage} oninput={(event) => updateField("smsMessage", event)} />
        </div>
      {:else if type === "wifi"}
        <div class="field">
          <label for="qr-ssid">Network Name</label>
          <input id="qr-ssid" value={fields.ssid} oninput={(event) => updateField("ssid", event)} />
        </div>
        <div class="field">
          <label for="qr-password">Password</label>
          <input id="qr-password" type="password" value={fields.password} oninput={(event) => updateField("password", event)} />
        </div>
        <div class="field">
          <label for="qr-encryption">Encryption</label>
          <select id="qr-encryption" value={fields.encryption} oninput={(event) => updateField("encryption", event)}>
            <option value="WPA">WPA/WPA2</option>
            <option value="WEP">WEP</option>
            <option value="nopass">No Password</option>
          </select>
        </div>
      {/if}

      <div class="settings">
        <div class="field">
          <label for="qr-size">Size</label>
          <select id="qr-size" bind:value={size}>
            <option value={128}>Small</option>
            <option value={256}>Medium</option>
            <option value={512}>Large</option>
          </select>
        </div>
        <div class="field">
          <label for="qr-foreground">Foreground</label>
          <input id="qr-foreground" type="color" bind:value={foreground} />
        </div>
        <div class="field">
          <label for="qr-background">Background</label>
          <input id="qr-background" type="color" bind:value={background} />
        </div>
      </div>

      <div class="actions">
        <Button onclick={generateQr}>Generate</Button>
        <Button variant="outline" disabled={!qr} onclick={downloadPng}>Download PNG</Button>
      </div>
    </Card>

    <Card class="preview" variant="panel">
      <div class="qr-frame" style={`--qr-size: ${size}px; --qr-foreground: ${foreground}; --qr-background: ${background};`}>
        {#if qr}
          <svg
            viewBox={`0 0 ${qr.size + 8} ${qr.size + 8}`}
            role="img"
            aria-label="Generated QR code"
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
          <div class="empty-preview">No QR code</div>
        {/if}
      </div>

      <p class:error={!qr}>{message}</p>
    </Card>
  </div>
</section>

<style>
  .page {
    display: grid;
    gap: 1.5rem;
    padding: 1.5rem;
  }

  .layout {
    display: grid;
    grid-template-columns: minmax(18rem, 28rem) minmax(0, 1fr);
    gap: 1rem;
    align-items: start;
  }

  :global(.controls),
  :global(.preview) {
    display: grid;
    gap: 1rem;
  }

  .field {
    display: grid;
    gap: 0.4rem;
  }

  label {
    font-size: var(--font-size-1);
    color: color-mix(in srgb, var(--component-foreground) 68%, transparent);
  }

  input,
  select,
  textarea {
    width: 100%;
    border: 1px solid var(--border-subtle);
    border-radius: calc(var(--radius) - 0.15rem);
    padding: 0.75rem;
    color: var(--component-foreground);
    background: hsl(var(--card));
  }

  textarea {
    resize: vertical;
    min-height: 8rem;
  }

  input[type="color"] {
    min-height: 2.85rem;
    padding: 0.25rem;
  }

  .settings {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.75rem;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .qr-frame {
    width: min(100%, calc(var(--qr-size) + 2rem));
    display: grid;
    place-items: center;
    justify-self: center;
    padding: 1rem;
    border-radius: var(--radius);
    background:
      linear-gradient(135deg, rgb(255 255 255 / 0.22), rgb(0 0 0 / 0.06)),
      var(--qr-background);
    box-shadow:
      inset 0 0 0 1px var(--border-subtle),
      0 18px 36px rgb(15 23 42 / 0.14);
  }

  svg,
  .empty-preview {
    width: var(--qr-size);
    max-width: 100%;
    aspect-ratio: 1;
  }

  svg {
    background: var(--qr-background);
  }

  .empty-preview {
    display: grid;
    place-items: center;
    color: color-mix(in srgb, var(--component-foreground) 64%, transparent);
    background: color-mix(in srgb, var(--component-foreground) 7%, transparent);
  }

  p {
    margin: 0;
    text-align: center;
    font-size: var(--font-size-1);
    color: color-mix(in srgb, var(--component-foreground) 70%, transparent);
  }

  p.error {
    color: hsl(var(--destructive));
  }

  @media (max-width: 820px) {
    .page {
      padding: 1rem;
    }

    .layout,
    .settings {
      grid-template-columns: 1fr;
    }
  }
</style>
