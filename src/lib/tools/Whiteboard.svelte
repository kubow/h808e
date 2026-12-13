<script>
  import { onMount } from "svelte";
  import Badge from "$lib/ui/Badge.svelte";
  import Button from "$lib/ui/Button.svelte";
  import Card from "$lib/ui/Card.svelte";
  import Field from "$lib/ui/Field.svelte";
  import { t } from "$lib/i18n";

  const STORAGE_KEY = "h808e-whiteboard-v1";
  const BOARD_WIDTH = 1920;
  const BOARD_HEIGHT = 1080;
  const tools = [
    { id: "edit", key: "wb_tool_edit" },
    { id: "pen", key: "wb_tool_pen" },
    { id: "highlighter", key: "wb_tool_highlighter" },
    { id: "eraser", key: "wb_tool_eraser" },
  ];

  let canvas;
  let mounted = false;
  let isDrawing = false;
  let activeStroke = null;
  let movingStroke = null;

  let boards = $state([createBoard(boardName(1))]);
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

  /** default title of the n-th board, in the reader's language */
  function boardName(n) {
    return $t("wb_board_n", { n });
  }

  function createBoard(title = $t("wb_board_default"), source = null) {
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
    boards.push(createBoard(boardName(boards.length + 1)));
    currentIndex = boards.length - 1;
    selectedStrokeId = "";
    movingStroke = null;
    persist();
    drawBoard();
  }

  function duplicateBoard() {
    const title = $t("wb_board_copy", { title: currentBoard.title || $t("wb_board_default") });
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
      currentBoard.title = boardName(1);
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
    currentBoard.title = event.currentTarget.value || $t("wb_board_default");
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
        title: board.title || boardName(index + 1),
        strokes: Array.isArray(board.strokes) ? board.strokes : [],
      }));
      currentIndex = clamp(saved.currentIndex ?? 0, 0, boards.length - 1);
    } catch {
      boards = [createBoard(boardName(1))];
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


<svelte:window onkeydown={handleKeydown} />

<div class="wb-tool">
  <Card class="wb-app" variant="panel" padding="none">
    <div class="toolbar" role="toolbar" aria-label={$t("wb_controls")}>
      <div class="group board-title">
        <Field label={$t("wb_board")}>
          <input type="text" value={currentBoard?.title || ""} oninput={renameBoard} />
        </Field>
      </div>

      <div class="group" role="group" aria-label={$t("wb_tools")}>
        {#each tools as tool (tool.id)}
          <Button
            variant="outline"
            size="sm"
            pressed={currentTool === tool.id}
            onclick={() => {
              currentTool = tool.id;
              if (tool.id !== "edit") {
                selectedStrokeId = "";
                movingStroke = null;
                drawBoard();
              }
            }}
          >
            {$t(tool.key)}
          </Button>
        {/each}
      </div>

      <div class="group">
        <Field label={$t("wb_color")}>
          <input type="color" value={color} oninput={handleColorInput} />
        </Field>
        <Field class="size-field" label={$t("wb_size")}>
          <input type="range" min="2" max="48" step="1" value={brushSize} oninput={handleBrushSizeInput} />
        </Field>
        <output>{brushSize}px</output>
      </div>

      <div class="group object-group">
        <Badge variant={selectedStroke ? "primary" : "muted"}>
          {selectedStroke
            ? $t("wb_object_selected", { tool: $t(tools.find((tool) => tool.id === selectedStroke.tool)?.key ?? "wb_tool_pen") })
            : $t("wb_no_object")}
        </Badge>
        <Button variant="outline" size="sm" disabled={!selectedStroke} onclick={duplicateSelectedStroke}>
          {$t("wb_object_duplicate")}
        </Button>
        <Button variant="outline" size="sm" disabled={!selectedStroke} onclick={deleteSelectedStroke}>
          {$t("wb_object_delete")}
        </Button>
      </div>

      <div class="group actions">
        <Button variant="outline" size="sm" disabled={!canUndo} onclick={undoStroke}>{$t("wb_undo")}</Button>
        <Button variant="outline" size="sm" disabled={!canUndo} onclick={clearBoard}>{$t("wb_clear")}</Button>
        <Button variant="outline" size="sm" onclick={exportPng} title={$t("wb_export_title")}>{$t("wb_export")}</Button>
      </div>
    </div>

    <div class="canvas-frame">
      <!-- the box the board is fitted into; the canvas keeps 16:9, so pointer mapping stays exact -->
      <div class="canvas-fit">
        <canvas
          bind:this={canvas}
          width={BOARD_WIDTH}
          height={BOARD_HEIGHT}
          aria-label={$t("wb_canvas")}
          onpointerdown={startStroke}
          onpointermove={moveStroke}
          onpointerup={finishStroke}
          onpointercancel={finishStroke}
          onpointerleave={finishStroke}
          class:edit-mode={currentTool === "edit"}
        ></canvas>
      </div>
    </div>

    <div class="board-strip" role="group" aria-label={$t("wb_boards")}>
      <div class="group">
        <Button size="sm" onclick={addBoard}>{$t("wb_board_new")}</Button>
        <Button variant="outline" size="sm" onclick={duplicateBoard}>{$t("wb_board_duplicate")}</Button>
        <Button variant="outline" size="sm" onclick={removeBoard}>{$t("wb_board_remove")}</Button>
        <Badge variant="outline">{boardPosition}</Badge>
      </div>

      <div class="board-tabs">
        {#each boards as board, index (board.id)}
          <Button
            class="board-tab"
            variant="outline"
            size="sm"
            pressed={index === currentIndex}
            onclick={() => selectBoard(index)}
          >
            <span>{board.title || boardName(index + 1)}</span>
            <small>{$t("wb_strokes", { n: board.strokes.length })}</small>
          </Button>
        {/each}
      </div>
    </div>
  </Card>
</div>

<style>
  .wb-tool {
    display: grid;
    min-height: 100%;
  }

  /* toolbar on top, the board takes the remaining height, board tabs below */
  .wb-tool :global(.wb-app) {
    display: grid;
    grid-template-rows: auto minmax(18rem, 1fr) auto;
    overflow: hidden;
  }

  .toolbar,
  .board-strip {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    gap: 0.75rem;
    padding: 0.85rem;
  }

  .toolbar {
    border-bottom: 1px solid var(--border-subtle);
  }

  .group {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    gap: 0.5rem;
  }

  .board-title {
    min-width: min(16rem, 100%);
  }

  .board-title :global(.ui-field) {
    width: 100%;
  }

  .group :global(.size-field input[type="range"]) {
    width: min(11rem, 32vw);
    min-height: 2.35rem;
  }

  output {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 3.4rem;
    min-height: 2.35rem;
    border-radius: calc(var(--radius) - 0.15rem);
    color: var(--component-foreground);
    background: color-mix(in srgb, var(--component-foreground) 7%, transparent);
    font-size: var(--font-size-1);
    font-variant-numeric: tabular-nums;
  }

  .object-group {
    align-items: center;
    align-self: end;
    padding-left: 0.75rem;
    border-left: 1px solid var(--border-subtle);
  }

  .actions {
    margin-left: auto;
  }

  /* grid paper around the (light) board */
  .canvas-frame {
    display: grid;
    min-height: 0;
    padding: 1rem;
    background:
      linear-gradient(90deg, var(--border-subtle) 1px, transparent 1px),
      linear-gradient(var(--border-subtle) 1px, transparent 1px);
    background-size: 24px 24px;
  }

  .canvas-fit {
    display: grid;
    place-items: center;
    min-height: 0;
    container-type: size;
  }

  canvas {
    display: block;
    width: min(100cqw, 100cqh * 16 / 9);
    aspect-ratio: 16 / 9;
    border-radius: calc(var(--radius) - 0.15rem);
    background: white;
    box-shadow:
      0 20px 50px rgb(15 23 42 / 0.28),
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

  .board-tabs {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr));
    gap: 0.5rem;
    flex: 1;
    min-width: min(100%, 20rem);
  }

  .board-tabs :global(.board-tab) {
    display: grid;
    justify-content: stretch;
    justify-items: start;
    gap: 0.1rem;
    padding: 0.5rem 0.75rem;
    text-align: left;
  }

  .board-tabs span,
  .board-tabs small {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .board-tabs small {
    font-weight: 400;
    opacity: 0.72;
  }

  @media (max-width: 720px) {
    .group {
      width: 100%;
    }

    .actions {
      margin-left: 0;
    }

    .object-group {
      padding-left: 0;
      border-left: 0;
    }

    .canvas-frame {
      padding: 0.6rem;
    }

    .wb-tool :global(.wb-app) {
      grid-template-rows: auto minmax(14rem, 1fr) auto;
    }
  }
</style>
