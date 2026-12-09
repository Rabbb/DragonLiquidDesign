<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, watch } from 'vue';
import MdxInline from './MdxInline.vue';
import { parseDlMdxInline, splitTableRow } from './dl-mdx.parser';
import type { DlMdxSecurityPolicy } from './dl-mdx.security';
import type { DlMdxLinkPolicy } from './dl-mdx.types';
import { inlineTableCell, readInlineTable, writeInlineTable, type InlineMarkdownTable, type InlineTableEditor } from './mdx-inline-table';

const props = defineProps<{ editor: InlineTableEditor; linkPolicy: Required<DlMdxLinkPolicy>; securityPolicy?: DlMdxSecurityPolicy }>();
type Cell = { row: number; column: number };
const table = computed(() => readInlineTable(props.editor.source));
const selected = shallowRef<Cell[]>([]);
const anchor = ref<Cell>();
const dragStart = ref<Cell>();
const editing = ref<Cell>();
const input = ref<HTMLInputElement[]>();
const value = ref('');
const changed = ref(false);
const columns = computed(() => new Set(selected.value.map((cell) => cell.column)));
const dataRows = computed(() => new Set(selected.value.map((cell) => cell.row).filter((row) => row > 0)));
const editLabel = '单元格内容';

function same(first: Cell, second: Cell) {
  return first.row === second.row && first.column === second.column;
}

function isSelected(row: number, column: number) {
  return selected.value.some((cell) => cell.row === row && cell.column === column);
}

function isEditing(row: number, column: number) {
  const cell = editing.value;
  return cell?.row === row && cell.column === column;
}

function selectRange(first: Cell, row: number, column: number) {
  const range: Cell[] = [];
  const lastRow = Math.max(first.row, row);
  const lastColumn = Math.max(first.column, column);
  for (let y = Math.min(first.row, row); y <= lastRow; y++) {
    for (let x = Math.min(first.column, column); x <= lastColumn; x++) {
      range.push({ row: y, column: x });
    }
  }
  selected.value = range;
}

function selectCell(event: MouseEvent | KeyboardEvent, row: number, column: number) {
  const cell = { row, column };
  const first = anchor.value;
  if (event.shiftKey && first) {
    selectRange(first, row, column);
    return;
  }
  anchor.value = cell;
  if (event.ctrlKey || event.metaKey) {
    const exists = selected.value.some((entry) => same(entry, cell));
    if (exists) selected.value = selected.value.filter((entry) => !same(entry, cell));
    else selected.value = [...selected.value, cell];
    return;
  }
  selected.value = [cell];
}

function pickCell(event: PointerEvent, row: number, column: number) {
  if (event.button !== 0) return;
  selectCell(event, row, column);
  if (!event.shiftKey && !event.ctrlKey && !event.metaKey) dragStart.value = { row, column };
}

function extendSelection(event: PointerEvent, row: number, column: number) {
  const first = dragStart.value;
  if (!first || event.buttons !== 1) return;
  selectRange(first, row, column);
}

function selectGroup(event: MouseEvent, cells: Cell[]) {
  if (!event.ctrlKey && !event.metaKey) {
    selected.value = cells;
  } else {
    const existing = [...selected.value];
    for (const cell of cells) {
      if (existing.some((entry) => same(entry, cell))) continue;
      existing.push(cell);
    }
    selected.value = existing;
  }
  anchor.value = cells[0];
}

function selectRow(event: MouseEvent, row: number) {
  const cells = table.value.dividers.map((_, column) => ({ row, column }));
  selectGroup(event, cells);
}

function selectColumn(event: MouseEvent, column: number) {
  const cells = table.value.rows.map((_, row) => ({ row, column }));
  selectGroup(event, cells);
}

function beginEdit(row: number, column: number) {
  const cell = { row, column };
  anchor.value = cell;
  selected.value = [cell];
  value.value = table.value.rows[row][column];
  editing.value = cell;
  void nextTick(() => {
    input.value?.[0]?.focus({ preventScroll: true });
  });
}

function updateTable(next: InlineMarkdownTable) {
  const source = writeInlineTable(next);
  const applied = props.editor.replace(source);
  changed.value = !applied;
  return applied;
}

function endEdit(commit: boolean) {
  const cell = editing.value;
  if (!cell) return;
  editing.value = undefined;
  if (!commit) return;
  const next = readInlineTable(props.editor.source);
  const text = inlineTableCell(value.value);
  if (next.rows[cell.row][cell.column] === text) return;
  next.rows[cell.row][cell.column] = text;
  updateTable(next);
}

function saveShortcut(event: KeyboardEvent) {
  if (!event.ctrlKey && !event.metaKey) return;
  if (event.key.toLowerCase() === 's') endEdit(true);
}

