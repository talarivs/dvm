import fs from "node:fs";
import path from "node:path";
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  Packer,
  PageNumber,
  Paragraph,
  TextRun,
} from "docx";

const outPath = path.resolve(
  "docs",
  "self-service-visualization-component-brief.docx",
);

const blue = "2E74B5";
const darkBlue = "1F4D78";
const muted = "5F6B7A";

const paragraph = (text, options = {}) =>
  new Paragraph({
    spacing: { after: 120, ...(options.spacing || {}) },
    children: [
      new TextRun({
        text,
        font: options.font || "Calibri",
        size: options.size || 22,
        bold: !!options.bold,
        color: options.color,
        italics: !!options.italics,
      }),
    ],
    ...options.paragraph,
  });

const bullet = (text) =>
  new Paragraph({
    text,
    bullet: { level: 0 },
    spacing: { after: 80 },
  });

const doc = new Document({
  creator: "OpenAI Codex",
  title: "Self-Service Visualization Component Brief",
  description: "Brief architecture and debugging guide for the Angular self-service visualization component.",
  sections: [
    {
      properties: {
        page: {
          margin: {
            top: 1440,
            right: 1440,
            bottom: 1440,
            left: 1440,
          },
        },
      },
      footers: {
        default: new Footer({
          children: [
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              border: {
                top: {
                  style: BorderStyle.SINGLE,
                  color: "D9E2F3",
                  size: 4,
                  space: 1,
                },
              },
              spacing: { before: 120 },
              children: [
                new TextRun({
                  text: "Self-Service Visualization Brief  ",
                  font: "Calibri",
                  size: 18,
                  color: muted,
                }),
                new TextRun({
                  children: [PageNumber.CURRENT],
                  font: "Calibri",
                  size: 18,
                  color: muted,
                }),
              ],
            }),
          ],
        }),
      },
      children: [
        new Paragraph({
          spacing: { after: 60 },
          children: [
            new TextRun({
              text: "Self-Service Visualization Component Brief",
              font: "Calibri",
              bold: true,
              size: 34,
              color: blue,
            }),
          ],
        }),
        new Paragraph({
          spacing: { after: 200 },
          children: [
            new TextRun({
              text: "Component: projects/my-app/src/app/self-service-visualization/self-service-visualization.component.ts",
              font: "Calibri",
              italics: true,
              size: 20,
              color: muted,
            }),
          ],
        }),

        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 320, after: 160 },
          children: [new TextRun({ text: "1. What This Component Does", color: blue, bold: true, size: 28 })],
        }),
        paragraph(
          "This is a standalone Angular proof-of-concept for self-service analytics. It lets a user upload a CSV or Excel dataset, add lightweight computed fields and row filters, configure a chart from that dataset, save the chart locally, and assemble saved charts into a dashboard with global filters and cross-filtering between cards.",
        ),
        bullet("Data Builder mode handles file upload, preview, computed columns, row filters, and custom aggregations."),
        bullet("Chart Builder mode handles chart type selection, axis/category mapping, style controls, ECharts preview rendering, and local chart save."),
        bullet("Dashboard Builder mode handles dashboard composition, grid layout, global filters, published/draft state, and card-to-card listener behavior."),

        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 320, after: 160 },
          children: [new TextRun({ text: "2. Files In This Component Folder", color: blue, bold: true, size: 28 })],
        }),
        bullet("self-service-visualization.component.ts: all state, parsing, formula evaluation, chart config generation, local storage persistence, and dashboard filtering logic."),
        bullet("self-service-visualization.component.html: the full UI for the three modes, stepper flow, filter controls, preview area, and dashboard cards."),
        bullet("self-service-visualization.component.scss: layout, panel styling, stepper presentation, form control styling, and dashboard view polish."),

        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 320, after: 160 },
          children: [new TextRun({ text: "3. Main Runtime Flow", color: blue, bold: true, size: 28 })],
        }),
        bullet("Startup: ngOnInit() loads chart types, saved charts, saved dashboards, dashboard draft state, and the computation library."),
        bullet("File ingest: onFileSelected() chooses CSV vs Excel parsing, loads file-scoped formulas from localStorage, applies those formulas, creates a default mapping, and renders the first preview."),
        bullet("Preview cycle: renderPreview() validates the mapping, builds generated widget config JSON, and either shows KPI/Table output or calls attachAndRenderEChartsPreview()."),
        bullet("Save chart: saveChart() snapshots the current dataset, mapping, style, filter metadata, and generated config into localStorage."),
        bullet("Dashboard cycle: addChartToDashboard(), saveDashboard(), buildDashboardConfigFromItems(), and renderDashboardDraft() keep the dashboard draft and preview in sync."),
        bullet("Filtering: global filters and cross-filters both flow through getFilteredDatasetForCard() before each dashboard card renders."),

        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 320, after: 160 },
          children: [new TextRun({ text: "4. Main Functions To Know", color: blue, bold: true, size: 28 })],
        }),
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 240, after: 120 },
          children: [new TextRun({ text: "Lifecycle and Initialization", color: darkBlue, bold: true, size: 24 })],
        }),
        bullet("ngOnInit() [line 789]: hydrates chart registry, saved charts, saved dashboards, draft dashboard state, and library state."),
        bullet("ngAfterViewInit() [line 847]: wires resize behavior and schedules dashboard re-render when chart containers change."),
        bullet("ngOnDestroy() [line 855]: removes listeners and disposes ECharts instances to avoid leaks."),

        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 240, after: 120 },
          children: [new TextRun({ text: "Data Upload and Parsing", color: darkBlue, bold: true, size: 24 })],
        }),
        bullet("onFileSelected() [line 888]: main ingest entry point; resets prior state, reads file, imports xlsx lazily for Excel, restores saved formulas, and triggers preview."),
        bullet("createDatasetFromRows() [line 2168]: converts raw rows into the UploadedDataset shape with inferred column metadata."),
        bullet("parseExcelDataset() [line 2206]: reads the first worksheet through xlsx and normalizes rows into strings."),
        bullet("parseCsvRows() [line 2228]: parses CSV text safely, including quoted fields."),
        bullet("inferColumnType() [line 2275]: marks each column as string, number, date, boolean, or empty."),

        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 240, after: 120 },
          children: [new TextRun({ text: "Formula and Computation Layer", color: darkBlue, bold: true, size: 24 })],
        }),
        bullet("addComputedColumn(), saveEditComputedColumn(), removeComputedColumn() [lines 1000, 1090, 1025]: maintain derived columns."),
        bullet("addCustomAggregation(), saveEditAggregation(), removeCustomAggregation() [lines 1043, 1141, 1069]: maintain reusable group-level formulas."),
        bullet("buildRowEvaluator() [line 3508]: compiles row-level expressions used by computed columns and row filters."),
        bullet("buildAggregationEvaluator() [line 3537]: compiles group-level formulas used by custom aggregations."),
        bullet("applyDatasetFormulas() [line 3603]: replays computed columns and row filters over rawDataset to produce the active dataset."),
        bullet("loadDatasetFormulas() / persistDatasetFormulas() [lines 3569, 3584]: save formulas per uploaded file name in localStorage."),

        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 240, after: 120 },
          children: [new TextRun({ text: "Chart Builder and Rendering", color: darkBlue, bold: true, size: 24 })],
        }),
        bullet("loadChartTypes() [line 798]: defines the supported chart catalog and the mapping requirements for each type."),
        bullet("createDefaultMapping() [line 2296]: auto-picks the first category and numeric columns after upload or chart change."),
        bullet("getValidationMessage() [line 3653]: blocks preview when a required numeric mapping points to a non-numeric column."),
        bullet("renderPreview() [line 2313]: central preview gate; validates state, updates generated config JSON, and branches to ECharts vs KPI/Table rendering."),
        bullet("attachAndRenderEChartsPreview() [line 2339]: creates or reuses the chart instance and applies the generated ECharts option."),
        bullet("buildChartOption() [line 2851] plus buildAxisChartOption(), buildPieOption(), buildTreemapOption(), and buildScatterOption() [lines 2939, 3160-range]: convert saved builder state into concrete ECharts config."),
        bullet("aggregateByCategory() / aggregateByCategoryAndSeries() [lines 3393, 3340]: perform the chart-side data rollups."),

        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 240, after: 120 },
          children: [new TextRun({ text: "Persistence and Config Generation", color: darkBlue, bold: true, size: 24 })],
        }),
        bullet("saveChart() [line 1696]: stores chart metadata, cloned dataset, style, filter wiring, and widget config in localStorage."),
        bullet("buildGeneratedConfig() [line 2370]: emits the single-widget JSON config for the active chart."),
        bullet("buildWidgetEntry() [line 2401]: converts a saved chart into a dashboard widget payload."),
        bullet("buildDashboardConfigFromItems() [line 2484]: emits dashboard JSON with rows, filters, layout metadata, and widget classes."),
        bullet("persistSavedCharts(), persistDashboardDraft(), persistSavedDashboards() [lines 2602, 2616, 2664]: localStorage write points for the main entities."),

        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 240, after: 120 },
          children: [new TextRun({ text: "Dashboard and Filtering", color: darkBlue, bold: true, size: 24 })],
        }),
        bullet("addChartToDashboard(), saveDashboard(), loadSavedDashboard() [lines 1848, 2010, 2083]: manage dashboard draft and saved dashboard lifecycle."),
        bullet("addGlobalFilter(), onGlobalFilterChange(), computeGlobalFilterOptions() [lines 1443, 1493, 1532]: manage top-level and cascading dashboard filters."),
        bullet("renderDashboardDraft() [line 3762]: renders each visible dashboard ECharts card using filtered datasets."),
        bullet("toggleCrossFilterValue(), getListenerCardItemIds(), getActiveFiltersForCard() [lines 3834, 3890, 3907]: manage chart-to-chart listener behavior."),
        bullet("getFilteredDatasetForCard() [line 4004]: final filter application stage for both global filters and cross-filters."),
        bullet("scheduleDashboardRender() [line 4038]: debounces dashboard rerender to keep UI updates stable."),

        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 320, after: 160 },
          children: [new TextRun({ text: "5. Where To Look First When Errors Happen", color: blue, bold: true, size: 28 })],
        }),
        bullet("Upload or import failures: inspect onFileSelected(), parseExcelDataset(), parseCsvRows(), and createDatasetFromRows(). Check xlsx installation if Excel import fails."),
        bullet("Computed values look wrong: inspect buildRowEvaluator(), buildAggregationEvaluator(), applyDatasetFormulas(), and aggregateValues()."),
        bullet("Preview is blank: inspect getValidationMessage(), selected mapping state, renderPreview(), and whether chartPreview exists after view switching."),
        bullet("Wrong chart totals or unexpected sorting: inspect currentShapeOptions, applyDateGranularityToDataset(), applyShapeToAggregated(), aggregateByCategory(), and seriesField handling."),
        bullet("Dashboard card not responding to clicks: inspect filterKey, getEffectiveFilterKey(), getListenerCardItemIds(), and toggleCrossFilterValue()."),
        bullet("Global filter options look empty or stale: inspect computeGlobalFilterOptions(), invalidateChildFilterSelections(), and whether the target dataset actually contains the selected filter key."),
        bullet("Saved changes not coming back after refresh: inspect the load/persist localStorage pairs for charts, dashboards, dashboard draft, formulas, and computation library."),
        bullet("Resize or duplicate-chart issues: inspect ngAfterViewInit(), setViewMode(), renderDashboardDraft(), scheduleDashboardRender(), handleResize, and disposal paths in ngOnDestroy()."),

        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 320, after: 160 },
          children: [new TextRun({ text: "6. Short Architectural Note", color: blue, bold: true, size: 28 })],
        }),
        paragraph(
          "This component is functionally rich, but it centralizes too many concerns in one file: file parsing, formula evaluation, chart metadata, ECharts option building, local persistence, and dashboard filtering all live together. For maintenance, the first sensible split would be: dataset/formula service, chart-config builder service, and dashboard-filter/persistence service.",
        ),
      ],
    },
  ],
});

fs.mkdirSync(path.dirname(outPath), { recursive: true });
const buffer = await Packer.toBuffer(doc);
fs.writeFileSync(outPath, buffer);
console.log(outPath);
