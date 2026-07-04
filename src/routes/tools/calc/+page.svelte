<script>
  import Ribbon from "$lib/Ribbon.svelte";

  const buttons = [
    [
      { label: "C", action: "clear", tone: "utility" },
      { label: "(", value: "(" },
      { label: ")", value: ")" },
      { label: "/", value: "/", tone: "operator" },
    ],
    [
      { label: "7", value: "7" },
      { label: "8", value: "8" },
      { label: "9", value: "9" },
      { label: "*", value: "*", tone: "operator" },
    ],
    [
      { label: "4", value: "4" },
      { label: "5", value: "5" },
      { label: "6", value: "6" },
      { label: "-", value: "-", tone: "operator" },
    ],
    [
      { label: "1", value: "1" },
      { label: "2", value: "2" },
      { label: "3", value: "3" },
      { label: "+", value: "+", tone: "operator" },
    ],
    [
      { label: "0", value: "0" },
      { label: ".", value: "." },
      { label: "%", value: "%", tone: "operator" },
      { label: "=", action: "equals", tone: "equals" },
    ],
  ];

  let expression = $state("0");
  let message = $state("");
  let justEvaluated = $state(false);

  let preview = $derived.by(() => {
    if (!expression || expression === "0") {
      return "";
    }

    try {
      return formatNumber(evaluateExpression(expression));
    } catch {
      return "";
    }
  });

  function appendValue(value) {
    message = "";

    if (justEvaluated && /[0-9.(]/.test(value)) {
      expression = value === "." ? "0." : value;
    } else if (expression === "0" && /[0-9]/.test(value)) {
      expression = value;
    } else if (expression === "0" && value === ".") {
      expression = "0.";
    } else {
      expression += value;
    }

    justEvaluated = false;
  }

  function clearExpression() {
    expression = "0";
    message = "";
    justEvaluated = false;
  }

  function backspace() {
    if (justEvaluated) {
      clearExpression();
      return;
    }

    expression = expression.length > 1 ? expression.slice(0, -1) : "0";
    message = "";
  }

  function calculate() {
    try {
      expression = formatNumber(evaluateExpression(expression));
      message = "";
      justEvaluated = true;
    } catch (error) {
      message = error.message;
      justEvaluated = false;
    }
  }

  function handleButton(button) {
    if (button.action === "clear") {
      clearExpression();
      return;
    }

    if (button.action === "equals") {
      calculate();
      return;
    }

    appendValue(button.value);
  }

  function handleKeydown(event) {
    if (event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }

    if (/^[0-9+\-*/().%]$/.test(event.key)) {
      event.preventDefault();
      appendValue(event.key);
      return;
    }

    if (event.key === "Enter" || event.key === "=") {
      event.preventDefault();
      calculate();
      return;
    }

    if (event.key === "Backspace") {
      event.preventDefault();
      backspace();
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      clearExpression();
    }
  }

  function evaluateExpression(input) {
    const tokens = tokenize(input);
    let index = 0;

    function current() {
      return tokens[index];
    }

    function consume(expected) {
      if (current()?.value !== expected) {
        throw new Error("Check the expression");
      }

      index += 1;
    }

    function parseExpression() {
      let value = parseTerm();

      while (current()?.value === "+" || current()?.value === "-") {
        const operator = current().value;
        index += 1;
        const right = parseTerm();
        value = operator === "+" ? value + right : value - right;
      }

      return value;
    }

    function parseTerm() {
      let value = parseUnary();

      while (current()?.value === "*" || current()?.value === "/") {
        const operator = current().value;
        index += 1;
        const right = parseUnary();

        if (operator === "/" && right === 0) {
          throw new Error("Cannot divide by zero");
        }

        value = operator === "*" ? value * right : value / right;
      }

      return value;
    }

    function parseUnary() {
      if (current()?.value === "+") {
        index += 1;
        return parseUnary();
      }

      if (current()?.value === "-") {
        index += 1;
        return -parseUnary();
      }

      return parsePostfix();
    }

    function parsePostfix() {
      let value = parsePrimary();

      while (current()?.value === "%") {
        index += 1;
        value /= 100;
      }

      return value;
    }

    function parsePrimary() {
      const token = current();

      if (!token) {
        throw new Error("Check the expression");
      }

      if (token.type === "number") {
        index += 1;
        return token.value;
      }

      if (token.value === "(") {
        index += 1;
        const value = parseExpression();
        consume(")");
        return value;
      }

      throw new Error("Check the expression");
    }

    const value = parseExpression();

    if (index !== tokens.length || !Number.isFinite(value)) {
      throw new Error("Check the expression");
    }

    return value;
  }

  function tokenize(input) {
    const tokens = [];
    let index = 0;

    while (index < input.length) {
      const character = input[index];

      if (/\s/.test(character)) {
        index += 1;
        continue;
      }

      if (/[0-9.]/.test(character)) {
        let numberText = "";

        while (/[0-9.]/.test(input[index])) {
          numberText += input[index];
          index += 1;
        }

        if ((numberText.match(/\./g) ?? []).length > 1 || numberText === ".") {
          throw new Error("Check the number");
        }

        tokens.push({ type: "number", value: Number(numberText) });
        continue;
      }

      if ("+-*/()%".includes(character)) {
        tokens.push({ type: "operator", value: character });
        index += 1;
        continue;
      }

      throw new Error("Unsupported input");
    }

    return tokens;
  }

  function formatNumber(value) {
    if (!Number.isFinite(value)) {
      throw new Error("Result is not finite");
    }

    if (Object.is(value, -0)) {
      return "0";
    }

    return Number(value.toPrecision(12)).toString();
  }
</script>

<svelte:head>
  <title>Tools | Calculator</title>
</svelte:head>

<svelte:window onkeydown={handleKeydown} />

<section class="page">
  <Ribbon
    kicker={[{ label: "Tools" }]}
    title="Calculator"
    back={{ href: "/tools", label: "Tools" }}
  />

  <section class="calculator" aria-label="Calculator">
    <div class="display" aria-live="polite">
      <div class="expression">{expression}</div>
      <div class:error={message} class="preview">
        {message || (preview ? `= ${preview}` : "\u00a0")}
      </div>
    </div>

    <div class="keypad">
      {#each buttons as row}
        {#each row as button}
          <button
            type="button"
            class:utility={button.tone === "utility"}
            class:operator={button.tone === "operator"}
            class:equals={button.tone === "equals"}
            onclick={() => handleButton(button)}
          >
            {button.label}
          </button>
        {/each}
      {/each}
      <button type="button" class="utility wide" onclick={backspace}>Backspace</button>
    </div>
  </section>
</section>

<style>
  .page {
    display: grid;
    gap: 1.5rem;
    padding: 1.5rem;
  }

  .calculator {
    width: min(100%, 28rem);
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

  .display {
    min-height: 7rem;
    display: grid;
    align-content: end;
    gap: 0.45rem;
    padding: 1rem;
    border-radius: calc(var(--radius) - 0.15rem);
    background: color-mix(in srgb, var(--component-foreground) 7%, transparent);
  }

  .expression {
    width: 100%;
    overflow-wrap: anywhere;
    text-align: right;
    font-size: clamp(1.75rem, 7vw, 2.8rem);
    line-height: 1.05;
    font-variant-numeric: tabular-nums;
  }

  .preview {
    min-height: 1.4rem;
    text-align: right;
    font-size: var(--font-size-2);
    color: color-mix(in srgb, var(--component-foreground) 64%, transparent);
    font-variant-numeric: tabular-nums;
  }

  .preview.error {
    color: hsl(var(--destructive));
  }

  .keypad {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0.5rem;
  }

  button {
    min-height: 3.25rem;
    border: 0;
    border-radius: calc(var(--radius) - 0.15rem);
    color: var(--component-foreground);
    background: color-mix(in srgb, var(--component-foreground) 8%, transparent);
    cursor: pointer;
    font-size: 1.15rem;
    font-weight: 650;
  }

  button:hover {
    background: color-mix(in srgb, var(--component-foreground) 14%, transparent);
  }

  button:focus-visible {
    outline: 3px solid hsl(var(--ring) / 0.45);
    outline-offset: 2px;
  }

  button.utility {
    color: hsl(var(--accent-foreground));
    background: hsl(var(--accent) / 0.82);
  }

  button.operator {
    color: var(--menu-foreground);
    background: color-mix(in srgb, var(--menu-background) 82%, black);
  }

  button.equals {
    color: hsl(var(--primary-foreground));
    background: hsl(var(--primary));
  }

  button.wide {
    grid-column: 1 / -1;
    min-height: 2.9rem;
    font-size: var(--font-size-2);
  }
</style>
