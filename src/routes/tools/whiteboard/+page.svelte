<script>
  import { onMount } from "svelte";
  import Ribbon from "$lib/Ribbon.svelte";
  import Badge from "$lib/ui/Badge.svelte";
  import Button from "$lib/ui/Button.svelte";
  import Card from "$lib/ui/Card.svelte";

  const STORAGE_KEY = "h808e-whiteboard-v1";
  const BOARD_WIDTH = 1920;
  const BOARD_HEIGHT = 1080;
  const tools = [
    { id: "edit", label: "Edit" },
    { id: "pen", label: "Pen" },
    { id: "highlighter", label: "Highlighter" },
    { id: "eraser", label: "Eraser" },
  ];

  let canvas;
  let mounted = false;
  let isDrawing = false;
  let activeStroke = null;
  let movingStroke = null;

  let boards = $state([createBoard("Whiteboard 1")]);
  let currentIndex = $state(0);
  let currentTool = $state("pen");
  let color = $state("#1D5F8A");
  let brushSize = $state(6);
  let selectedStrokeId = $state("");

  let currentBoard = $derived(boards[currentIndex] ?? boards[0]);
  let boardCount = $derived(boards.length);
  let boardPosition = $derived(`${currentIndex + 1} / ${boardCount}`);
  let canUndo = $derived((currentBoard?.strokes?.length ?? 0) > 0);
  let selectedStroke = $derived(
    currentBoard?.strokes?.find((stroke) => stroke.id === selectedStrokeId)
  );

  function createBoard(title = "Whiteboard", source = null) {
    return {
      id: makeId(),
      title,
      strokes: source?.strokes ? cloneStrokes(source.strokes) : [],
    };
  }

  function cloneStrokes(strokes) {
    if (typeof structuredClone === "function") {
      return structuredClone(strokes);
    }

    return JSON.parse(JSON.stringify(strokes));
  }

  function makeId() {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function getContext(targetCanvas = canvas) {
    return targetCanvas?.getContext("2d");
  }

  function drawBoard(targetCanvas = canvas, board = currentBoard, showSelection = targetCanvas === canvas) {
    const context = getContext(targetCanvas);
    if (!context || !board) return;

    context.save();
    context.clearRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);

    for (const stroke of board.strokes) {
      drawStroke(context, stroke);
    }

    if (activeStroke) {
      drawStroke(context, activeStroke);
    }

    if (showSelection && selectedStroke) {
      drawSelection(context, selectedStroke);
    }

    context.restore();
  }

  function drawStroke(context, stroke) {
    const points = stroke.points ?? [];
    if (points.length === 0) return;

    context.save();
    context.lineCap = "round";
    context.lineJoin = "round";
    context.lineWidth = stroke.tool === "eraser" ? stroke.size * 2.4 : stroke.size;

    if (stroke.tool === "eraser") {
      context.globalCompositeOperation = "destination-out";
      context.strokeStyle = "rgb(0 0 0)";
      context.fillStyle = "rgb(0 0 0)";
    } else if (stroke.tool === "highlighter") {
      context.globalAlpha = 0.32;
      context.lineWidth = stroke.size * 2;
      context.strokeStyle = stroke.color;
      context.fillStyle = stroke.color;
    } else {
      context.strokeStyle = stroke.color;
      context.fillStyle = stroke.color;
    }

    if (points.length === 1) {
      context.beginPath();
      context.arc(points[0].x, points[0].y, context.lineWidth / 2, 0, Math.PI * 2);
      context.fill();
      context.restore();
      return;
    }

    context.beginPath();
    context.moveTo(points[0].x, points[0].y);

    for (let index = 1; index < points.length; index += 1) {
      const previous = points[index - 1];
      const point = points[index];
      const midX = (previous.x + point.x) / 2;
      const midY = (previous.y + point.y) / 2;
      context.quadraticCurveTo(previous.x, previous.y, midX, midY);
    }

    const last = points[points.length - 1];
    context.lineTo(last.x, last.y);
    context.stroke();
    context.restore();
  }

  function drawSelection(context, stroke) {
    const bounds = getStrokeBounds(stroke);
    if (!bounds) return;

    const padding = Math.max(14, stroke.size * 2.8);
    const x = bounds.minX - padding;
    const y = bounds.minY - padding;
    const width = bounds.maxX - bounds.minX + padding * 2;
    const height = bounds.maxY - bounds.minY + padding * 2;

    context.save();
    context.globalCompositeOperation = "source-over";
    context.strokeStyle = "#1D5F8A";
    context.fillStyle = "#1D5F8A";
    context.lineWidth = 3;
    context.setLineDash([12, 8]);
    context.strokeRect(x, y, width, height);
    context.setLineDash([]);

    for (const point of [
      { x, y },
      { x: x + width, y },
      { x: x + width, y: y + height },
      { x, y: y + height },
    ]) {
      context.beginPath();
      context.arc(point.x, point.y, 7, 0, Math.PI * 2);
      context.fill();
    }

    context.restore();
  }

  function getStrokeBounds(stroke) {
    const points = stroke?.points ?? [];
    if (points.length === 0) return null;

    return points.reduce(
      (bounds, point) => ({
        minX: Math.min(bounds.minX, point.x),
        minY: Math.min(bounds.minY, point.y),
        maxX: Math.max(bounds.maxX, point.x),
        maxY: Math.max(bounds.maxY, point.y),
      }),
      {
        minX: points[0].x,
        minY: points[0].y,
        maxX: points[0].x,
        maxY: points[0].y,
      }
    );
  }

  function hitTestStroke(point) {
    const strokes = currentBoard?.strokes ?? [];

    for (let index = strokes.length - 1; index >= 0; index -= 1) {
      const stroke = strokes[index];
      if (isPointNearStroke(point, stroke)) {
        return stroke;
      }
    }

    return null;
  }

  function isPointNearStroke(point, stroke) {
    const points = stroke.points ?? [];
    if (points.length === 0) return false;

    const tolerance = Math.max(14, stroke.size * (stroke.tool === "highlighter" ? 2.6 : 2.1));

    if (points.length === 1) {
      return Math.hypot(point.x - points[0].x, point.y - points[0].y) <= tolerance;
    }

    for (let index = 1; index < points.length; index += 1) {
      if (distanceToSegment(point, points[index - 1], points[index]) <= tolerance) {
        return true;
      }
    }

    return false;
  }

  function distanceToSegment(point, start, end) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;

    if (dx === 0 && dy === 0) {
      return Math.hypot(point.x - start.x, point.y - start.y);
    }

    const progress = clamp(
      ((point.x - start.x) * dx + (point.y - start.y) * dy) / (dx * dx + dy * dy),
      0,
      1
    );
    const x = start.x + progress * dx;
    const y = start.y + progress * dy;
    return Math.hypot(point.x - x, point.y - y);
  }

  function selectStroke(stroke) {
    selectedStrokeId = stroke?.id || "";

    if (stroke) {
      brushSize = stroke.size;
      if (stroke.tool !== "eraser" && stroke.color) {
        color = stroke.color;
      }
    }
  }

  function translateStroke(stroke, dx, dy) {
    stroke.points = stroke.points.map((point) => ({
      ...point,
      x: clamp(point.x + dx, 0, BOARD_WIDTH),
      y: clamp(point.y + dy, 0, BOARD_HEIGHT),
    }));
  }

  function getPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: clamp(((event.clientX - rect.left) / rect.width) * BOARD_WIDTH, 0, BOARD_WIDTH),
      y: clamp(((event.clientY - rect.top) / rect.height) * BOARD_HEIGHT, 0, BOARD_HEIGHT),
      pressure: event.pressure || 1,
    };
  }

  function startStroke(event) {
    if (event.button !== 0 && event.pointerType !== "touch" && event.pointerType !== "pen") {
      return;
    }

    event.preventDefault();
    canvas.setPointerCapture?.(event.pointerId);

    if (currentTool === "edit") {
      const point = getPoint(event);
      const stroke = hitTestStroke(point);
      selectStroke(stroke);
      movingStroke = stroke ? { id: stroke.id, lastPoint: point } : null;
      drawBoard();
      return;
    }

    selectedStrokeId = "";
    isDrawing = true;
    activeStroke = {
      id: makeId(),
      tool: currentTool,
      color,
      size: Number(brushSize),
      points: [getPoint(event)],
    };
    drawBoard();
  }

  function moveStroke(event) {
    if (currentTool === "edit" && movingStroke && selectedStroke) {
      event.preventDefault();
      const point = getPoint(event);
      const dx = point.x - movingStroke.lastPoint.x;
      const dy = point.y - movingStroke.lastPoint.y;
      translateStroke(selectedStroke, dx, dy);
      movingStroke.lastPoint = point;
      drawBoard();
      return;
    }

    if (!isDrawing || !activeStroke) return;

    event.preventDefault();
    const point = getPoint(event);
    const last = activeStroke.points[activeStroke.points.length - 1];
    const distance = Math.hypot(point.x - last.x, point.y - last.y);

    if (distance < 1) return;

    activeStroke.points.push(point);
    drawBoard();
  }

  function finishStroke(event) {
    if (currentTool === "edit" && movingStroke) {
      event.preventDefault();
      if (canvas.hasPointerCapture?.(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
      movingStroke = null;
      persist();
      drawBoard();
      return;
    }

    if (!isDrawing || !activeStroke) return;

    event.preventDefault();
    if (canvas.hasPointerCapture?.(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
    currentBoard.strokes.push(activeStroke);
    activeStroke = null;
    isDrawing = false;
    persist();
    drawBoard();
  }

  function undoStroke() {
    if (!canUndo) return;
    const removed = currentBoard.strokes.pop();
    if (removed?.id === selectedStrokeId) {
      selectedStrokeId = "";
    }
    persist();
    drawBoard();
  }

  function clearBoard() {
    if (!canUndo) return;
    currentBoard.strokes = [];
    selectedStrokeId = "";
    persist();
    drawBoard();
  }

  function addBoard() {
    boards.push(createBoard(`Whiteboard ${boards.length + 1}`));
    currentIndex = boards.length - 1;
    selectedStrokeId = "";
    movingStroke = null;
    persist();
    drawBoard();
  }

  function duplicateBoard() {
    const title = `${currentBoard.title || "Whiteboard"} Copy`;
    boards.splice(currentIndex + 1, 0, createBoard(title, currentBoard));
    currentIndex += 1;
    selectedStrokeId = "";
    movingStroke = null;
    persist();
    drawBoard();
  }

  function removeBoard() {
    if (boards.length === 1) {
      clearBoard();
      currentBoard.title = "Whiteboard 1";
      persist();
      return;
    }

    boards.splice(currentIndex, 1);
    currentIndex = clamp(currentIndex, 0, boards.length - 1);
    selectedStrokeId = "";
    movingStroke = null;
    persist();
    drawBoard();
  }

  function selectBoard(index) {
    currentIndex = index;
    activeStroke = null;
    isDrawing = false;
    selectedStrokeId = "";
    movingStroke = null;
    persist();
    drawBoard();
  }

  function renameBoard(event) {
    currentBoard.title = event.currentTarget.value || "Whiteboard";
    persist();
  }

  function exportPng() {
    const exportCanvas = document.createElement("canvas");
    exportCanvas.width = BOARD_WIDTH;
    exportCanvas.height = BOARD_HEIGHT;
    drawBoard(exportCanvas, currentBoard, false);

    const link = document.createElement("a");
    link.download = `${slugify(currentBoard.title || "whiteboard")}.png`;
    link.href = exportCanvas.toDataURL("image/png");
    link.click();
  }

  function slugify(value) {
    return value
      .toString()
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "whiteboard";
  }

  function persist() {
    if (!mounted) return;

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          currentIndex,
          boards: boards.map((board) => ({
            id: board.id,
            title: board.title,
            strokes: board.strokes,
          })),
        })
      );
    } catch {
      // Local persistence is best-effort; drawing should keep working.
    }
  }

  function handleColorInput(event) {
    color = event.currentTarget.value;

    if (currentTool === "edit" && selectedStroke && selectedStroke.tool !== "eraser") {
      selectedStroke.color = color;
      persist();
      drawBoard();
    }
  }

  function handleBrushSizeInput(event) {
    brushSize = Number(event.currentTarget.value);

    if (currentTool === "edit" && selectedStroke) {
      selectedStroke.size = brushSize;
      persist();
      drawBoard();
    }
  }

  function deleteSelectedStroke() {
    if (!selectedStroke) return;

    currentBoard.strokes = currentBoard.strokes.filter((stroke) => stroke.id !== selectedStroke.id);
    selectedStrokeId = "";
    movingStroke = null;
    persist();
    drawBoard();
  }

  function duplicateSelectedStroke() {
    if (!selectedStroke) return;

    const clone = {
      ...cloneStrokes([selectedStroke])[0],
      id: makeId(),
    };
    translateStroke(clone, 28, 28);
    currentBoard.strokes.push(clone);
    selectStroke(clone);
    persist();
    drawBoard();
  }

  function restore() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (!saved?.boards?.length) return;

      boards = saved.boards.map((board, index) => ({
        id: board.id || makeId(),
        title: board.title || `Whiteboard ${index + 1}`,
        strokes: Array.isArray(board.strokes) ? board.strokes : [],
      }));
      currentIndex = clamp(saved.currentIndex ?? 0, 0, boards.length - 1);
    } catch {
      boards = [createBoard("Whiteboard 1")];
      currentIndex = 0;
    }
  }

  function handleKeydown(event) {
    const target = event.target;
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
      return;
    }

    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
      event.preventDefault();
      undoStroke();
      return;
    }

    if (event.key === "Escape") {
      activeStroke = null;
      isDrawing = false;
      movingStroke = null;
      selectedStrokeId = "";
      drawBoard();
      return;
    }

    if ((event.key === "Delete" || event.key === "Backspace") && selectedStroke) {
      event.preventDefault();
      deleteSelectedStroke();
      drawBoard();
    }
  }

  onMount(() => {
    mounted = true;
    restore();
    requestAnimationFrame(() => drawBoard());
  });
