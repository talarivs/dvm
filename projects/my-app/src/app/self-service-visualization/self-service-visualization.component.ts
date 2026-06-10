import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  inject,
  OnInit,
  OnDestroy,
  QueryList,
  ViewChild,
  ViewChildren,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatStepperModule } from '@angular/material/stepper';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { NgSelectModule } from '@ng-select/ng-select';
import * as echarts from 'echarts';
import { firstValueFrom, Subject, Subscription } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import { SelfServiceChartService } from './self-service-chart.service';
import {
  DatasetFormulaPayload,
  EntityFilterPayload,
  SelfServiceDatasetService,
} from './self-service-dataset.service';
import {
  ComputationLibraryEntry,
  SelfServiceComputationLibraryService,
} from './self-service-computation-library.service';
import { SelfServiceDashboardService } from './self-service-dashboard.service';
import { SelfServiceChatComponent } from './self-service-chat.component';

type SupportedChartType = string;
type ColumnType = 'string' | 'number' | 'date' | 'boolean' | 'empty';
type MappingKey = 'xAxis' | 'yAxis' | 'category' | 'value' | 'xAxis2' | 'yAxis2' | 'size' | 'colorBy';
type SortDirection = 'asc' | 'desc';
type TopNDirection = 'top' | 'bottom';
type DateGranularity = 'none' | 'day' | 'week' | 'month' | 'quarter' | 'year';
type SupportedFileType = 'csv' | 'excel' | 'entity';
type ChartPreviewKind =
  | 'axis-bar'
  | 'axis-line'
  | 'horizontal-bar'
  | 'area'
  | 'stacked-bar'
  | 'stacked-horizontal-bar'
  | 'stacked-line'
  | 'stacked-area'
  | 'bar-line'
  | 'pie'
  | 'donut'
  | 'treemap'
  | 'scatter'
  | 'bubble'
  | 'quadrant-bubble'
  | 'waterfall'
  | 'waterfall-stack'
  | 'gantt'
  | 'kpi'
  | 'table';
type NumberFormat = 'plain' | 'thousands' | 'percent' | 'currency';
type LegendPosition = 'top' | 'bottom' | 'left' | 'right';
type LabelMode = 'value' | 'percent' | 'name-value' | 'name-percent';
type AggregationType =
  | 'sum'
  | 'avg'
  | 'count'
  | 'distinctCount'
  | 'min'
  | 'max'
  | 'median'
  | 'range'
  | 'first'
  | 'last'
  | string;

interface DatasetColumn {
  name: string;
  type: ColumnType;
}

interface ChartTypeOption {
  label: string;
  value: SupportedChartType;
  requiredMappings: MappingKey[];
  optionalMappings?: MappingKey[];
  previewKind: ChartPreviewKind;
  supportsAggregation: boolean;
  supportsSort?: boolean;
  supportsTopN?: boolean;
  supportsDateGranularity?: boolean;
  supportsTooltipColumns?: boolean;
  supportsComparison?: boolean;
  supportsReferenceLine?: boolean;
}

interface UploadedDataset {
  datasetId?: string;
  fileName: string;
  sourceType: SupportedFileType;
  columns: DatasetColumn[];
  rows: Record<string, string>[];
}

interface ChartShapeOptions {
  sortBy?: string;
  sortDir?: SortDirection;
  topN?: number | null;
  topNDirection?: TopNDirection;
  dateGranularity?: DateGranularity;
  tooltipColumns?: string[];
  referenceValue?: number | null;
}

type TooltipTrigger = 'auto' | 'axis' | 'item';
type TooltipAxisPointer = 'none' | 'line' | 'cross' | 'shadow';

interface ChartStyle {
  titleOverride: string;
  showLegend: boolean;
  legendPosition: LegendPosition;
  showLabels: boolean;
  labelMode: LabelMode;
  palette: string;
  xAxisLabel: string;
  yAxisLabel: string;
  numberFormat: NumberFormat;
  decimals: number;
  comparisonValue: number | null;
  tableRowLimit: number;
  tooltipEnabled: boolean;
  tooltipTrigger: TooltipTrigger;
  tooltipBackground: string;
  tooltipTextColor: string;
  tooltipBorderColor: string;
  tooltipBorderRadius: number;
  tooltipFontSize: number;
  tooltipAxisPointer: TooltipAxisPointer;
}

interface SavedSelfServiceChart {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  datasetId?: string;
  chartType: SupportedChartType;
  aggregation: AggregationType;
  mapping: Partial<Record<MappingKey, string>>;
  seriesField?: string;
  sortBy?: string;
  sortDir?: SortDirection;
  topN?: number | null;
  topNDirection?: TopNDirection;
  dateGranularity?: DateGranularity;
  tooltipColumns?: string[];
  comparisonColumn?: string;
  referenceValue?: number | null;
  style?: ChartStyle;
  filterKey: string;
  filterListener: string[];
  filterListenerCustom?: string[];
  dataset: UploadedDataset;
  config: Record<string, unknown>;
}

interface DashboardDraftItem {
  id: string;
  chartId: string;
  addedAt: string;
  colSpan?: number;
  filterKeyOverride?: string;
  listenerItemIds?: string[];
}

interface ActiveCrossFilter {
  sourceChartId: string;
  sourceItemId: string;
  filterKey: string;
  filterValues: string[];
}

interface GlobalFilter {
  key: string;
  label: string;
  isMultiSelect: boolean;
  parentKey?: string;
}

interface DashboardLayout {
  columns: number;
}

type DashboardStatus = 'draft' | 'published';
type GlobalFiltersPosition = 'top' | 'bottom' | 'left' | 'right';

interface DashboardDraftState {
  name: string;
  items: DashboardDraftItem[];
  globalFilters?: GlobalFilter[];
  globalFiltersPosition?: GlobalFiltersPosition;
  layout?: DashboardLayout;
}

interface SavedSelfServiceDashboard {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  items: DashboardDraftItem[];
  globalFilters?: GlobalFilter[];
  globalFiltersPosition?: GlobalFiltersPosition;
  layout?: DashboardLayout;
  status?: DashboardStatus;
  publishedAt?: string;
  config: Record<string, unknown>;
}

interface DashboardCard {
  item: DashboardDraftItem;
  chart: SavedSelfServiceChart;
}

interface ComputedColumn {
  name: string;
  expression: string;
}

interface CustomAggregation {
  key: string;
  label: string;
  expression: string;
}

interface EntityFormulaDefinition {
  name: string;
  expression: string;
}

interface EntityFilterDefinition extends EntityFilterPayload {}

interface ComputationVersion {
  expression: string;
  label?: string;
  savedAt: string;
}

interface LibraryComputation {
  id: string;
  kind: 'column' | 'aggregation';
  name: string;
  label?: string;
  expression: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  versions: ComputationVersion[];
}

interface FormulaTemplate {
  id: string;
  label: string;
  kind: 'column' | 'aggregation';
  category: 'Sum' | 'Average' | 'Count' | 'Percentage' | 'Ratio' | 'Derived';
  description: string;
  defaultName: string;
  expressionTemplate: string;
}

interface DatasetFormulas {
  computedColumns: ComputedColumn[];
  rowFilter: string;
  customAggregations: CustomAggregation[];
}

@Component({
  selector: 'app-self-service-visualization',
  standalone: true,
  imports: [CommonModule, FormsModule, MatStepperModule, MatButtonModule, MatIconModule, MatTooltipModule, NgSelectModule, SelfServiceChatComponent],
  templateUrl: './self-service-visualization.component.html',
  styleUrl: './self-service-visualization.component.scss',
})
export class SelfServiceVisualizationComponent implements OnInit, AfterViewInit, OnDestroy {
  private static readonly HIDDEN_ENTITY_COLUMNS = [
    'uuid',
    'created_at',
    'updated_date',
    'created_date',
    'updated_by',
    'created_by',
  ];

  @ViewChild('chartPreview', { static: false })
  chartPreview?: ElementRef<HTMLDivElement>;
  @ViewChild('entityFormulaEditor', { static: false })
  entityFormulaEditor?: ElementRef<HTMLTextAreaElement>;
  @ViewChildren('dashboardChart')
  dashboardChartRefs?: QueryList<ElementRef<HTMLDivElement>>;

  private readonly datasetService = inject(SelfServiceDatasetService);
  private readonly chartService = inject(SelfServiceChartService);
  private readonly dashboardService = inject(SelfServiceDashboardService);
  private readonly computationLibraryService = inject(SelfServiceComputationLibraryService);
  private readonly router = inject(Router);
  private readonly dashboardDraftSave$ = new Subject<DashboardDraftState>();
  private dashboardDraftSaveSub?: Subscription;
  private entityOptionsLoadTimer: ReturnType<typeof setTimeout> | null = null;

  private static readonly SAVED_CHARTS_STORAGE_KEY = 'dvm.selfService.savedCharts';
  private static readonly DASHBOARD_DRAFT_STORAGE_KEY = 'dvm.selfService.dashboardDraft';
  private static readonly SAVED_DASHBOARDS_STORAGE_KEY = 'dvm.selfService.savedDashboards';
  private static readonly DATASET_FORMULAS_STORAGE_KEY = 'dvm.selfService.datasetFormulas';
  private static readonly COMPUTATION_LIBRARY_STORAGE_KEY = 'dvm.selfService.computationLibrary';

  // Chart types whose components consume a { category, series:[{name,data}] }
  // shape. Kept in sync with CATEGORY_SERIES_CHART_TYPES in self-service-data.utils.ts.
  private static readonly CATEGORY_SERIES_CHART_TYPES = new Set<string>([
    'stack-bar-chart', 'generic-stack-bar-chart', 'stack-bar-chart-generic',
    'mixed-stackbar-chart', 'clustered-bar-chart', 'stacked-100-bar-chart',
    'stacked-line-chart', 'stacked-area-chart', 'combined-chart', 'bar-line',
    'mbar-mline', 'multi-level-comparison-chart',
  ]);
  // Bespoke shapes handled separately from the category-series union.
  private static readonly LINE_COLUMN_CHART_TYPES = new Set<string>(['line-column-chart']);
  private static readonly COMBO_CHART_TYPES = new Set<string>(['multi-series-bar-line-combo-chart']);
  // Reads { categories, series } but must NOT receive a `bar` field (which would
  // trigger its domain-specific cummins/non-cummins path).
  private static readonly HORIZONTAL_STACK_CHART_TYPES = new Set<string>([
    'stacked-horizontal-bar-chart', 'horizontal-bar-chart-segment',
  ]);
  // Plain waterfall: [Placeholder, Increase, Decrease] ECharts series.
  private static readonly WATERFALL_CHART_TYPES = new Set<string>(['waterfall-chart']);
  // Waterfall-stack renders generic { category, series:[{name,data}] }.
  private static readonly WATERFALL_STACK_CHART_TYPES = new Set<string>(['waterfall-stack']);

  chartTypes: ChartTypeOption[] = [];

  readonly maxPreviewRows = 5;
  readonly maxRowsForPoc = 10000;
  readonly builtinAggregations: Array<{ label: string; value: AggregationType }> = [
    { label: 'Sum', value: 'sum' },
    { label: 'Average', value: 'avg' },
    { label: 'Count', value: 'count' },
    { label: 'Distinct Count', value: 'distinctCount' },
    { label: 'Minimum', value: 'min' },
    { label: 'Maximum', value: 'max' },
    { label: 'Median', value: 'median' },
    { label: 'Range (max - min)', value: 'range' },
    { label: 'First', value: 'first' },
    { label: 'Last', value: 'last' }
  ];

  // Nullable on purpose: ng-select v15 expects null (not '') when nothing is
  // selected, otherwise the clear (X) button gets stuck in a CD round-trip
  // where Angular pushes '' back to ng-select, which re-coerces to null, and
  // the displayed value never actually clears.
  selectedChartType: SupportedChartType | null = null;

  // Object-form mirror of selectedChartType for ng-select binding. ng-select
  // v15 has a bug where bindValue + ngModel doesn't always sync null on clear
  // (the inner value-container keeps displaying the old label). Binding the
  // full ChartTypeOption object via [(ngModel)] sidesteps the lookup, and we
  // keep selectedChartType in sync from this setter.
  private _selectedChartTypeOption: ChartTypeOption | null = null;
  get selectedChartTypeOption(): ChartTypeOption | null { return this._selectedChartTypeOption; }
  set selectedChartTypeOption(option: ChartTypeOption | null) {
    this._selectedChartTypeOption = option;
    this.selectedChartType = option?.value ?? null;
  }

  selectedAggregation: AggregationType = 'sum';
  dataset?: UploadedDataset;
  mapping: Partial<Record<MappingKey, string>> = {};
  seriesField = '';
  sortBy = '';
  sortDir: SortDirection = 'asc';
  topN: number | null = null;
  topNDirection: TopNDirection = 'top';
  dateGranularity: DateGranularity = 'none';
  tooltipColumns: string[] = [];
  comparisonColumn = '';
  referenceValue: number | null = null;
  readonly sortDirectionOptions: Array<{ label: string; value: SortDirection }> = [
    { label: 'Ascending', value: 'asc' },
    { label: 'Descending', value: 'desc' },
  ];
  readonly topNDirectionOptions: Array<{ label: string; value: TopNDirection }> = [
    { label: 'Top', value: 'top' },
    { label: 'Bottom', value: 'bottom' },
  ];
  readonly dateGranularityOptions: Array<{ label: string; value: DateGranularity }> = [
    { label: 'None', value: 'none' },
    { label: 'Day', value: 'day' },
    { label: 'Week', value: 'week' },
    { label: 'Month', value: 'month' },
    { label: 'Quarter', value: 'quarter' },
    { label: 'Year', value: 'year' },
  ];
  chartStyle: ChartStyle = this.createDefaultStyle();
  chartName = '';
  filterKey = '';
  filterListener: string[] = [];
  filterListenerCustom: string[] = [];
  filterListenerCustomText = '';

