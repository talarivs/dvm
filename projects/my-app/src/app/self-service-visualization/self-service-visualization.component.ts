import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  OnInit,
  OnDestroy,
  QueryList,
  ViewChild,
  ViewChildren,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import * as echarts from 'echarts';

type SupportedChartType = 'bar-chart' | 'line-chart' | 'pie-chart' | 'donut-chart' | 'scatter-plot';
type ColumnType = 'string' | 'number' | 'date' | 'boolean' | 'empty';
type MappingKey = 'xAxis' | 'yAxis' | 'category' | 'value';
type SupportedFileType = 'csv' | 'excel';
type AggregationType = 'sum' | 'avg' | 'count' | 'min' | 'max';

interface DatasetColumn {
  name: string;
  type: ColumnType;
}

interface ChartTypeOption {
  label: string;
  value: SupportedChartType;
  requiredMappings: MappingKey[];
}

interface UploadedDataset {
  fileName: string;
  sourceType: SupportedFileType;
  columns: DatasetColumn[];
  rows: Record<string, string>[];
}

interface SavedSelfServiceChart {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  chartType: SupportedChartType;
  aggregation: AggregationType;
  mapping: Partial<Record<MappingKey, string>>;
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
}

interface DashboardDraftState {
  name: string;
  items: DashboardDraftItem[];
}

interface SavedSelfServiceDashboard {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  items: DashboardDraftItem[];
  config: Record<string, unknown>;
}

interface DashboardCard {
  item: DashboardDraftItem;
  chart: SavedSelfServiceChart;
}