</script>

<svelte:head>
  <title>Tools | Whiteboard</title>
</svelte:head>

<svelte:window onkeydown={handleKeydown} />

<section class="page">
  <Ribbon
    kicker={[{ label: "Tools" }]}
    title="Whiteboard"
    back={{ href: "/tools", label: "Tools" }}
  >
    <div class="board-status">
      <Badge variant="outline">{boardPosition}</Badge>
    </div>
  </Ribbon>

  <Card class="whiteboard-app" variant="panel" padding="none">
    <div class="toolbar" aria-label="Whiteboard controls">
      <div class="toolbar-group board-title-group">
        <label>
          <span>Board</span>
          <input value={currentBoard?.title || ""} oninput={renameBoard} />
        </label>
      </div>

      <div class="toolbar-group">
        {#each tools as tool}
          <Button
            variant={currentTool === tool.id ? "default" : "outline"}
            size="sm"
            onclick={() => {
              currentTool = tool.id;
              if (tool.id !== "edit") {
                selectedStrokeId = "";
                movingStroke = null;
                drawBoard();
              }
            }}
          >
            {tool.label}
          </Button>
        {/each}
      </div>

      <div class="toolbar-group color-group">
        <label>
          <span>Color</span>
          <input type="color" value={color} oninput={handleColorInput} />
        </label>
        <label>
          <span>Size</span>
          <input type="range" min="2" max="48" step="1" value={brushSize} oninput={handleBrushSizeInput} />
        </label>
        <output>{brushSize}px</output>
      </div>

      <div class="toolbar-group object-group">
        <Badge variant={selectedStroke ? "primary" : "muted"}>
          {selectedStroke ? `${selectedStroke.tool} object` : "No object"}
        </Badge>
        <Button variant="outline" size="sm" disabled={!selectedStroke} onclick={duplicateSelectedStroke}>
          Duplicate object
        </Button>
        <Button variant="outline" size="sm" disabled={!selectedStroke} onclick={deleteSelectedStroke}>
          Delete object
        </Button>
      </div>

      <div class="toolbar-group action-group">
        <Button variant="outline" size="sm" disabled={!canUndo} onclick={undoStroke}>Undo</Button>
        <Button variant="outline" size="sm" disabled={!canUndo} onclick={clearBoard}>Clear</Button>
        <Button variant="outline" size="sm" onclick={exportPng}>PNG</Button>
      </div>
    </div>

    <div class="canvas-frame">
      <canvas
        bind:this={canvas}
        width={BOARD_WIDTH}
        height={BOARD_HEIGHT}
        onpointerdown={startStroke}
        onpointermove={moveStroke}
        onpointerup={finishStroke}
        onpointercancel={finishStroke}
        onpointerleave={finishStroke}
        class:edit-mode={currentTool === "edit"}
      ></canvas>
    </div>

    <div class="board-strip" aria-label="Whiteboards">
      <div class="board-actions">
        <Button size="sm" onclick={addBoard}>New</Button>
        <Button variant="outline" size="sm" onclick={duplicateBoard}>Duplicate</Button>
        <Button variant="outline" size="sm" onclick={removeBoard}>Remove</Button>
      </div>

      <div class="board-tabs">
        {#each boards as board, index}
          <button
            type="button"
            class:active={index === currentIndex}
            onclick={() => selectBoard(index)}
          >
            <span>{board.title || `Whiteboard ${index + 1}`}</span>
            <small>{board.strokes.length} strokes</small>
          </button>
        {/each}
      </div>
    </div>
  </Card>
</section>

<style>
  .page {
    display: grid;
    gap: 1.5rem;
    padding: 1.5rem;
  }

  .board-status {
    display: flex;
    justify-content: flex-end;
  }

  :global(.whiteboard-app) {
    display: grid;
    overflow: hidden;
  }

  .toolbar,
  .board-strip {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    gap: 0.75rem;
    padding: 0.85rem;
    background: color-mix(in srgb, var(--component-background) 84%, hsl(var(--background)));
  }

  .toolbar {
    border-bottom: 1px solid var(--border-subtle);
  }

  .toolbar-group,
  .board-actions {
    display: flex;
    align-items: end;
    gap: 0.5rem;
  }

  .board-title-group {
    min-width: min(18rem, 100%);
  }

  label {
    display: grid;
    gap: 0.3rem;
    min-width: 0;
    font-size: var(--font-size-0);
    color: color-mix(in srgb, var(--component-foreground) 68%, transparent);
  }

  label input {
    min-height: 2.35rem;
  }

  input[type="text"],
  input:not([type]) {
    width: 100%;
    border: 1px solid var(--border-subtle);
    border-radius: calc(var(--radius) - 0.15rem);
    padding: 0 0.75rem;
    color: var(--component-foreground);
    background: hsl(var(--card));
  }

  input[type="color"] {
    width: 3rem;
    min-height: 2.35rem;
    border: 1px solid var(--border-subtle);
    border-radius: calc(var(--radius) - 0.15rem);
    padding: 0.2rem;
    background: hsl(var(--card));
    cursor: pointer;
  }

  input[type="range"] {
    width: min(12rem, 32vw);
    accent-color: hsl(var(--primary));
  }

  output {
    min-width: 3.4rem;
    min-height: 2.35rem;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: calc(var(--radius) - 0.15rem);
    color: var(--component-foreground);
    background: color-mix(in srgb, var(--component-foreground) 7%, transparent);
    font-size: var(--font-size-1);
    font-variant-numeric: tabular-nums;
  }

  .action-group {
    margin-left: auto;
  }

  .object-group {
    padding-left: 0.5rem;
    border-left: 1px solid var(--border-subtle);
  }

  .canvas-frame {
    display: grid;
    place-items: center;
    min-height: 28rem;
    padding: 1rem;
    background:
      linear-gradient(90deg, color-mix(in srgb, hsl(var(--background)) 90%, transparent) 1px, transparent 1px),
      linear-gradient(color-mix(in srgb, hsl(var(--background)) 90%, transparent) 1px, transparent 1px),
      color-mix(in srgb, hsl(var(--background)) 82%, var(--component-background));
    background-size: 24px 24px;
  }

  canvas {
    width: min(100%, calc((100vh - 18rem) * 16 / 9));
    min-width: min(100%, 22rem);
    max-height: calc(100vh - 18rem);
    aspect-ratio: 16 / 9;
    border-radius: calc(var(--radius) - 0.15rem);
    background: white;
    box-shadow:
      0 20px 50px rgb(15 23 42 / 0.22),
      0 0 0 1px var(--border-subtle);
    touch-action: none;
    cursor: crosshair;
  }

  canvas.edit-mode {
    cursor: move;
  }

  .board-strip {
    align-items: start;
    border-top: 1px solid var(--border-subtle);
  }

  .board-actions {
    flex-shrink: 0;
  }

  .board-tabs {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
    gap: 0.5rem;
    flex: 1;
    min-width: min(100%, 20rem);
  }

  .board-tabs button {
    display: grid;
    gap: 0.2rem;
    min-width: 0;
    border: 1px solid var(--border-subtle);
    border-radius: calc(var(--radius) - 0.15rem);
    padding: 0.65rem 0.75rem;
    color: var(--component-foreground);
    background: color-mix(in srgb, var(--component-foreground) 6%, transparent);
    text-align: left;
    cursor: pointer;
  }

  .board-tabs button.active {
    border-color: color-mix(in srgb, hsl(var(--primary)) 54%, var(--border-subtle));
    background: color-mix(in srgb, hsl(var(--primary)) 14%, transparent);
  }

  .board-tabs span,
  .board-tabs small {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .board-tabs small {
    opacity: 0.64;
  }

  @media (max-width: 720px) {
    .page {
      padding: 1rem;
    }

    .toolbar,
    .board-strip,
    .toolbar-group,
    .board-actions {
      align-items: stretch;
    }

    .toolbar-group,
    .board-actions {
      width: 100%;
      flex-wrap: wrap;
    }

    .action-group {
      margin-left: 0;
    }

    .object-group {
      padding-left: 0;
      border-left: 0;
    }

    .canvas-frame {
      min-height: 18rem;
      padding: 0.6rem;
    }

    canvas {
      width: 100%;
      min-width: 0;
      max-height: none;
    }
  }
</style>