  readonly palettes: Array<{ key: string; label: string; colors: string[] }> = [
    { key: 'default', label: 'Default', colors: ['#1f6feb', '#0f9f8f', '#8657d6', '#f59e0b', '#ef4444', '#10b981', '#3b82f6', '#ec4899'] },
    { key: 'warm', label: 'Warm', colors: ['#ef4444', '#f97316', '#f59e0b', '#eab308', '#dc2626', '#b45309', '#9333ea', '#c026d3'] },
    { key: 'cool', label: 'Cool', colors: ['#0ea5e9', '#06b6d4', '#0891b2', '#0284c7', '#2563eb', '#1d4ed8', '#4f46e5', '#7c3aed'] },
    { key: 'vibrant', label: 'Vibrant', colors: ['#ec4899', '#06b6d4', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#0ea5e9', '#84cc16'] },
    { key: 'monochrome', label: 'Monochrome', colors: ['#1e293b', '#334155', '#475569', '#64748b', '#94a3b8', '#cbd5e1', '#0f172a', '#020617'] },
  ];
  readonly numberFormats: Array<{ value: NumberFormat; label: string }> = [
    { value: 'plain', label: 'Plain (1234)' },
    { value: 'thousands', label: 'Thousands (1,234)' },
    { value: 'percent', label: 'Percent (12%)' },
    { value: 'currency', label: 'Currency ($1,234)' },
  ];
  readonly legendPositions: Array<{ value: LegendPosition; label: string }> = [
    { value: 'top', label: 'Top' },
    { value: 'bottom', label: 'Bottom' },
    { value: 'left', label: 'Left' },
    { value: 'right', label: 'Right' },
  ];
  readonly labelModes: Array<{ value: LabelMode; label: string }> = [
    { value: 'value', label: 'Value' },
    { value: 'percent', label: 'Percent' },
    { value: 'name-value', label: 'Name + Value' },
    { value: 'name-percent', label: 'Name + Percent' },
  ];
  readonly tooltipTriggers: Array<{ value: TooltipTrigger; label: string }> = [
    { value: 'auto', label: 'Auto (per chart type)' },
    { value: 'axis', label: 'Axis (whole category)' },
    { value: 'item', label: 'Item (single point/slice)' },
  ];
  readonly axisPointerStyles: Array<{ value: TooltipAxisPointer; label: string }> = [
    { value: 'none', label: 'None' },
    { value: 'line', label: 'Vertical line' },
    { value: 'cross', label: 'Crosshair' },
    { value: 'shadow', label: 'Shadow band' },
  ];
  readonly tooltipPresets: Array<{ key: string; label: string; background: string; textColor: string; borderColor: string }> = [
    { key: 'dark',    label: 'Dark',    background: '#1e293b', textColor: '#f8fafc', borderColor: '#334155' },
    { key: 'light',   label: 'Light',   background: '#ffffff', textColor: '#0f172a', borderColor: '#cbd5e1' },
    { key: 'navy',    label: 'Navy',    background: '#0f172a', textColor: '#e0f2fe', borderColor: '#1e3a8a' },
    { key: 'amber',   label: 'Amber',   background: '#fff7ed', textColor: '#7c2d12', borderColor: '#fdba74' },
    { key: 'emerald', label: 'Emerald', background: '#064e3b', textColor: '#ecfdf5', borderColor: '#10b981' },
  ];
  computedColumns: ComputedColumn[] = [];
  rowFilter = '';
  customAggregations: CustomAggregation[] = [];
  entityFormulas: EntityFormulaDefinition[] = [];
  entityFilters: EntityFilterDefinition[] = [];
  entityFormulaName = '';
  entityFormulaExpression = '';
  entityFormulaError = '';
  editingEntityFormulaIndex: number | null = null;
  entityFilterColumn = '';
  entityFilterOperator = '=';
  entityFilterValue = '';
  entityFilterLogicalOperator = 'AND';
  entityFilterError = '';
  editingEntityFilterIndex: number | null = null;
  entityExecuteMessage = '';
  newColumnName = '';
  newColumnExpression = '';
  newColumnError = '';
  rowFilterError = '';
  newAggregationLabel = '';
  newAggregationExpression = '';
  newAggregationError = '';
  computationLibrary: LibraryComputation[] = [];
  showLibraryPanel = false;
  editingComputedColumn: string | null = null;
  editingComputedColumnName = '';
  editingComputedColumnExpression = '';
  editingComputedColumnError = '';
  editingAggregation: string | null = null;
  editingAggregationLabel = '';
  editingAggregationExpression = '';
  editingAggregationError = '';
  viewingVersionsId: string | null = null;
  deamSyncMessage = '';

  readonly formulaTemplates: FormulaTemplate[] = [
    { id: 'sum', label: 'Sum', kind: 'aggregation', category: 'Sum', description: 'Sum of a column within each group', defaultName: 'Total', expressionTemplate: 'sum([Column])' },
    { id: 'avg', label: 'Average', kind: 'aggregation', category: 'Average', description: 'Average of a column within each group', defaultName: 'Average', expressionTemplate: 'avg([Column])' },
    { id: 'count', label: 'Count', kind: 'aggregation', category: 'Count', description: 'Row count within each group', defaultName: 'Count', expressionTemplate: 'count([Column])' },
    { id: 'distinct-count', label: 'Distinct Count', kind: 'aggregation', category: 'Count', description: 'Distinct row count within each group', defaultName: 'Distinct count', expressionTemplate: 'distinctCount([Column])' },
    { id: 'pct-of-total', label: 'Percentage', kind: 'aggregation', category: 'Percentage', description: 'Group share as percent', defaultName: 'Share %', expressionTemplate: '(sum([Column]) / sum([TotalColumn])) * 100' },
    { id: 'ratio', label: 'Ratio', kind: 'aggregation', category: 'Ratio', description: 'Ratio of two sums', defaultName: 'Ratio', expressionTemplate: 'sum([Numerator]) / sum([Denominator])' },
    { id: 'derived-margin', label: 'Margin', kind: 'column', category: 'Derived', description: 'Row-level margin %', defaultName: 'Margin', expressionTemplate: '([Profit] / [Revenue]) * 100' },
    { id: 'derived-diff', label: 'Diff', kind: 'column', category: 'Derived', description: 'Row-level difference', defaultName: 'Diff', expressionTemplate: '[ColumnA] - [ColumnB]' },
    { id: 'derived-pct', label: 'Percent of', kind: 'column', category: 'Percentage', description: 'Row-level percentage of two columns', defaultName: 'Percent', expressionTemplate: '([Part] / [Whole]) * 100' },
    { id: 'derived-concat', label: 'Concat', kind: 'column', category: 'Derived', description: 'Concatenate two text columns', defaultName: 'Concat', expressionTemplate: 'concat([First], " - ", [Second])' },
  ];
  readonly entityFilterOperators = ['=', '!=', '>', '<', '>=', '<=', 'IN', 'NOT IN', 'LIKE', 'IS NULL', 'IS NOT NULL', 'BETWEEN'];
  readonly entityLogicalOperators = ['AND', 'OR'];

  private rawDataset?: UploadedDataset;
  private currentFileName = '';
  entityOptions: string[] = [];
  selectedEntity: string | null = null;
  entitiesLoading = false;
  entitiesErrorMessage = '';
  entityTableRows: Array<Record<string, unknown>> = [];
  entityTableColumns: string[] = [];
  entityDataLoading = false;
  entityDataErrorMessage = '';
  isEntityPreviewOpen = false;
  isSelfServiceChatOpen = false;
  chatMissingFieldSelections: Record<string, string> = {};
  dashboardName = 'Untitled dashboard';
  savedCharts: SavedSelfServiceChart[] = [];
  savedDashboards: SavedSelfServiceDashboard[] = [];
  dashboardItems: DashboardDraftItem[] = [];
  dashboardGlobalFilters: GlobalFilter[] = [];
  dashboardColumns = 3;
  dashboardGlobalFiltersPosition: GlobalFiltersPosition = 'top';
  readonly globalFiltersPositionOptions: Array<{ label: string; value: GlobalFiltersPosition }> = [
    { label: 'Top', value: 'top' },
    { label: 'Left', value: 'left' },
    { label: 'Right', value: 'right' },
  ];
  dashboardStatus: DashboardStatus = 'draft';
  dashboardPublishedAt: string | null = null;
  activeGlobalFilters: Record<string, string[]> = {};
  newGlobalFilterLabel = '';
  newGlobalFilterKey = '';
  newGlobalFilterMultiSelect = true;
  newGlobalFilterParentKey = '';
  newGlobalFilterError = '';
  activeSavedChartId = '';
  activeSavedDashboardId = '';
  viewMode: 'data' | 'charts' | 'dashboards' = 'data';
  readonly columnSpanOptions: Array<{ value: number; label: string }> = [
    { value: 1, label: '1 col' },
    { value: 2, label: '2 cols' },
    { value: 3, label: '3 cols' },
    { value: 4, label: 'Full width' },
  ];
  readonly dashboardColumnOptions: number[] = [1, 2, 3, 4];

  // ng-select v15 disables options via a `disabled` field on the item itself
  // (the older [isOptionDisabled] callback was removed). Cached per dashboardColumns
  // value so we don't allocate a new array on every change-detection cycle.
  private spanOptionsCache?: { columns: number; options: Array<{ value: number; label: string; disabled: boolean }> };
  get spanOptionsForCurrentGrid(): Array<{ value: number; label: string; disabled: boolean }> {
    if (this.spanOptionsCache && this.spanOptionsCache.columns === this.dashboardColumns) {
      return this.spanOptionsCache.options;
    }
    const options = this.columnSpanOptions.map((o) => ({ ...o, disabled: o.value > this.dashboardColumns }));
    this.spanOptionsCache = { columns: this.dashboardColumns, options };
    return options;
  }
  errorMessage = '';
  validationMessage = '';
  saveMessage = '';
  generatedConfig = '';
  generatedDashboardConfig = '';

  private chart?: echarts.ECharts;
  private currentShapeOptions: ChartShapeOptions | null = null;

  private getShapeOptionsFromState(): ChartShapeOptions {
    return {
      sortBy: this.sortBy || undefined,
      sortDir: this.sortBy ? this.sortDir : undefined,
      topN: this.topN ?? undefined,
      topNDirection: this.topN ? this.topNDirection : undefined,
      dateGranularity: this.dateGranularity !== 'none' ? this.dateGranularity : undefined,
      tooltipColumns: this.tooltipColumns.length ? [...this.tooltipColumns] : undefined,
      referenceValue: this.referenceValue ?? undefined,
    };
  }

  private getShapeOptionsFromChart(chart: SavedSelfServiceChart): ChartShapeOptions {
    return {
      sortBy: chart.sortBy || undefined,
      sortDir: chart.sortBy ? (chart.sortDir || 'asc') : undefined,
      topN: chart.topN ?? undefined,
      topNDirection: chart.topN ? (chart.topNDirection || 'top') : undefined,
      dateGranularity: chart.dateGranularity && chart.dateGranularity !== 'none' ? chart.dateGranularity : undefined,
      tooltipColumns: chart.tooltipColumns?.length ? [...chart.tooltipColumns] : undefined,
      referenceValue: chart.referenceValue ?? undefined,
    };
  }

  private applyDateGranularityToDataset(dataset: UploadedDataset, xKey: string): UploadedDataset {
    const granularity = this.currentShapeOptions?.dateGranularity;
    if (!granularity || granularity === 'none' || !xKey) return dataset;
    const xColumn = dataset.columns.find((c) => c.name === xKey);
    if (!xColumn || xColumn.type !== 'date') return dataset;
    const bucket = (raw: string): string => {
      const d = new Date(raw);
      if (Number.isNaN(d.getTime())) return raw;
      const y = d.getFullYear();
      const m = d.getMonth() + 1;
      const day = d.getDate();
      switch (granularity) {
        case 'year': return String(y);
        case 'quarter': return `${y}-Q${Math.floor((m - 1) / 3) + 1}`;
        case 'month': return `${y}-${String(m).padStart(2, '0')}`;
        case 'week': {
          const start = new Date(d);
          start.setDate(d.getDate() - d.getDay());
          return `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
        }
        case 'day':
        default: return `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      }
    };
    return {
      ...dataset,
      rows: dataset.rows.map((row) => ({ ...row, [xKey]: bucket(row[xKey] || '') })),
    };
  }

  private applyShapeToAggregated(
    items: Array<{ name: string; value: number }>,
  ): Array<{ name: string; value: number }> {
    const opts = this.currentShapeOptions;
    if (!opts) return items;
    let result = items;
    if (opts.sortBy) {
      const dir = opts.sortDir === 'desc' ? -1 : 1;
      result = [...result].sort((a, b) => {
        // sortBy === valueKey â†’ sort by value, else by name
        const useValue = opts.sortBy !== 'name' && (a.value !== undefined);
        if (useValue) return (a.value - b.value) * dir;
        return a.name.localeCompare(b.name) * dir;
      });
    }
    if (opts.topN && opts.topN > 0) {
      const sortedForLimit = opts.sortBy
        ? result
        : [...result].sort((a, b) => b.value - a.value);
      result = opts.topNDirection === 'bottom'
        ? sortedForLimit.slice(-opts.topN)
        : sortedForLimit.slice(0, opts.topN);
    }
    return result;
  }
  private dashboardCharts = new Map<string, echarts.ECharts>();
  private dashboardRenderTimer?: ReturnType<typeof setTimeout>;
  private activeCrossFilters = new Map<string, ActiveCrossFilter>();
  expandedListenerEditor: string | null = null;

  get selectedChart(): ChartTypeOption {
    return this.chartTypes.find((item) => item.value === this.selectedChartType) || this.chartTypes[0];
  }

  get hasDataset(): boolean {
    return !!this.dataset?.rows.length && !!this.dataset?.columns.length;
  }

  get previewRows(): Record<string, string>[] {
    return this.dataset?.rows.slice(0, this.maxPreviewRows) || [];
  }

  get selfServiceChatColumns(): string[] {
    const columnNames = new Set<string>();
    this.entityTableColumns.forEach((column) => columnNames.add(column));
    (this.dataset?.columns || []).forEach((column) => columnNames.add(column.name));
    return Array.from(columnNames);
  }

  get isEntityDatasetMode(): boolean {
    return !!this.selectedEntity;
  }

  get entityFilterRequiresValue(): boolean {
    return !this.isEntityNoValueOperator(this.entityFilterOperator);
  }

  get entityFilterValuePlaceholder(): string {
    switch (this.entityFilterOperator) {
      case 'IN':
      case 'NOT IN':
        return 'Value (comma-separated, e.g., Asia, Europe)';
      case 'BETWEEN':
        return 'Two values (comma-separated, e.g., 2024, 2025)';
      case 'LIKE':
        return 'Value (e.g., Asia%)';
      case 'IS NULL':
      case 'IS NOT NULL':
        return 'No value required for this operator';
      default:
        return 'Value';
    }
  }

  get isMappingComplete(): boolean {
    if (!this.hasDataset) {
      return false;
    }

    if (!this.selectedChartType) {
      return false;
    }

    return this.selectedChart.requiredMappings.every((key) => !!this.mapping[key]);
  }
  get numberFormatSample(): string {
    return this.formatNumber(12345.6789, this.chartStyle);
  }

  get numberFormatNegativeSample(): string {
    return this.formatNumber(-987.65, this.chartStyle);
  }

  get canRenderPreview(): boolean {
    return this.isMappingComplete && !this.validationMessage;
  }

  get showAggregationControl(): boolean {
    return !!this.selectedChart?.supportsAggregation;
  }

  get canSaveChart(): boolean {
    return this.canRenderPreview && !!this.chartName.trim();
  }

  get canSaveDashboard(): boolean {
    return !!this.dashboardName.trim() && this.dashboardItems.some((item) => !!this.resolveDashboardChart(item));
  }

  get dashboardCards(): DashboardCard[] {
    return this.dashboardItems.reduce<DashboardCard[]>((cards, item) => {
      const chart = this.resolveDashboardChart(item);
      if (chart) {
        cards.push({ item, chart });
      }
      return cards;
    }, []);
  }

  get activeSavedChart(): SavedSelfServiceChart | undefined {
    return this.savedCharts.find((chart) => chart.id === this.activeSavedChartId);
  }

  // ng-select v15 uses signal-based inputs and resets internal state when the
  // [items] reference changes. The previous implementation returned a new array
  // from .filter() on every change-detection tick, which made the dropdown reset
  // mid-click and swallow option selection. Cache by source-array identity so we
  // return the same reference until dataset.columns is rebuilt.
  private _numericColumnsCache?: { source: DatasetColumn[]; result: DatasetColumn[] };
  private _categoryColumnsCache?: { source: DatasetColumn[]; result: DatasetColumn[] };

  get numericColumns(): DatasetColumn[] {
    const source = this.dataset?.columns;
    if (!source) return [];
    if (this._numericColumnsCache?.source === source) return this._numericColumnsCache.result;
    const result = source.filter((column) => column.type === 'number');
    this._numericColumnsCache = { source, result };
    return result;
  }

  get categoryColumns(): DatasetColumn[] {
    const source = this.dataset?.columns;
    if (!source) return [];
    if (this._categoryColumnsCache?.source === source) return this._categoryColumnsCache.result;
    const result = source.filter((column) => column.type !== 'empty');
    this._categoryColumnsCache = { source, result };
    return result;
  }

  get currentPreviewKind(): ChartPreviewKind {
    return this.selectedChart?.previewKind || 'axis-bar';
  }

  get isKpiPreview(): boolean { return this.currentPreviewKind === 'kpi'; }
  get isTablePreview(): boolean { return this.currentPreviewKind === 'table'; }
  get isEChartsPreview(): boolean { return !this.isKpiPreview && !this.isTablePreview; }

  get supportsSeriesField(): boolean {
    const kind = this.currentPreviewKind;
    // Charts with multi-series rendering — including the stacked variants which
    // need a series column to actually stack, and bar-line / bubble variants
    // which group series by this column. Gantt uses it as task-category labels.
    return (
      kind === 'axis-bar' ||
      kind === 'axis-line' ||
      kind === 'area' ||
      kind === 'horizontal-bar' ||
      kind === 'scatter' ||
      kind === 'stacked-bar' ||
      kind === 'stacked-horizontal-bar' ||
      kind === 'stacked-line' ||
      kind === 'stacked-area' ||
      kind === 'bar-line' ||
      kind === 'waterfall-stack' ||
      kind === 'bubble' ||
      kind === 'quadrant-bubble' ||
      kind === 'gantt'
    );
  }

  get optionalMappings(): MappingKey[] {
    return this.selectedChart?.optionalMappings || [];
  }

  get supportsSort(): boolean { return !!this.selectedChart?.supportsSort; }
  get supportsTopN(): boolean { return !!this.selectedChart?.supportsTopN; }
  get supportsTooltipColumns(): boolean { return !!this.selectedChart?.supportsTooltipColumns; }
  get supportsReferenceLine(): boolean { return !!this.selectedChart?.supportsReferenceLine; }
  get supportsComparison(): boolean { return !!this.selectedChart?.supportsComparison; }

  get supportsDateGranularity(): boolean {
    if (!this.selectedChart?.supportsDateGranularity) return false;
    const xCol = this.mapping.xAxis;
    if (!xCol) return false;
    return this.dataset?.columns.find((c) => c.name === xCol)?.type === 'date';
  }

  get tooltipColumnOptions(): DatasetColumn[] {
    return this.dataset?.columns || [];
  }

  onChartOptionsChange(): void {
    this.errorMessage = '';
    this.saveMessage = '';
    this.renderPreview();
  }

  private resetExtendedMappingOptions(): void {
    this.sortBy = '';
    this.sortDir = 'asc';
    this.topN = null;
    this.topNDirection = 'top';
    this.dateGranularity = 'none';
    this.tooltipColumns = [];
    this.comparisonColumn = '';
    this.referenceValue = null;
  }

  get supportsStylingPanel(): boolean {
    return !!this.dataset;
  }

  get kpiBuilderDisplay(): { value: string; label: string; comparisonText: string; comparisonDirection: 'up' | 'down' | 'flat' } {
    const style = this.chartStyle;
    if (!this.dataset || !this.mapping.value) {
      return { value: 'â€”', label: this.chartName || 'KPI', comparisonText: '', comparisonDirection: 'flat' };
    }
    const numbers = this.dataset.rows.map((row) => this.toNumber(row[this.mapping.value!]));
    const raw = this.aggregateValues(numbers, this.selectedAggregation);
    const value = this.formatNumber(raw, style);
    let comparisonText = '';
    let comparisonDirection: 'up' | 'down' | 'flat' = 'flat';
    if (style.comparisonValue != null && Number.isFinite(style.comparisonValue)) {
      const target = Number(style.comparisonValue);
      const delta = raw - target;
      const pct = target !== 0 ? (delta / target) * 100 : 0;
      comparisonDirection = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
      const sign = delta > 0 ? '+' : '';
      comparisonText = `${sign}${pct.toFixed(1)}% vs ${this.formatNumber(target, style)}`;
    }
    return {
      value,
      label: style.titleOverride || this.chartName || this.mapping.value,
      comparisonText,
      comparisonDirection,
    };
  }

  get tableBuilderDisplay(): { columns: DatasetColumn[]; rows: Record<string, string>[] } {
    if (!this.dataset) {
      return { columns: [], rows: [] };
    }
    const limit = Math.max(1, Math.floor(this.chartStyle.tableRowLimit || 50));
    return { columns: this.dataset.columns, rows: this.dataset.rows.slice(0, limit) };
  }

  get currentPaletteColors(): string[] {
    return this.getPaletteColors(this.chartStyle.palette);
  }

  get availableListenerCharts(): SavedSelfServiceChart[] {
    return this.savedCharts;
  }

  // Cached so ng-select [items] doesn't get a new reference every change-detection tick.
  // Rebuilt only when builtinAggregations or customAggregations changes identity.
  private _aggregationsCache?: {
    builtin: Array<{ label: string; value: AggregationType }>;
    custom: CustomAggregation[];
    result: Array<{ label: string; value: AggregationType; custom?: boolean }>;
  };

  get aggregations(): Array<{ label: string; value: AggregationType; custom?: boolean }> {
    if (
      this._aggregationsCache?.builtin === this.builtinAggregations &&
      this._aggregationsCache?.custom === this.customAggregations
    ) {
      return this._aggregationsCache.result;
    }
    const result = [
      ...this.builtinAggregations,
      ...this.customAggregations.map((agg) => ({ label: `${agg.label} (custom)`, value: agg.key, custom: true })),
    ];
    this._aggregationsCache = { builtin: this.builtinAggregations, custom: this.customAggregations, result };
    return result;
  }

  get sourceCategoryColumn(): string {
    if (this.selectedChart?.requiredMappings.includes('category')) {
      return this.mapping.category || '';
    }
    return this.mapping.xAxis || '';
  }

  get filterKeyMismatchWarning(): string {
    if (!this.filterKey || !this.sourceCategoryColumn) {
      return '';
    }
    if (this.filterKey === this.sourceCategoryColumn) {
      return '';
    }
    return `"${this.filterKey}" isn't this chart's category column ("${this.sourceCategoryColumn}"). Clicks publish the category value, so listeners may not match.`;
  }

  get listenerColumnWarnings(): string[] {
    if (!this.filterKey || !this.filterListener.length) {
      return [];
    }
    const warnings: string[] = [];
    for (const listenerId of this.filterListener) {
      const listener = this.savedCharts.find((chart) => chart.id === listenerId);
      if (!listener) {
        continue;
      }
      const hasColumn = listener.dataset.columns.some((column) => column.name === this.filterKey);
      if (!hasColumn) {
        warnings.push(`"${listener.name}" has no "${this.filterKey}" column â€” filter will no-op.`);
      }
    }
    return warnings;
  }

  ngOnInit(): void {
    this.loadEntityOptions();
    this.loadChartTypes();
    this.loadSavedCharts();
    this.loadSavedDashboards();
    this.loadDashboardDraft();
    this.loadComputationLibrary();
    this.dashboardDraftSaveSub = this.dashboardDraftSave$
      .pipe(debounceTime(500))
      .subscribe((draft) => {
        this.dashboardService.saveDraft(draft).subscribe({
          error: () => {
            this.errorMessage = 'Unable to save dashboard draft.';
          },
        });
      });
    this.updateDashboardConfig();
  }

  private loadEntityOptions(): void {
    this.entitiesLoading = true;
    this.entitiesErrorMessage = '';
    this.datasetService.getEntities().subscribe({
      next: (entities) => {
        this.entityOptions = entities;
        if (this.selectedEntity && !entities.includes(this.selectedEntity)) {
          this.selectedEntity = null;
        }
        this.entitiesLoading = false;
      },
      error: () => {
        this.entityOptions = [];
        this.selectedEntity = null;
        this.entitiesLoading = false;
        this.entitiesErrorMessage = 'Unable to load entities.';
      },
    });
  }

  private scheduleEntityOptionsLoad(): void {
    if (this.entityOptionsLoadTimer) {
      clearTimeout(this.entityOptionsLoadTimer);
    }

    this.entitiesLoading = true;
    this.entityOptionsLoadTimer = setTimeout(() => {
      this.entityOptionsLoadTimer = null;
      this.loadEntityOptions();
    }, 2000);
  }

  onEntitySelectionChange(entityName: string | null): void {
    this.selectedEntity = entityName;
    this.entityDataErrorMessage = '';
    this.entityExecuteMessage = '';
    this.isEntityPreviewOpen = false;
    this.resetEntityComputationState();

    if (!entityName) {
      this.entityTableRows = [];
      this.entityTableColumns = [];
      this.entityDataLoading = false;
      this.chatMissingFieldSelections = {};
      this.rawDataset = undefined;
      this.dataset = undefined;
      this.currentFileName = '';
      return;
    }

    this.entityDataLoading = true;
    this.datasetService.getEntityRows(entityName).subscribe({
      next: (rows) => {
        this.entityTableRows = rows;
        this.entityTableColumns = this.extractVisibleEntityColumns(rows);
        if (rows.length && this.entityTableColumns.length) {
          const parsedDataset = this.createDatasetFromEntityRows(rows, entityName);
          this.rawDataset = parsedDataset;
          this.currentFileName = `entity:${entityName}`;
          this.dataset = this.cloneDataset(parsedDataset);
          this.mapping = this.createDefaultMapping();
          this.applyDefaultSeriesField();
          this.activeSavedChartId = '';
          this.chartName = this.createDefaultChartName(entityName);
          this.autoDefaultFilterKey();
          this.renderPreview();
        } else {
          this.rawDataset = undefined;
          this.dataset = undefined;
          this.currentFileName = '';
        }
        this.entityDataLoading = false;
      },
      error: () => {
        this.entityTableRows = [];
        this.entityTableColumns = [];
        this.entityDataLoading = false;
        this.entityDataErrorMessage = 'Unable to load entity data.';
        this.rawDataset = undefined;
        this.dataset = undefined;
        this.currentFileName = '';
      },
    });
  }

  insertEntityColumn(columnName: string): void {
    const editor = this.entityFormulaEditor?.nativeElement;
    if (!editor) {
      const spacer = this.entityFormulaExpression && !/\s$/.test(this.entityFormulaExpression) ? ' ' : '';
      this.entityFormulaExpression = `${this.entityFormulaExpression}${spacer}${columnName}`;
      return;
    }

    const selectionStart = editor.selectionStart ?? this.entityFormulaExpression.length;
    const selectionEnd = editor.selectionEnd ?? selectionStart;
    const prefix = this.entityFormulaExpression.slice(0, selectionStart);
    const suffix = this.entityFormulaExpression.slice(selectionEnd);
    const needsLeadingSpace = !!prefix && !/[\s(*/+\-]$/.test(prefix);
    const needsTrailingSpace = !!suffix && !/^[\s)]/.test(suffix);
    const insertion = `${needsLeadingSpace ? ' ' : ''}${columnName}${needsTrailingSpace ? ' ' : ''}`;

    this.entityFormulaExpression = `${prefix}${insertion}${suffix}`;

    setTimeout(() => {
      const nextPosition = prefix.length + insertion.length;
      editor.focus();
      editor.setSelectionRange(nextPosition, nextPosition);
    });
  }

  addEntityFormula(): void {
    const name = this.entityFormulaName.trim();
    const expression = this.entityFormulaExpression.trim();
    this.entityFormulaError = '';

    const validationError = this.validateEntityFormula(name, expression, this.editingEntityFormulaIndex);
    if (validationError) {
      this.entityFormulaError = validationError;
      return;
    }

    const next = { name, expression };
    if (this.editingEntityFormulaIndex === null) {
      this.entityFormulas = [...this.entityFormulas, next];
    } else {
      this.entityFormulas = this.entityFormulas.map((formula, index) => (
        index === this.editingEntityFormulaIndex ? next : formula
      ));
    }

    this.cancelEntityFormulaEdit();
  }

  editEntityFormula(index: number): void {
    const formula = this.entityFormulas[index];
    if (!formula) {
      return;
    }
    this.editingEntityFormulaIndex = index;
    this.entityFormulaName = formula.name;
    this.entityFormulaExpression = formula.expression;
    this.entityFormulaError = '';
  }

  deleteEntityFormula(index: number): void {
    this.entityFormulas = this.entityFormulas.filter((_, formulaIndex) => formulaIndex !== index);
    if (this.editingEntityFormulaIndex === index) {
      this.cancelEntityFormulaEdit();
    } else if (this.editingEntityFormulaIndex !== null && this.editingEntityFormulaIndex > index) {
      this.editingEntityFormulaIndex -= 1;
    }
  }

  cancelEntityFormulaEdit(): void {
    this.editingEntityFormulaIndex = null;
    this.entityFormulaName = '';
    this.entityFormulaExpression = '';
    this.entityFormulaError = '';
  }

  addEntityFilter(): void {
    const attributeName = this.entityFilterColumn.trim();
    const operator = this.entityFilterOperator.trim();
    this.entityFilterError = '';

    const attributeValue = this.parseEntityFilterValues(operator, this.entityFilterValue);
    const validationError = this.validateEntityFilter(attributeName, operator, attributeValue);
    if (validationError) {
      this.entityFilterError = validationError;
      return;
    }

    const next: EntityFilterDefinition = {
      attributeName,
      operator,
      attributeValue,
      logicalOperator: this.entityFilterLogicalOperator,
    };

    if (this.editingEntityFilterIndex === null) {
      this.entityFilters = [...this.entityFilters, next];
    } else {
      this.entityFilters = this.entityFilters.map((filter, index) => (
        index === this.editingEntityFilterIndex ? next : filter
      ));
    }

    this.cancelEntityFilterEdit();
  }

  editEntityFilter(index: number): void {
    const filter = this.entityFilters[index];
    if (!filter) {
      return;
    }
    this.editingEntityFilterIndex = index;
    this.entityFilterColumn = filter.attributeName;
    this.entityFilterOperator = filter.operator;
    this.entityFilterValue = filter.attributeValue.join(', ');
    this.entityFilterLogicalOperator = filter.logicalOperator || 'AND';
    this.entityFilterError = '';
  }

  deleteEntityFilter(index: number): void {
    this.entityFilters = this.entityFilters.filter((_, filterIndex) => filterIndex !== index);
    if (this.editingEntityFilterIndex === index) {
      this.cancelEntityFilterEdit();
    } else if (this.editingEntityFilterIndex !== null && this.editingEntityFilterIndex > index) {
      this.editingEntityFilterIndex -= 1;
    }
  }

  cancelEntityFilterEdit(): void {
    this.editingEntityFilterIndex = null;
    this.entityFilterColumn = '';
    this.entityFilterOperator = '=';
    this.entityFilterValue = '';
    this.entityFilterLogicalOperator = 'AND';
    this.entityFilterError = '';
  }

  onEntityFilterOperatorChange(operator: string): void {
    this.entityFilterOperator = operator;
    if (this.isEntityNoValueOperator(operator)) {
      this.entityFilterValue = '';
    }
  }

  async executeEntityComputations(): Promise<void> {
    if (!this.selectedEntity) {
      this.entityDataErrorMessage = 'Select an entity before executing formulas.';
      return;
    }

    this.entityDataErrorMessage = '';
    this.entityExecuteMessage = '';
      this.entityDataLoading = true;

      try {
      const rows = await firstValueFrom(this.datasetService.executeEntityQuery({
        entityName: this.selectedEntity,
        attributesList: this.buildEntityAttributesList(),
        filterList: this.buildEntityFilterPayload(),
      }));

      this.entityTableRows = rows;
      this.entityTableColumns = this.extractVisibleEntityColumns(rows);

      if (rows.length && this.entityTableColumns.length) {
        const parsedDataset = this.createDatasetFromEntityRows(rows, this.selectedEntity);
        this.rawDataset = parsedDataset;
        this.dataset = this.cloneDataset(parsedDataset);
        this.mapping = this.createDefaultMapping();
        this.applyDefaultSeriesField();
        this.autoDefaultFilterKey();
        this.renderPreview();
      } else {
        this.rawDataset = undefined;
        this.dataset = undefined;
      }

      this.entityExecuteMessage = 'Computed data loaded from backend.';
    } catch (error) {
      this.entityDataErrorMessage = error instanceof Error ? error.message : 'Unable to execute entity query.';
    } finally {
      this.entityDataLoading = false;
    }
  }

  private extractVisibleEntityColumns(rows: Array<Record<string, unknown>>): string[] {
    const hiddenColumns = new Set(SelfServiceVisualizationComponent.HIDDEN_ENTITY_COLUMNS);
    const columns: string[] = [];
    const seen = new Set<string>();

    rows.forEach((row) => {
      Object.keys(row).forEach((key) => {
        if (!hiddenColumns.has(key) && !seen.has(key)) {
          seen.add(key);
          columns.push(key);
        }
      });
    });

    return columns;
  }

  private resetEntityComputationState(): void {
    this.entityFormulas = [];
    this.entityFilters = [];
    this.cancelEntityFormulaEdit();
    this.cancelEntityFilterEdit();
  }

  private loadChartTypes(): void {
    // Future: replace with HTTP call to backend chart-type registry.
    const axisDefaults = {
      supportsSort: true,
      supportsTopN: true,
      supportsDateGranularity: true,
      supportsTooltipColumns: true,
      supportsReferenceLine: true,
    } as const;
    const dualAxisExtras = { optionalMappings: ['xAxis2', 'yAxis2'] as MappingKey[] };
    const scatterDefaults = { supportsTooltipColumns: true } as const;
    const scatterExtras = { optionalMappings: ['size', 'colorBy'] as MappingKey[] };
    const pieDefaults = { supportsSort: true, supportsTopN: true, supportsTooltipColumns: true } as const;

    this.chartTypes = [
      { label: 'Bar Chart', value: 'bar-chart', requiredMappings: ['xAxis', 'yAxis'], previewKind: 'axis-bar', supportsAggregation: true, ...axisDefaults, ...dualAxisExtras },
      { label: 'Horizontal Bar Chart', value: 'horizontal-bar-chart', requiredMappings: ['xAxis', 'yAxis'], previewKind: 'horizontal-bar', supportsAggregation: true, ...axisDefaults, ...dualAxisExtras },
      { label: 'Stack Bar Chart', value: 'stack-bar-chart', requiredMappings: ['xAxis', 'yAxis'], previewKind: 'stacked-bar', supportsAggregation: true, ...axisDefaults, ...dualAxisExtras },
      { label: 'Generic Stack Bar Chart', value: 'generic-stack-bar-chart', requiredMappings: ['xAxis', 'yAxis'], previewKind: 'stacked-bar', supportsAggregation: true, ...axisDefaults, ...dualAxisExtras },
      { label: 'Mixed Stack Bar Chart', value: 'mixed-stackbar-chart', requiredMappings: ['xAxis', 'yAxis'], previewKind: 'bar-line', supportsAggregation: true, ...axisDefaults, ...dualAxisExtras },
      { label: 'Stacked Horizontal Bar Chart', value: 'stacked-horizontal-bar-chart', requiredMappings: ['xAxis', 'yAxis'], previewKind: 'stacked-horizontal-bar', supportsAggregation: true, ...axisDefaults, ...dualAxisExtras },
      { label: 'Horizontal Bar Chart Segment', value: 'horizontal-bar-chart-segment', requiredMappings: ['xAxis', 'yAxis'], previewKind: 'stacked-horizontal-bar', supportsAggregation: true, ...axisDefaults, ...dualAxisExtras },
      { label: 'Clustered Bar Chart', value: 'clustered-bar-chart', requiredMappings: ['xAxis', 'yAxis'], previewKind: 'axis-bar', supportsAggregation: true, ...axisDefaults, ...dualAxisExtras },
      // { label: 'Comparison Bar Chart', value: 'comparison-bar-chart', requiredMappings: ['xAxis', 'yAxis'], previewKind: 'axis-bar', supportsAggregation: true, ...axisDefaults, ...dualAxisExtras },
      // { label: 'Named Bar Chart with Division', value: 'named-bar-chart-with-division', requiredMappings: ['xAxis', 'yAxis'], previewKind: 'axis-bar', supportsAggregation: true, ...axisDefaults, ...dualAxisExtras },
      { label: 'Waterfall Chart', value: 'waterfall-chart', requiredMappings: ['xAxis', 'yAxis'], previewKind: 'waterfall', supportsAggregation: true, ...axisDefaults },
      { label: 'Waterfall Stack Chart', value: 'waterfall-stack', requiredMappings: ['xAxis', 'yAxis'], previewKind: 'waterfall-stack', supportsAggregation: true, ...axisDefaults },
      { label: 'Line Chart', value: 'line-chart', requiredMappings: ['xAxis', 'yAxis'], previewKind: 'axis-line', supportsAggregation: true, ...axisDefaults, ...dualAxisExtras },
      { label: 'Stacked Line Chart', value: 'stacked-line-chart', requiredMappings: ['xAxis', 'yAxis'], previewKind: 'stacked-line', supportsAggregation: true, ...axisDefaults, ...dualAxisExtras },
      { label: 'Stacked Area Chart', value: 'stacked-area-chart', requiredMappings: ['xAxis', 'yAxis'], previewKind: 'stacked-area', supportsAggregation: true, ...axisDefaults, ...dualAxisExtras },
      { label: 'Line Column Chart', value: 'line-column-chart', requiredMappings: ['xAxis', 'yAxis'], previewKind: 'bar-line', supportsAggregation: true, ...axisDefaults, ...dualAxisExtras },
      // { label: 'Combined Chart', value: 'combined-chart', requiredMappings: ['xAxis', 'yAxis'], previewKind: 'bar-line', supportsAggregation: true, ...axisDefaults, ...dualAxisExtras },
      { label: 'Multi-Level Comparison Chart', value: 'multi-level-comparison-chart', requiredMappings: ['xAxis', 'yAxis'], previewKind: 'axis-bar', supportsAggregation: true, ...axisDefaults, ...dualAxisExtras },
      { label: 'Multi-Series Bar-Line Combo Chart', value: 'multi-series-bar-line-combo-chart', requiredMappings: ['xAxis', 'yAxis'], previewKind: 'bar-line', supportsAggregation: true, ...axisDefaults, ...dualAxisExtras },
      { label: 'Bar-Line Chart', value: 'bar-line', requiredMappings: ['xAxis', 'yAxis'], previewKind: 'bar-line', supportsAggregation: true, ...axisDefaults, ...dualAxisExtras },
      { label: 'Multi-Bar Multi-Line Chart', value: 'mbar-mline', requiredMappings: ['xAxis', 'yAxis'], previewKind: 'bar-line', supportsAggregation: true, ...axisDefaults, ...dualAxisExtras },
      { label: 'Gantt Chart', value: 'gantt-chart', requiredMappings: ['xAxis', 'yAxis'], previewKind: 'gantt', supportsAggregation: true, ...axisDefaults },
      { label: 'Pie Chart', value: 'pie-chart', requiredMappings: ['category', 'value'], previewKind: 'pie', supportsAggregation: true, ...pieDefaults },
      { label: 'Donut Chart', value: 'donut-chart', requiredMappings: ['category', 'value'], previewKind: 'donut', supportsAggregation: true, ...pieDefaults },
      { label: 'Treemap Chart', value: 'treemap-chart', requiredMappings: ['category', 'value'], previewKind: 'treemap', supportsAggregation: true, ...pieDefaults },
      { label: 'Scatter Plot', value: 'scatter-plot', requiredMappings: ['xAxis', 'yAxis'], previewKind: 'scatter', supportsAggregation: false, ...scatterDefaults, ...scatterExtras },
      { label: 'Bubble Chart', value: 'bubble-chart', requiredMappings: ['xAxis', 'yAxis'], previewKind: 'bubble', supportsAggregation: false, ...scatterDefaults, ...scatterExtras },
      { label: 'Quadrant Bubble Chart', value: 'quad-bubble-chart', requiredMappings: ['xAxis', 'yAxis'], previewKind: 'quadrant-bubble', supportsAggregation: false, ...scatterDefaults, ...scatterExtras },
      { label: 'Configurable Multi-Series Scatter Chart', value: 'configurable-multi-series-scatter-chart', requiredMappings: ['xAxis', 'yAxis'], previewKind: 'bubble', supportsAggregation: false, ...scatterDefaults, optionalMappings: ['xAxis2', 'size', 'colorBy'] },
      { label: 'KPI Card', value: 'kpi-card', requiredMappings: ['value'], previewKind: 'kpi', supportsAggregation: true, supportsComparison: true, supportsTooltipColumns: true },
      { label: 'Data Table', value: 'data-table', requiredMappings: [], previewKind: 'table', supportsAggregation: false, supportsSort: true, supportsTopN: true, supportsTooltipColumns: true },
    ];

    this.chartService.listChartTypes<ChartTypeOption>().subscribe({
      next: (remoteChartTypes) => {
        if (remoteChartTypes.length) {
          this.chartTypes = remoteChartTypes;
        }
      },
    });
  }

  ngAfterViewInit(): void {
    window.addEventListener('resize', this.handleResize);
    this.dashboardChartRefs?.changes.subscribe(() => {
      this.scheduleDashboardRender();
    });
    this.scheduleDashboardRender();
  }

  ngOnDestroy(): void {
    window.removeEventListener('resize', this.handleResize);
    this.dashboardDraftSaveSub?.unsubscribe();
    if (this.entityOptionsLoadTimer) {
      clearTimeout(this.entityOptionsLoadTimer);
      this.entityOptionsLoadTimer = null;
    }
    if (this.dashboardRenderTimer) {
      clearTimeout(this.dashboardRenderTimer);
    }
    this.chart?.dispose();
    this.dashboardCharts.forEach((chart) => chart.dispose());
    this.dashboardCharts.clear();
  }

  openSelfServiceChat(): void {
    this.isSelfServiceChatOpen = true;
  }

  closeSelfServiceChat(): void {
    this.isSelfServiceChatOpen = false;
  }

  openEntityPreview(): void {
    if (!this.entityTableRows.length || !this.entityTableColumns.length) {
      return;
    }
    this.isEntityPreviewOpen = true;
  }

  closeEntityPreview(): void {
    this.isEntityPreviewOpen = false;
  }

  onSelfServiceChatSelectionsChange(selections: Record<string, string>): void {
    this.chatMissingFieldSelections = selections;
  }

  // Force-null the chart type on (clear). Going through the option setter
  // keeps both selectedChartTypeOption and selectedChartType in sync.
  clearChartType(): void {
    this.selectedChartTypeOption = null;
    this.onChartTypeChange();
  }

  onChartTypeChange(): void {
    this.mapping = {};
    this.seriesField = '';
    this.resetExtendedMappingOptions();
    this.errorMessage = '';
    this.validationMessage = '';
    this.saveMessage = '';
    this.generatedConfig = '';
    this.chart?.dispose();
    this.chart = undefined;
    if (this.dataset) {
      this.mapping = this.createDefaultMapping();
      this.applyDefaultSeriesField();
      // Reset chart name so the preview title reflects the new chart type,
      // not the stale name from a previously-selected type.
      if (!this.activeSavedChartId) {
        this.chartName = this.createDefaultChartName(this.dataset.fileName);
      }
      this.renderPreview();
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    this.errorMessage = '';
    this.validationMessage = '';
    this.saveMessage = '';
    this.generatedConfig = '';
    this.filterKey = '';
    this.filterListener = [];
    this.filterListenerCustom = [];
    this.filterListenerCustomText = '';
    this.computedColumns = [];
    this.rowFilter = '';
    this.customAggregations = [];
    this.newColumnName = '';
    this.newColumnExpression = '';
    this.newColumnError = '';
    this.rowFilterError = '';
    this.newAggregationLabel = '';
    this.newAggregationExpression = '';
    this.newAggregationError = '';
    this.rawDataset = undefined;
    this.currentFileName = '';
    this.chart?.dispose();
    this.chart = undefined;

    if (!files.length) {
      return;
    }

    const unsupportedFiles = files.filter((file) => {
      const extension = file.name.split('.').pop()?.toLowerCase();
      return !this.getSupportedFileType(extension);
    });
    if (unsupportedFiles.length) {
      this.dataset = undefined;
      this.errorMessage = `Upload only CSV or Excel files (.csv, .xlsx, .xls). Unsupported: ${unsupportedFiles.map((file) => file.name).join(', ')}`;
      input.value = '';
      return;
    }

    const file = files[0];
    const extension = file.name.split('.').pop()?.toLowerCase();
    const fileType = this.getSupportedFileType(extension);
    if (!fileType) {
      this.dataset = undefined;
      this.errorMessage = 'Upload a CSV or Excel file (.csv, .xlsx, .xls).';
      input.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        let parsedDataset: UploadedDataset;
        if (fileType === 'csv') {
          const text = String(reader.result || '');
          parsedDataset = this.createDatasetFromRows(this.parseCsvRows(text), file.name, 'csv');
        } else {
          const XLSX = await import('xlsx');
          parsedDataset = this.parseExcelDataset(XLSX, reader.result as ArrayBuffer, file.name);
        }
        const uploadedDataset = await firstValueFrom(this.datasetService.uploadDataset(files));
        if (uploadedDataset) {
          this.scheduleEntityOptionsLoad();
        }
        if (uploadedDataset?.datasetId) {
          parsedDataset = {
            ...parsedDataset,
            datasetId: uploadedDataset.datasetId,
          };
        }
        this.rawDataset = parsedDataset;
        this.currentFileName = file.name;
        const savedFormulas = await firstValueFrom(
          this.datasetService.getFormulas(parsedDataset.datasetId || null, file.name),
        );
        this.computedColumns = savedFormulas.computedColumns.map((c) => ({ ...c }));
        this.rowFilter = savedFormulas.rowFilter;
        this.customAggregations = savedFormulas.customAggregations.map((a) => ({ ...a }));
        this.applyDatasetFormulas();
        this.mapping = this.createDefaultMapping();
        this.applyDefaultSeriesField();
        this.activeSavedChartId = '';
        this.chartName = this.createDefaultChartName(file.name);
        this.autoDefaultFilterKey();
        this.renderPreview();
        if (parsedDataset.datasetId) {
          this.saveMessage = `${files.length} file${files.length > 1 ? 's' : ''} uploaded. Backend dataset id: ${parsedDataset.datasetId}`;
        }
      } catch (error) {
        this.rawDataset = undefined;
        this.dataset = undefined;
        this.errorMessage = error instanceof Error ? error.message : 'Unable to parse the uploaded file.';
      } finally {
        input.value = '';
      }
    };
    reader.onerror = () => {
      this.errorMessage = 'Unable to read the uploaded file.';
      input.value = '';
    };

    if (fileType === 'csv') {
      reader.readAsText(file);
      return;
    }

    reader.readAsArrayBuffer(file);
  }

  onMappingChange(): void {
    this.errorMessage = '';
    this.saveMessage = '';
    this.autoDefaultFilterKey();
    this.renderPreview();
  }

  private autoDefaultFilterKey(): void {
    if (!this.filterKey && this.sourceCategoryColumn) {
      this.filterKey = this.sourceCategoryColumn;
    }
  }

  onAggregationChange(): void {
    this.errorMessage = '';
    this.saveMessage = '';
    this.renderPreview();
  }

  onFilterMetadataChange(): void {
    this.saveMessage = '';
    this.renderPreview();
  }

  onFilterListenerCustomChange(): void {
    this.filterListenerCustom = this.parseFilterListenerCustomText(this.filterListenerCustomText);
    this.onFilterMetadataChange();
  }

  addComputedColumn(): void {
    const name = this.newColumnName.trim();
    const expression = this.newColumnExpression.trim();
    this.newColumnError = '';

    if (!name) { this.newColumnError = 'Column name is required.'; return; }
    if (!expression) { this.newColumnError = 'Expression is required.'; return; }
    if (!/^[A-Za-z_][A-Za-z0-9_ ]*$/.test(name)) {
      this.newColumnError = 'Name must start with a letter or underscore (letters, digits, spaces, underscores only).';
      return;
    }
    const existingColumnNames = (this.rawDataset?.columns || []).map((c) => c.name);
    if (existingColumnNames.includes(name) || this.computedColumns.some((c) => c.name === name)) {
      this.newColumnError = `A column named "${name}" already exists.`;
      return;
    }

    this.computedColumns = [...this.computedColumns, { name, expression }];
    this.newColumnName = '';
    this.newColumnExpression = '';
    this.applyDatasetFormulas();
    this.persistDatasetFormulas();
    this.renderPreview();
  }

  removeComputedColumn(name: string): void {
    this.computedColumns = this.computedColumns.filter((c) => c.name !== name);
    if (this.mapping.xAxis === name) this.mapping.xAxis = '';
    if (this.mapping.yAxis === name) this.mapping.yAxis = '';
    if (this.mapping.category === name) this.mapping.category = '';
    if (this.mapping.value === name) this.mapping.value = '';
    if (this.filterKey === name) this.filterKey = '';
    this.applyDatasetFormulas();
    this.persistDatasetFormulas();
    this.renderPreview();
  }

  onRowFilterChange(): void {
    this.applyDatasetFormulas();
    this.persistDatasetFormulas();
    this.renderPreview();
  }

  addCustomAggregation(): void {
    const label = this.newAggregationLabel.trim();
    const expression = this.newAggregationExpression.trim();
    this.newAggregationError = '';

    if (!label) { this.newAggregationError = 'Label is required.'; return; }
    if (!expression) { this.newAggregationError = 'Expression is required.'; return; }
    const key = `custom:${label.replace(/[^A-Za-z0-9_]/g, '_')}`;
    if (this.customAggregations.some((a) => a.key === key)) {
      this.newAggregationError = `An aggregation called "${label}" already exists.`;
      return;
    }
    try {
      this.buildAggregationEvaluator(expression, (this.dataset?.columns || []).map((c) => c.name));
    } catch (error) {
      this.newAggregationError = `Invalid expression: ${error instanceof Error ? error.message : 'unknown error'}`;
      return;
    }

    this.customAggregations = [...this.customAggregations, { key, label, expression }];
    this.newAggregationLabel = '';
    this.newAggregationExpression = '';
    this.persistDatasetFormulas();
    this.renderPreview();
  }

  removeCustomAggregation(key: string): void {
    this.customAggregations = this.customAggregations.filter((a) => a.key !== key);
    if (this.selectedAggregation === key) {
      this.selectedAggregation = 'sum';
    }
    this.persistDatasetFormulas();
    this.renderPreview();
  }

  beginEditComputedColumn(column: ComputedColumn): void {
    this.editingComputedColumn = column.name;
    this.editingComputedColumnName = column.name;
    this.editingComputedColumnExpression = column.expression;
    this.editingComputedColumnError = '';
  }

  cancelEditComputedColumn(): void {
    this.editingComputedColumn = null;
    this.editingComputedColumnError = '';
  }

  saveEditComputedColumn(originalName: string): void {
    const name = this.editingComputedColumnName.trim();
    const expression = this.editingComputedColumnExpression.trim();
    this.editingComputedColumnError = '';

    if (!name) { this.editingComputedColumnError = 'Column name is required.'; return; }
    if (!expression) { this.editingComputedColumnError = 'Expression is required.'; return; }
    if (!/^[A-Za-z_][A-Za-z0-9_ ]*$/.test(name)) {
      this.editingComputedColumnError = 'Name must start with a letter or underscore.';
      return;
    }
    const baseColumnNames = (this.rawDataset?.columns || []).map((c) => c.name);
    if (name !== originalName) {
      if (baseColumnNames.includes(name)
        || this.computedColumns.some((c) => c.name === name)) {
        this.editingComputedColumnError = `A column named "${name}" already exists.`;
        return;
      }
    }

    this.computedColumns = this.computedColumns.map((c) =>
      c.name === originalName ? { name, expression } : c,
    );

    if (name !== originalName) {
      if (this.mapping.xAxis === originalName) this.mapping.xAxis = name;
      if (this.mapping.yAxis === originalName) this.mapping.yAxis = name;
      if (this.mapping.category === originalName) this.mapping.category = name;
      if (this.mapping.value === originalName) this.mapping.value = name;
      if (this.filterKey === originalName) this.filterKey = name;
    }

    this.editingComputedColumn = null;
    this.applyDatasetFormulas();
    this.persistDatasetFormulas();
    this.syncLibraryEntryIfLinked('column', originalName, { name, expression });
    this.renderPreview();
  }

  beginEditAggregation(agg: CustomAggregation): void {
    this.editingAggregation = agg.key;
    this.editingAggregationLabel = agg.label;
    this.editingAggregationExpression = agg.expression;
    this.editingAggregationError = '';
  }

  cancelEditAggregation(): void {
    this.editingAggregation = null;
    this.editingAggregationError = '';
  }

  saveEditAggregation(originalKey: string): void {
    const label = this.editingAggregationLabel.trim();
    const expression = this.editingAggregationExpression.trim();
    this.editingAggregationError = '';

    if (!label) { this.editingAggregationError = 'Label is required.'; return; }
    if (!expression) { this.editingAggregationError = 'Expression is required.'; return; }

    try {
      this.buildAggregationEvaluator(expression, (this.dataset?.columns || []).map((c) => c.name));
    } catch (error) {
      this.editingAggregationError = `Invalid expression: ${error instanceof Error ? error.message : 'unknown error'}`;
      return;
    }

    this.customAggregations = this.customAggregations.map((a) =>
      a.key === originalKey ? { ...a, label, expression } : a,
    );

    this.editingAggregation = null;
    this.persistDatasetFormulas();
    this.syncLibraryEntryIfLinked('aggregation', originalKey, { label, expression });
    this.renderPreview();
  }

  applyTemplate(template: FormulaTemplate): void {
    if (template.kind === 'column') {
      this.newColumnName = template.defaultName;
      this.newColumnExpression = template.expressionTemplate;
      this.newColumnError = '';
    } else {
      this.newAggregationLabel = template.defaultName;
      this.newAggregationExpression = template.expressionTemplate;
      this.newAggregationError = '';
    }
  }

  toggleLibraryPanel(): void {
    this.showLibraryPanel = !this.showLibraryPanel;
    if (this.showLibraryPanel && this.computationLibrary.length === 0) {
      this.loadComputationLibrary();
    }
  }

  saveColumnToLibrary(column: ComputedColumn): void {
    const existing = this.computationLibrary.find(
      (entry) => entry.kind === 'column' && entry.name === column.name,
    );
    const now = new Date().toISOString();
    if (existing) {
      if (existing.expression === column.expression) {
        this.saveMessage = `"${column.name}" is already in the library and unchanged.`;
        return;
      }
      existing.versions = [
        ...(existing.versions || []),
        { expression: existing.expression, savedAt: existing.updatedAt },
      ];
      existing.expression = column.expression;
      existing.updatedAt = now;
      this.persistComputationLibrary();
      this.computationLibraryService.update(existing as unknown as ComputationLibraryEntry).subscribe();
      this.propagateLibraryColumnUpdate(existing);
      this.saveMessage = `Library updated: "${column.name}" â†’ v${existing.versions.length + 1}.`;
    } else {
      const entry: LibraryComputation = {
        id: this.createId(),
        kind: 'column',
        name: column.name,
        expression: column.expression,
        createdAt: now,
        updatedAt: now,
        versions: [],
      };
      this.computationLibrary = [entry, ...this.computationLibrary];
      this.persistComputationLibrary();
      this.computationLibraryService.create(entry as unknown as ComputationLibraryEntry).subscribe();
      this.saveMessage = `Saved "${column.name}" to library.`;
    }
  }

  saveAggregationToLibrary(agg: CustomAggregation): void {
    const existing = this.computationLibrary.find(
      (entry) => entry.kind === 'aggregation' && entry.name === agg.key,
    );
    const now = new Date().toISOString();
    if (existing) {
      if (existing.expression === agg.expression && existing.label === agg.label) {
        this.saveMessage = `"${agg.label}" is already in the library and unchanged.`;
        return;
      }
      existing.versions = [
        ...(existing.versions || []),
        { expression: existing.expression, label: existing.label, savedAt: existing.updatedAt },
      ];
      existing.expression = agg.expression;
      existing.label = agg.label;
      existing.updatedAt = now;
      this.persistComputationLibrary();
      this.computationLibraryService.update(existing as unknown as ComputationLibraryEntry).subscribe();
      this.saveMessage = `Library updated: "${agg.label}" â†’ v${existing.versions.length + 1}.`;
    } else {
      const entry: LibraryComputation = {
        id: this.createId(),
        kind: 'aggregation',
        name: agg.key,
        label: agg.label,
        expression: agg.expression,
        createdAt: now,
        updatedAt: now,
        versions: [],
      };
      this.computationLibrary = [entry, ...this.computationLibrary];
      this.persistComputationLibrary();
      this.computationLibraryService.create(entry as unknown as ComputationLibraryEntry).subscribe();
      this.saveMessage = `Saved "${agg.label}" to library.`;
    }
  }

  applyLibraryEntry(entry: LibraryComputation): void {
    if (!this.dataset && entry.kind === 'column') {
      this.saveMessage = 'Upload a dataset before applying library computations.';
      return;
    }
    if (entry.kind === 'column') {
      const existing = this.computedColumns.find((c) => c.name === entry.name);
      if (existing) {
        this.computedColumns = this.computedColumns.map((c) =>
          c.name === entry.name ? { name: entry.name, expression: entry.expression } : c,
        );
        this.saveMessage = `Re-applied "${entry.name}" from library.`;
      } else {
        const baseColumnNames = (this.rawDataset?.columns || []).map((c) => c.name);
        if (baseColumnNames.includes(entry.name)) {
          this.saveMessage = `Column "${entry.name}" already exists in the dataset.`;
          return;
        }
        this.computedColumns = [...this.computedColumns, { name: entry.name, expression: entry.expression }];
        this.saveMessage = `Applied "${entry.name}" from library.`;
      }
      this.applyDatasetFormulas();
      this.persistDatasetFormulas();
      this.renderPreview();
    } else {
      const existing = this.customAggregations.find((a) => a.key === entry.name);
      if (existing) {
        this.customAggregations = this.customAggregations.map((a) =>
          a.key === entry.name ? { ...a, label: entry.label || a.label, expression: entry.expression } : a,
        );
      } else {
        this.customAggregations = [
          ...this.customAggregations,
          { key: entry.name, label: entry.label || entry.name, expression: entry.expression },
        ];
      }
      this.persistDatasetFormulas();
      this.saveMessage = `Applied aggregation "${entry.label || entry.name}" from library.`;
      this.renderPreview();
    }
  }

  removeLibraryEntry(entry: LibraryComputation, event?: Event): void {
    event?.stopPropagation();
    if (!window.confirm(`Remove "${entry.label || entry.name}" from the computation library?`)) {
      return;
    }
    this.computationLibrary = this.computationLibrary.filter((e) => e.id !== entry.id);
    if (this.viewingVersionsId === entry.id) {
      this.viewingVersionsId = null;
    }
    this.persistComputationLibrary();
    this.computationLibraryService.delete(entry.id).subscribe();
    this.saveMessage = `Removed "${entry.label || entry.name}" from library.`;
  }

  toggleVersions(id: string): void {
    this.viewingVersionsId = this.viewingVersionsId === id ? null : id;
  }

  restoreLibraryVersion(entry: LibraryComputation, index: number): void {
    const version = entry.versions[index];
    if (!version) return;
    const now = new Date().toISOString();
    entry.versions = [
      ...entry.versions.slice(0, index),
      ...entry.versions.slice(index + 1),
      { expression: entry.expression, label: entry.label, savedAt: entry.updatedAt },
    ];
    entry.expression = version.expression;
    if (version.label !== undefined) entry.label = version.label;
    entry.updatedAt = now;
    this.persistComputationLibrary();
    this.computationLibraryService.restoreVersion(entry.id, index).subscribe();
    if (entry.kind === 'column') {
      this.propagateLibraryColumnUpdate(entry);
    }
    this.saveMessage = `Restored "${entry.label || entry.name}" from history.`;
  }

  async syncToDeam(): Promise<void> {
    this.deamSyncMessage = '';
    if (!this.dataset) {
      this.deamSyncMessage = 'Upload a dataset before syncing to DEAM.';
      return;
    }
    const payload = {
      fileName: this.dataset.fileName,
      columns: this.dataset.columns,
      rowCount: this.dataset.rows.length,
      computedColumns: this.computedColumns,
      customAggregations: this.customAggregations,
      rowFilter: this.rowFilter,
      timestamp: new Date().toISOString(),
    };
    try {
      await firstValueFrom(this.datasetService.syncToDeam(payload));
      this.deamSyncMessage = `Synced ${this.dataset.rows.length} rows and ${this.computedColumns.length} computed columns to DEAM.`;
    } catch (error) {
      this.deamSyncMessage = error instanceof Error
        ? error.message
        : 'Unable to sync this dataset to DEAM.';
    }
  }

  private syncLibraryEntryIfLinked(
    kind: 'column' | 'aggregation',
    originalIdentifier: string,
    next: { name?: string; label?: string; expression: string },
  ): void {
    const entry = this.computationLibrary.find(
      (e) => e.kind === kind && e.name === originalIdentifier,
    );
    if (!entry) return;
    const newName = kind === 'column' ? (next.name || entry.name) : entry.name;
    const sameExpression = entry.expression === next.expression;
    const sameName = entry.name === newName;
    const sameLabel = kind === 'aggregation' ? entry.label === next.label : true;
    if (sameExpression && sameName && sameLabel) {
      return;
    }
    entry.versions = [
      ...(entry.versions || []),
      { expression: entry.expression, label: entry.label, savedAt: entry.updatedAt },
    ];
    entry.expression = next.expression;
    if (kind === 'column' && next.name) entry.name = next.name;
    if (kind === 'aggregation' && next.label) entry.label = next.label;
    entry.updatedAt = new Date().toISOString();
    this.persistComputationLibrary();
    this.computationLibraryService.update(entry as unknown as ComputationLibraryEntry).subscribe();
    if (entry.kind === 'column') {
      this.propagateLibraryColumnUpdate(entry);
    }
  }

  private propagateLibraryColumnUpdate(entry: LibraryComputation): void {
    if (entry.kind !== 'column') return;
    let touched = 0;
    const next = this.savedCharts.map((chart) => {
      if (!chart.dataset.columns.some((c) => c.name === entry.name)) return chart;
      const columnNames = chart.dataset.columns.map((c) => c.name);
      try {
        const evaluator = this.buildRowEvaluator(entry.expression, columnNames);
        const updatedRows = chart.dataset.rows.map((row) => {
          const value = evaluator(row);
          let stringified = '';
          if (typeof value === 'number') {
            stringified = Number.isFinite(value) ? String(value) : '';
          } else if (value === null || value === undefined) {
            stringified = '';
          } else {
            stringified = String(value);
          }
          return { ...row, [entry.name]: stringified };
        });
        touched += 1;
        return {
          ...chart,
          dataset: { ...chart.dataset, rows: updatedRows },
          updatedAt: new Date().toISOString(),
        };
      } catch {
        return chart;
      }
    });
    if (touched > 0) {
      this.savedCharts = next;
      this.persistSavedCharts(next);
      this.scheduleDashboardRender();
    }
  }

  private loadComputationLibrary(): void {
    this.computationLibraryService.list().subscribe({
      next: (entries) => {
        this.computationLibrary = entries as LibraryComputation[];
      },
      error: () => {
        this.computationLibrary = [];
      },
    });
  }

  private persistComputationLibrary(): void {
    try {
      window.localStorage.setItem(
        SelfServiceVisualizationComponent.COMPUTATION_LIBRARY_STORAGE_KEY,
        JSON.stringify(this.computationLibrary),
      );
    } catch {
      this.errorMessage = 'Unable to save computation library locally.';
    }
  }

  addGlobalFilter(): void {
    const label = this.newGlobalFilterLabel.trim();
    const key = this.newGlobalFilterKey.trim();
    const parentKey = (this.newGlobalFilterParentKey || '').trim();
    this.newGlobalFilterError = '';

    if (!label) { this.newGlobalFilterError = 'Label is required.'; return; }
    if (!key) { this.newGlobalFilterError = 'Column key is required.'; return; }
    if (this.dashboardGlobalFilters.some((f) => f.key === key)) {
      this.newGlobalFilterError = `A global filter for "${key}" already exists.`;
      return;
    }
    if (parentKey && parentKey === key) {
      this.newGlobalFilterError = `A filter cannot be its own parent.`;
      return;
    }
    if (parentKey && !this.dashboardGlobalFilters.some((f) => f.key === parentKey)) {
      this.newGlobalFilterError = `Parent filter "${parentKey}" does not exist.`;
      return;
    }

    this.dashboardGlobalFilters = [
      ...this.dashboardGlobalFilters,
      {
        label,
        key,
        isMultiSelect: this.newGlobalFilterMultiSelect,
        parentKey: parentKey || undefined,
      },
    ];
    this.newGlobalFilterLabel = '';
    this.newGlobalFilterKey = '';
    this.newGlobalFilterParentKey = '';
    this.markDraft();
    this.persistDashboardDraft(this.dashboardItems);
    this.updateDashboardConfig();
    this.scheduleDashboardRender();
  }

  removeGlobalFilter(key: string): void {
    this.dashboardGlobalFilters = this.dashboardGlobalFilters
      .filter((f) => f.key !== key)
      .map((f) => (f.parentKey === key ? { ...f, parentKey: undefined } : f));
    delete this.activeGlobalFilters[key];
    this.markDraft();
    this.persistDashboardDraft(this.dashboardItems);
    this.updateDashboardConfig();
    this.scheduleDashboardRender();
  }

  onGlobalFilterChange(filter: GlobalFilter, value: string | string[]): void {
    const next = Array.isArray(value) ? value : (value ? [value] : []);
    this.activeGlobalFilters = { ...this.activeGlobalFilters, [filter.key]: next };
    this.invalidateChildFilterSelections(filter.key);
    this.scheduleDashboardRender();
  }

  clearAllGlobalFilters(): void {
    this.activeGlobalFilters = {};
    this.scheduleDashboardRender();
  }

  private filterOptionsCache = new Map<string, string[]>();
  private filterValueCache = new Map<string, string[]>();
  private static readonly EMPTY_STRING_ARRAY: string[] = [];

  getGlobalFilterOptions(filter: GlobalFilter): string[] {
    const computed = this.computeGlobalFilterOptions(filter);
    const cached = this.filterOptionsCache.get(filter.key);
    if (cached && cached.length === computed.length && cached.every((v, i) => v === computed[i])) {
      return cached;
    }
    this.filterOptionsCache.set(filter.key, computed);
    return computed;
  }

  getActiveFilterValue(filter: GlobalFilter): string[] {
    const current = this.activeGlobalFilters[filter.key];
    if (!current || current.length === 0) {
      return SelfServiceVisualizationComponent.EMPTY_STRING_ARRAY;
    }
    const cached = this.filterValueCache.get(filter.key);
    if (cached && cached.length === current.length && cached.every((v, i) => v === current[i])) {
      return cached;
    }
    this.filterValueCache.set(filter.key, current);
    return current;
  }

  private computeGlobalFilterOptions(filter: GlobalFilter): string[] {
    const values = new Set<string>();
    const ancestorChain = this.getAncestorChain(filter);
    this.dashboardCards.forEach((card) => {
      if (!card.chart.dataset.columns.some((column) => column.name === filter.key)) {
        return;
      }
      let rows = card.chart.dataset.rows;
      for (const ancestor of ancestorChain) {
        const selected = this.activeGlobalFilters[ancestor.key];
        if (!selected || selected.length === 0) continue;
        if (!card.chart.dataset.columns.some((column) => column.name === ancestor.key)) continue;
        rows = rows.filter((row) => selected.includes(row[ancestor.key]));
      }
      rows.forEach((row) => {
        const value = row[filter.key];
        if (value !== undefined && value !== null && String(value).trim() !== '') {
          values.add(String(value));
        }
      });
    });
    return Array.from(values).sort();
  }

  get hasActiveGlobalFilters(): boolean {
    return Object.values(this.activeGlobalFilters).some((arr) => arr && arr.length > 0);
  }

  // Whether the cascade parent (if any) has at least one active value.
  // Top-level filters (no parent) are always considered enabled.
  isFilterEnabled(filter: GlobalFilter): boolean {
    if (!filter.parentKey) return true;
    const parentValues = this.activeGlobalFilters[filter.parentKey];
    return !!parentValues && parentValues.length > 0;
  }

  // Placeholder text for the dropdown:
  //  - top-level filter: "All"
  //  - cascading filter with parent not selected: "Select <parent> first"
  //  - cascading filter with parent selected: "All"
  getFilterPlaceholder(filter: GlobalFilter): string {
    if (!filter.parentKey) return 'All';
    if (this.isFilterEnabled(filter)) return 'All';
    const parent = this.dashboardGlobalFilters.find((f) => f.key === filter.parentKey);
    return `Select ${parent?.label || filter.parentKey} first`;
  }

  // Toggle every option in a filter (used by Select All buttons in the dropdown footer).
  toggleSelectAll(filter: GlobalFilter): void {
    const currentSelection = this.activeGlobalFilters[filter.key] || [];
    const options = this.getGlobalFilterOptions(filter);
    if (currentSelection.length === options.length) {
      this.onGlobalFilterChange(filter, []);
    } else {
      this.onGlobalFilterChange(filter, [...options]);
    }
  }

  isAllSelectedForFilter(filter: GlobalFilter): boolean {
    const selected = this.activeGlobalFilters[filter.key] || [];
    const options = this.getGlobalFilterOptions(filter);
    return options.length > 0 && selected.length === options.length;
  }

  get sortedDashboardGlobalFilters(): GlobalFilter[] {
    const sorted: GlobalFilter[] = [];
    const added = new Set<string>();
    const remaining = [...this.dashboardGlobalFilters];
    let safety = remaining.length + 1;
    while (remaining.length && safety-- > 0) {
      const i = remaining.findIndex((f) => !f.parentKey || added.has(f.parentKey));
      if (i === -1) break;
      const [picked] = remaining.splice(i, 1);
      sorted.push(picked);
      added.add(picked.key);
    }
    return [...sorted, ...remaining];
  }

  getFilterDepth(filter: GlobalFilter): number {
    let depth = 0;
    let current: GlobalFilter | undefined = filter;
    const visited = new Set<string>();
    while (current?.parentKey && !visited.has(current.parentKey)) {
      visited.add(current.parentKey);
      const parent = this.dashboardGlobalFilters.find((f) => f.key === current!.parentKey);
      if (!parent) break;
      depth += 1;
      current = parent;
    }
    return depth;
  }

  getParentFilterLabel(filter: GlobalFilter): string {
    if (!filter.parentKey) return '';
    const parent = this.dashboardGlobalFilters.find((f) => f.key === filter.parentKey);
    return parent ? parent.label : filter.parentKey;
  }

  getCandidateParentFilters(): GlobalFilter[] {
    return this.dashboardGlobalFilters;
  }

  private getAncestorChain(filter: GlobalFilter): GlobalFilter[] {
    const chain: GlobalFilter[] = [];
    const visited = new Set<string>([filter.key]);
    let current: GlobalFilter | undefined = filter;
    while (current?.parentKey && !visited.has(current.parentKey)) {
      visited.add(current.parentKey);
      const parent = this.dashboardGlobalFilters.find((f) => f.key === current!.parentKey);
      if (!parent) break;
      chain.push(parent);
      current = parent;
    }
    return chain;
  }

  private invalidateChildFilterSelections(parentKey: string): void {
    const children = this.dashboardGlobalFilters.filter((f) => f.parentKey === parentKey);
    let mutated = false;
    for (const child of children) {
      const selected = this.activeGlobalFilters[child.key];
      if (!selected || !selected.length) continue;
      const validOptions = new Set(this.getGlobalFilterOptions(child));
      const filtered = selected.filter((v) => validOptions.has(v));
      if (filtered.length !== selected.length) {
        this.activeGlobalFilters = { ...this.activeGlobalFilters, [child.key]: filtered };
        mutated = true;
      }
      this.invalidateChildFilterSelections(child.key);
    }
    if (mutated) {
      this.scheduleDashboardRender();
    }
  }

  private parseFilterListenerCustomText(text: string): string[] {
    return text
      .split(/[,\n]/)
      .map((token) => token.trim())
      .filter((token) => token.length > 0)
      .map((token) => this.buildWidgetId(token))
      .filter((id, index, arr) => arr.indexOf(id) === index);
  }

  private mergeListenerWidgetIds(
    dropdownChartIds: string[],
    customWidgetIds: string[] | undefined,
    selfWidgetId: string,
  ): string[] {
    const dropdownIds = dropdownChartIds.map((id) => this.buildWidgetId(id));
    const customIds = customWidgetIds || [];
    const merged: string[] = [];
    for (const id of [...dropdownIds, ...customIds]) {
      if (id === selfWidgetId) {
        continue;
      }
      if (!merged.includes(id)) {
        merged.push(id);
      }
    }
    return merged;
  }

  async saveChart(): Promise<void> {
    this.errorMessage = '';
    this.saveMessage = '';
    this.renderPreview();

    if (!this.dataset || !this.canSaveChart) {
      this.saveMessage = 'Complete chart name, upload data, and valid mappings before saving.';
      return;
    }

    const now = new Date().toISOString();
    const config = this.buildGeneratedConfig();
    const existing = this.savedCharts.find((chart) => chart.id === this.activeSavedChartId);
    const savedChart: SavedSelfServiceChart = {
      id: existing?.id || this.createId(),
      name: this.chartName.trim(),
      createdAt: existing?.createdAt || now,
      updatedAt: now,
      chartType: this.selectedChartType || '',
      aggregation: this.selectedAggregation,
      mapping: { ...this.mapping },
      seriesField: this.seriesField || undefined,
      sortBy: this.sortBy || undefined,
      sortDir: this.sortBy ? this.sortDir : undefined,
      topN: this.topN ?? undefined,
      topNDirection: this.topN ? this.topNDirection : undefined,
      dateGranularity: this.dateGranularity !== 'none' ? this.dateGranularity : undefined,
      tooltipColumns: this.tooltipColumns.length ? [...this.tooltipColumns] : undefined,
      comparisonColumn: this.comparisonColumn || undefined,
      referenceValue: this.referenceValue ?? undefined,
      style: { ...this.chartStyle },
      filterKey: this.filterKey,
      filterListener: [...this.filterListener],
      filterListenerCustom: [...this.filterListenerCustom],
      datasetId: this.dataset.datasetId || this.rawDataset?.datasetId,
      dataset: this.cloneDataset(this.dataset),
      config,
    };

    try {
      const persistedChart = await firstValueFrom(this.chartService.saveChart(savedChart));
      const nextCharts = existing
        ? this.savedCharts.map((chart) => chart.id === existing.id ? persistedChart : chart)
        : [persistedChart, ...this.savedCharts];

      if (this.persistSavedCharts(nextCharts)) {
        this.savedCharts = nextCharts;
        this.activeSavedChartId = persistedChart.id;
        this.generatedConfig = JSON.stringify(config, null, 2);
        this.saveMessage = existing ? 'Chart updated.' : 'Chart saved.';
        this.updateDashboardConfig();
      }
    } catch (error) {
      this.errorMessage = error instanceof Error ? error.message : 'Unable to save chart.';
    }
  }

  loadSavedChart(chart: SavedSelfServiceChart): void {
    this.errorMessage = '';
    this.validationMessage = '';
    this.saveMessage = '';
    this.activeSavedChartId = chart.id;
    this.chartName = chart.name;
    this.selectedChartTypeOption = this.chartTypes.find((t) => t.value === chart.chartType) ?? null;
    this.selectedAggregation = chart.aggregation || 'sum';
    this.mapping = { ...chart.mapping };
    this.seriesField = chart.seriesField || '';
    this.sortBy = chart.sortBy || '';
    this.sortDir = chart.sortDir || 'asc';
    this.topN = chart.topN ?? null;
    this.topNDirection = chart.topNDirection || 'top';
    this.dateGranularity = chart.dateGranularity || 'none';
    this.tooltipColumns = Array.isArray(chart.tooltipColumns) ? [...chart.tooltipColumns] : [];
    this.comparisonColumn = chart.comparisonColumn || '';
    this.referenceValue = chart.referenceValue ?? null;
    this.chartStyle = this.normalizeStyle(chart.style);
    this.filterKey = chart.filterKey || '';
    this.filterListener = Array.isArray(chart.filterListener) ? [...chart.filterListener] : [];
    this.filterListenerCustom = Array.isArray(chart.filterListenerCustom) ? [...chart.filterListenerCustom] : [];
    this.filterListenerCustomText = this.filterListenerCustom.join(', ');
    this.dataset = this.cloneDataset(chart.dataset);

    queueMicrotask(() => this.renderPreview());
  }

  async deleteSavedChart(chart: SavedSelfServiceChart, event?: Event): Promise<void> {
    event?.stopPropagation();
    try {
      await firstValueFrom(this.chartService.deleteChart(chart.id));
      const nextCharts = this.savedCharts.filter((item) => item.id !== chart.id);

      if (this.persistSavedCharts(nextCharts)) {
        this.savedCharts = nextCharts;
        this.dashboardItems = this.dashboardItems.filter((item) => item.chartId !== chart.id);
        this.persistDashboardDraft(this.dashboardItems);
        if (this.activeSavedChartId === chart.id) {
          this.activeSavedChartId = '';
        }
        this.saveMessage = 'Saved chart deleted.';
        this.updateDashboardConfig();
        this.scheduleDashboardRender();
      }
    } catch (error) {
      this.errorMessage = error instanceof Error ? error.message : 'Unable to delete chart.';
    }
  }

  startNewChart(): void {
    this.selectedChartTypeOption = null;
    this.selectedAggregation = 'sum';
    this.dataset = undefined;
    this.mapping = {};
    this.seriesField = '';
    this.resetExtendedMappingOptions();
    this.chartStyle = this.createDefaultStyle();
    this.chartName = '';
    this.filterKey = '';
    this.filterListener = [];
    this.filterListenerCustom = [];
    this.filterListenerCustomText = '';
    this.computedColumns = [];
    this.rowFilter = '';
    this.customAggregations = [];
    this.newColumnName = '';
    this.newColumnExpression = '';
    this.newColumnError = '';
    this.rowFilterError = '';
    this.newAggregationLabel = '';
    this.newAggregationExpression = '';
    this.newAggregationError = '';
    this.rawDataset = undefined;
    this.currentFileName = '';
    this.isEntityPreviewOpen = false;
    this.chatMissingFieldSelections = {};
    this.activeSavedChartId = '';
    this.errorMessage = '';
    this.validationMessage = '';
    this.saveMessage = '';
    this.generatedConfig = '';
    this.chart?.dispose();
    this.chart = undefined;
  }

  addActiveChartToDashboard(): void {
    const chart = this.activeSavedChart;
    if (!chart) {
      this.saveMessage = 'Select or save a chart before adding it to the dashboard draft.';
      return;
    }

    this.addChartToDashboard(chart);
    this.setViewMode('dashboards');
  }

  removeDashboardItem(item: DashboardDraftItem): void {
    this.dashboardItems = this.dashboardItems.filter((current) => current.id !== item.id);
    this.persistDashboardDraft(this.dashboardItems);
    this.dashboardCharts.get(item.id)?.dispose();
    this.dashboardCharts.delete(item.id);
    this.activeSavedDashboardId = '';
    this.markDraft();
    this.updateDashboardConfig();
    this.scheduleDashboardRender();
  }

  addChartToDashboard(chart: SavedSelfServiceChart): void {
    this.dashboardItems = [
      ...this.dashboardItems,
      {
        id: this.createId(),
        chartId: chart.id,
        addedAt: new Date().toISOString(),
        colSpan: this.defaultSpanForChart(chart),
      },
    ];

    if (this.persistDashboardDraft(this.dashboardItems)) {
      this.activeSavedDashboardId = '';
      this.markDraft();
      this.updateDashboardConfig();
      this.saveMessage = `Added "${chart.name}" to the dashboard.`;
      this.scheduleDashboardRender();
    }
  }

  moveDashboardItem(item: DashboardDraftItem, direction: 'up' | 'down'): void {
    const index = this.dashboardItems.findIndex((current) => current.id === item.id);
    if (index === -1) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= this.dashboardItems.length) return;
    const next = [...this.dashboardItems];
    [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
    this.dashboardItems = next;
    this.persistDashboardDraft(this.dashboardItems);
    this.activeSavedDashboardId = '';
    this.markDraft();
    this.updateDashboardConfig();
    this.scheduleDashboardRender();
  }

  setCardSpan(item: DashboardDraftItem, span: number): void {
    const clamped = Math.min(this.clampSpan(span), this.dashboardColumns);
    this.dashboardItems = this.dashboardItems.map((current) =>
      current.id === item.id ? { ...current, colSpan: clamped } : current,
    );
    this.persistDashboardDraft(this.dashboardItems);
    this.activeSavedDashboardId = '';
    this.markDraft();
    this.updateDashboardConfig();
    this.scheduleDashboardRender();
  }

  setGlobalFiltersPosition(position: GlobalFiltersPosition): void {
    if (this.dashboardGlobalFiltersPosition === position) {
      return;
    }
    this.dashboardGlobalFiltersPosition = position;
    this.markDraft();
    this.persistDashboardDraft(this.dashboardItems);
    this.updateDashboardConfig();
    this.scheduleDashboardRender();
  }

  setDashboardColumns(columns: number): void {
    this.dashboardColumns = this.clampColumns(columns);
    this.dashboardItems = this.dashboardItems.map((item) => ({
      ...item,
      colSpan: item.colSpan ? Math.min(item.colSpan, this.dashboardColumns) : item.colSpan,
    }));
    this.persistDashboardDraft(this.dashboardItems);
    this.activeSavedDashboardId = '';
    this.markDraft();
    this.updateDashboardConfig();
    this.scheduleDashboardRender();
  }

  async publishDashboard(): Promise<void> {
    this.errorMessage = '';
    this.saveMessage = '';

    if (!this.canSaveDashboard) {
      this.saveMessage = 'Add at least one chart and enter a dashboard name before publishing.';
      return;
    }

    this.dashboardStatus = 'published';
    this.dashboardPublishedAt = new Date().toISOString();
    await this.saveDashboard();
    if (!this.errorMessage && this.activeSavedDashboardId) {
      try {
        const response = await firstValueFrom(this.dashboardService.publishDashboard(this.activeSavedDashboardId));
        this.dashboardPublishedAt = response?.publishedAt || this.dashboardPublishedAt;
        this.saveMessage = 'Dashboard published.';
      } catch (error) {
        this.errorMessage = error instanceof Error ? error.message : 'Unable to publish dashboard.';
      }
      // Persist the published status onto the stored record. saveDashboard()
      // merges the backend response over our object, and the separate /publish
      // call doesn't re-save locally — so without this the localStorage copy can
      // keep status='draft', making the Arrange tab show "Publish" on reload.
      if (!this.errorMessage) {
        this.syncSavedDashboardStatus(this.activeSavedDashboardId, 'published', this.dashboardPublishedAt);
        const slug = this.dashboardNameToSlug(this.dashboardName);
        if (slug) {
          this.router.navigate(['/', slug]);
        }
      }
    }
  }

  /** Update the in-memory savedDashboards entry and re-persist to localStorage
   *  so publish/unpublish status survives a reload, independent of whatever the
   *  save API echoed back. */
  private syncSavedDashboardStatus(
    dashboardId: string,
    status: DashboardStatus,
    publishedAt: string | null,
  ): void {
    let changed = false;
    const next = this.savedDashboards.map((dashboard) => {
      if (dashboard.id !== dashboardId) return dashboard;
      changed = true;
      return { ...dashboard, status, publishedAt: publishedAt || undefined };
    });
    if (changed && this.persistSavedDashboards(next)) {
      this.savedDashboards = next;
    }
  }

  private dashboardNameToSlug(name: string): string {
    return String(name || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }

  async unpublishDashboard(): Promise<void> {
    this.dashboardStatus = 'draft';
    this.dashboardPublishedAt = null;
    await this.saveDashboard();
    if (!this.errorMessage && this.activeSavedDashboardId) {
      try {
        await firstValueFrom(this.dashboardService.unpublishDashboard(this.activeSavedDashboardId));
        this.saveMessage = 'Dashboard reverted to draft.';
      } catch (error) {
        this.errorMessage = error instanceof Error ? error.message : 'Unable to unpublish dashboard.';
      }
      // Keep the stored record in sync so it doesn't reload as 'published'.
      if (!this.errorMessage) {
        this.syncSavedDashboardStatus(this.activeSavedDashboardId, 'draft', null);
      }
    }
  }

  setViewMode(mode: 'data' | 'charts' | 'dashboards'): void {
    this.viewMode = mode;
    // The chart-preview DOM node is wrapped in *ngIf="viewMode === 'charts'" and
    // *ngIf="dataset". Switching views unmounts/remounts it, so the existing
    // ECharts instance is orphaned. Always dispose first.
    this.chart?.dispose();
    this.chart = undefined;

    if (mode === 'charts' && this.dataset) {
      // Wait for Angular CD to mount the new DOM before reading the ViewChild â€”
      // a microtask runs too early and the ViewChild is still undefined, which
      // is why the first click used to no-op and only the second click worked.
      setTimeout(() => this.renderPreview(), 0);
    } else if (mode === 'dashboards') {
      this.scheduleDashboardRender();
    }
  }

  isPublished(dashboard: SavedSelfServiceDashboard): boolean {
    return dashboard.status === 'published';
  }

  private markDraft(): void {
    if (this.dashboardStatus === 'published') {
      this.dashboardStatus = 'draft';
      this.dashboardPublishedAt = null;
    }
  }

  clearDashboardDraft(): void {
    this.dashboardItems = [];
    this.dashboardGlobalFilters = [];
    this.activeGlobalFilters = {};
    this.persistDashboardDraft(this.dashboardItems);
    this.dashboardCharts.forEach((chart) => chart.dispose());
    this.dashboardCharts.clear();
    this.activeSavedDashboardId = '';
    this.updateDashboardConfig();
    this.saveMessage = 'Dashboard draft cleared.';
  }

  startNewDashboard(): void {
    this.dashboardName = 'Untitled dashboard';
    this.activeSavedDashboardId = '';
    this.dashboardItems = [];
    this.dashboardGlobalFilters = [];
    this.activeGlobalFilters = {};
    this.dashboardColumns = 3;
    this.dashboardGlobalFiltersPosition = 'top';
    this.dashboardStatus = 'draft';
    this.dashboardPublishedAt = null;
    this.persistDashboardDraft(this.dashboardItems);
    this.dashboardCharts.forEach((chart) => chart.dispose());
    this.dashboardCharts.clear();
    this.updateDashboardConfig();
    this.saveMessage = 'Ready for a new dashboard.';
  }

  onDashboardNameChange(): void {
    this.activeSavedDashboardId = '';
    this.markDraft();
    this.persistDashboardDraft(this.dashboardItems);
    this.updateDashboardConfig();
  }

  async saveDashboard(): Promise<void> {
    this.errorMessage = '';
    this.saveMessage = '';
    this.updateDashboardConfig();

    if (!this.canSaveDashboard) {
      this.saveMessage = 'Add at least one saved chart and enter a dashboard name before saving.';
      return;
    }

    const now = new Date().toISOString();
    const dashboardName = this.dashboardName.trim();
    const matchingDashboards = this.findMatchingDashboards(dashboardName);
    const activeExisting = matchingDashboards.find((dashboard) => dashboard.id === this.activeSavedDashboardId);
    const existing = activeExisting || matchingDashboards[0];
    // Backfill item.id for any items that pre-date per-item-ids — needed for
    // unique widgetId derivation in buildWidgetEntry.
    const itemsToSave = this.dashboardItems.map((item) => ({
      ...item,
      id: item.id || this.createId(),
    }));
    this.dashboardItems = itemsToSave.map((item) => ({ ...item }));

    if (existing && !this.activeSavedDashboardId) {
      this.activeSavedDashboardId = existing.id;
    }

    const savedDashboard: SavedSelfServiceDashboard = {
      id: existing?.id || this.createId(),
      name: dashboardName,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
      items: itemsToSave,
      globalFilters: this.dashboardGlobalFilters.map((filter) => ({ ...filter })),
      globalFiltersPosition: this.dashboardGlobalFiltersPosition,
      layout: { columns: this.dashboardColumns },
      status: this.dashboardStatus,
      publishedAt: this.dashboardPublishedAt || undefined,
      config: this.buildDashboardConfigFromItems(dashboardName, itemsToSave),
    };

    try {
      const persistedDashboard = await firstValueFrom(this.dashboardService.saveDashboard(savedDashboard));
      const persistedNextDashboards = existing
        ? [
            persistedDashboard,
            ...this.savedDashboards.filter((dashboard) => (
              dashboard.id !== existing.id
              && this.normalizeDashboardName(dashboard.name) !== this.normalizeDashboardName(dashboardName)
            )),
          ]
        : [persistedDashboard, ...this.savedDashboards];

      if (this.persistSavedDashboards(persistedNextDashboards)) {
        this.savedDashboards = persistedNextDashboards;
        this.activeSavedDashboardId = persistedDashboard.id;
        this.generatedDashboardConfig = JSON.stringify(persistedDashboard.config, null, 2);
        this.saveMessage = existing ? 'Dashboard updated.' : 'Dashboard saved.';
        this.scheduleDashboardRender();
      }
    } catch (error) {
      this.errorMessage = error instanceof Error ? error.message : 'Unable to save dashboard.';
    }
  }

  loadSavedDashboard(dashboard: SavedSelfServiceDashboard): void {
    this.errorMessage = '';
    this.validationMessage = '';
    this.saveMessage = '';
    this.activeSavedDashboardId = dashboard.id;
    this.dashboardName = dashboard.name;
    this.dashboardItems = dashboard.items.map((item) => ({ ...item }));
    this.dashboardGlobalFilters = Array.isArray(dashboard.globalFilters)
      ? dashboard.globalFilters.map((filter) => ({ ...filter }))
      : [];
    this.dashboardGlobalFiltersPosition = this.normalizeFiltersPosition(dashboard.globalFiltersPosition);
    this.dashboardColumns = this.clampColumns(dashboard.layout?.columns ?? this.dashboardColumns);
    this.dashboardStatus = dashboard.status === 'published' ? 'published' : 'draft';
    this.dashboardPublishedAt = dashboard.publishedAt || null;
    this.activeGlobalFilters = {};
    this.viewMode = 'dashboards';
    this.persistDashboardDraft(this.dashboardItems);
    this.updateDashboardConfig();
    this.scheduleDashboardRender();
  }

  onDashboardPickerChange(dashboardId: string | null): void {
    if (!dashboardId) {
      this.startNewDashboard();
      return;
    }

    const dashboard = this.savedDashboards.find((item) => item.id === dashboardId);
    if (dashboard) {
      this.loadSavedDashboard(dashboard);
    }
  }

  async deleteSavedDashboard(dashboard: SavedSelfServiceDashboard, event?: Event): Promise<void> {
    event?.stopPropagation();
    try {
      await firstValueFrom(this.dashboardService.deleteDashboard(dashboard.id));
      const nextDashboards = this.savedDashboards.filter((item) => item.id !== dashboard.id);

      if (this.persistSavedDashboards(nextDashboards)) {
        this.savedDashboards = nextDashboards;
        if (this.activeSavedDashboardId === dashboard.id) {
          this.activeSavedDashboardId = '';
        }
        this.saveMessage = 'Saved dashboard deleted.';
      }
    } catch (error) {
      this.errorMessage = error instanceof Error ? error.message : 'Unable to delete dashboard.';
    }
  }

  resolveDashboardChart(item: DashboardDraftItem): SavedSelfServiceChart | undefined {
    return this.savedCharts.find((chart) => chart.id === item.chartId);
  }

  trackDashboardCard(_index: number, card: DashboardCard): string {
    return card.item.id;
  }

  getChartIconKind(chart: SavedSelfServiceChart): ChartPreviewKind {
    return this.chartTypes.find((t) => t.value === chart.chartType)?.previewKind || 'axis-bar';
  }

  getChartTypeLabel(chart: SavedSelfServiceChart): string {
    return this.chartTypes.find((t) => t.value === chart.chartType)?.label || chart.chartType;
  }

  mappingLabel(key: MappingKey): string {
    const previewKind = this.currentPreviewKind;
    if (previewKind === 'gantt') {
      if (key === 'xAxis') return 'Start value (numeric)';
      if (key === 'yAxis') return 'End value (numeric)';
    }
    if (previewKind === 'scatter' || previewKind === 'bubble') {
      if (key === 'xAxis') return 'X-axis (numeric)';
    }
    const labels: Record<MappingKey, string> = {
      xAxis: 'X-axis',
      yAxis: 'Y-axis / value',
      category: 'Category',
      value: 'Value',
      xAxis2: 'Secondary X-axis',
      yAxis2: 'Secondary Y-axis',
      size: 'Size (numeric)',
      colorBy: 'Color by',
    };

    return labels[key];
  }

  columnsForMapping(key: MappingKey): DatasetColumn[] {
    if (key === 'yAxis' || key === 'value' || key === 'size' || key === 'yAxis2') {
      return this.numericColumns;
    }
    const previewKind = this.currentPreviewKind;
    if (key === 'xAxis' && (previewKind === 'scatter' || previewKind === 'bubble' || previewKind === 'gantt')) {
      return this.numericColumns;
    }
    if (key === 'xAxis2' && (previewKind === 'scatter' || previewKind === 'bubble')) {
      return this.numericColumns;
    }
    return this.categoryColumns;
  }

  private getSupportedFileType(extension: string | undefined): SupportedFileType | null {
    if (extension === 'csv') {
      return 'csv';
    }

    if (extension === 'xlsx' || extension === 'xls') {
      return 'excel';
    }

    return null;
  }

  private createDatasetFromRows(rows: string[][], fileName: string, sourceType: SupportedFileType): UploadedDataset {
    if (rows.length < 2) {
      throw new Error('The uploaded file must include a header row and at least one data row.');
    }

    const headers = rows[0].map((header) => header.trim()).filter((header) => !!header);
    if (!headers.length) {
      throw new Error('The header row is empty.');
    }

    const uniqueHeaders = new Set(headers);
    if (uniqueHeaders.size !== headers.length) {
      throw new Error('The header row contains duplicate column names.');
    }

    const dataRows = rows.slice(1, this.maxRowsForPoc + 1).map((row) => {
      const record: Record<string, string> = {};
      headers.forEach((header, index) => {
        record[header] = (row[index] || '').trim();
      });
      return record;
    }).filter((row) => Object.values(row).some((value) => value !== ''));

    if (!dataRows.length) {
      throw new Error('The uploaded file does not contain any usable data rows.');
    }

    return {
      fileName,
      sourceType,
      columns: headers.map((name) => ({
        name,
        type: this.inferColumnType(dataRows.map((row) => row[name])),
      })),
      rows: dataRows,
    };
  }

  private parseExcelDataset(XLSX: typeof import('xlsx'), buffer: ArrayBuffer, fileName: string): UploadedDataset {
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      throw new Error('The Excel file does not contain any sheets.');
    }

    const worksheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json<string[]>(worksheet, {
      header: 1,
      raw: false,
      defval: '',
      blankrows: false,
    });

    return this.createDatasetFromRows(
      rows.map((row: string[]) => row.map((cell: string) => String(cell ?? '').trim())),
      fileName,
      'excel',
    );
  }

  private parseCsvRows(text: string): string[][] {
    const rows: string[][] = [];
    let currentRow: string[] = [];
    let currentValue = '';
    let insideQuotes = false;

    for (let index = 0; index < text.length; index += 1) {
      const character = text[index];
      const nextCharacter = text[index + 1];

      if (character === '"' && insideQuotes && nextCharacter === '"') {
        currentValue += '"';
        index += 1;
        continue;
      }

      if (character === '"') {
        insideQuotes = !insideQuotes;
        continue;
      }

      if (character === ',' && !insideQuotes) {
        currentRow.push(currentValue);
        currentValue = '';
        continue;
      }

      if ((character === '\n' || character === '\r') && !insideQuotes) {
        if (character === '\r' && nextCharacter === '\n') {
          index += 1;
        }
        currentRow.push(currentValue);
        rows.push(currentRow);
        currentRow = [];
        currentValue = '';
        continue;
      }

      currentValue += character;
    }

    currentRow.push(currentValue);
    rows.push(currentRow);

    return rows.filter((row) => row.some((value) => value.trim() !== ''));
  }

  private inferColumnType(values: string[]): ColumnType {
    const usableValues = values.map((value) => value.trim()).filter((value) => value !== '');
    if (!usableValues.length) {
      return 'empty';
    }

    if (usableValues.every((value) => this.isNumeric(value))) {
      return 'number';
    }

    if (usableValues.every((value) => this.isBoolean(value))) {
      return 'boolean';
    }

    if (usableValues.every((value) => !Number.isNaN(Date.parse(value)))) {
      return 'date';
    }

    return 'string';
  }

  private createDatasetFromEntityRows(rows: Array<Record<string, unknown>>, entityName: string): UploadedDataset {
    const columns = this.extractVisibleEntityColumns(rows);
    const dataRows = rows
      .map((row) => {
        const record: Record<string, string> = {};
        columns.forEach((column) => {
          const value = row[column];
          record[column] = value == null ? '' : String(value).trim();
        });
        return record;
      })
      .filter((row) => Object.values(row).some((value) => value !== ''));

    if (!dataRows.length) {
      throw new Error('The selected entity does not contain any usable rows.');
    }

    return {
      fileName: entityName,
      sourceType: 'entity',
      columns: columns.map((name) => ({
        name,
        type: this.inferColumnType(dataRows.map((row) => row[name])),
      })),
      rows: dataRows,
    };
  }

  private validateEntityFormula(
    name: string,
    expression: string,
    editingIndex: number | null,
  ): string {
    if (!name) {
      return 'Formula name is required.';
    }
    if (!expression) {
      return 'Formula expression is required.';
    }
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) {
      return 'Formula name must start with a letter or underscore and contain only letters, digits, and underscores.';
    }
    if (/\bas\s+[A-Za-z_][A-Za-z0-9_]*$/i.test(expression)) {
      return 'Enter the formula alias in the Formula name field only.';
    }

    const duplicate = this.entityFormulas.some((formula, index) => (
      index !== editingIndex && formula.name.toLowerCase() === name.toLowerCase()
    ));
    if (duplicate) {
      return `A formula named "${name}" already exists.`;
    }

    const columns = (this.rawDataset?.columns || this.dataset?.columns || []).map((column) => column.name);
    const unknownBracketReference = Array.from(expression.matchAll(/\[([^\]]+)\]/g))
      .map((match) => match[1].trim())
      .find((columnName) => !columns.includes(columnName));
    if (unknownBracketReference) {
      return `Unknown column "${unknownBracketReference}" in the formula expression.`;
    }

    try {
      const replaced = this.substituteColumnRefs(expression, columns, () => '1');
      const normalized = replaced
        .replace(/\d+(\.\d+)?/g, '1')
        .replace(/\s+/g, ' ')
        .trim();
      if (!/^[0-9+\-*/().\s]+$/.test(normalized)) {
        return 'Only columns, numbers, spaces, parentheses, and + - * / operators are supported.';
      }
      if (/[A-Za-z_]/.test(normalized)) {
        return 'Expression contains unknown column names or unsupported tokens.';
      }
      if (!this.hasBalancedParentheses(normalized)) {
        return 'Formula syntax is invalid. Check the parentheses in the expression.';
      }
      // eslint-disable-next-line no-new-func
      new Function(`return (${normalized});`);
    } catch {
      return 'Formula syntax is invalid.';
    }

    return '';
  }

  private parseEntityFilterValues(operator: string, rawValue: string): string[] {
    if (operator === 'IS NULL' || operator === 'IS NOT NULL') {
      return [];
    }

    if (operator === 'IN' || operator === 'NOT IN' || operator === 'BETWEEN') {
      return rawValue
        .split(',')
        .map((value) => value.trim())
        .filter((value) => value.length > 0);
    }

    const value = rawValue.trim();
    return value ? [value] : [];
  }

  private validateEntityFilter(
    attributeName: string,
    operator: string,
    attributeValue: string[],
  ): string {
    if (!attributeName) {
      return 'Filter column is required.';
    }
    const availableColumns = new Set((this.dataset?.columns || []).map((column) => column.name));
    if (availableColumns.size > 0 && !availableColumns.has(attributeName)) {
      return `Unknown filter column "${attributeName}".`;
    }
    if (!operator) {
      return 'Filter operator is required.';
    }
    if (!this.entityFilterOperators.includes(operator)) {
      return `Unsupported filter operator "${operator}".`;
    }
    if ((operator === 'IS NULL' || operator === 'IS NOT NULL') && attributeValue.length === 0) {
      return '';
    }
    if (attributeValue.length === 0) {
      return 'Filter value is required.';
    }
    if (operator === 'BETWEEN' && attributeValue.length !== 2) {
      return 'BETWEEN requires exactly two comma-separated values.';
    }
    return '';
  }

  private buildEntityAttributesList(): string[] {
    return this.entityFormulas.map((formula) => `${formula.expression} as ${formula.name}`);
  }

  private buildEntityFilterPayload(): EntityFilterDefinition[] {
    return this.entityFilters.map((filter, index) => ({
      ...filter,
      logicalOperator: index === this.entityFilters.length - 1 ? '' : (filter.logicalOperator || 'AND'),
    }));
  }

  private isEntityNoValueOperator(operator: string): boolean {
    return operator === 'IS NULL' || operator === 'IS NOT NULL';
  }

  private hasBalancedParentheses(expression: string): boolean {
    let depth = 0;
    for (const char of expression) {
      if (char === '(') {
        depth += 1;
      } else if (char === ')') {
        depth -= 1;
        if (depth < 0) {
          return false;
        }
      }
    }
    return depth === 0;
  }

  private createDefaultMapping(): Partial<Record<MappingKey, string>> {
    const firstCategory = this.categoryColumns[0]?.name;
    const firstNumber = this.numericColumns[0]?.name;
    const secondNumber = this.numericColumns[1]?.name;

    if (this.selectedChart.requiredMappings.includes('category')) {
      // Prefer a non-year numeric column for the value axis (pie/donut/treemap).
      const bestValueCol = this.numericColumns.find(c => !this.isLikelyYearColumn(c.name))?.name || firstNumber;
      return {
        category: firstCategory,
        value: bestValueCol,
      };
    }

    // KPI Card — only needs a single value column, no category/xAxis.
    if (this.selectedChart.requiredMappings.includes('value')) {
      const bestValueCol = this.numericColumns.find(c => !this.isLikelyYearColumn(c.name))?.name || firstNumber;
      return { value: bestValueCol };
    }

    const previewKind = this.selectedChart?.previewKind;
    if (previewKind === 'scatter' || previewKind === 'bubble' || previewKind === 'quadrant-bubble') {
      // Skip year-like columns (2020, 2021…) so bubbles aren't all clustered
      // at x˜2020 — pick two distinct non-year numeric columns instead.
      const bestX = this.numericColumns.find(c => !this.isLikelyYearColumn(c.name))?.name || firstNumber;
      const bestY = this.numericColumns.find(c => !this.isLikelyYearColumn(c.name) && c.name !== bestX)?.name
        || secondNumber || firstNumber;
      return { xAxis: bestX, yAxis: bestY };
    }

    if (previewKind === 'gantt') {
      // Prefer year-like columns for the timeline so the Gantt shows a proper
      // date range. If a year column exists, use it for both start and end —
      // buildGanttOption will auto-increment end by 1 to give each row a
      // 1-unit duration, producing a timeline like 2020?2024.
      const yearCol = this.numericColumns.find(c => this.isLikelyYearColumn(c.name))?.name;
      if (yearCol) {
        return { xAxis: yearCol, yAxis: yearCol };
      }
      // No year column — use two distinct numeric columns with similar scale.
      return { xAxis: firstNumber, yAxis: secondNumber || firstNumber };
    }

    // For axis charts prefer a non-year numeric column for yAxis so we don't
    // accidentally render "sum of Year" (2020+2021+...) as the bar height.
    const bestYAxis = this.numericColumns.find(c => !this.isLikelyYearColumn(c.name))?.name || firstNumber;

    const chartType = this.selectedChartType || '';

    // Multi-Level Comparison: set xAxis2 to a second category column so the
    // preview shows a proper two-level X-axis hierarchy rather than plain bars.
    if (chartType === 'multi-level-comparison-chart') {
      const secondCategory = this.categoryColumns.find(c => c.name !== firstCategory)?.name;
      return {
        xAxis: firstCategory,
        xAxis2: secondCategory,
        yAxis: bestYAxis,
      };
    }

    // For bar-line chart types that are NOT mixed/stacked variants: auto-set
    // yAxis2 to a second numeric metric so the preview shows the characteristic
    // dual-axis bars + line pattern instead of stacked multi-series bars.
    if (previewKind === 'bar-line') {
      const STACKED_BAR_LINE = ['mixed-stackbar-chart', 'mbar-mline'];
      if (!STACKED_BAR_LINE.includes(chartType)) {
        const secondMetric = this.numericColumns.find(
          c => !this.isLikelyYearColumn(c.name) && c.name !== bestYAxis,
        )?.name;
        if (secondMetric) {
          return {
            xAxis: firstCategory,
            yAxis: bestYAxis,
            yAxis2: secondMetric,
          };
        }
      }
    }

    return {
      xAxis: firstCategory,
      yAxis: bestYAxis,
    };
  }

  private isLikelyYearColumn(colName: string): boolean {
    if (!this.dataset) return false;
    const sample = this.dataset.rows.slice(0, 20).map(r => Number(r[colName]));
    const valid = sample.filter(v => Number.isFinite(v) && v !== 0);
    if (!valid.length) return false;
    return valid.every(v => v >= 1900 && v <= 2100);
  }

  /** Auto-pick a sensible default for the Series / split-by field — same idea
   *  as createDefaultMapping for xAxis/yAxis, but only for chart types that
   *  genuinely need multi-series to render correctly (stacked variants,
   *  bar-line combos, bubble). For optional cases (plain bar, line, area,
   *  scatter) the user picks if they want — we don't auto-fill. */
  private applyDefaultSeriesField(): void {
    if (!this.dataset || !this.supportsSeriesField) {
      this.seriesField = '';
      return;
    }

    // Preserve a valid existing selection (don't overwrite user's pick if it's
    // still a real column in the current dataset).
    if (
      this.seriesField &&
      this.dataset.columns.some((c) => c.name === this.seriesField)
    ) {
      return;
    }

    if (!this.requiresSeriesFieldDefault()) {
      this.seriesField = '';
      return;
    }

    const usedX = this.mapping.xAxis || this.mapping.category || '';
    const usedY = this.mapping.yAxis || this.mapping.value || '';

    // For multi-level comparison: match seriesField to xAxis2 (same column) so
    // bars are both sub-labelled on the second X axis AND colour-coded.
    if (this.selectedChartType === 'multi-level-comparison-chart' && this.mapping.xAxis2) {
      this.seriesField = this.mapping.xAxis2;
      return;
    }

    // Prefer string columns (most natural for grouping). Fallback to any
    // non-numeric, non-empty column that isn't already used as x or y.
    const stringCandidate = this.dataset.columns.find(
      (c) => c.type === 'string' && c.name !== usedX && c.name !== usedY,
    );
    if (stringCandidate) {
      this.seriesField = stringCandidate.name;
      return;
    }

    // Year-like numeric columns (2020, 2021 …) are excellent series splitters
    // for clustered/multi-level charts even though they're stored as numbers.
    const yearCandidate = this.dataset.columns.find(
      (c) => c.type === 'number' && c.name !== usedX && c.name !== usedY && this.isLikelyYearColumn(c.name),
    );
    if (yearCandidate) {
      this.seriesField = yearCandidate.name;
      return;
    }

    const anyCandidate = this.dataset.columns.find(
      (c) => c.type !== 'empty' && c.type !== 'number' && c.name !== usedX && c.name !== usedY,
    );
    this.seriesField = anyCandidate ? anyCandidate.name : '';
  }

  private requiresSeriesFieldDefault(): boolean {
    const kind = this.currentPreviewKind;
    const chartType = this.selectedChartType || '';
    // These axis-bar chart types render as plain bars without a series split —
    // auto-default the series field so they show meaningful clustering/comparison.
    const needsSeriesForClustering = [
      'clustered-bar-chart',
      'comparison-bar-chart',
      'multi-level-comparison-chart',
      'named-bar-chart-with-division',
    ];
    // Mixed/multi-series bar-line variants need stacked series to show their
    // characteristic mixed-stack appearance. Plain bar-line chart types
    // instead get a yAxis2 auto-set (in createDefaultMapping) so they render
    // as single-metric bars + line — no seriesField needed there.
    const stackedBarLineTypes = ['mixed-stackbar-chart', 'mbar-mline'];
    return (
      needsSeriesForClustering.includes(chartType) ||
      stackedBarLineTypes.includes(chartType) ||
      kind === 'stacked-bar' ||
      kind === 'stacked-horizontal-bar' ||
      kind === 'stacked-line' ||
      kind === 'stacked-area' ||
      kind === 'waterfall-stack' ||
      kind === 'bubble' ||
      kind === 'quadrant-bubble' ||
      kind === 'gantt'
    );
  }

  private renderPreview(): void {
    if (!this.dataset) {
      return;
    }

    this.validationMessage = this.getValidationMessage();

    if (!this.isMappingComplete || this.validationMessage) {
      this.generatedConfig = '';
      this.chart?.clear();
      return;
    }

    const config = this.buildGeneratedConfig();
    this.generatedConfig = JSON.stringify(config, null, 2);

    const kind = this.selectedChart.previewKind;
    if (kind === 'kpi' || kind === 'table') {
      this.chart?.dispose();
      this.chart = undefined;
      return;
    }

    // setTimeout(0) instead of queueMicrotask — microtasks drain before
    // Angular's change detection updates the DOM, which means the
    // chart-preview div still has `.is-hidden` (height: 0) when ECharts inits.
    // setTimeout schedules a macrotask, guaranteed to run AFTER CD has removed
    // the class so the container has its real height when measured.
    setTimeout(() => this.attachAndRenderEChartsPreview(), 0);
  }

  private attachAndRenderEChartsPreview(): void {
    if (!this.dataset || !this.isMappingComplete || this.validationMessage) {
      return;
    }
    const host = this.chartPreview?.nativeElement;
    if (!host) {
      return;
    }
    if (this.chart && this.chart.getDom() !== host) {
      this.chart.dispose();
      this.chart = undefined;
    }
    if (!this.chart) {
      this.chart = echarts.init(host);
    }
    // Safety: ensure the chart matches the (now-visible) container size
    // before drawing — guards against any residual 0×0 init.
    this.chart.resize();
    const titleText = this.chartStyle.titleOverride || this.chartName || this.selectedChart.label;
    this.currentShapeOptions = this.getShapeOptionsFromState();
    const option = this.buildChartOption(
      this.selectedChartType || '',
      this.mapping,
      this.selectedAggregation,
      this.dataset,
      this.chartStyle,
      this.seriesField,
      titleText,
    );
    this.currentShapeOptions = null;
    this.chart.setOption(option, true);
    this.chart.resize();
  }

  private buildGeneratedConfig(): Record<string, unknown> {
    const widgetId = this.buildWidgetId(this.activeSavedChartId || this.createId());
    return {
      widgetId,
      type: this.selectedChartType,
      title: this.chartStyle.titleOverride || `${this.selectedChart.label} from ${this.dataset?.fileName || 'uploaded data'}`,
      dataSource: 'uploaded-file',
      sourceType: this.dataset?.sourceType,
      rowCount: this.dataset?.rows.length || 0,
      mapping: this.mapping,
      seriesField: this.seriesField || undefined,
      aggregation: this.selectedChart?.supportsAggregation ? this.selectedAggregation : undefined,
      transform: this.selectedChart?.supportsAggregation ? `${this.selectedAggregation}-by-category` : 'raw-points',
      sortBy: this.sortBy || undefined,
      sortDir: this.sortBy ? this.sortDir : undefined,
      topN: this.topN ?? undefined,
      topNDirection: this.topN ? this.topNDirection : undefined,
      dateGranularity: this.dateGranularity !== 'none' ? this.dateGranularity : undefined,
      tooltipColumns: this.tooltipColumns.length ? [...this.tooltipColumns] : undefined,
      comparisonColumn: this.comparisonColumn || undefined,
      referenceValue: this.referenceValue ?? undefined,
      filterKey: this.filterKey,
      filterListener: this.mergeListenerWidgetIds(this.filterListener, this.filterListenerCustom, widgetId),
      style: { ...this.chartStyle },
    };
  }

  private buildWidgetId(chartId: string): string {
    return chartId.startsWith('widget-') ? chartId : `widget-${chartId}`;
  }

  private buildWidgetEntry(
    chart: SavedSelfServiceChart,
    item: DashboardDraftItem,
    items: DashboardDraftItem[],
  ): Record<string, unknown> {
    // WidgetId is keyed off item.id (not chart.id) so the same saved chart
    // dropped twice into a dashboard renders into two distinct DOM elements.
    // The shared chart components do document.getElementById(widgetId); reused
    // ids would point both widgets at the same div, leaving one blank.
    // Fall back to chart.id + index when item.id is missing (older saved
    // items from before the per-item-id era) so we still get unique ids.
    const itemKey = item.id || `${chart.id}-${items.indexOf(item)}`;
    const widgetId = this.buildWidgetId(itemKey);
    const filterListener = this.buildListenerWidgetIds(chart, items, item, widgetId);

    const style = this.normalizeStyle(chart.style);
    const requiresCategoryMapping = this.chartTypes
      .find((item) => item.value === chart.chartType)?.requiredMappings.includes('category');
    const aggCategoryKey = requiresCategoryMapping
      ? (chart.mapping.category || '')
      : (chart.mapping.xAxis || '');
    const aggValueKey = requiresCategoryMapping
      ? (chart.mapping.value || '')
      : (chart.mapping.yAxis || '');
    const base: Record<string, unknown> = {
      widgetId,
      type: chart.chartType,
      title: style.titleOverride || chart.name,
      class: 'col-12 col-md-6 col-sm-12 col-lg-4',
      filterKey: chart.filterKey || '',
      filterListener,
      isMultiSelect: true,
      // Sentinel apiUrl: several components (clustered-bar, etc.) early-return
      // when no apiUrl is set and never call ConfigService.getConfig — which is
      // where the `selfService` short-circuit lives. getConfig returns the
      // reshaped self-service data BEFORE any HTTP, so this URL is never fetched;
      // it only routes those components into the self-service pipeline.
      apiUrl: 'self-service://local',
      // NOTE on showLabels: the shared library uses `chartConfig.showLabels` to
      // gate AXIS labels (X categories + Y values) and a separate
      // `chartConfig.showDataLabels` for on-bar data labels. The builder's
      // `style.showLabels` only means "data labels on bars" — never axis labels.
      chartConfig: { colorSyncEnabled: true, palette: style.palette, showLegend: style.showLegend, legendPosition: style.legendPosition, showLabels: true, showDataLabels: style.showLabels, labelMode: style.labelMode, numberFormat: style.numberFormat, decimals: style.decimals, xAxisLabel: style.xAxisLabel, yAxisLabel: style.yAxisLabel },
      // `selfService` carries the raw dataset and aggregation parameters.
      // ConfigService.getConfig() detects this payload and calls
      // computeSelfServiceData(meta, filters) every time global filters or
      // cross-filter publishes change — that's what makes filter dropdowns
      // and chart-click cross-filtering actually re-narrow the charts in
      // the published view.
      selfService: {
        rawRows: chart.dataset.rows,
        columns: chart.dataset.columns.map((c) => ({ name: c.name, type: c.type })),
        chartType: chart.chartType,
        categoryKey: aggCategoryKey,
        valueKey: aggValueKey,
        aggregation: chart.aggregation || 'sum',
        sortBy: chart.sortBy || undefined,
        sortDir: chart.sortBy ? (chart.sortDir || 'asc') : undefined,
        topN: chart.topN ?? undefined,
        topNDirection: chart.topN ? (chart.topNDirection || 'top') : undefined,
        dateGranularity: chart.dateGranularity && chart.dateGranularity !== 'none' ? chart.dateGranularity : undefined,
        selfWidgetId: widgetId,
        // Extra mapping carried so computeSelfServiceData can reshape multi-series,
        // scatter/bubble, KPI, treemap, gantt and table charts to each
        // component's expected input shape (not just keyed rows).
        seriesField: chart.seriesField || undefined,
        xAxis: chart.mapping.xAxis || undefined,
        yAxis: chart.mapping.yAxis || undefined,
        sizeKey: chart.mapping.size || undefined,
        colorByKey: chart.mapping.colorBy || undefined,
        kpiKey: chart.mapping.value || undefined,
        tableColumns: chart.dataset.columns.map((c) => c.name),
      },
      // `data` kept as a static fallback for tooling that doesn't run the
      // selfService pipeline (e.g. preview without wrapper). Live published
      // rendering goes through ConfigService.getConfig ? computeSelfServiceData.
      data: this.buildPublishedDataset(chart),
      seriesField: chart.seriesField || undefined,
      sortBy: chart.sortBy || undefined,
      sortDir: chart.sortBy ? (chart.sortDir || 'asc') : undefined,
      topN: chart.topN ?? undefined,
      topNDirection: chart.topN ? (chart.topNDirection || 'top') : undefined,
      dateGranularity: chart.dateGranularity && chart.dateGranularity !== 'none' ? chart.dateGranularity : undefined,
      tooltipColumns: chart.tooltipColumns?.length ? [...chart.tooltipColumns] : undefined,
      comparisonColumn: chart.comparisonColumn || undefined,
      referenceValue: chart.referenceValue ?? undefined,
      style,
    };

    const chartTypeDef = this.chartTypes.find((item) => item.value === chart.chartType);
    const previewKind = chartTypeDef?.previewKind;
    const requiresCategory = chartTypeDef?.requiredMappings.includes('category');
    const supportsAggregation = chartTypeDef?.supportsAggregation !== false;

    if (previewKind === 'kpi') {
      return {
        ...base,
        valueKey: chart.mapping.value,
        // NumberStatsComponent reads the scalar from `this.data.key`; the
        // selfService pipeline returns { [valueKey]: aggregated }.
        key: chart.mapping.value,
        aggregation: chart.aggregation,
        comparisonValue: style.comparisonValue,
      };
    }

    if (previewKind === 'table') {
      const columnNames = chart.dataset.columns.map((c) => c.name);
      return {
        ...base,
        columns: columnNames,
        // TableComponent reads rows from `res.options` and column wiring from
        // `this.data.headerColumns` ([{ key, label }]).
        headerColumns: columnNames.map((name) => ({ key: name, label: name })),
        rowLimit: style.tableRowLimit,
      };
    }

    if (requiresCategory) {
      return {
        ...base,
        categoryKey: chart.mapping.category,
        valueKey: chart.mapping.value,
        ...(supportsAggregation ? { aggregation: chart.aggregation } : {}),
      };
    }

    // Scatter / bubble family consume { points: [[x, y, size, label]] }.
    if (previewKind === 'scatter' || previewKind === 'bubble' || previewKind === 'quadrant-bubble') {
      return {
        ...base,
        xAxis: chart.mapping.xAxis,
        yAxis: chart.mapping.yAxis,
        ...(chart.mapping.size ? { sizeKey: chart.mapping.size } : {}),
        ...(chart.mapping.colorBy ? { colorByKey: chart.mapping.colorBy } : {}),
      };
    }

    // Gantt: use the pre-built task records in `data` directly. We drop both
    // selfService and the sentinel apiUrl so the component takes its
    // `this.data.data ?? this.data` branch instead of trying to fetch a URL.
    if (previewKind === 'gantt') {
      return { ...base, selfService: undefined, apiUrl: undefined };
    }

    const xKey = chart.mapping.xAxis;
    const yKey = chart.mapping.yAxis;
    const seriesCol = chart.seriesField && chart.seriesField !== xKey ? chart.seriesField : '';

    // Line-column reads number arrays at config-named paths; computeSelfServiceData
    // and buildPublishedDataset both emit { category, barValues, lineValues }.
    if (chart.chartType === 'line-column-chart') {
      return {
        ...base,
        categoryKey: xKey, valueKey: yKey, xAxis: 'category',
        barSeries: 'barValues', lineSeries: 'lineValues',
        seriesNames: [yKey, yKey], yAxisNames: [yKey, yKey],
        ...(supportsAggregation ? { aggregation: chart.aggregation } : {}),
      };
    }

    // Multi-series bar-line combo reads a flat row array (payload.data) plus
    // barSeries/lineSeries field config.
    if (chart.chartType === 'multi-series-bar-line-combo-chart') {
      return {
        ...base,
        categoryKey: xKey, valueKey: yKey,
        chartConfig: { ...(base['chartConfig'] as Record<string, unknown>), categoryField: 'category' },
        barSeries: [{ name: yKey, valueField: 'value' }],
        lineSeries: [{ name: yKey, valueField: 'value' }],
        ...(supportsAggregation ? { aggregation: chart.aggregation } : {}),
      };
    }

    // Multi-level comparison reads a `bar` array keyed by engine/year/value.
    // reshapeCategorySeries emits bar rows of { [xKey]: cat, [seriesCol]: name,
    // [yKey]: value }, so engineKey=series (the grouping), yearKey=x, valueKey=y.
    if (chart.chartType === 'multi-level-comparison-chart') {
      return {
        ...base,
        categoryKey: xKey, valueKey: yKey, xAxis: xKey,
        engineKey: seriesCol || xKey, yearKey: xKey,
        ...(supportsAggregation ? { aggregation: chart.aggregation } : {}),
      };
    }

    // Stacked-horizontal renders via its pre-formatted { categories, series }
    // branch. We deliberately omit displacement/kind/quantity keys so it does
    // NOT take the domain-specific cummins/non-cummins path (which would bail).
    if (SelfServiceVisualizationComponent.HORIZONTAL_STACK_CHART_TYPES.has(chart.chartType)) {
      return {
        ...base,
        categoryKey: xKey, valueKey: yKey, xAxis: xKey, seriesKey: seriesCol || 'series',
        ...(supportsAggregation ? { aggregation: chart.aggregation } : {}),
      };
    }

    // Bar-Line / Multi-Bar-Multi-Line: the component reads each category's value
    // from row[barValueField] / row[lineValueField] (defaulting to 'gross_value'
    // / 'percentage'). The union's { category, series } branch stores per-category
    // records keyed by `value`, so point both metric fields at 'value' and the
    // dimension at 'year' (the series name field) so bars AND the line draw from
    // the single aggregated metric.
    if (chart.chartType === 'bar-line' || chart.chartType === 'mbar-mline') {
      return {
        ...base,
        categoryKey: xKey, valueKey: yKey, xAxis: xKey, seriesKey: seriesCol || 'series',
        barValueField: 'value', lineValueField: 'value', dimensionField: 'year',
        ...(supportsAggregation ? { aggregation: chart.aggregation } : {}),
      };
    }

    // Stacked / clustered / area / line / mixed family: pivot via categoryKey /
    // seriesKey / valueKey. The reshape emits a union { category, series, bar }.
    if (SelfServiceVisualizationComponent.CATEGORY_SERIES_CHART_TYPES.has(chart.chartType)) {
      return {
        ...base,
        categoryKey: xKey, valueKey: yKey, xAxis: xKey,
        seriesKey: seriesCol || 'series',
        ...(supportsAggregation ? { aggregation: chart.aggregation } : {}),
      };
    }

    // Plain bar / line / horizontal-bar and waterfall: keyed rows / parallel arrays.
    return {
      ...base,
      categoryKey: xKey,
      valueKey: yKey,
      xAxis: xKey,
      ...(supportsAggregation ? { aggregation: chart.aggregation } : {}),
    };
  }

  // For cross-filter wiring in the published view: a chart's filterListener
  // stores chart IDs (saved-chart-level), but the published widgets are keyed
  // by item.id. Fan out each listener chart-id to all dashboard items using
  // that chart, then map to widget IDs. Item-level overrides on the source
  // (listenerItemIds) take precedence — they already store item ids directly.
  private buildListenerWidgetIds(
    chart: SavedSelfServiceChart,
    items: DashboardDraftItem[],
    sourceItem: DashboardDraftItem,
    selfWidgetId: string,
  ): string[] {
    const customWidgetIds = chart.filterListenerCustom || [];
    let listenerWidgetIds: string[];
    if (Array.isArray(sourceItem.listenerItemIds)) {
      listenerWidgetIds = sourceItem.listenerItemIds.map((itemId) => this.buildWidgetId(itemId));
    } else {
      const listenerChartIds = chart.filterListener || [];
      listenerWidgetIds = listenerChartIds.flatMap((listenerChartId) =>
        items
          .filter((it) => it.chartId === listenerChartId && it.id !== sourceItem.id)
          .map((it) => this.buildWidgetId(it.id)),
      );
    }
    const merged: string[] = [];
    for (const id of [...listenerWidgetIds, ...customWidgetIds]) {
      if (id === selfWidgetId) continue;
      if (!merged.includes(id)) merged.push(id);
    }
    return merged;
  }

  // Produces data in the shape each shared chart component expects when it
  // reads the static `data` field directly (some components check
  // `this.data?.data` before the apiUrl/selfService path). This MUST mirror
  // the shapes that computeSelfServiceData (the live filtered path) produces,
  // so a chart renders identically whichever path its component takes:
  //   - bar / line / horizontal-bar: keyed rows [{[catKey]: name, [valKey]: value}]
  //   - pie-chart:   literal [{name, value}, ...]
  //   - donut-chart: { bar: keyedRows } (DonutChartComponent reads res?.bar)
  //   - stacked/clustered/line-area/combo: { category: [...], series: [{name, data}] }
  //   - waterfall:   { category: [...], series: number[] }
  //   - scatter/bubble: { points: [[x, y, size, label], ...] }
  //   - treemap:     [{ name, value, children:[{name,value}] }]
  //   - kpi:         { [valueKey]: aggregatedScalar }
  //   - table:       { options: rows[] }
  //   - gantt:       [{ name, start, end, group }]
  private buildPublishedDataset(chart: SavedSelfServiceChart): unknown {
    const chartTypeDef = this.chartTypes.find((item) => item.value === chart.chartType);
    const previewKind = chartTypeDef?.previewKind;
    const supportsAggregation = chartTypeDef?.supportsAggregation !== false;

    // Data table: { options: rows } so TableComponent (reads res.options) renders.
    if (previewKind === 'table') {
      const rows = chart.dataset.rows.map((row) => ({ ...row }));
      const limited = chart.topN && chart.topN > 0 ? rows.slice(0, chart.topN) : rows;
      return { options: limited };
    }

    // KPI: single aggregated scalar keyed by the value column.
    if (previewKind === 'kpi') {
      const valueKey = chart.mapping.value || '';
      if (!valueKey) return { value: 0 };
      const values = chart.dataset.rows.map((row) => this.toNumber(row[valueKey]));
      return { [valueKey]: this.aggregateValues(values, chart.aggregation || 'sum') };
    }

    // Treemap: one-level hierarchy [{ name, value, children:[{name,value}] }].
    if (previewKind === 'treemap') {
      const catKey = chart.mapping.category || '';
      const valKey = chart.mapping.value || '';
      if (!catKey || !valKey) return chart.dataset.rows.map((row) => ({ ...row }));
      const previousShapeOptions = this.currentShapeOptions;
      this.currentShapeOptions = this.getShapeOptionsFromChart(chart);
      let aggregated: Array<{ name: string; value: number }>;
      try {
        aggregated = this.aggregateByCategory(chart.dataset, catKey, valKey, chart.aggregation || 'sum');
      } finally {
        this.currentShapeOptions = previousShapeOptions;
      }
      return aggregated
        .filter((a) => a.value > 0)
        .map((a) => ({ name: a.name, value: a.value, children: [{ name: a.name, value: a.value }] }));
    }

    // Quadrant bubble: { q1, q2, q3, q4 } split by median(x), median(y).
    if (previewKind === 'quadrant-bubble') {
      const xKey = chart.mapping.xAxis || '';
      const yKey = chart.mapping.yAxis || '';
      const sizeKey = chart.mapping.size || '';
      const labelKey = chart.mapping.colorBy || chart.seriesField || '';
      const pts = chart.dataset.rows.map((row) => ({
        x: this.toNumber(row[xKey]),
        y: this.toNumber(row[yKey]),
        size: sizeKey ? this.toNumber(row[sizeKey]) : 15,
        label: labelKey ? String(row[labelKey] ?? '') : '',
      }));
      const median = (values: number[]): number => {
        if (!values.length) return 0;
        const sorted = [...values].sort((a, b) => a - b);
        const mid = Math.floor(sorted.length / 2);
        return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
      };
      const mx = median(pts.map((p) => p.x));
      const my = median(pts.map((p) => p.y));
      const q1: unknown[] = [], q2: unknown[] = [], q3: unknown[] = [], q4: unknown[] = [];
      pts.forEach((p) => {
        const point = { x: p.x, y: p.y, size: p.size, label: p.label, name: p.label };
        if (p.x >= mx && p.y >= my) q1.push(point);
        else if (p.x < mx && p.y >= my) q2.push(point);
        else if (p.x < mx && p.y < my) q3.push(point);
        else q4.push(point);
      });
      return { q1, q2, q3, q4 };
    }

    // Scatter / bubble: { points: [[x, y, size, label], ...] } from raw rows.
    if (previewKind === 'scatter' || previewKind === 'bubble') {
      const xKey = chart.mapping.xAxis || '';
      const yKey = chart.mapping.yAxis || '';
      const sizeKey = chart.mapping.size || '';
      const labelKey = chart.mapping.colorBy || chart.seriesField || '';
      const points = chart.dataset.rows.map((row) => {
        const x = this.toNumber(row[xKey]);
        const y = this.toNumber(row[yKey]);
        const size = sizeKey ? this.toNumber(row[sizeKey]) : Math.max(Math.abs(x), Math.abs(y), 1);
        const label = labelKey ? String(row[labelKey] ?? '') : '';
        return [x, y, size, label];
      });
      return { points };
    }

    // Gantt: aggregate per-category into task records with name/start/end fields
    // that the DVM gantt-chart component can directly consume (it searches for
    // 'name' as the task label and 'start'/'end' as ISO-8601 date strings).
    if (previewKind === 'gantt') {
      const startKey = chart.mapping.xAxis || '';
      const endKey = chart.mapping.yAxis || '';
      const catKey = chart.seriesField || startKey;
      const sameCol = startKey === endKey;
      const groups = new Map<string, { start: number; end: number }>();
      chart.dataset.rows.forEach(row => {
        const cat = String(row[catKey] || '(blank)');
        const rawA = this.toNumber(row[startKey]);
        const rawB = this.toNumber(row[endKey]);
        const s = sameCol ? rawA : Math.min(rawA, rawB);
        const e = sameCol ? rawA + 1 : Math.max(rawA, rawB);
        if (e <= s) return;
        const existing = groups.get(cat);
        if (!existing) { groups.set(cat, { start: s, end: e }); }
        else { existing.start = Math.min(existing.start, s); existing.end = Math.max(existing.end, e); }
      });

      // Determine whether the start values represent real dates.
      // Year-like (1900-2100) and Unix timestamps (>1e8 seconds) are valid.
      // Financial/ordinal values (e.g. Revenue=50000) are NOT valid dates and
      // would map to 1970-01-01, so fall back to a synthetic monthly timeline.
      const startVals = Array.from(groups.values()).map(r => r.start);
      const haveMeaningfulDates = startVals.length > 0 && startVals.every(
        v => (v >= 1900 && v <= 2100) || v > 1e8,
      );

      if (haveMeaningfulDates) {
        return Array.from(groups.entries())
          .filter(([, r]) => r.end > r.start)
          .map(([name, r]) => ({ name, start: this.toGanttDateString(r.start), end: this.toGanttDateString(r.end), group: '' }));
      }

      // Fallback: values are not dates (e.g. financial figures).
      // Assign tasks to consecutive calendar months, detecting month-name order.
      const MONTH_ABBR = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
      const monthIdx = (n: string): number => MONTH_ABBR.findIndex(m => n.toLowerCase().startsWith(m));
      const baseYear = new Date().getFullYear();
      const sorted = Array.from(groups.entries()).sort(([nA, a], [nB, b]) => {
        const mA = monthIdx(nA); const mB = monthIdx(nB);
        return (mA >= 0 && mB >= 0) ? mA - mB : a.start - b.start;
      });
      return sorted.map(([name], idx) => {
        const m = idx % 12;
        const yr = baseYear + Math.floor(idx / 12);
        const nm = (m + 1) % 12; const nyr = m === 11 ? yr + 1 : yr;
        // group is left empty: each category is its own row, so a group label
        // would just duplicate the task name (rowLabelMode 'group-task' renders
        // "Jan • Jan"). Empty group => the row shows just the month name once.
        return { name, start: `${yr}-${String(m + 1).padStart(2, '0')}-01`, end: `${nyr}-${String(nm + 1).padStart(2, '0')}-01`, group: '' };
      });
    }

    const requiresCategory = chartTypeDef?.requiredMappings.includes('category');
    const categoryKey = requiresCategory ? (chart.mapping.category || '') : (chart.mapping.xAxis || '');
    const valueKey = requiresCategory ? (chart.mapping.value || '') : (chart.mapping.yAxis || '');

    if (!categoryKey || !valueKey || !supportsAggregation) {
      return chart.dataset.rows.map((row) => ({ ...row }));
    }

    // Waterfall family: pre-built ECharts series (Placeholder + Increase +
    // Decrease) carrying the running-balance math — the component spreads each
    // series entry straight into ECharts. Mirrors computeSelfServiceData.
    if (SelfServiceVisualizationComponent.WATERFALL_CHART_TYPES.has(chart.chartType)) {
      const previous = this.currentShapeOptions;
      this.currentShapeOptions = this.getShapeOptionsFromChart(chart);
      try {
        const agg = this.aggregateByCategory(chart.dataset, categoryKey, valueKey, chart.aggregation || 'sum');
        const values = agg.map((a) => Number(a.value) || 0);
        const placeholder: Array<number | string> = [];
        const increase: Array<number | string> = [];
        const decrease: Array<number | string> = [];
        let running = 0;
        for (const value of values) {
          if (value >= 0) { placeholder.push(running); increase.push(value); decrease.push('-'); }
          else { placeholder.push(running + value); increase.push('-'); decrease.push(-value); }
          running += value;
        }
        return {
          category: agg.map((a) => a.name),
          series: [
            { name: 'Placeholder', type: 'bar', stack: 'total', silent: true, itemStyle: { color: 'transparent', borderColor: 'transparent' }, emphasis: { itemStyle: { color: 'transparent', borderColor: 'transparent' } }, data: placeholder },
            { name: 'Increase', type: 'bar', stack: 'total', itemStyle: { color: '#10b981' }, data: increase },
            { name: 'Decrease', type: 'bar', stack: 'total', itemStyle: { color: '#ef4444' }, data: decrease },
          ],
        };
      } finally {
        this.currentShapeOptions = previous;
      }
    }

    // Waterfall-stack (generic mode): { category, series:[{name,data}] }.
    if (SelfServiceVisualizationComponent.WATERFALL_STACK_CHART_TYPES.has(chart.chartType)) {
      const seriesField = chart.seriesField && chart.seriesField !== categoryKey ? chart.seriesField : '';
      const previous = this.currentShapeOptions;
      this.currentShapeOptions = this.getShapeOptionsFromChart(chart);
      try {
        if (seriesField) {
          const pivot = this.aggregateByCategoryAndSeries(
            chart.dataset, categoryKey, valueKey, seriesField, chart.aggregation || 'sum',
          );
          return {
            category: pivot.categories,
            series: pivot.seriesNames.map((name, si) => ({
              name, data: pivot.categories.map((_, ci) => pivot.data[ci][si]),
            })),
          };
        }
        const agg = this.aggregateByCategory(chart.dataset, categoryKey, valueKey, chart.aggregation || 'sum');
        return { category: agg.map((a) => a.name), series: [{ name: valueKey, data: agg.map((a) => a.value) }] };
      } finally {
        this.currentShapeOptions = previous;
      }
    }

    // Line-column: { category, barValues, lineValues } at fixed paths.
    if (SelfServiceVisualizationComponent.LINE_COLUMN_CHART_TYPES.has(chart.chartType)) {
      const previous = this.currentShapeOptions;
      this.currentShapeOptions = this.getShapeOptionsFromChart(chart);
      try {
        const agg = this.aggregateByCategory(chart.dataset, categoryKey, valueKey, chart.aggregation || 'sum');
        const values = agg.map((a) => a.value);
        return { category: agg.map((a) => a.name), barValues: values, lineValues: values };
      } finally {
        this.currentShapeOptions = previous;
      }
    }

    // Multi-series bar-line combo: flat row array under `data`.
    if (SelfServiceVisualizationComponent.COMBO_CHART_TYPES.has(chart.chartType)) {
      const previous = this.currentShapeOptions;
      this.currentShapeOptions = this.getShapeOptionsFromChart(chart);
      try {
        const agg = this.aggregateByCategory(chart.dataset, categoryKey, valueKey, chart.aggregation || 'sum');
        return { data: agg.map((a) => ({ category: a.name, value: a.value })) };
      } finally {
        this.currentShapeOptions = previous;
      }
    }

    // Multi-series category charts: UNION { category, categories, series, bar }
    // mirroring computeSelfServiceData so a component renders identically whether
    // it reads the static `data` or the live selfService path. seriesField (when
    // set) pivots into one series per distinct value; otherwise a single series
    // named after the value column. Stacked-horizontal is included but gets the
    // `bar`-less shape (its `bar` branch routes into a domain-specific path).
    const isHorizontalStack = SelfServiceVisualizationComponent.HORIZONTAL_STACK_CHART_TYPES.has(chart.chartType);
    if (SelfServiceVisualizationComponent.CATEGORY_SERIES_CHART_TYPES.has(chart.chartType) || isHorizontalStack) {
      const seriesField = chart.seriesField && chart.seriesField !== categoryKey ? chart.seriesField : '';
      const seriesColName = seriesField || 'series';
      const previous = this.currentShapeOptions;
      this.currentShapeOptions = this.getShapeOptionsFromChart(chart);
      try {
        let categories: string[];
        let series: Array<{ name: string; type: string; data: number[]; value: number[] }>;
        if (seriesField) {
          const pivot = this.aggregateByCategoryAndSeries(
            chart.dataset, categoryKey, valueKey, seriesField, chart.aggregation || 'sum',
          );
          categories = pivot.categories;
          series = pivot.seriesNames.map((name, si) => {
            const dataArr = categories.map((_, ci) => pivot.data[ci][si]);
            return { name, type: 'bar', data: dataArr, value: dataArr };
          });
        } else {
          const agg = this.aggregateByCategory(chart.dataset, categoryKey, valueKey, chart.aggregation || 'sum');
          categories = agg.map((a) => a.name);
          const dataArr = agg.map((a) => a.value);
          series = [{ name: valueKey, type: 'bar', data: dataArr, value: dataArr }];
        }
        if (isHorizontalStack) {
          return { categories, series };
        }
        const bar: Array<Record<string, unknown>> = [];
        categories.forEach((cat, ci) => {
          series.forEach((s) => bar.push({ [categoryKey]: cat, [seriesColName]: s.name, [valueKey]: s.data[ci] }));
        });
        return { category: categories, categories, series, bar };
      } finally {
        this.currentShapeOptions = previous;
      }
    }

    // aggregateByCategory consults this.currentShapeOptions for sort/topN/granularity.
    const previousShapeOptions = this.currentShapeOptions;
    this.currentShapeOptions = this.getShapeOptionsFromChart(chart);
    let aggregated: Array<{ name: string; value: number }>;
    try {
      aggregated = this.aggregateByCategory(
        chart.dataset,
        categoryKey,
        valueKey,
        chart.aggregation || 'sum',
      );
    } finally {
      this.currentShapeOptions = previousShapeOptions;
    }

    // Pie passes the row array straight to an ECharts pie series — needs the
    // literal {name, value} field names.
    if (chart.chartType === 'pie-chart') {
      return aggregated.map((item) => ({ name: item.name, value: item.value }));
    }

    const keyedRows = aggregated.map(({ name, value }) => ({
      [categoryKey]: name,
      [valueKey]: value,
    }));

    // Donut reads res?.bar — wrap accordingly.
    if (chart.chartType === 'donut-chart') {
      return { bar: keyedRows };
    }

    return keyedRows;
  }

  private buildDashboardConfig(): Record<string, unknown> {
    return this.buildDashboardConfigFromItems(this.dashboardName, this.dashboardItems);
  }

  private buildDashboardConfigFromItems(
    dashboardName: string,
    items: DashboardDraftItem[],
  ): Record<string, unknown> {
    const columns = this.clampColumns(this.dashboardColumns);
    const widgets: Array<{ widget: Record<string, unknown>; span: number }> = [];

    items.forEach((item) => {
      const chart = this.resolveDashboardChart(item);
      if (!chart) {
        return;
      }
      const span = Math.min(
        this.clampSpan(item.colSpan ?? this.defaultSpanForChart(chart)),
        columns,
      );
      const widget = this.buildWidgetEntry(chart, item, items);
      widget['layout'] = { colSpan: span };
      widget['class'] = this.spanToBootstrapClass(span, columns);
      widgets.push({ widget, span });
    });

    const pageContent: Record<string, unknown>[] = [];
    let buffer: Record<string, unknown>[] = [];
    let bufferUsed = 0;
    for (const { widget, span } of widgets) {
      if (bufferUsed + span > columns && buffer.length) {
        pageContent.push({ id: `row${pageContent.length + 1}`, columns: buffer });
        buffer = [];
        bufferUsed = 0;
      }
      buffer.push(widget);
      bufferUsed += span;
    }
    if (buffer.length) {
      pageContent.push({ id: `row${pageContent.length + 1}`, columns: buffer });
    }

    const payload: Record<string, unknown> = {
      'dashboard-name': dashboardName.trim() || 'Untitled dashboard',
      screenFloating: true,
      enableEdit: true,
      layout: { columns },
      status: this.dashboardStatus,
      ...(this.dashboardPublishedAt ? { publishedAt: this.dashboardPublishedAt } : {}),
      pageContent,
    };

    if (this.dashboardGlobalFilters.length) {
      payload['filters'] = {
        position: this.dashboardGlobalFiltersPosition,
        content: this.dashboardGlobalFilters.map((filter) => ({
          name: filter.label,
          key: filter.key,
          options: filter.key,
          optionsList: this.computePublishedFilterOptions(filter, items),
          type: filter.parentKey ? 'cascading-dropdown' : 'dropdown',
          isMultiSelect: filter.isMultiSelect,
          ...(filter.parentKey ? { parentKey: filter.parentKey } : {}),
        })),
      };
    }

    return payload;
  }

  // Walks every chart dataset in `items` that exposes `filter.key` and
  // returns the set of unique non-empty values to use as dropdown options
  // in the published dashboard view (where there is no backend API).
  private computePublishedFilterOptions(
    filter: GlobalFilter,
    items: DashboardDraftItem[],
  ): string[] {
    const values = new Set<string>();
    items.forEach((item) => {
      const chart = this.resolveDashboardChart(item);
      if (!chart) return;
      if (!chart.dataset.columns.some((column) => column.name === filter.key)) return;
      chart.dataset.rows.forEach((row) => {
        const raw = row[filter.key];
        if (raw === undefined || raw === null) return;
        const value = String(raw).trim();
        if (value) values.add(value);
      });
    });
    return Array.from(values).sort();
  }

  private spanToBootstrapClass(span: number, columns: number): string {
    const bsCols = Math.max(1, Math.min(12, Math.round((span / columns) * 12)));
    return `col-12 col-md-${Math.min(12, bsCols * 2)} col-lg-${bsCols}`;
  }

  private loadSavedCharts(): void {
    try {
      const raw = window.localStorage.getItem(SelfServiceVisualizationComponent.SAVED_CHARTS_STORAGE_KEY);
      this.savedCharts = raw ? JSON.parse(raw) : [];
    } catch {
      this.savedCharts = [];
      this.errorMessage = 'Saved charts could not be loaded from this browser.';
    }
  }

  private loadSavedDashboards(): void {
    try {
      const raw = window.localStorage.getItem(SelfServiceVisualizationComponent.SAVED_DASHBOARDS_STORAGE_KEY);
      const dashboards: SavedSelfServiceDashboard[] = raw ? JSON.parse(raw) : [];
      this.savedDashboards = this.consolidateSavedDashboards(dashboards);
      if (this.savedDashboards.length !== dashboards.length) {
        this.persistSavedDashboards(this.savedDashboards);
      }
    } catch {
      this.savedDashboards = [];
      this.errorMessage = 'Saved dashboards could not be loaded from this browser.';
    }
  }

  private loadDashboardDraft(): void {
    try {
      const raw = window.localStorage.getItem(SelfServiceVisualizationComponent.DASHBOARD_DRAFT_STORAGE_KEY);
      const draft = raw ? JSON.parse(raw) : null;
      if (Array.isArray(draft)) {
        this.dashboardItems = draft;
        this.linkDraftToSavedDashboardByName();
        return;
      }

      const state = draft as Partial<DashboardDraftState> | null;
      this.dashboardName = state?.name || this.dashboardName;
      this.dashboardItems = Array.isArray(state?.items) ? state.items : [];
      this.dashboardGlobalFilters = Array.isArray(state?.globalFilters) ? state.globalFilters : [];
      this.dashboardGlobalFiltersPosition = this.normalizeFiltersPosition(state?.globalFiltersPosition);
      this.dashboardColumns = this.clampColumns(state?.layout?.columns ?? this.dashboardColumns);
      this.activeGlobalFilters = {};
      this.linkDraftToSavedDashboardByName();
    } catch {
      this.dashboardItems = [];
      this.dashboardGlobalFilters = [];
      this.activeGlobalFilters = {};
      this.errorMessage = 'Dashboard draft could not be loaded from this browser.';
    }
  }

  private linkDraftToSavedDashboardByName(): void {
    if (this.activeSavedDashboardId) return;
    const normalizedName = this.normalizeDashboardName(this.dashboardName);
    if (!normalizedName) return;
    const match = this.savedDashboards.find(
      (dashboard) => this.normalizeDashboardName(dashboard.name) === normalizedName,
    );
    if (match) {
      this.activeSavedDashboardId = match.id;
    }
  }

  private persistSavedCharts(charts: SavedSelfServiceChart[]): boolean {
    try {
      window.localStorage.setItem(
        SelfServiceVisualizationComponent.SAVED_CHARTS_STORAGE_KEY,
        JSON.stringify(charts),
      );
      return true;
    } catch {
      this.saveMessage = '';
      this.errorMessage = 'Unable to save chart locally. The uploaded dataset may be too large for browser storage.';
      return false;
    }
  }

  private persistDashboardDraft(items: DashboardDraftItem[]): boolean {
    try {
      const draft: DashboardDraftState = {
        name: this.dashboardName.trim() || 'Untitled dashboard',
        items,
        globalFilters: this.dashboardGlobalFilters,
        globalFiltersPosition: this.dashboardGlobalFiltersPosition,
        layout: { columns: this.dashboardColumns },
      };
      window.localStorage.setItem(
        SelfServiceVisualizationComponent.DASHBOARD_DRAFT_STORAGE_KEY,
        JSON.stringify(draft),
      );
      return true;
    } catch {
      this.errorMessage = 'Unable to save dashboard draft locally.';
      return false;
    }
  }

  private clampColumns(n: number | undefined): number {
    const value = Number(n);
    if (!Number.isFinite(value)) return 3;
    return Math.max(1, Math.min(4, Math.round(value)));
  }

  private normalizeFiltersPosition(value: GlobalFiltersPosition | string | undefined): GlobalFiltersPosition {
    return value === 'left' || value === 'right' ? value : 'top';
  }

  private clampSpan(n: number | undefined): number {
    const value = Number(n);
    if (!Number.isFinite(value)) return 1;
    return Math.max(1, Math.min(4, Math.round(value)));
  }

  private defaultSpanForChart(chart: SavedSelfServiceChart): number {
    const kind = this.chartTypes.find((t) => t.value === chart.chartType)?.previewKind;
    if (kind === 'kpi') return 1;
    if (kind === 'table') return 2;
    return 1;
  }

  getEffectiveCardSpan(card: DashboardCard): number {
    const requested = card.item.colSpan ?? this.defaultSpanForChart(card.chart);
    return Math.min(this.clampSpan(requested), this.dashboardColumns);
  }

  private persistSavedDashboards(dashboards: SavedSelfServiceDashboard[]): boolean {
    try {
      window.localStorage.setItem(
        SelfServiceVisualizationComponent.SAVED_DASHBOARDS_STORAGE_KEY,
        JSON.stringify(dashboards),
      );
      return true;
    } catch {
      this.saveMessage = '';
      this.errorMessage = 'Unable to save dashboard locally.';
      return false;
    }
  }

  private findMatchingDashboards(name: string): SavedSelfServiceDashboard[] {
    const normalizedName = this.normalizeDashboardName(name);
    if (!normalizedName) {
      return [];
    }

    return this.savedDashboards.filter((dashboard) => (
      dashboard.id === this.activeSavedDashboardId
      || this.normalizeDashboardName(dashboard.name) === normalizedName
    ));
  }

  private normalizeDashboardName(name: string): string {
    return name.trim().toLowerCase();
  }

  private consolidateSavedDashboards(
    dashboards: SavedSelfServiceDashboard[],
  ): SavedSelfServiceDashboard[] {
    const dashboardsByName = new Map<string, SavedSelfServiceDashboard>();

    dashboards.forEach((dashboard) => {
      const normalizedName = this.normalizeDashboardName(dashboard.name);
      if (!normalizedName) {
        return;
      }

      const existing = dashboardsByName.get(normalizedName);
      if (!existing) {
        dashboardsByName.set(normalizedName, {
          ...dashboard,
          items: dashboard.items.map((item) => ({ ...item })),
          config: this.buildDashboardConfigFromItems(dashboard.name, dashboard.items),
        });
        return;
      }

      const mergedItems = this.mergeDashboardItems(existing.items, dashboard.items);
      dashboardsByName.set(normalizedName, {
        ...existing,
        updatedAt: this.pickLatestIsoDate(existing.updatedAt, dashboard.updatedAt),
        items: mergedItems,
        config: this.buildDashboardConfigFromItems(existing.name, mergedItems),
      });
    });

    return Array.from(dashboardsByName.values());
  }

  private mergeDashboardItems(
    existingItems: DashboardDraftItem[],
    newItems: DashboardDraftItem[],
  ): DashboardDraftItem[] {
    const chartIds = new Set(existingItems.map((item) => item.chartId));
    const mergedItems = existingItems.map((item) => ({ ...item }));

    newItems.forEach((item) => {
      if (chartIds.has(item.chartId)) {
        return;
      }

      chartIds.add(item.chartId);
      mergedItems.push({ ...item });
    });

    return mergedItems;
  }

  private pickLatestIsoDate(firstDate: string, secondDate: string): string {
    return new Date(firstDate).getTime() >= new Date(secondDate).getTime()
      ? firstDate
      : secondDate;
  }

  private createDefaultChartName(fileName: string): string {
    const baseName = fileName.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
    return `${this.selectedChart.label} - ${baseName || 'Uploaded data'}`;
  }

  private createId(): string {
    return `chart-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  private createDefaultStyle(): ChartStyle {
    return {
      titleOverride: '',
      showLegend: true,
      legendPosition: 'bottom',
      showLabels: false,
      labelMode: 'value',
      palette: 'default',
      xAxisLabel: '',
      yAxisLabel: '',
      numberFormat: 'plain',
      decimals: 0,
      comparisonValue: null,
      tableRowLimit: 50,
      tooltipEnabled: true,
      tooltipTrigger: 'auto',
      tooltipBackground: '#1e293b',
      tooltipTextColor: '#f8fafc',
      tooltipBorderColor: '#334155',
      tooltipBorderRadius: 6,
      tooltipFontSize: 12,
      tooltipAxisPointer: 'line',
    };
  }

  private normalizeStyle(style?: Partial<ChartStyle> | null): ChartStyle {
    return { ...this.createDefaultStyle(), ...(style || {}) };
  }

  private getPaletteColors(key: string): string[] {
    return (this.palettes.find((p) => p.key === key) || this.palettes[0]).colors;
  }

  private formatNumber(value: number, style: ChartStyle): string {
    if (!Number.isFinite(value)) {
      return '—';
    }
    const decimals = Math.max(0, Math.min(6, Math.floor(style.decimals || 0)));
    switch (style.numberFormat) {
      case 'thousands':
        return value.toLocaleString(undefined, {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        });
      case 'percent':
        return `${(value * 100).toLocaleString(undefined, {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })}%`;
      case 'currency':
        return value.toLocaleString(undefined, {
          style: 'currency',
          currency: 'USD',
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        });
      default:
        return value.toFixed(decimals);
    }
  }

  formatValueForDisplay(value: number, style?: ChartStyle | null): string {
    return this.formatNumber(value, this.normalizeStyle(style));
  }

  onStyleChange(): void {
    this.saveMessage = '';
    this.renderPreview();
    this.scheduleDashboardRender();
  }

  onSeriesFieldChange(): void {
    this.saveMessage = '';
    this.renderPreview();
  }

  resetStyle(): void {
    this.chartStyle = this.createDefaultStyle();
    this.onStyleChange();
  }

  private cloneDataset(dataset: UploadedDataset): UploadedDataset {
    return {
      fileName: dataset.fileName,
      sourceType: dataset.sourceType,
      columns: dataset.columns.map((column) => ({ ...column })),
      rows: dataset.rows.map((row) => ({ ...row })),
    };
  }

  private buildChartOption(
    chartType: SupportedChartType,
    mapping: Partial<Record<MappingKey, string>>,
    aggregation: AggregationType,
    dataset: UploadedDataset,
    style: ChartStyle,
    seriesField: string,
    titleText: string,
  ): echarts.EChartsOption {
    const previewKind = this.chartTypes.find((item) => item.value === chartType)?.previewKind || 'axis-bar';

    switch (previewKind) {
      case 'pie':
        return this.buildPieOption(false, mapping, aggregation, dataset, style, titleText);
      case 'donut':
        return this.buildPieOption(true, mapping, aggregation, dataset, style, titleText);
      case 'treemap':
        return this.buildTreemapOption(mapping, aggregation, dataset, style, titleText);
      case 'scatter':
        return this.buildScatterOption(mapping, dataset, style, seriesField, titleText);
      case 'bubble':
        return this.buildBubbleOption(mapping, dataset, style, seriesField, titleText);
      case 'quadrant-bubble':
        return this.buildQuadrantBubbleOption(mapping, dataset, style, seriesField, titleText);
      case 'horizontal-bar':
        return this.buildAxisChartOption('bar', mapping, aggregation, dataset, style, seriesField, titleText, { horizontal: true });
      case 'stacked-bar':
        return this.buildAxisChartOption('bar', mapping, aggregation, dataset, style, seriesField, titleText, { stacked: true });
      case 'stacked-horizontal-bar':
        return this.buildAxisChartOption('bar', mapping, aggregation, dataset, style, seriesField, titleText, { horizontal: true, stacked: true });
      case 'stacked-line':
        return this.buildAxisChartOption('line', mapping, aggregation, dataset, style, seriesField, titleText, { stacked: true });
      case 'stacked-area':
        return this.buildAxisChartOption('line', mapping, aggregation, dataset, style, seriesField, titleText, { area: true, stacked: true });
      case 'area':
        return this.buildAxisChartOption('line', mapping, aggregation, dataset, style, seriesField, titleText, { area: true });
      case 'axis-line':
        return this.buildAxisChartOption('line', mapping, aggregation, dataset, style, seriesField, titleText);
      case 'bar-line':
        return this.buildBarLineOption(mapping, aggregation, dataset, style, seriesField, titleText);
      case 'waterfall':
        return this.buildWaterfallOption(mapping, aggregation, dataset, style, titleText);
      case 'waterfall-stack':
        return this.buildWaterfallStackOption(mapping, aggregation, dataset, style, seriesField, titleText);
      case 'gantt':
        return this.buildGanttOption(mapping, dataset, style, seriesField, titleText);
      case 'axis-bar':
      default:
        return this.buildAxisChartOption('bar', mapping, aggregation, dataset, style, seriesField, titleText);
    }
  }

  /** Bar + line combo with a secondary y-axis. Primary yAxis renders as bars,
   *  yAxis2 (if set) renders as a line — same pattern the DVM combined-chart
   *  components use. */
  private buildBarLineOption(
    mapping: Partial<Record<MappingKey, string>>,
    aggregation: AggregationType,
    dataset: UploadedDataset,
    style: ChartStyle,
    seriesField: string,
    titleText: string,
  ): echarts.EChartsOption {
    const xKey = mapping.xAxis || '';
    const yKey = mapping.yAxis || '';
    const y2Key = mapping.yAxis2 || '';
    const palette = this.getPaletteColors(style.palette);
    const labelConfig = this.buildSeriesLabel(style);
    const useMultiSeries = !!seriesField && dataset.columns.some((c) => c.name === seriesField) && seriesField !== xKey;
    const hasSecondary = !!y2Key && dataset.columns.some((c) => c.name === y2Key);

    let categories: string[];
    const series: echarts.SeriesOption[] = [];
    // Capture per-category bar totals so we can synthesise a "Total" line on
    // top of the stack when yAxis2 isn't explicitly set. Without this, Mixed
    // Stackbar with auto-default seriesField rendered as just stacked bars.
    let barTotals: number[] | null = null;

    if (useMultiSeries) {
      const grouped = this.aggregateByCategoryAndSeries(dataset, xKey, yKey, seriesField, aggregation);
      categories = grouped.categories;
      barTotals = grouped.data.map((row) => row.reduce((acc, v) => acc + (Number(v) || 0), 0));
      grouped.seriesNames.forEach((name, idx) => {
        series.push({
          name,
          type: 'bar',
          data: grouped.data.map((row) => row[idx]),
          stack: 'total',
          itemStyle: { color: palette[idx % palette.length] },
          label: labelConfig as unknown as Record<string, unknown>,
        } as echarts.SeriesOption);
      });
    } else {
      const aggregated = this.aggregateByCategory(dataset, xKey, yKey, aggregation);
      categories = aggregated.map((item) => item.name);
      series.push({
        name: yKey || 'Value',
        type: 'bar',
        data: aggregated.map((item) => item.value),
        itemStyle: { color: palette[0] },
        label: labelConfig as unknown as Record<string, unknown>,
      } as echarts.SeriesOption);
    }

    if (hasSecondary) {
      const y2Aggregated = this.aggregateByCategory(dataset, xKey, y2Key, aggregation);
      const y2Values = categories.map((cat) => {
        const match = y2Aggregated.find((item) => item.name === cat);
        return match ? match.value : 0;
      });
      series.push({
        name: y2Key,
        type: 'line',
        yAxisIndex: 1,
        data: y2Values,
        smooth: true,
        itemStyle: { color: palette[(useMultiSeries ? series.length : 1) % palette.length] },
        lineStyle: { width: 2.5 },
        symbol: 'circle',
        symbolSize: 6,
        label: labelConfig as unknown as Record<string, unknown>,
      } as echarts.SeriesOption);
    } else if (useMultiSeries && barTotals) {
      // No explicit yAxis2 — overlay a "Total" line so the bar-line combo
      // shape is visible (sum across all stack segments per category).
      series.push({
        name: 'Total',
        type: 'line',
        yAxisIndex: 1,
        data: barTotals,
        smooth: true,
        itemStyle: { color: palette[series.length % palette.length] },
        lineStyle: { width: 2.5 },
        symbol: 'circle',
        symbolSize: 6,
      } as echarts.SeriesOption);
    } else {
      // Single-series fallback — synthesise a running-average trend line so
      // the preview still conveys "bar + line combo" intent.
      const values = (series[0] as { data: number[] }).data;
      const trend = values.map((_, idx) => {
        const window = values.slice(0, idx + 1);
        return window.reduce((acc, v) => acc + (Number(v) || 0), 0) / window.length;
      });
      series.push({
        name: 'Trend',
        type: 'line',
        yAxisIndex: 1,
        data: trend,
        smooth: true,
        itemStyle: { color: palette[1 % palette.length] },
        lineStyle: { width: 2.5, type: 'dashed' },
        symbol: 'circle',
        symbolSize: 6,
      } as echarts.SeriesOption);
    }

    // Secondary X-axis (X2): a second category axis below the primary X,
    // showing the X2 column's value for each primary X category (uses the
    // first row matched per category). Same pattern as buildAxisChartOption.
    const x2Key = mapping.xAxis2 || '';
    const hasX2 = !!x2Key && dataset.columns.some((c) => c.name === x2Key);
    let xAxisConfig: unknown = { type: 'category', data: categories, name: style.xAxisLabel || xKey || '' };
    if (hasX2) {
      const x2ByCategory = new Map<string, string>();
      dataset.rows.forEach((row) => {
        const cat = String(row[xKey] || '(blank)');
        if (!x2ByCategory.has(cat)) {
          x2ByCategory.set(cat, String(row[x2Key] ?? ''));
        }
      });
      const x2Categories = categories.map((cat) => x2ByCategory.get(cat) ?? '');
      xAxisConfig = [
        { type: 'category', data: categories, name: style.xAxisLabel || xKey || '' },
        {
          type: 'category',
          data: x2Categories,
          name: x2Key,
          position: 'bottom',
          offset: 28,
          splitLine: { show: false },
          axisTick: { show: true },
          axisLine: { show: true },
        },
      ];
    }

    const formatter = this.buildAxisLabelFormatter(style);
    const gridConfig = this.buildGridConfig(style, false) as Record<string, unknown>;
    if (hasX2) {
      gridConfig['bottom'] = Math.max(72, Number(gridConfig['bottom'] || 40) + 36);
    }

    return {
      title: this.buildTitleConfig(style, titleText),
      legend: this.buildLegendConfig(style),
      grid: gridConfig,
      tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } },
      xAxis: xAxisConfig as echarts.EChartsOption['xAxis'],
      yAxis: [
        { type: 'value', name: style.yAxisLabel || yKey || '', axisLabel: { formatter } },
        { type: 'value', name: y2Key || (useMultiSeries ? 'Total' : 'Trend'), position: 'right', axisLabel: { formatter } },
      ],
      series,
    } as echarts.EChartsOption;
  }

  /** Scatter with size dimension. If `size` mapping is set, point radius
   *  reflects the value; otherwise falls back to fixed-radius bubbles so the
   *  preview still looks like a bubble chart, not a flat scatter. */
  private buildBubbleOption(
    mapping: Partial<Record<MappingKey, string>>,
    dataset: UploadedDataset,
    style: ChartStyle,
    seriesField: string,
    titleText: string,
  ): echarts.EChartsOption {
    const xKey = mapping.xAxis || '';
    const yKey = mapping.yAxis || '';
    const sizeKey = mapping.size || '';
    const colorByKey = mapping.colorBy || seriesField || '';
    const palette = this.getPaletteColors(style.palette);

    const xValues = dataset.rows.map((row) => this.toNumber(row[xKey]));
    const yValues = dataset.rows.map((row) => this.toNumber(row[yKey]));
    const sizeValues = sizeKey
      ? dataset.rows.map((row) => this.toNumber(row[sizeKey]))
      : [];
    const sizeMax = sizeValues.length ? Math.max(...sizeValues, 1) : 1;
    const minRadius = 8;
    const maxRadius = 36;

    const useGroups = !!colorByKey && dataset.columns.some((c) => c.name === colorByKey);
    const groups = new Map<string, Array<[number, number, number]>>();
    if (useGroups) {
      dataset.rows.forEach((row, idx) => {
        const group = String(row[colorByKey] || '(blank)');
        const point: [number, number, number] = [xValues[idx], yValues[idx], sizeValues[idx] ?? 0];
        const list = groups.get(group) || [];
        list.push(point);
        groups.set(group, list);
      });
    }

    const symbolSize = (value: unknown): number => {
      if (!sizeKey) return minRadius + 6;
      const raw = Array.isArray(value) ? Number(value[2]) : Number(value);
      if (!Number.isFinite(raw) || raw <= 0) return minRadius;
      return minRadius + (raw / sizeMax) * (maxRadius - minRadius);
    };

    const series: echarts.SeriesOption[] = useGroups
      ? Array.from(groups.entries()).map(([name, data], idx) => ({
          name,
          type: 'scatter',
          data,
          symbolSize,
          itemStyle: { color: palette[idx % palette.length], opacity: 0.7 },
        } as echarts.SeriesOption))
      : [{
          name: yKey || 'Series',
          type: 'scatter',
          data: xValues.map((x, i) => [x, yValues[i], sizeValues[i] ?? 0]),
          symbolSize,
          itemStyle: { color: palette[0], opacity: 0.75 },
        } as echarts.SeriesOption];

    const formatter = this.buildAxisLabelFormatter(style);
    return {
      title: this.buildTitleConfig(style, titleText),
      legend: this.buildLegendConfig(style),
      grid: this.buildGridConfig(style, false),
      tooltip: { trigger: 'item' },
      xAxis: { type: 'value', name: style.xAxisLabel || xKey || '', axisLabel: { formatter } },
      yAxis: { type: 'value', name: style.yAxisLabel || yKey || '', axisLabel: { formatter } },
      series,
    } as echarts.EChartsOption;
  }

  /** Quadrant Bubble: scatter plot with 4 coloured quadrant backgrounds,
   *  dashed crosshair dividers at data midpoints, and optional bubble sizing. */
  private buildQuadrantBubbleOption(
    mapping: Partial<Record<MappingKey, string>>,
    dataset: UploadedDataset,
    style: ChartStyle,
    seriesField: string,
    titleText: string,
  ): echarts.EChartsOption {
    const xKey = mapping.xAxis || '';
    const yKey = mapping.yAxis || '';
    const sizeKey = mapping.size || '';
    const colorByKey = mapping.colorBy || seriesField || '';
    const palette = this.getPaletteColors(style.palette);

    // Compute data extent for midpoints and axis padding
    const allXRaw = dataset.rows.map(r => this.toNumber(r[xKey]));
    const allYRaw = dataset.rows.map(r => this.toNumber(r[yKey]));
    const xMin = Math.min(...allXRaw);
    const xMax = Math.max(...allXRaw);
    const yMin = Math.min(...allYRaw);
    const yMax = Math.max(...allYRaw);
    const xPad = (xMax - xMin) * 0.08 || 1;
    const yPad = (yMax - yMin) * 0.08 || 1;
    const xMid = (xMin + xMax) / 2;
    const yMid = (yMin + yMax) / 2;
    const xL = xMin - xPad;
    const xR = xMax + xPad;
    const yB = yMin - yPad;
    const yT = yMax + yPad;

    // Size scaling
    const sizeValues = sizeKey ? dataset.rows.map(r => this.toNumber(r[sizeKey])) : [];
    const sizeMax = sizeValues.length ? Math.max(...sizeValues, 1) : 1;
    const minR = 10;
    const maxR = 40;
    const symbolSize = (value: unknown): number => {
      if (!sizeKey || !sizeValues.length) return 18;
      const raw = Array.isArray(value) ? Number(value[2]) : Number(value);
      if (!Number.isFinite(raw) || raw <= 0) return minR;
      return minR + (raw / sizeMax) * (maxR - minR);
    };

    // Build scatter series grouped by colorBy / seriesField
    let series: echarts.SeriesOption[];
    if (colorByKey && dataset.columns.some(c => c.name === colorByKey)) {
      const grouped = new Map<string, number[][]>();
      dataset.rows.forEach(row => {
        const key = row[colorByKey] || '(blank)';
        const pts = grouped.get(key) || [];
        const pt: number[] = [this.toNumber(row[xKey]), this.toNumber(row[yKey])];
        if (sizeKey) pt.push(this.toNumber(row[sizeKey]));
        pts.push(pt);
        grouped.set(key, pts);
      });
      series = Array.from(grouped.entries()).map(([name, data], idx) => ({
        name,
        type: 'scatter',
        data,
        symbolSize,
        itemStyle: { color: palette[idx % palette.length], opacity: 0.85 },
      } as echarts.SeriesOption));
    } else {
      const points = dataset.rows.map(row => {
        const pt: number[] = [this.toNumber(row[xKey]), this.toNumber(row[yKey])];
        if (sizeKey) pt.push(this.toNumber(row[sizeKey]));
        return pt;
      });
      series = [{ name: yKey || 'Value', type: 'scatter', data: points, symbolSize, itemStyle: { color: palette[0], opacity: 0.85 } } as echarts.SeriesOption];
    }

    // Quadrant background colours — light tints matching reference (BL, BR, TL, TR)
    const Q = [
      'rgba(239,68,68,0.09)',    // bottom-left: light red
      'rgba(245,158,11,0.09)',   // bottom-right: light amber
      'rgba(16,185,129,0.09)',   // top-left: light green
      'rgba(59,130,246,0.09)',   // top-right: light blue
    ];

    // Attach quadrant markArea + crosshair markLine to the first series
    const firstSeries = series[0] as Record<string, unknown>;
    firstSeries['markArea'] = {
      silent: true,
      data: [
        [{ coord: [xL, yB], itemStyle: { color: Q[0] } }, { coord: [xMid, yMid] }],
        [{ coord: [xMid, yB], itemStyle: { color: Q[1] } }, { coord: [xR, yMid] }],
        [{ coord: [xL, yMid], itemStyle: { color: Q[2] } }, { coord: [xMid, yT] }],
        [{ coord: [xMid, yMid], itemStyle: { color: Q[3] } }, { coord: [xR, yT] }],
      ],
    };
    firstSeries['markLine'] = {
      silent: true,
      symbol: ['none', 'none'],
      lineStyle: { color: '#6b7280', type: 'dashed', width: 1.5, opacity: 0.55 },
      label: { show: false },
      data: [{ xAxis: xMid }, { yAxis: yMid }],
    };

    const formatter = this.buildAxisLabelFormatter(style);
    return {
      title: this.buildTitleConfig(style, titleText),
      legend: this.buildLegendConfig(style),
      grid: this.buildGridConfig(style, false),
      tooltip: { trigger: 'item' },
      xAxis: { type: 'value', name: style.xAxisLabel || xKey || '', axisLabel: { formatter }, min: xL, max: xR },
      yAxis: { type: 'value', name: style.yAxisLabel || yKey || '', axisLabel: { formatter }, min: yB, max: yT },
      series,
    } as echarts.EChartsOption;
  }

  /** Simple Gantt-style timeline: each row becomes one horizontal bar from
   *  xAxis (start) to yAxis (end / numeric position), grouped by category
   *  (seriesField if present, else xAxis). */
  private buildGanttOption(
    mapping: Partial<Record<MappingKey, string>>,
    dataset: UploadedDataset,
    style: ChartStyle,
    seriesField: string,
    titleText: string,
  ): echarts.EChartsOption {
    const startKey = mapping.xAxis || '';
    const endKey = mapping.yAxis || '';
    const categoryKey = seriesField && dataset.columns.some((c) => c.name === seriesField) ? seriesField : startKey;
    const palette = this.getPaletteColors(style.palette);

    const sameColumn = startKey === endKey;
    const tasks: Array<{ category: string; start: number; end: number; label: string }> = [];
    dataset.rows.forEach((row) => {
      const rawA = this.toNumber(row[startKey]);
      const rawB = this.toNumber(row[endKey]);
      // When the same column is mapped to both axes (e.g., Year?Year), each row
      // gets a 1-unit duration so the Gantt shows a timeline rather than zero bars.
      const start = sameColumn ? rawA : Math.min(rawA, rawB);
      const end = sameColumn ? rawA + 1 : Math.max(rawA, rawB);
      if (end <= start) return;
      tasks.push({
        category: String(row[categoryKey] || '(blank)'),
        start,
        end,
        label: String(row[categoryKey] || ''),
      });
    });

    // If all rows were filtered (e.g., all values are 0), fall back to horizontal bar.
    if (!tasks.length) {
      const catCol = categoryKey !== startKey ? categoryKey : (this.categoryColumns[0]?.name || startKey);
      return this.buildAxisChartOption('bar', { xAxis: catCol, yAxis: startKey }, 'sum', dataset, style, '', titleText, { horizontal: true });
    }

    const categories = Array.from(new Set(tasks.map((t) => t.category)));
    // Each "bar" is positioned by start (transparent placeholder) + duration
    // (visible coloured segment) stacked together — standard ECharts Gantt trick.
    const placeholderData: Array<{ value: number; itemStyle: Record<string, unknown> }> = [];
    const durationData: Array<{ value: number; itemStyle: Record<string, unknown> }> = [];
    const yIndexByCategory = new Map<string, number>(categories.map((c, idx) => [c, idx]));

    categories.forEach(() => {
      placeholderData.push({ value: 0, itemStyle: { color: 'transparent' } });
      durationData.push({ value: 0, itemStyle: { color: palette[0] } });
    });

    // For multi-row Gantt, fold all tasks into one row per category by taking
    // earliest start + latest end (a "bar = lifetime of category" preview).
    const aggregatedByCategory = new Map<string, { start: number; end: number }>();
    for (const task of tasks) {
      const existing = aggregatedByCategory.get(task.category);
      if (!existing) {
        aggregatedByCategory.set(task.category, { start: task.start, end: task.end });
      } else {
        existing.start = Math.min(existing.start, task.start);
        existing.end = Math.max(existing.end, task.end);
      }
    }
    aggregatedByCategory.forEach((range, category) => {
      const idx = yIndexByCategory.get(category);
      if (idx === undefined) return;
      placeholderData[idx] = { value: range.start, itemStyle: { color: 'transparent', borderColor: 'transparent' } };
      durationData[idx] = { value: range.end - range.start, itemStyle: { color: palette[idx % palette.length] } };
    });

    // Start the x-axis from the earliest task start so bars are visible even
    // when start values are large numbers (e.g. year 2020). Without this, a
    // bar spanning 2020?2025 is only 5/2500 wide and invisible.
    const allStarts = Array.from(aggregatedByCategory.values()).map(r => r.start);
    const xAxisMin = allStarts.length && Math.min(...allStarts) > 0 ? Math.min(...allStarts) : undefined;

    const formatter = this.buildAxisLabelFormatter(style);
    return {
      title: this.buildTitleConfig(style, titleText),
      legend: { show: false },
      grid: this.buildGridConfig(style, true),
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        formatter: (params: any): string => {
          const list = Array.isArray(params) ? params : [params];
          const visible = list.find((p: any) => p?.seriesName !== 'Start');
          const placeholder = list.find((p: any) => p?.seriesName === 'Start');
          if (!visible) return '';
          const startVal = Number(placeholder?.value ?? 0);
          const endVal = startVal + Number(visible.value ?? 0);
          return `${visible.name}<br/>Start: ${this.formatNumber(startVal, style)}<br/>End: ${this.formatNumber(endVal, style)}`;
        },
      },
      xAxis: { type: 'value', min: xAxisMin, name: style.xAxisLabel || startKey || '', axisLabel: { formatter } },
      yAxis: { type: 'category', data: categories, name: style.yAxisLabel || categoryKey || '' },
      series: [
        {
          name: 'Start',
          type: 'bar',
          stack: 'total',
          silent: true,
          itemStyle: { color: 'transparent', borderColor: 'transparent' },
          emphasis: { itemStyle: { color: 'transparent', borderColor: 'transparent' } },
          data: placeholderData,
        },
        {
          name: 'Duration',
          type: 'bar',
          stack: 'total',
          data: durationData,
          label: this.buildSeriesLabel(style) as unknown as Record<string, unknown>,
        },
      ],
    } as echarts.EChartsOption;
  }

  /** ECharts waterfall pattern: stack a transparent placeholder bar (running
   *  pre-balance) with a coloured delta bar so each step shows the cumulative
   *  contribution. Positive and negative deltas use separate visible series so
   *  they can be coloured independently. */
  private buildWaterfallOption(
    mapping: Partial<Record<MappingKey, string>>,
    aggregation: AggregationType,
    dataset: UploadedDataset,
    style: ChartStyle,
    titleText: string,
  ): echarts.EChartsOption {
    const xKey = mapping.xAxis || '';
    const yKey = mapping.yAxis || '';
    const palette = this.getPaletteColors(style.palette);
    const positiveColor = palette[0] || '#10b981';
    const negativeColor = palette[1] || palette[0] || '#ef4444';

    const aggregated = this.aggregateByCategory(dataset, xKey, yKey, aggregation);
    const categories = aggregated.map((entry) => entry.name);
    const values = aggregated.map((entry) => Number(entry.value) || 0);

    const placeholder: Array<number | string> = [];
    const positive: Array<number | string> = [];
    const negative: Array<number | string> = [];
    let running = 0;
    for (const value of values) {
      if (value >= 0) {
        placeholder.push(running);
        positive.push(value);
        negative.push('-');
      } else {
        placeholder.push(running + value);
        positive.push('-');
        negative.push(-value);
      }
      running += value;
    }

    const labelConfig = this.buildSeriesLabel(style);
    const valueAxisFormatter = this.buildAxisLabelFormatter(style);

    return {
      title: this.buildTitleConfig(style, titleText),
      legend: { ...this.buildLegendConfig(style), data: ['Increase', 'Decrease'] },
      grid: this.buildGridConfig(style, false),
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        formatter: (params: any): string => {
          const list = Array.isArray(params) ? params : [params];
          const real = list.find((p: any) => p?.seriesName !== 'Placeholder' && p?.value !== '-' && p?.value != null);
          if (!real) return '';
          const raw = Number(real.value);
          return `${real.name}<br/>${real.seriesName}: ${this.formatNumber(raw, style)}`;
        },
      },
      xAxis: {
        type: 'category',
        data: categories,
        name: style.xAxisLabel || xKey || '',
      },
      yAxis: {
        type: 'value',
        name: style.yAxisLabel || yKey || '',
        axisLabel: { formatter: valueAxisFormatter },
      },
      series: [
        {
          name: 'Placeholder',
          type: 'bar',
          stack: 'total',
          silent: true,
          itemStyle: { color: 'transparent', borderColor: 'transparent' },
          emphasis: { itemStyle: { color: 'transparent', borderColor: 'transparent' } },
          data: placeholder,
        },
        {
          name: 'Increase',
          type: 'bar',
          stack: 'total',
          itemStyle: { color: positiveColor },
          label: labelConfig as unknown as Record<string, unknown>,
          data: positive,
        },
        {
          name: 'Decrease',
          type: 'bar',
          stack: 'total',
          itemStyle: { color: negativeColor },
          label: labelConfig as unknown as Record<string, unknown>,
          data: negative,
        },
      ],
    } as echarts.EChartsOption;
  }

  /** Waterfall Stack: each series contributes a stacked segment per category,
   *  and the running total across categories creates a waterfall cumulative
   *  effect. Without a seriesField it falls back to a plain waterfall. */
  private buildWaterfallStackOption(
    mapping: Partial<Record<MappingKey, string>>,
    aggregation: AggregationType,
    dataset: UploadedDataset,
    style: ChartStyle,
    seriesField: string,
    titleText: string,
  ): echarts.EChartsOption {
    const xKey = mapping.xAxis || '';
    const yKey = mapping.yAxis || '';
    const palette = this.getPaletteColors(style.palette);
    const labelConfig = this.buildSeriesLabel(style);

    const hasMultiSeries = !!seriesField && dataset.columns.some((c) => c.name === seriesField) && seriesField !== xKey;
    if (!hasMultiSeries) {
      return this.buildWaterfallOption(mapping, aggregation, dataset, style, titleText);
    }

    const grouped = this.aggregateByCategoryAndSeries(dataset, xKey, yKey, seriesField, aggregation);
    const { categories, seriesNames, data } = grouped;

    // For each category compute the cumulative starting offset across all series.
    // Each bar within a category stacks — plus we add one transparent placeholder
    // per category whose height is the running cumulative total up to that point.
    const categoryTotals = data.map(row => row.reduce((s, v) => s + (Number(v) || 0), 0));
    const placeholderData: number[] = [];
    let runningTotal = 0;
    for (const total of categoryTotals) {
      placeholderData.push(runningTotal);
      runningTotal += total;
    }

    const series: echarts.SeriesOption[] = [
      {
        name: '__placeholder__',
        type: 'bar',
        stack: 'wf',
        silent: true,
        itemStyle: { color: 'transparent', borderColor: 'transparent' },
        emphasis: { itemStyle: { color: 'transparent', borderColor: 'transparent' } },
        data: placeholderData,
      } as echarts.SeriesOption,
      ...seriesNames.map((name, idx) => ({
        name,
        type: 'bar' as const,
        stack: 'wf',
        data: data.map(row => row[idx] ?? 0),
        itemStyle: { color: palette[idx % palette.length] },
        label: labelConfig as unknown as Record<string, unknown>,
      } as echarts.SeriesOption)),
    ];

    const formatter = this.buildAxisLabelFormatter(style);
    return {
      title: this.buildTitleConfig(style, titleText),
      legend: this.buildLegendConfig(style),
      grid: this.buildGridConfig(style, false),
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        formatter: (params: any): string => {
          const list = (Array.isArray(params) ? params : [params]).filter((p: any) => p?.seriesName !== '__placeholder__');
          const name = String(list[0]?.name ?? '');
          const lines = list.map((p: any) => `${p.marker || ''} ${p.seriesName}: ${this.formatNumber(Number(p.value ?? 0), style)}`);
          return `<strong>${name}</strong><br/>${lines.join('<br/>')}`;
        },
      },
      xAxis: { type: 'category', data: categories, name: style.xAxisLabel || xKey || '' },
      yAxis: { type: 'value', name: style.yAxisLabel || yKey || '', axisLabel: { formatter } },
      series,
    } as echarts.EChartsOption;
  }

  private buildLegendConfig(style: ChartStyle): Record<string, unknown> {
    const base: Record<string, unknown> = { show: style.showLegend, type: 'scroll' };
    switch (style.legendPosition) {
      case 'top': return { ...base, top: 8, left: 'center' };
      case 'left': return { ...base, left: 8, top: 'middle', orient: 'vertical' };
      case 'right': return { ...base, right: 8, top: 'middle', orient: 'vertical' };
      case 'bottom':
      default: return { ...base, bottom: 8, left: 'center' };
    }
  }

  private buildTitleConfig(style: ChartStyle, fallback: string): Record<string, unknown> {
    const text = (style.titleOverride || fallback || '').trim();
    if (!text) {
      return { show: false };
    }
    return { text, left: 'center', top: 4, textStyle: { fontSize: 14, fontWeight: 600 } };
  }

  private buildGridConfig(style: ChartStyle, horizontal: boolean): Record<string, unknown> {
    const top = (style.titleOverride || '').trim() ? 40 : 32;
    const bottom = style.showLegend && (style.legendPosition === 'bottom' || style.legendPosition === 'top') ? 56 : 40;
    return horizontal
      ? { left: 96, right: 24, top, bottom }
      : { left: 56, right: 24, top, bottom };
  }

  private buildAxisLabelFormatter(style: ChartStyle): (value: number) => string {
    return (value: number) => this.formatNumber(Number(value), style);
  }

  private buildSeriesLabel(style: ChartStyle): Record<string, unknown> {
    if (!style.showLabels) {
      return { show: false };
    }
    return {
      show: true,
      position: 'top',
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      formatter: (params: any): string => {
        const value = params?.value;
        const raw = Array.isArray(value) ? Number(value[1]) : Number(value);
        const formatted = this.formatNumber(raw, style);
        const percent: number | undefined = params?.percent;
        const name: string = String(params?.name ?? '');
        switch (style.labelMode) {
          case 'percent': return percent != null ? `${percent}%` : formatted;
          case 'name-value': return `${name}: ${formatted}`.trim();
          case 'name-percent': return percent != null ? `${name}: ${percent}%` : `${name}: ${formatted}`.trim();
          case 'value':
          default: return formatted;
        }
      },
    };
  }

  private buildAxisChartOption(
    seriesType: 'bar' | 'line',
    mapping: Partial<Record<MappingKey, string>>,
    aggregation: AggregationType,
    dataset: UploadedDataset,
    style: ChartStyle,
    seriesField: string,
    titleText: string,
    options: { horizontal?: boolean; area?: boolean; stacked?: boolean } = {},
  ): echarts.EChartsOption {
    const xKey = mapping.xAxis || '';
    const yKey = mapping.yAxis || '';
    const palette = this.getPaletteColors(style.palette);
    const labelConfig = this.buildSeriesLabel(style);
    const useMultiSeries = !!seriesField && dataset.columns.some((c) => c.name === seriesField) && seriesField !== xKey;
    const stackId = options.stacked ? 'total' : undefined;

    let categories: string[];
    let series: echarts.SeriesOption[];

    if (useMultiSeries) {
      const grouped = this.aggregateByCategoryAndSeries(dataset, xKey, yKey, seriesField, aggregation);
      categories = grouped.categories;
      series = grouped.seriesNames.map((name, idx) => ({
        name,
        type: seriesType,
        data: grouped.data.map((row) => row[idx]),
        smooth: seriesType === 'line',
        itemStyle: { color: palette[idx % palette.length] },
        label: labelConfig as unknown as Record<string, unknown>,
        ...(options.area ? { areaStyle: {} } : {}),
        ...(stackId ? { stack: stackId } : {}),
      } as echarts.SeriesOption));
    } else {
      const aggregated = this.aggregateByCategory(dataset, xKey, yKey, aggregation);
      categories = aggregated.map((item) => item.name);
      const values = aggregated.map((item) => item.value);
      series = [{
        name: yKey || 'Value',
        type: seriesType,
        data: values,
        smooth: seriesType === 'line',
        itemStyle: { color: palette[0] },
        label: labelConfig as unknown as Record<string, unknown>,
        ...(options.area ? { areaStyle: {} } : {}),
        ...(stackId ? { stack: stackId } : {}),
      } as echarts.SeriesOption];
    }

    // Secondary y-axis series — applied to BOTH single- and multi-series paths
    // so stacked / multi-series charts can also show an extra metric on yAxis2.
    const secondaryYKey = mapping.yAxis2 || '';
    if (secondaryYKey && dataset.columns.some((c) => c.name === secondaryYKey)) {
      const y2Aggregated = this.aggregateByCategory(dataset, xKey, secondaryYKey, aggregation);
      const y2Values = categories.map((cat) => {
        const match = y2Aggregated.find((item) => item.name === cat);
        return match ? match.value : 0;
      });
      const secondaryType: 'line' | 'bar' = seriesType === 'bar' ? 'line' : 'bar';
      series.push({
        name: secondaryYKey,
        type: secondaryType,
        yAxisIndex: 1,
        data: y2Values,
        smooth: secondaryType === 'line',
        itemStyle: { color: palette[(series.length) % palette.length] },
        lineStyle: secondaryType === 'line' ? { width: 2.5 } : undefined,
        symbol: secondaryType === 'line' ? 'circle' : undefined,
        symbolSize: secondaryType === 'line' ? 6 : undefined,
        label: labelConfig as unknown as Record<string, unknown>,
      } as echarts.SeriesOption);
    }

    const refValue = this.currentShapeOptions?.referenceValue;
    if (refValue !== undefined && refValue !== null && !options.horizontal && series.length > 0) {
      const firstSeries = series[0] as echarts.SeriesOption & { markLine?: Record<string, unknown> };
      firstSeries.markLine = {
        symbol: 'none',
        data: [{ yAxis: refValue, name: 'Target' }],
        lineStyle: { color: '#ef4444', type: 'dashed', width: 2 },
        label: { formatter: 'Target: {c}' },
      };
    }

    const valueAxis = {
      type: 'value' as const,
      name: style.yAxisLabel || (options.horizontal ? xKey : yKey) || '',
      axisLabel: { formatter: this.buildAxisLabelFormatter(style) },
    };
    const categoryAxis = {
      type: 'category' as const,
      data: categories,
      name: style.xAxisLabel || (options.horizontal ? yKey : xKey) || '',
    };

    const y2Key = mapping.yAxis2 || '';
    const hasY2 = !options.horizontal && !!y2Key && dataset.columns.some((c) => c.name === y2Key);
    const yAxisConfig: unknown = hasY2
      ? [valueAxis, { type: 'value' as const, name: y2Key, position: 'right', axisLabel: { formatter: this.buildAxisLabelFormatter(style) } }]
      : valueAxis;

    // Secondary X-axis (X2): a second category axis BELOW the primary X axis,
    // showing the X2 column's value for each primary X category (uses the
    // first row matched per category). Lets users pair two labels per bar —
    // e.g. "Region" on the primary axis + "Region code" stacked below it.
    const x2Key = mapping.xAxis2 || '';
    const hasX2 = !options.horizontal && !!x2Key && dataset.columns.some((c) => c.name === x2Key);
    let xAxisConfig: unknown = categoryAxis;
    if (hasX2) {
      const x2ByCategory = new Map<string, string>();
      dataset.rows.forEach((row) => {
        const cat = String(row[xKey] || '(blank)');
        if (!x2ByCategory.has(cat)) {
          x2ByCategory.set(cat, String(row[x2Key] ?? ''));
        }
      });
      const x2Categories = categories.map((cat) => x2ByCategory.get(cat) ?? '');
      xAxisConfig = [
        categoryAxis,
        {
          type: 'category' as const,
          data: x2Categories,
          name: x2Key,
          position: 'bottom' as const,
          offset: 28, // push it down so it sits clearly under the primary X
          splitLine: { show: false },
          axisTick: { show: true },
          axisLine: { show: true },
        },
      ];
    }

    const gridConfig = this.buildGridConfig(style, !!options.horizontal) as Record<string, unknown>;
    if (hasX2) {
      // No extra top padding needed — both X axes are at the bottom.
      // Bump bottom padding so the second axis + its name aren't clipped.
      gridConfig['bottom'] = Math.max(72, Number(gridConfig['bottom'] || 40) + 36);
    }

    return {
      color: palette,
      title: this.buildTitleConfig(style, titleText),
      tooltip: this.buildAxisTooltip(style, dataset, xKey, options.area ? 'area' : (options.horizontal ? 'horizontal-bar' : (seriesType === 'line' ? 'axis-line' : 'axis-bar'))),
      legend: this.buildLegendConfig(style),
      grid: gridConfig,
      xAxis: options.horizontal ? valueAxis : (xAxisConfig as echarts.EChartsOption['xAxis']),
      yAxis: options.horizontal ? categoryAxis : (yAxisConfig as echarts.EChartsOption['yAxis']),
      series,
    };
  }

  private resolveTooltipTrigger(style: ChartStyle, previewKind: ChartPreviewKind): 'axis' | 'item' {
    if (style.tooltipTrigger !== 'auto') {
      return style.tooltipTrigger;
    }
    const axisKinds: ChartPreviewKind[] = ['axis-bar', 'axis-line', 'horizontal-bar', 'area'];
    return axisKinds.includes(previewKind) ? 'axis' : 'item';
  }

  private buildTooltipConfig(
    style: ChartStyle,
    previewKind: ChartPreviewKind,
    formatter?: (params: unknown) => string,
  ): Record<string, unknown> {
    if (!style.tooltipEnabled) {
      return { show: false };
    }
    const trigger = this.resolveTooltipTrigger(style, previewKind);
    const config: Record<string, unknown> = {
      trigger,
      show: true,
      backgroundColor: style.tooltipBackground,
      borderColor: style.tooltipBorderColor,
      borderWidth: 1,
      borderRadius: style.tooltipBorderRadius,
      padding: [8, 12],
      textStyle: { color: style.tooltipTextColor, fontSize: style.tooltipFontSize },
      extraCssText: `box-shadow: 0 4px 12px rgba(15, 23, 42, 0.18);`,
    };
    if (trigger === 'axis') {
      config['axisPointer'] = style.tooltipAxisPointer === 'none'
        ? { show: false }
        : { type: style.tooltipAxisPointer };
    }
    if (formatter) {
      config['formatter'] = formatter;
    }
    return config;
  }

  private buildAxisTooltip(
    style: ChartStyle,
    dataset: UploadedDataset,
    xKey: string,
    previewKind: ChartPreviewKind,
  ): Record<string, unknown> {
    const tooltipCols = this.currentShapeOptions?.tooltipColumns;
    if (!tooltipCols?.length || !xKey) {
      return this.buildTooltipConfig(style, previewKind);
    }
    const rowsByCategory = new Map<string, Record<string, string>>();
    dataset.rows.forEach((row) => {
      const cat = String(row[xKey] || '(blank)');
      if (!rowsByCategory.has(cat)) {
        rowsByCategory.set(cat, row);
      }
    });
    const formatter = (params: unknown): string => {
      const arr = Array.isArray(params) ? params : [params];
      const first = arr[0] as { name?: string };
      const name = String(first?.name ?? '');
      const lines = arr.map((p) => {
        const item = p as { marker?: string; seriesName?: string; value?: number };
        return `${item.marker || ''} ${item.seriesName || ''}: ${this.formatNumber(Number(item.value ?? 0), style)}`;
      });
      const row = rowsByCategory.get(name);
      if (row) {
        tooltipCols.forEach((col) => {
          if (row[col] !== undefined && col !== xKey) {
            lines.push(`<span style="color:#94a3b8">${col}:</span> ${row[col]}`);
          }
        });
      }
      return `<strong>${name}</strong><br/>${lines.join('<br/>')}`;
    };
    return this.buildTooltipConfig(style, previewKind, formatter);
  }

  resolveCurrentTooltipTrigger(): 'axis' | 'item' {
    return this.resolveTooltipTrigger(this.chartStyle, this.currentPreviewKind);
  }

  applyTooltipPreset(presetKey: string): void {
    const preset = this.tooltipPresets.find((p) => p.key === presetKey);
    if (!preset) return;
    this.chartStyle.tooltipBackground = preset.background;
    this.chartStyle.tooltipTextColor = preset.textColor;
    this.chartStyle.tooltipBorderColor = preset.borderColor;
    this.onStyleChange();
  }

  private buildTreemapOption(
    mapping: Partial<Record<MappingKey, string>>,
    aggregation: AggregationType,
    dataset: UploadedDataset,
    style: ChartStyle,
    titleText: string,
  ): echarts.EChartsOption {
    const categoryKey = mapping.category || '';
    const valueKey = mapping.value || '';
    const aggregated = this.aggregateByCategory(dataset, categoryKey, valueKey, aggregation);
    const palette = this.getPaletteColors(style.palette);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const labelFormatter = (params: any): string => {
      const value = this.formatNumber(Number(params?.value), style);
      const name = String(params?.name ?? '');
      return style.showLabels ? `${name}\n${value}` : name;
    };

    return {
      color: palette,
      title: this.buildTitleConfig(style, titleText),
      tooltip: this.buildTooltipConfig(style, 'treemap', (params: unknown) => {
        const p = params as { name?: string; value?: number };
        return `${String(p?.name ?? '')}: ${this.formatNumber(Number(p?.value), style)}`;
      }),
      series: [{
        type: 'treemap',
        roam: false,
        data: aggregated,
        label: { show: true, formatter: labelFormatter },
      }] as unknown as echarts.SeriesOption[],
    };
  }

  private buildPieOption(
    isDonut: boolean,
    mapping: Partial<Record<MappingKey, string>>,
    aggregation: AggregationType,
    dataset: UploadedDataset,
    style: ChartStyle,
    titleText: string,
  ): echarts.EChartsOption {
    const categoryKey = mapping.category || '';
    const valueKey = mapping.value || '';
    const aggregated = this.aggregateByCategory(dataset, categoryKey, valueKey, aggregation);
    const palette = this.getPaletteColors(style.palette);

    const labelConfig: Record<string, unknown> = style.showLabels
      ? {
          show: true,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          formatter: (params: any): string => {
            const formatted = this.formatNumber(Number(params?.value), style);
            const name = String(params?.name ?? '');
            const percent = params?.percent ?? 0;
            switch (style.labelMode) {
              case 'percent': return `${percent}%`;
              case 'name-value': return `${name}: ${formatted}`;
              case 'name-percent': return `${name}: ${percent}%`;
              case 'value':
              default: return formatted;
            }
          },
        }
      : { show: false };

    return {
      color: palette,
      title: this.buildTitleConfig(style, titleText),
      tooltip: this.buildTooltipConfig(style, isDonut ? 'donut' : 'pie', (params: unknown) => {
        const p = params as { name?: string; value?: number; percent?: number };
        return `${String(p?.name ?? '')}: ${this.formatNumber(Number(p?.value), style)} (${p?.percent ?? 0}%)`;
      }),
      legend: this.buildLegendConfig(style),
      series: [{
        type: 'pie',
        radius: isDonut ? ['45%', '70%'] : '70%',
        center: ['50%', '50%'],
        data: aggregated,
        label: labelConfig,
      }] as unknown as echarts.SeriesOption[],
    };
  }

  private buildScatterOption(
    mapping: Partial<Record<MappingKey, string>>,
    dataset: UploadedDataset,
    style: ChartStyle,
    seriesField: string,
    titleText: string,
  ): echarts.EChartsOption {
    const xKey = mapping.xAxis || '';
    const yKey = mapping.yAxis || '';
    const sizeKey = mapping.size || '';
    const colorByKey = mapping.colorBy || '';
    const palette = this.getPaletteColors(style.palette);
    const groupingKey = colorByKey || seriesField;
    const useMultiSeries = !!groupingKey && dataset.columns.some((c) => c.name === groupingKey);
    const hasSize = !!sizeKey && dataset.columns.some((c) => c.name === sizeKey);

    let sizeMin = Infinity;
    let sizeMax = -Infinity;
    if (hasSize) {
      dataset.rows.forEach((row) => {
        const v = this.toNumber(row[sizeKey]);
        if (v < sizeMin) sizeMin = v;
        if (v > sizeMax) sizeMax = v;
      });
      if (sizeMin === Infinity) { sizeMin = 0; sizeMax = 1; }
      if (sizeMin === sizeMax) sizeMax = sizeMin + 1;
    }
    const scaleSize = (v: number): number => {
      if (!hasSize) return 10;
      const ratio = (v - sizeMin) / (sizeMax - sizeMin);
      return 8 + ratio * 32;
    };

    let series: echarts.SeriesOption[];
    if (useMultiSeries) {
      const grouped = new Map<string, number[][]>();
      dataset.rows.forEach((row) => {
        const key = row[groupingKey] || '(blank)';
        const points = grouped.get(key) || [];
        const pt: number[] = [this.toNumber(row[xKey]), this.toNumber(row[yKey])];
        if (hasSize) pt.push(this.toNumber(row[sizeKey]));
        points.push(pt);
        grouped.set(key, points);
      });
      series = Array.from(grouped.entries()).map(([name, points], idx) => ({
        name,
        type: 'scatter',
        data: points,
        symbolSize: hasSize
          ? ((val: unknown) => scaleSize((val as number[])[2] ?? 0))
          : 10,
        itemStyle: { color: palette[idx % palette.length] },
      } as echarts.SeriesOption));
    } else {
      const points = dataset.rows.map((row) => {
        const pt: number[] = [this.toNumber(row[xKey]), this.toNumber(row[yKey])];
        if (hasSize) pt.push(this.toNumber(row[sizeKey]));
        return pt;
      });
      series = [{
        name: yKey || 'Value',
        type: 'scatter',
        data: points,
        symbolSize: hasSize
          ? ((val: unknown) => scaleSize((val as number[])[2] ?? 0))
          : 10,
        itemStyle: { color: palette[0] },
      } as echarts.SeriesOption];
    }

    const x2Key = mapping.xAxis2 || '';
    const hasX2 = !!x2Key && dataset.columns.some((c) => c.name === x2Key);
    const primaryXAxis = {
      type: 'value' as const,
      name: style.xAxisLabel || xKey,
      axisLabel: { formatter: this.buildAxisLabelFormatter(style) },
    };
    let x2Min = Infinity;
    let x2Max = -Infinity;
    if (hasX2) {
      dataset.rows.forEach((row) => {
        const v = this.toNumber(row[x2Key]);
        if (Number.isFinite(v)) {
          if (v < x2Min) x2Min = v;
          if (v > x2Max) x2Max = v;
        }
      });
      if (x2Min === Infinity) { x2Min = 0; x2Max = 1; }
      if (x2Min === x2Max) x2Max = x2Min + 1;
    }
    const xAxisConfig: unknown = hasX2
      ? [
          primaryXAxis,
          {
            type: 'value' as const,
            name: x2Key,
            position: 'bottom' as const,
            offset: 28,
            min: x2Min,
            max: x2Max,
            axisLabel: { formatter: this.buildAxisLabelFormatter(style) },
            splitLine: { show: false },
          },
        ]
      : primaryXAxis;

    // Secondary Y-axis (Y2) for scatter — second numeric value axis on the
    // right with its own scale derived from the Y2 column range.
    const y2Key = mapping.yAxis2 || '';
    const hasY2 = !!y2Key && dataset.columns.some((c) => c.name === y2Key);
    const primaryYAxis = {
      type: 'value' as const,
      name: style.yAxisLabel || yKey,
      axisLabel: { formatter: this.buildAxisLabelFormatter(style) },
    };
    let y2Min = Infinity;
    let y2Max = -Infinity;
    if (hasY2) {
      dataset.rows.forEach((row) => {
        const v = this.toNumber(row[y2Key]);
        if (Number.isFinite(v)) {
          if (v < y2Min) y2Min = v;
          if (v > y2Max) y2Max = v;
        }
      });
      if (y2Min === Infinity) { y2Min = 0; y2Max = 1; }
      if (y2Min === y2Max) y2Max = y2Min + 1;
    }
    const yAxisConfig: unknown = hasY2
      ? [
          primaryYAxis,
          {
            type: 'value' as const,
            name: y2Key,
            position: 'right' as const,
            min: y2Min,
            max: y2Max,
            axisLabel: { formatter: this.buildAxisLabelFormatter(style) },
            splitLine: { show: false },
          },
        ]
      : primaryYAxis;

    const gridConfig = this.buildGridConfig(style, false) as Record<string, unknown>;
    if (hasX2) {
      // X2 sits below the primary X-axis now; expand the bottom padding.
      gridConfig['bottom'] = Math.max(72, Number(gridConfig['bottom'] || 40) + 36);
    }
    if (hasY2) {
      gridConfig['right'] = Math.max(56, Number(gridConfig['right'] || 24) + 32);
    }

    return {
      color: palette,
      title: this.buildTitleConfig(style, titleText),
      tooltip: this.buildTooltipConfig(style, 'scatter'),
      legend: this.buildLegendConfig(style),
      grid: gridConfig,
      xAxis: xAxisConfig as echarts.EChartsOption['xAxis'],
      yAxis: yAxisConfig as echarts.EChartsOption['yAxis'],
      series,
    };
  }

  private aggregateByCategoryAndSeries(
    dataset: UploadedDataset,
    categoryKey: string,
    valueKey: string,
    seriesKey: string,
    aggregation: AggregationType,
  ): { categories: string[]; seriesNames: string[]; data: number[][] } {
    const categories: string[] = [];
    const seriesNames: string[] = [];
    const categoryIndex = new Map<string, number>();
    const seriesIndex = new Map<string, number>();
    const buckets = new Map<string, Record<string, string>[]>();

    for (const row of dataset.rows) {
      const cat = row[categoryKey] || '(blank)';
      const ser = row[seriesKey] || '(blank)';
      if (!categoryIndex.has(cat)) {
        categoryIndex.set(cat, categories.length);
        categories.push(cat);
      }
      if (!seriesIndex.has(ser)) {
        seriesIndex.set(ser, seriesNames.length);
        seriesNames.push(ser);
      }
      // Bucket by category+series INDICES (not a joined string) so labels that
      // themselves contain the separator — e.g. "North America", "Q1 2023" —
      // don't get mis-split when we read the bucket back.
      const ci = categoryIndex.get(cat) ?? 0;
      const si = seriesIndex.get(ser) ?? 0;
      const bucketKey = `${ci}|${si}`;
      const list = buckets.get(bucketKey) || [];
      list.push(row);
      buckets.set(bucketKey, list);
    }

    const data: number[][] = categories.map(() => new Array(seriesNames.length).fill(0));
    for (const [bucketKey, rows] of buckets.entries()) {
      const [ciStr, siStr] = bucketKey.split('|');
      const ci = Number(ciStr);
      const si = Number(siStr);
      const aggregated = this.aggregateByCategory(
        { ...dataset, rows },
        categoryKey,
        valueKey,
        aggregation,
      );
      data[ci][si] = aggregated[0]?.value ?? 0;
    }

    return { categories, seriesNames, data };
  }

  /** Converts a numeric timeline value to an ISO-8601 date string for the
   *  DVM gantt-chart component, which parses "YYYY-MM-DD" natively.
   *  Year-like values (1900–2100) → Jan 1 of that year.
   *  Large values (>1e10) → treated as ms-timestamp.
   *  Other positive values → treated as seconds-timestamp. */
  private toGanttDateString(value: number): string {
    if (Number.isFinite(value) && value >= 1900 && value <= 2100) {
      return `${Math.round(value)}-01-01`;
    }
    if (value > 1e10) {
      return new Date(value).toISOString().slice(0, 10);
    }
    if (value > 0) {
      return new Date(value * 1000).toISOString().slice(0, 10);
    }
    return `${new Date().getFullYear()}-01-01`;
  }

  private toNumber(value: string | undefined): number {
    const normalized = String(value || '').replace(/,/g, '').trim();
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  private aggregateByCategory(
    dataset: UploadedDataset,
    categoryKey: string,
    valueKey: string,
    aggregation: AggregationType,
  ): Array<{ name: string; value: number }> {
    dataset = this.applyDateGranularityToDataset(dataset, categoryKey);
    const custom = this.isCustomAggregation(aggregation) ? this.getCustomAggregation(aggregation) : undefined;

    if (custom) {
      const groupedRows = new Map<string, Record<string, string>[]>();
      dataset.rows.forEach((row) => {
        const category = row[categoryKey] || '(blank)';
        const list = groupedRows.get(category) || [];
        list.push(row);
        groupedRows.set(category, list);
      });
      try {
        const evaluator = this.buildAggregationEvaluator(custom.expression, dataset.columns.map((c) => c.name));
        return this.applyShapeToAggregated(
          Array.from(groupedRows.entries()).map(([name, rows]) => {
            const result = Number(evaluator(rows));
            return { name, value: Number.isFinite(result) ? result : 0 };
          }),
        );
      } catch {
        return this.applyShapeToAggregated(
          Array.from(groupedRows.entries()).map(([name]) => ({ name, value: 0 })),
        );
      }
    }

    const grouped = new Map<string, number[]>();
    dataset.rows.forEach((row) => {
      const category = row[categoryKey] || '(blank)';
      const values = grouped.get(category) || [];
      values.push(this.toNumber(row[valueKey]));
      grouped.set(category, values);
    });

    return this.applyShapeToAggregated(
      Array.from(grouped.entries()).map(([name, values]) => ({
        name,
        value: this.aggregateValues(values, aggregation),
      })),
    );
  }

  private aggregateValues(values: number[], aggregation: AggregationType): number {
    if (aggregation === 'count') {
      return values.length;
    }
    if (aggregation === 'distinctCount') {
      return new Set(values).size;
    }
    if (!values.length) {
      return 0;
    }
    if (aggregation === 'avg') {
      return values.reduce((acc, value) => acc + value, 0) / values.length;
    }
    if (aggregation === 'min') {
      return Math.min(...values);
    }
    if (aggregation === 'max') {
      return Math.max(...values);
    }
    if (aggregation === 'range') {
      return Math.max(...values) - Math.min(...values);
    }
    if (aggregation === 'first') {
      return values[0];
    }
    if (aggregation === 'last') {
      return values[values.length - 1];
    }
    if (aggregation === 'median' || aggregation === 'p25' || aggregation === 'p75' || aggregation === 'p90' || aggregation === 'p95') {
      const percentile = aggregation === 'median' ? 50
        : aggregation === 'p25' ? 25
        : aggregation === 'p75' ? 75
        : aggregation === 'p90' ? 90
        : 95;
      const sorted = [...values].sort((a, b) => a - b);
      const rank = (percentile / 100) * (sorted.length - 1);
      const lo = Math.floor(rank);
      const hi = Math.ceil(rank);
      return lo === hi ? sorted[lo] : sorted[lo] + (sorted[hi] - sorted[lo]) * (rank - lo);
    }
    return values.reduce((acc, value) => acc + value, 0);
  }

  private getCustomAggregation(key: string): CustomAggregation | undefined {
    return this.customAggregations.find((agg) => agg.key === key);
  }

  private isCustomAggregation(value: AggregationType): boolean {
    return !this.builtinAggregations.some((agg) => agg.value === value);
  }

  private substituteColumnRefs(expression: string, columnNames: string[], replacer: (name: string) => string): string {
    let result = expression.replace(/\[([^\]]+)\]/g, (_, name) => replacer(name.trim()));
    const sortedNames = [...columnNames].sort((a, b) => b.length - a.length);
    for (const name of sortedNames) {
      if (/[^A-Za-z0-9_]/.test(name)) continue;
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pattern = new RegExp(`(?<![\\w'"\\$])${escaped}(?![\\w'"(])`, 'g');
      result = result.replace(pattern, replacer(name));
    }
    return result;
  }

  private normalizeLogicalOps(expression: string): string {
    return expression.replace(/\bAND\b/gi, '&&').replace(/\bOR\b/gi, '||').replace(/\bNOT\b/gi, '!');
  }

  private buildRowEvaluator(expression: string, columnNames: string[]): (row: Record<string, string>) => unknown {
    const substituted = this.substituteColumnRefs(expression, columnNames, (name) => `__num(__row[${JSON.stringify(name)}])`);
    const normalized = this.normalizeLogicalOps(substituted);
    const body = `
      const __num = (v) => { const s = String(v ?? '').replace(/,/g, '').trim(); const n = Number(s); return Number.isFinite(n) ? n : (s === '' ? 0 : s); };
      const IF = (c, t, e) => (c ? t : e);
      const concat = (...a) => a.map((x) => String(x ?? '')).join('');
      const upper = (s) => String(s ?? '').toUpperCase();
      const lower = (s) => String(s ?? '').toLowerCase();
      const trim = (s) => String(s ?? '').trim();
      const length = (s) => String(s ?? '').length;
      const substr = (s, start, end) => String(s ?? '').substring(start, end);
      const replace = (s, find, repl) => String(s ?? '').split(String(find)).join(String(repl));
      const contains = (s, sub) => String(s ?? '').includes(String(sub));
      const startsWith = (s, p) => String(s ?? '').startsWith(String(p));
      const endsWith = (s, p) => String(s ?? '').endsWith(String(p));
      const year = (d) => { const x = new Date(d); return Number.isNaN(x.getTime()) ? 0 : x.getFullYear(); };
      const month = (d) => { const x = new Date(d); return Number.isNaN(x.getTime()) ? 0 : x.getMonth() + 1; };
      const day = (d) => { const x = new Date(d); return Number.isNaN(x.getTime()) ? 0 : x.getDate(); };
      const dayOfWeek = (d) => { const x = new Date(d); return Number.isNaN(x.getTime()) ? 0 : x.getDay(); };
      const abs = Math.abs, round = Math.round, ceil = Math.ceil, floor = Math.floor;
      const sqrt = Math.sqrt, log = Math.log, exp = Math.exp, pow = Math.pow;
      const min = (...a) => Math.min(...a), max = (...a) => Math.max(...a);
      return (${normalized});
    `;
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    return new Function('__row', body) as (row: Record<string, string>) => unknown;
  }

  private buildAggregationEvaluator(expression: string, columnNames: string[]): (rows: Record<string, string>[]) => number {
    const substituted = this.substituteColumnRefs(expression, columnNames, (name) => `__col(${JSON.stringify(name)})`);
    const normalized = this.normalizeLogicalOps(substituted);
    const body = `
      const __num = (v) => { const s = String(v ?? '').replace(/,/g, '').trim(); const n = Number(s); return Number.isFinite(n) ? n : 0; };
      const __col = (name) => __rows.map((r) => __num(r[name]));
      const sum = (a) => a.reduce((acc, v) => acc + (typeof v === 'number' ? v : 0), 0);
      const avg = (a) => a.length ? sum(a) / a.length : 0;
      const count = (a) => Array.isArray(a) ? a.length : __rows.length;
      const distinctCount = (a) => new Set(a).size;
      const min = (a) => a.length ? Math.min(...a) : 0;
      const max = (a) => a.length ? Math.max(...a) : 0;
      const median = (a) => percentile(a, 50);
      const percentile = (a, p) => {
        if (!a.length) return 0;
        const s = [...a].sort((x, y) => x - y);
        const rank = (p / 100) * (s.length - 1);
        const lo = Math.floor(rank), hi = Math.ceil(rank);
        return lo === hi ? s[lo] : s[lo] + (s[hi] - s[lo]) * (rank - lo);
      };
      const first = (a) => a[0];
      const last = (a) => a[a.length - 1];
      const range = (a) => max(a) - min(a);
      const abs = Math.abs, round = Math.round, ceil = Math.ceil, floor = Math.floor;
      const sqrt = Math.sqrt, log = Math.log, exp = Math.exp, pow = Math.pow;
      const IF = (c, t, e) => (c ? t : e);
      return Number(${normalized});
    `;
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    return new Function('__rows', body) as (rows: Record<string, string>[]) => number;
  }

  private loadDatasetFormulas(fileName: string): DatasetFormulas {
    try {
      const raw = window.localStorage.getItem(SelfServiceVisualizationComponent.DATASET_FORMULAS_STORAGE_KEY);
      const all = raw ? JSON.parse(raw) : {};
      const entry = all?.[fileName];
      return {
        computedColumns: Array.isArray(entry?.computedColumns) ? entry.computedColumns : [],
        rowFilter: typeof entry?.rowFilter === 'string' ? entry.rowFilter : '',
        customAggregations: Array.isArray(entry?.customAggregations) ? entry.customAggregations : [],
      };
    } catch {
      return { computedColumns: [], rowFilter: '', customAggregations: [] };
    }
  }

  private persistDatasetFormulas(): void {
    if (!this.currentFileName) return;
    try {
      const raw = window.localStorage.getItem(SelfServiceVisualizationComponent.DATASET_FORMULAS_STORAGE_KEY);
      const all = raw ? JSON.parse(raw) : {};
      all[this.currentFileName] = {
        computedColumns: this.computedColumns,
        rowFilter: this.rowFilter,
        customAggregations: this.customAggregations,
      };
      window.localStorage.setItem(
        SelfServiceVisualizationComponent.DATASET_FORMULAS_STORAGE_KEY,
        JSON.stringify(all),
      );
    } catch {
      this.errorMessage = 'Unable to save formulas locally.';
    }
  }

  private applyDatasetFormulas(): void {
    this.newColumnError = '';
    this.rowFilterError = '';

    if (!this.rawDataset) {
      this.dataset = undefined;
      return;
    }

    const baseColumns = this.rawDataset.columns.map((column) => ({ ...column }));
    let workingRows: Record<string, string>[] = this.rawDataset.rows.map((row) => ({ ...row }));
    const allColumns = [...baseColumns];

    for (const computed of this.computedColumns) {
      try {
        const evaluator = this.buildRowEvaluator(computed.expression, allColumns.map((c) => c.name));
        let inferredType: ColumnType = 'number';
        workingRows = workingRows.map((row) => {
          const value = evaluator(row);
          if (typeof value === 'number' && !Number.isFinite(value)) {
            return { ...row, [computed.name]: '' };
          }
          if (typeof value !== 'number') {
            inferredType = 'string';
          }
          return { ...row, [computed.name]: value === null || value === undefined ? '' : String(value) };
        });
        allColumns.push({ name: computed.name, type: inferredType });
      } catch (error) {
        this.newColumnError = `Failed to evaluate "${computed.name}": ${error instanceof Error ? error.message : 'unknown error'}`;
      }
    }

    if (this.rowFilter.trim()) {
      try {
        const filterFn = this.buildRowEvaluator(this.rowFilter, allColumns.map((c) => c.name));
        workingRows = workingRows.filter((row) => !!filterFn(row));
      } catch (error) {
        this.rowFilterError = `Row filter error: ${error instanceof Error ? error.message : 'unknown error'}`;
      }
    }

    this.dataset = {
      fileName: this.rawDataset.fileName,
      sourceType: this.rawDataset.sourceType,
      columns: allColumns,
      rows: workingRows,
    };
  }

  private getValidationMessage(): string {
    if (!this.isMappingComplete || !this.dataset) {
      return '';
    }

    const numericMappings = this.getRequiredNumericMappings();
    const invalidMapping = numericMappings.find((key) => {
      const columnName = this.mapping[key];
      return !!columnName && this.getColumnType(columnName) !== 'number';
    });

    if (!invalidMapping) {
      return '';
    }

    return `${this.mappingLabel(invalidMapping)} must be mapped to a numeric column for ${this.selectedChart.label}.`;
  }

  private getRequiredNumericMappings(): MappingKey[] {
    const previewKind = this.selectedChart?.previewKind;
    if (previewKind === 'table') {
      return [];
    }
    if (previewKind === 'scatter' || previewKind === 'bubble' || previewKind === 'gantt') {
      return ['xAxis', 'yAxis'];
    }
    if (this.selectedChart?.requiredMappings.includes('value')) {
      return ['value'];
    }
    return ['yAxis'];
  }

  private getColumnType(columnName: string): ColumnType | undefined {
    return this.dataset?.columns.find((column) => column.name === columnName)?.type;
  }

  private isNumeric(value: string): boolean {
    return Number.isFinite(Number(value.replace(/,/g, '').trim()));
  }

  private isBoolean(value: string): boolean {
    return ['true', 'false', 'yes', 'no', '0', '1'].includes(value.toLowerCase());
  }

  isEChartsCard(card: DashboardCard): boolean {
    const kind = this.chartTypes.find((t) => t.value === card.chart.chartType)?.previewKind;
    return kind !== 'kpi' && kind !== 'table';
  }

  isKpiCard(card: DashboardCard): boolean {
    return this.chartTypes.find((t) => t.value === card.chart.chartType)?.previewKind === 'kpi';
  }

  isTableCard(card: DashboardCard): boolean {
    return this.chartTypes.find((t) => t.value === card.chart.chartType)?.previewKind === 'table';
  }

  get eChartsDashboardCards(): DashboardCard[] {
    return this.dashboardCards.filter((card) => this.isEChartsCard(card));
  }

  getKpiDisplay(card: DashboardCard): {
    label: string;
    value: string;
    aggregation: string;
    comparisonText: string;
    comparisonDirection: 'up' | 'down' | 'flat';
  } {
    const style = this.normalizeStyle(card.chart.style);
    const dataset = this.getFilteredDatasetForCard(card);
    const valueColumn = card.chart.mapping.value || '';
    const aggregation = card.chart.aggregation || 'sum';
    const numbers = dataset.rows.map((row) => this.toNumber(row[valueColumn]));
    const raw = this.aggregateValues(numbers, aggregation);
    const value = this.formatNumber(raw, style);

    let comparisonText = '';
    let comparisonDirection: 'up' | 'down' | 'flat' = 'flat';
    if (style.comparisonValue != null && Number.isFinite(style.comparisonValue)) {
      const target = Number(style.comparisonValue);
      const delta = raw - target;
      const pct = target !== 0 ? (delta / target) * 100 : 0;
      comparisonDirection = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
      const sign = delta > 0 ? '+' : '';
      comparisonText = `${sign}${pct.toFixed(1)}% vs ${this.formatNumber(target, style)}`;
    }

    return {
      label: style.titleOverride || valueColumn || 'KPI',
      value,
      aggregation: String(aggregation),
      comparisonText,
      comparisonDirection,
    };
  }

  getTableDisplay(card: DashboardCard): {
    columns: DatasetColumn[];
    rows: Record<string, string>[];
  } {
    const style = this.normalizeStyle(card.chart.style);
    const dataset = this.getFilteredDatasetForCard(card);
    const limit = Math.max(1, Math.floor(style.tableRowLimit || 50));
    return {
      columns: dataset.columns,
      rows: dataset.rows.slice(0, limit),
    };
  }

  private renderDashboardDraft(): void {
    const refs = this.dashboardChartRefs?.toArray() || [];
    const cards = this.dashboardCards;
    const echartsCards = this.eChartsDashboardCards;
    const visibleItemIds = new Set(cards.map((card) => card.item.id));

    this.dashboardCharts.forEach((chart, itemId) => {
      if (!visibleItemIds.has(itemId)) {
        chart.dispose();
        this.dashboardCharts.delete(itemId);
      }
    });

    refs.forEach((ref, index) => {
      const card = echartsCards[index];
      if (!card) {
        return;
      }

      let chart = this.dashboardCharts.get(card.item.id);
      if (chart && chart.getDom() !== ref.nativeElement) {
        chart.dispose();
        this.dashboardCharts.delete(card.item.id);
        chart = undefined;
      }

      chart = chart || echarts.init(ref.nativeElement);
      this.dashboardCharts.set(card.item.id, chart);

      const dataset = this.getFilteredDatasetForCard(card);
      const style = this.normalizeStyle(card.chart.style);
      const titleText = style.titleOverride || card.chart.name || '';

      this.currentShapeOptions = this.getShapeOptionsFromChart(card.chart);
      const option = this.buildChartOption(
        card.chart.chartType,
        card.chart.mapping,
        card.chart.aggregation || 'sum',
        dataset,
        style,
        card.chart.seriesField || '',
        titleText,
      );
      this.currentShapeOptions = null;

      chart.setOption(
        option,
        true,
      );
      chart.resize();

      chart.off('click');
      chart.on('click', (params: unknown) => this.onDashboardChartClick(card, params as { name?: string }));
    });
  }

  private onDashboardChartClick(sourceCard: DashboardCard, params: { name?: string }): void {
    const filterKey = this.getEffectiveFilterKey(sourceCard);
    if (!filterKey) return;
    const filterValue = String(params?.name ?? '').trim();
    if (!filterValue) return;
    this.toggleCrossFilterValue(sourceCard, filterKey, filterValue);
  }

  onTableRowClick(sourceCard: DashboardCard, row: Record<string, string>): void {
    const filterKey = this.getEffectiveFilterKey(sourceCard);
    if (!filterKey) return;
    const raw = row[filterKey];
    if (raw === undefined || raw === null || String(raw).trim() === '') return;
    this.toggleCrossFilterValue(sourceCard, filterKey, String(raw));
  }

  private toggleCrossFilterValue(sourceCard: DashboardCard, filterKey: string, value: string): void {
    const sourceChartId = sourceCard.chart.id;
    const existing = this.activeCrossFilters.get(sourceChartId);
    if (existing && existing.filterKey === filterKey) {
      const idx = existing.filterValues.indexOf(value);
      if (idx >= 0) {
        existing.filterValues.splice(idx, 1);
        if (existing.filterValues.length === 0) {
          this.activeCrossFilters.delete(sourceChartId);
        }
      } else {
        existing.filterValues.push(value);
      }
    } else {
      this.activeCrossFilters.set(sourceChartId, {
        sourceChartId,
        sourceItemId: sourceCard.item.id,
        filterKey,
        filterValues: [value],
      });
    }
    this.scheduleDashboardRender();
  }

  clearCrossFilterFromSource(sourceChartId: string): void {
    this.activeCrossFilters.delete(sourceChartId);
    this.scheduleDashboardRender();
  }

  clearCrossFilterValue(sourceChartId: string, value: string): void {
    const filter = this.activeCrossFilters.get(sourceChartId);
    if (!filter) return;
    const idx = filter.filterValues.indexOf(value);
    if (idx < 0) return;
    filter.filterValues.splice(idx, 1);
    if (filter.filterValues.length === 0) {
      this.activeCrossFilters.delete(sourceChartId);
    }
    this.scheduleDashboardRender();
  }

  clearAllCrossFilters(): void {
    this.activeCrossFilters.clear();
    this.scheduleDashboardRender();
  }

  get hasActiveCrossFilters(): boolean {
    return this.activeCrossFilters.size > 0;
  }

  getEffectiveFilterKey(card: DashboardCard): string {
    return (card.item.filterKeyOverride && card.item.filterKeyOverride.trim())
      || card.chart.filterKey
      || '';
  }

  getListenerCardItemIds(sourceCard: DashboardCard): string[] {
    if (Array.isArray(sourceCard.item.listenerItemIds)) {
      return sourceCard.item.listenerItemIds;
    }
    const sourceListenerWidgetIds = new Set(
      this.mergeListenerWidgetIds(
        sourceCard.chart.filterListener || [],
        sourceCard.chart.filterListenerCustom,
        this.buildWidgetId(sourceCard.chart.id),
      ),
    );
    return this.dashboardCards
      .filter((c) => c.item.id !== sourceCard.item.id
        && sourceListenerWidgetIds.has(this.buildWidgetId(c.chart.id)))
      .map((c) => c.item.id);
  }

  getActiveFiltersForCard(card: DashboardCard): Array<{
    sourceChartId: string;
    sourceLabel: string;
    filterKey: string;
    values: string[];
    isSelf: boolean;
  }> {
    const result: Array<{
      sourceChartId: string;
      sourceLabel: string;
      filterKey: string;
      values: string[];
      isSelf: boolean;
    }> = [];

    for (const filter of this.activeCrossFilters.values()) {
      const isSelf = filter.sourceChartId === card.chart.id && filter.sourceItemId === card.item.id;
      if (isSelf) {
        result.push({
          sourceChartId: filter.sourceChartId,
          sourceLabel: 'This component',
          filterKey: filter.filterKey,
          values: [...filter.filterValues],
          isSelf: true,
        });
        continue;
      }

      const sourceCard = this.dashboardCards.find((c) => c.chart.id === filter.sourceChartId);
      if (!sourceCard) continue;
      const listeners = this.getListenerCardItemIds(sourceCard);
      if (!listeners.includes(card.item.id)) continue;
      if (!card.chart.dataset.columns.some((col) => col.name === filter.filterKey)) continue;

      result.push({
        sourceChartId: filter.sourceChartId,
        sourceLabel: sourceCard.chart.name,
        filterKey: filter.filterKey,
        values: [...filter.filterValues],
        isSelf: false,
      });
    }
    return result;
  }

  toggleListenerEditor(itemId: string): void {
    this.expandedListenerEditor = this.expandedListenerEditor === itemId ? null : itemId;
  }

  setItemFilterKey(item: DashboardDraftItem, value: string): void {
    const trimmed = (value || '').trim();
    this.dashboardItems = this.dashboardItems.map((current) =>
      current.id === item.id ? { ...current, filterKeyOverride: trimmed || undefined } : current,
    );
    this.activeCrossFilters.delete(item.chartId);
    this.persistDashboardDraft(this.dashboardItems);
    this.markDraft();
    this.updateDashboardConfig();
    this.scheduleDashboardRender();
  }

  isItemListener(sourceItem: DashboardDraftItem, candidateItemId: string): boolean {
    const sourceCard = this.dashboardCards.find((c) => c.item.id === sourceItem.id);
    if (!sourceCard) return false;
    return this.getListenerCardItemIds(sourceCard).includes(candidateItemId);
  }

  toggleItemListener(sourceItem: DashboardDraftItem, candidateItemId: string): void {
    const sourceCard = this.dashboardCards.find((c) => c.item.id === sourceItem.id);
    if (!sourceCard) return;
    const currentListeners = this.getListenerCardItemIds(sourceCard);
    const isListener = currentListeners.includes(candidateItemId);
    const next = isListener
      ? currentListeners.filter((id) => id !== candidateItemId)
      : [...currentListeners, candidateItemId];
    this.dashboardItems = this.dashboardItems.map((current) =>
      current.id === sourceItem.id ? { ...current, listenerItemIds: next } : current,
    );
    this.persistDashboardDraft(this.dashboardItems);
    this.markDraft();
    this.updateDashboardConfig();
    this.scheduleDashboardRender();
  }

  resetItemListeners(sourceItem: DashboardDraftItem): void {
    this.dashboardItems = this.dashboardItems.map((current) =>
      current.id === sourceItem.id
        ? { ...current, listenerItemIds: undefined, filterKeyOverride: undefined }
        : current,
    );
    this.activeCrossFilters.delete(sourceItem.chartId);
    this.persistDashboardDraft(this.dashboardItems);
    this.markDraft();
    this.updateDashboardConfig();
    this.scheduleDashboardRender();
  }

  private getFilteredDatasetForCard(card: DashboardCard): UploadedDataset {
    let dataset = card.chart.dataset;

    for (const filter of this.activeCrossFilters.values()) {
      if (filter.sourceChartId === card.chart.id && filter.sourceItemId === card.item.id) {
        continue;
      }

      const sourceCard = this.dashboardCards.find((c) => c.chart.id === filter.sourceChartId);
      if (!sourceCard) continue;

      const listeners = this.getListenerCardItemIds(sourceCard);
      if (!listeners.includes(card.item.id)) continue;
      if (!dataset.columns.some((col) => col.name === filter.filterKey)) continue;

      dataset = {
        ...dataset,
        rows: dataset.rows.filter((row) => filter.filterValues.includes(row[filter.filterKey])),
      };
    }

    for (const filter of this.dashboardGlobalFilters) {
      const selected = this.activeGlobalFilters[filter.key];
      if (!selected || selected.length === 0) continue;
      if (!dataset.columns.some((column) => column.name === filter.key)) continue;
      dataset = {
        ...dataset,
        rows: dataset.rows.filter((row) => selected.includes(row[filter.key])),
      };
    }

    return dataset;
  }

  private scheduleDashboardRender(): void {
    if (this.dashboardRenderTimer) {
      clearTimeout(this.dashboardRenderTimer);
    }

    this.dashboardRenderTimer = setTimeout(() => {
      requestAnimationFrame(() => this.renderDashboardDraft());
    }, 50);
  }

  // Mat-stepper keeps all step contents mounted (just hides inactive ones).
  // When the user navigates to the Arrange step, the chart <div> elements were
  // previously hidden with 0×0 dimensions, so ECharts couldn't measure them.
  // The QueryList.changes subscription doesn't fire because the refs already
  // existed. So when we arrive on Arrange (last step), force-resize existing
  // chart instances and re-render. We also wait past mat-stepper's animation
  // (~225ms) before measuring.
  onDashboardStepChange(selectedIndex: number): void {
    // Arrange is the 4th step (index 3). Only act when entering it.
    if (selectedIndex !== 3) {
      return;
    }
    setTimeout(() => {
      this.dashboardCharts.forEach((chart) => chart.resize());
      this.renderDashboardDraft();
    }, 260);
  }

  private updateDashboardConfig(): void {
    const config = this.buildDashboardConfig();
    this.generatedDashboardConfig = this.dashboardItems.length
      ? JSON.stringify(config, null, 2)
      : '';
  }

  private handleResize = (): void => {
    this.chart?.resize();
    this.dashboardCharts.forEach((chart) => chart.resize());
  };
}