@Component({
  selector: 'app-self-service-visualization',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './self-service-visualization.component.html',
  styleUrl: './self-service-visualization.component.scss',
})
export class SelfServiceVisualizationComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('chartPreview', { static: false })
  chartPreview?: ElementRef<HTMLDivElement>;
  @ViewChildren('dashboardChart')
  dashboardChartRefs?: QueryList<ElementRef<HTMLDivElement>>;

  private static readonly SAVED_CHARTS_STORAGE_KEY = 'dvm.selfService.savedCharts';
  private static readonly DASHBOARD_DRAFT_STORAGE_KEY = 'dvm.selfService.dashboardDraft';
  private static readonly SAVED_DASHBOARDS_STORAGE_KEY = 'dvm.selfService.savedDashboards';

  readonly chartTypes: ChartTypeOption[] = [
    { label: 'Bar Chart', value: 'bar-chart', requiredMappings: ['xAxis', 'yAxis'] },
    { label: 'Line Chart', value: 'line-chart', requiredMappings: ['xAxis', 'yAxis'] },
    { label: 'Pie Chart', value: 'pie-chart', requiredMappings: ['category', 'value'] },
    { label: 'Donut Chart', value: 'donut-chart', requiredMappings: ['category', 'value'] },
    { label: 'Scatter Plot', value: 'scatter-plot', requiredMappings: ['xAxis', 'yAxis'] },
  ];

  readonly maxPreviewRows = 5;
  readonly maxRowsForPoc = 10000;
  readonly aggregations: Array<{ label: string; value: AggregationType }> = [
    { label: 'Sum', value: 'sum' },
    { label: 'Average', value: 'avg' },
    { label: 'Count', value: 'count' },
    { label: 'Minimum', value: 'min' },
    { label: 'Maximum', value: 'max' },
  ];

  selectedChartType: SupportedChartType = 'bar-chart';
  selectedAggregation: AggregationType = 'sum';
  dataset?: UploadedDataset;
  mapping: Partial<Record<MappingKey, string>> = {};
  chartName = '';
  filterKey = '';
  filterListener: string[] = [];
  filterListenerCustom: string[] = [];
  filterListenerCustomText = '';
  dashboardName = 'Untitled dashboard';
  savedCharts: SavedSelfServiceChart[] = [];
  savedDashboards: SavedSelfServiceDashboard[] = [];
  dashboardItems: DashboardDraftItem[] = [];
  activeSavedChartId = '';
  activeSavedDashboardId = '';
  errorMessage = '';
  validationMessage = '';
  saveMessage = '';
  generatedConfig = '';
  generatedDashboardConfig = '';

  private chart?: echarts.ECharts;
  private dashboardCharts = new Map<string, echarts.ECharts>();
  private dashboardRenderTimer?: ReturnType<typeof setTimeout>;
  private activeFilter: { sourceChartId: string; filterKey: string; filterValue: string } | null = null;

  get selectedChart(): ChartTypeOption {
    return this.chartTypes.find((item) => item.value === this.selectedChartType) || this.chartTypes[0];
  }

  get hasDataset(): boolean {
    return !!this.dataset?.rows.length && !!this.dataset?.columns.length;
  }

  get previewRows(): Record<string, string>[] {
    return this.dataset?.rows.slice(0, this.maxPreviewRows) || [];
  }

  get isMappingComplete(): boolean {
    if (!this.hasDataset) {
      return false;
    }

    return this.selectedChart.requiredMappings.every((key) => !!this.mapping[key]);
  }

  get canRenderPreview(): boolean {
    return this.isMappingComplete && !this.validationMessage;
  }

  get showAggregationControl(): boolean {
    return this.selectedChartType !== 'scatter-plot';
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

  get numericColumns(): DatasetColumn[] {
    return (this.dataset?.columns || []).filter((column) => column.type === 'number');
  }

  get categoryColumns(): DatasetColumn[] {
    return (this.dataset?.columns || []).filter((column) => column.type !== 'empty');
  }

  get availableListenerCharts(): SavedSelfServiceChart[] {
    return this.savedCharts;
  }

  get sourceCategoryColumn(): string {
    if (this.selectedChartType === 'pie-chart' || this.selectedChartType === 'donut-chart') {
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
        warnings.push(`"${listener.name}" has no "${this.filterKey}" column — filter will no-op.`);
      }
    }
    return warnings;
  }

  ngOnInit(): void {
    this.loadSavedCharts();
    this.loadSavedDashboards();
    this.loadDashboardDraft();
    this.updateDashboardConfig();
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
    if (this.dashboardRenderTimer) {
      clearTimeout(this.dashboardRenderTimer);
    }
    this.chart?.dispose();
    this.dashboardCharts.forEach((chart) => chart.dispose());
    this.dashboardCharts.clear();
  }

  onChartTypeChange(): void {
    this.mapping = {};
    this.errorMessage = '';
    this.validationMessage = '';
    this.saveMessage = '';
    this.generatedConfig = '';
    this.chart?.clear();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    this.errorMessage = '';
    this.validationMessage = '';
    this.saveMessage = '';
    this.generatedConfig = '';
    this.filterKey = '';
    this.filterListener = [];
    this.filterListenerCustom = [];
    this.filterListenerCustomText = '';
    this.chart?.clear();

    if (!file) {
      return;
    }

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
        if (fileType === 'csv') {
          const text = String(reader.result || '');
          this.dataset = this.createDatasetFromRows(this.parseCsvRows(text), file.name, 'csv');
        } else {
          const XLSX = await import('xlsx');
          this.dataset = this.parseExcelDataset(XLSX, reader.result as ArrayBuffer, file.name);
        }
        this.mapping = this.createDefaultMapping();
        this.activeSavedChartId = '';
        this.chartName = this.createDefaultChartName(file.name);
        this.autoDefaultFilterKey();
        this.renderPreview();
      } catch (error) {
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

  saveChart(): void {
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
      chartType: this.selectedChartType,
      aggregation: this.selectedAggregation,
      mapping: { ...this.mapping },
      filterKey: this.filterKey,
      filterListener: [...this.filterListener],
      filterListenerCustom: [...this.filterListenerCustom],
      dataset: this.cloneDataset(this.dataset),
      config,
    };

    const nextCharts = existing
      ? this.savedCharts.map((chart) => chart.id === existing.id ? savedChart : chart)
      : [savedChart, ...this.savedCharts];

    if (this.persistSavedCharts(nextCharts)) {
      this.savedCharts = nextCharts;
      this.activeSavedChartId = savedChart.id;
      this.generatedConfig = JSON.stringify(config, null, 2);
      this.saveMessage = existing ? 'Chart updated locally.' : 'Chart saved locally.';
      this.updateDashboardConfig();
    }
  }

  loadSavedChart(chart: SavedSelfServiceChart): void {
    this.errorMessage = '';
    this.validationMessage = '';
    this.saveMessage = '';
    this.activeSavedChartId = chart.id;
    this.chartName = chart.name;
    this.selectedChartType = chart.chartType;
    this.selectedAggregation = chart.aggregation || 'sum';
    this.mapping = { ...chart.mapping };
    this.filterKey = chart.filterKey || '';
    this.filterListener = Array.isArray(chart.filterListener) ? [...chart.filterListener] : [];
    this.filterListenerCustom = Array.isArray(chart.filterListenerCustom) ? [...chart.filterListenerCustom] : [];
    this.filterListenerCustomText = this.filterListenerCustom.join(', ');
    this.dataset = this.cloneDataset(chart.dataset);

    queueMicrotask(() => this.renderPreview());
  }

  deleteSavedChart(chart: SavedSelfServiceChart, event?: Event): void {
    event?.stopPropagation();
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
  }

  startNewChart(): void {
    this.selectedChartType = 'bar-chart';
    this.selectedAggregation = 'sum';
    this.dataset = undefined;
    this.mapping = {};
    this.chartName = '';
    this.filterKey = '';
    this.filterListener = [];
    this.filterListenerCustom = [];
    this.filterListenerCustomText = '';
    this.activeSavedChartId = '';
    this.errorMessage = '';
    this.validationMessage = '';
    this.saveMessage = '';
    this.generatedConfig = '';
    this.chart?.clear();
  }

  addActiveChartToDashboard(): void {
    const chart = this.activeSavedChart;
    if (!chart) {
      this.saveMessage = 'Select or save a chart before adding it to the dashboard draft.';
      return;
    }

    this.dashboardItems = [
      ...this.dashboardItems,
      {
        id: this.createId(),
        chartId: chart.id,
        addedAt: new Date().toISOString(),
      },
    ];

    if (this.persistDashboardDraft(this.dashboardItems)) {
      this.activeSavedDashboardId = '';
      this.updateDashboardConfig();
      this.saveMessage = 'Chart added to dashboard draft.';
      this.scheduleDashboardRender();
    }
  }

  removeDashboardItem(item: DashboardDraftItem): void {
    this.dashboardItems = this.dashboardItems.filter((current) => current.id !== item.id);
    this.persistDashboardDraft(this.dashboardItems);
    this.dashboardCharts.get(item.id)?.dispose();
    this.dashboardCharts.delete(item.id);
    this.activeSavedDashboardId = '';
    this.updateDashboardConfig();
    this.scheduleDashboardRender();
  }

  clearDashboardDraft(): void {
    this.dashboardItems = [];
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
    this.persistDashboardDraft(this.dashboardItems);
    this.dashboardCharts.forEach((chart) => chart.dispose());
    this.dashboardCharts.clear();
    this.updateDashboardConfig();
    this.saveMessage = 'Ready for a new dashboard.';
  }

  onDashboardNameChange(): void {
    this.activeSavedDashboardId = '';
    this.persistDashboardDraft(this.dashboardItems);
    this.updateDashboardConfig();
  }

  saveDashboard(): void {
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
    const hasDuplicateName = matchingDashboards.some((dashboard) => dashboard.id !== this.activeSavedDashboardId);
    let itemsToSave = this.dashboardItems.map((item) => ({ ...item }));

    if (existing && hasDuplicateName) {
      const shouldMerge = window.confirm(
        `A dashboard named "${dashboardName}" already exists. Add these charts to the existing dashboard?`,
      );

      if (!shouldMerge) {
        this.saveMessage = 'Dashboard save cancelled.';
        return;
      }

      const existingItems = matchingDashboards.reduce<DashboardDraftItem[]>(
        (items, dashboard) => this.mergeDashboardItems(items, dashboard.items),
        [],
      );
      itemsToSave = this.mergeDashboardItems(existingItems, this.dashboardItems);
      this.dashboardItems = itemsToSave.map((item) => ({ ...item }));
      this.activeSavedDashboardId = existing.id;
      this.persistDashboardDraft(this.dashboardItems);
    }

    const savedDashboard: SavedSelfServiceDashboard = {
      id: existing?.id || this.createId(),
      name: dashboardName,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
      items: itemsToSave,
      config: this.buildDashboardConfigFromItems(dashboardName, itemsToSave),
    };

    const nextDashboards = existing
      ? [
          savedDashboard,
          ...this.savedDashboards.filter((dashboard) => (
            dashboard.id !== existing.id
            && this.normalizeDashboardName(dashboard.name) !== this.normalizeDashboardName(dashboardName)
          )),
        ]
      : [savedDashboard, ...this.savedDashboards];

    if (this.persistSavedDashboards(nextDashboards)) {
      this.savedDashboards = nextDashboards;
      this.activeSavedDashboardId = savedDashboard.id;
      this.generatedDashboardConfig = JSON.stringify(savedDashboard.config, null, 2);
      this.saveMessage = hasDuplicateName
        ? 'Charts added to the existing dashboard locally.'
        : existing ? 'Existing dashboard updated locally.' : 'Dashboard saved locally.';
      this.scheduleDashboardRender();
    }
  }

  loadSavedDashboard(dashboard: SavedSelfServiceDashboard): void {
    this.errorMessage = '';
    this.validationMessage = '';
    this.saveMessage = '';
    this.activeSavedDashboardId = dashboard.id;
    this.dashboardName = dashboard.name;
    this.dashboardItems = dashboard.items.map((item) => ({ ...item }));
    this.persistDashboardDraft(this.dashboardItems);
    this.updateDashboardConfig();
    this.scheduleDashboardRender();
  }

  deleteSavedDashboard(dashboard: SavedSelfServiceDashboard, event?: Event): void {
    event?.stopPropagation();
    const nextDashboards = this.savedDashboards.filter((item) => item.id !== dashboard.id);

    if (this.persistSavedDashboards(nextDashboards)) {
      this.savedDashboards = nextDashboards;
      if (this.activeSavedDashboardId === dashboard.id) {
        this.activeSavedDashboardId = '';
      }
      this.saveMessage = 'Saved dashboard deleted.';
    }
  }

  resolveDashboardChart(item: DashboardDraftItem): SavedSelfServiceChart | undefined {
    return this.savedCharts.find((chart) => chart.id === item.chartId);
  }

  trackDashboardCard(_index: number, card: DashboardCard): string {
    return card.item.id;
  }

  mappingLabel(key: MappingKey): string {
    const labels: Record<MappingKey, string> = {
      xAxis: 'X-axis',
      yAxis: 'Y-axis / value',
      category: 'Category',
      value: 'Value',
    };

    return labels[key];
  }

  columnsForMapping(key: MappingKey): DatasetColumn[] {
    if (key === 'yAxis' || key === 'value') {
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
      rows.map((row) => row.map((cell) => String(cell ?? '').trim())),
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

  private createDefaultMapping(): Partial<Record<MappingKey, string>> {
    const firstCategory = this.categoryColumns[0]?.name;
    const firstNumber = this.numericColumns[0]?.name;

    if (this.selectedChart.requiredMappings.includes('category')) {
      return {
        category: firstCategory,
        value: firstNumber,
      };
    }

    return {
      xAxis: firstCategory,
      yAxis: firstNumber,
    };
  }

  private renderPreview(): void {
    if (!this.chartPreview?.nativeElement || !this.dataset) {
      return;
    }

    this.validationMessage = this.getValidationMessage();

    if (!this.isMappingComplete || this.validationMessage) {
      this.generatedConfig = '';
      this.chart?.clear();
      return;
    }

    if (!this.chart) {
      this.chart = echarts.init(this.chartPreview.nativeElement);
    }

    const config = this.buildGeneratedConfig();
    const option = this.buildChartOption(
      this.selectedChartType,
      this.mapping,
      this.selectedAggregation,
      this.dataset,
    );
    this.generatedConfig = JSON.stringify(config, null, 2);
    this.chart.setOption(option, true);
  }

  private buildGeneratedConfig(): Record<string, unknown> {
    const widgetId = this.buildWidgetId(this.activeSavedChartId || this.createId());
    return {
      widgetId,
      type: this.selectedChartType,
      title: `${this.selectedChart.label} from ${this.dataset?.fileName || 'uploaded data'}`,
      dataSource: 'uploaded-file',
      sourceType: this.dataset?.sourceType,
      rowCount: this.dataset?.rows.length || 0,
      mapping: this.mapping,
      aggregation: this.selectedChartType === 'scatter-plot' ? undefined : this.selectedAggregation,
      transform: this.selectedChartType === 'scatter-plot' ? 'raw-points' : `${this.selectedAggregation}-by-category`,
      filterKey: this.filterKey,
      filterListener: this.mergeListenerWidgetIds(this.filterListener, this.filterListenerCustom, widgetId),
    };
  }

  private buildWidgetId(chartId: string): string {
    return chartId.startsWith('widget-') ? chartId : `widget-${chartId}`;
  }

  private buildWidgetEntry(chart: SavedSelfServiceChart): Record<string, unknown> {
    const widgetId = this.buildWidgetId(chart.id);
    const filterListener = this.mergeListenerWidgetIds(
      chart.filterListener || [],
      chart.filterListenerCustom,
      widgetId,
    );

    const base: Record<string, unknown> = {
      widgetId,
      type: chart.chartType,
      title: chart.name,
      class: 'col-12 col-md-6 col-sm-12 col-lg-4',
      filterKey: chart.filterKey || '',
      filterListener,
      isMultiSelect: true,
      chartConfig: { colorSyncEnabled: true },
      inlineData: chart.dataset.rows,
    };

    if (chart.chartType === 'bar-chart' || chart.chartType === 'line-chart') {
      return {
        ...base,
        categoryKey: chart.mapping.xAxis,
        valueKey: chart.mapping.yAxis,
        xAxis: chart.mapping.xAxis,
        aggregation: chart.aggregation,
      };
    }

    if (chart.chartType === 'pie-chart' || chart.chartType === 'donut-chart') {
      return {
        ...base,
        categoryKey: chart.mapping.category,
        valueKey: chart.mapping.value,
        aggregation: chart.aggregation,
      };
    }

    return {
      ...base,
      xAxis: chart.mapping.xAxis,
      yAxis: chart.mapping.yAxis,
    };
  }

  private buildDashboardConfig(): Record<string, unknown> {
    return this.buildDashboardConfigFromItems(this.dashboardName, this.dashboardItems);
  }

  private buildDashboardConfigFromItems(
    dashboardName: string,
    items: DashboardDraftItem[],
  ): Record<string, unknown> {
    const widgets: Record<string, unknown>[] = [];

    items.forEach((item) => {
      const chart = this.resolveDashboardChart(item);
      if (!chart) {
        return;
      }
      widgets.push(this.buildWidgetEntry(chart));
    });

    const pageContent: Record<string, unknown>[] = [];
    for (let i = 0; i < widgets.length; i += 3) {
      pageContent.push({
        id: `row${pageContent.length + 1}`,
        columns: widgets.slice(i, i + 3),
      });
    }

    return {
      'dashboard-name': dashboardName.trim() || 'Untitled dashboard',
      screenFloating: true,
      enableEdit: true,
      pageContent,
    };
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
        return;
      }

      const state = draft as Partial<DashboardDraftState> | null;
      this.dashboardName = state?.name || this.dashboardName;
      this.dashboardItems = Array.isArray(state?.items) ? state.items : [];
    } catch {
      this.dashboardItems = [];
      this.errorMessage = 'Dashboard draft could not be loaded from this browser.';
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
  ): echarts.EChartsOption {
    if (chartType === 'pie-chart' || chartType === 'donut-chart') {
      return this.buildPieOption(chartType === 'donut-chart', mapping, aggregation, dataset);
    }

    if (chartType === 'scatter-plot') {
      return this.buildScatterOption(mapping, dataset);
    }

    return this.buildAxisChartOption(chartType === 'line-chart' ? 'line' : 'bar', mapping, aggregation, dataset);
  }

  private buildAxisChartOption(
    seriesType: 'bar' | 'line',
    mapping: Partial<Record<MappingKey, string>>,
    aggregation: AggregationType,
    dataset: UploadedDataset,
  ): echarts.EChartsOption {
    const xKey = mapping.xAxis || '';
    const yKey = mapping.yAxis || '';
    const aggregated = this.aggregateByCategory(dataset, xKey, yKey, aggregation);
    const categories = aggregated.map((item) => item.name);
    const values = aggregated.map((item) => item.value);

    return {
      tooltip: { trigger: 'axis' },
      grid: { left: 48, right: 24, top: 32, bottom: 48 },
      xAxis: { type: 'category', data: categories },
      yAxis: { type: 'value' },
      series: [{
        type: seriesType,
        data: values,
        smooth: seriesType === 'line',
        itemStyle: { color: seriesType === 'line' ? '#0f9f8f' : '#1f6feb' },
      }],
    };
  }

  private buildPieOption(
    isDonut: boolean,
    mapping: Partial<Record<MappingKey, string>>,
    aggregation: AggregationType,
    dataset: UploadedDataset,
  ): echarts.EChartsOption {
    const categoryKey = mapping.category || '';
    const valueKey = mapping.value || '';
    const aggregated = this.aggregateByCategory(dataset, categoryKey, valueKey, aggregation);

    return {
      tooltip: { trigger: 'item' },
      legend: { bottom: 0, type: 'scroll' },
      series: [{
        type: 'pie',
        radius: isDonut ? ['45%', '70%'] : '70%',
        center: ['50%', '45%'],
        data: aggregated,
      }],
    };
  }

  private buildScatterOption(
    mapping: Partial<Record<MappingKey, string>>,
    dataset: UploadedDataset,
  ): echarts.EChartsOption {
    const xKey = mapping.xAxis || '';
    const yKey = mapping.yAxis || '';
    const points = dataset.rows.map((row) => [
      this.toNumber(row[xKey]),
      this.toNumber(row[yKey]),
    ]);

    return {
      tooltip: { trigger: 'item' },
      grid: { left: 48, right: 24, top: 32, bottom: 48 },
      xAxis: { type: 'value', name: xKey },
      yAxis: { type: 'value', name: yKey },
      series: [{
        type: 'scatter',
        data: points,
        symbolSize: 10,
        itemStyle: { color: '#8657d6' },
      }],
    };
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
    const grouped = new Map<string, number[]>();

    dataset.rows.forEach((row) => {
      const category = row[categoryKey] || '(blank)';
      const values = grouped.get(category) || [];
      values.push(this.toNumber(row[valueKey]));
      grouped.set(category, values);
    });

    return Array.from(grouped.entries()).map(([name, values]) => ({
      name,
      value: this.aggregateValues(values, aggregation),
    }));
  }

  private aggregateValues(values: number[], aggregation: AggregationType): number {
    if (aggregation === 'count') {
      return values.length;
    }

    if (!values.length) {
      return 0;
    }

    if (aggregation === 'avg') {
      return values.reduce((sum, value) => sum + value, 0) / values.length;
    }

    if (aggregation === 'min') {
      return Math.min(...values);
    }

    if (aggregation === 'max') {
      return Math.max(...values);
    }

    return values.reduce((sum, value) => sum + value, 0);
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
    if (this.selectedChartType === 'scatter-plot') {
      return ['xAxis', 'yAxis'];
    }

    if (this.selectedChartType === 'pie-chart' || this.selectedChartType === 'donut-chart') {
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

  private renderDashboardDraft(): void {
    const refs = this.dashboardChartRefs?.toArray() || [];
    const cards = this.dashboardCards;
    const visibleItemIds = new Set(cards.map((card) => card.item.id));

    this.dashboardCharts.forEach((chart, itemId) => {
      if (!visibleItemIds.has(itemId)) {
        chart.dispose();
        this.dashboardCharts.delete(itemId);
      }
    });

    refs.forEach((ref, index) => {
      const card = cards[index];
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

      chart.setOption(
        this.buildChartOption(
          card.chart.chartType,
          card.chart.mapping,
          card.chart.aggregation || 'sum',
          dataset,
        ),
        true,
      );
      chart.resize();

      chart.off('click');
      chart.on('click', (params: unknown) => this.onDashboardChartClick(card.chart, params as { name?: string }));
    });
  }

  private onDashboardChartClick(sourceChart: SavedSelfServiceChart, params: { name?: string }): void {
    if (!sourceChart.filterKey) {
      return;
    }

    const filterValue = String(params?.name ?? '').trim();
    if (!filterValue) {
      return;
    }

    if (
      this.activeFilter
      && this.activeFilter.sourceChartId === sourceChart.id
      && this.activeFilter.filterKey === sourceChart.filterKey
      && this.activeFilter.filterValue === filterValue
    ) {
      this.activeFilter = null;
    } else {
      this.activeFilter = {
        sourceChartId: sourceChart.id,
        filterKey: sourceChart.filterKey,
        filterValue,
      };
    }

    this.renderDashboardDraft();
  }

  private getFilteredDatasetForCard(card: DashboardCard): UploadedDataset {
    if (!this.activeFilter) {
      return card.chart.dataset;
    }

    if (this.activeFilter.sourceChartId === card.chart.id) {
      return card.chart.dataset;
    }

    const sourceChart = this.savedCharts.find((chart) => chart.id === this.activeFilter?.sourceChartId);
    if (!sourceChart) {
      return card.chart.dataset;
    }

    const sourceWidgetId = this.buildWidgetId(sourceChart.id);
    const effectiveListeners = this.mergeListenerWidgetIds(
      sourceChart.filterListener || [],
      sourceChart.filterListenerCustom,
      sourceWidgetId,
    );
    const cardWidgetId = this.buildWidgetId(card.chart.id);
    if (!effectiveListeners.includes(cardWidgetId)) {
      return card.chart.dataset;
    }

    const filterKey = this.activeFilter.filterKey;
    const filterValue = this.activeFilter.filterValue;
    if (!card.chart.dataset.columns.some((column) => column.name === filterKey)) {
      return card.chart.dataset;
    }

    return {
      ...card.chart.dataset,
      rows: card.chart.dataset.rows.filter((row) => row[filterKey] === filterValue),
    };
  }

  private scheduleDashboardRender(): void {
    if (this.dashboardRenderTimer) {
      clearTimeout(this.dashboardRenderTimer);
    }

    this.dashboardRenderTimer = setTimeout(() => {
      requestAnimationFrame(() => this.renderDashboardDraft());
    }, 50);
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