function insertRow() {
  const next = readInlineTable(props.editor.source);
  const row = Math.max(0, ...selected.value.map((cell) => cell.row)) + 1;
  const blank = next.dividers.map(() => '');
  next.rows.splice(row, 0, blank);
  if (!updateTable(next)) return;
  const cell = { row, column: 0 };
  selected.value = [cell];
  anchor.value = cell;
}

function insertColumn() {
  const next = readInlineTable(props.editor.source);
  const column = Math.max(0, ...columns.value) + 1;
  next.dividers.splice(column, 0, '---');
  for (const row of next.rows) row.splice(column, 0, '');
  if (!updateTable(next)) return;
  const cell = { row: 0, column };
  selected.value = [cell];
  anchor.value = cell;
}

function removeRows() {
  const next = readInlineTable(props.editor.source);
  const removing = dataRows.value;
  if (!removing.size) return;
  next.rows = next.rows.filter((_, index) => !removing.has(index));
  if (updateTable(next)) clearSelection();
}

function removeColumns() {
  const next = readInlineTable(props.editor.source);
  const removing = columns.value;
  if (!removing.size || removing.size >= next.dividers.length) return;
  next.dividers = next.dividers.filter((_, index) => !removing.has(index));
  next.rows = next.rows.map((row) => row.filter((_, index) => !removing.has(index)));
  if (updateTable(next)) clearSelection();
}

function clearSelection() {
  selected.value = [];
  anchor.value = undefined;
}

function align(column: number) {
  const divider = table.value.dividers[column];
  if (divider.startsWith(':') && divider.endsWith(':')) return 'center';
  if (divider.endsWith(':')) return 'right';
  return 'left';
}

function cellTokens(cell: string) {
  const [value = ''] = splitTableRow(cell);
  return parseDlMdxInline(value);
}

watch(table, (next) => {
  selected.value = selected.value.filter((cell) => cell.row < next.rows.length && cell.column < next.dividers.length);
});
</script>

<template>
  <div class="dl-mdx__inline-table" @click.stop @pointerup="dragStart = undefined" @pointercancel="dragStart = undefined">
    <div class="dl-mdx__inline-table-actions" role="group" aria-label="表格操作">
      <button type="button" @click="insertRow">插入行</button>
      <button type="button" @click="insertColumn">插入列</button>
      <button type="button" :disabled="!dataRows.size" @click="removeRows">删除行</button>
      <button type="button" :disabled="!columns.size || columns.size >= table.dividers.length" @click="removeColumns">删除列</button>
      <span class="dl-mdx__inline-table-selection" role="status">
        <template v-if="selected.length">已选 {{ selected.length }} 格</template>
      </span>
    </div>
    <p v-if="changed" role="alert">表格内容已变化，请重新选择单元格后编辑。</p>
    <div class="dl-mdx__table-shell">
      <table role="grid" aria-label="Markdown 表格" aria-multiselectable="true">
        <thead>
          <tr>
            <th class="dl-mdx__inline-table-index" aria-hidden="true" />
            <th v-for="(_, column) in table.dividers" :key="column" scope="col" class="dl-mdx__inline-table-index">
              <button type="button" :aria-label="`选择第 ${column + 1} 列`" @click="selectColumn($event, column)">{{ column + 1 }}</button>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, rowIndex) in table.rows" :key="rowIndex">
            <th scope="row" class="dl-mdx__inline-table-index">
              <button v-if="rowIndex === 0" type="button" aria-label="选择表头" @click="selectRow($event, rowIndex)">表头</button>
              <button v-else type="button" :aria-label="`选择第 ${rowIndex} 行`" @click="selectRow($event, rowIndex)">{{ rowIndex }}</button>
            </th>
            <td v-for="(cell, column) in row" :key="column" role="gridcell" :aria-selected="isSelected(rowIndex, column)"
              :class="{ 'dl-mdx__inline-table-header': rowIndex === 0 }" :style="{ textAlign: align(column) }" tabindex="0"
              @pointerdown="pickCell($event, rowIndex, column)" @pointerenter="extendSelection($event, rowIndex, column)"
              @dblclick="beginEdit(rowIndex, column)"
              @keydown.enter.prevent="beginEdit(rowIndex, column)" @keydown.space.prevent="selectCell($event, rowIndex, column)">
              <div class="dl-mdx__inline-table-cell">
                <span :class="{ 'dl-mdx__inline-table-value-hidden': isEditing(rowIndex, column) }">
                  <MdxInline :tokens="cellTokens(cell)" :link-policy="linkPolicy" :security-policy="securityPolicy" />
                </span>
                <input v-if="isEditing(rowIndex, column)" ref="input" v-model="value" type="text" :aria-label="editLabel"
                  @pointerdown.stop @click.stop @dblclick.stop @keydown="saveShortcut" @keydown.space.stop
                  @keydown.enter.stop.prevent="endEdit(true)" @keydown.escape.stop.prevent="endEdit(false)" @blur="endEdit(true)">
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
