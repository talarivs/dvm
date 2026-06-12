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
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  WidthType,
} from "docx";

const outPath = path.resolve(
  "docs",
  "self-service-visualization-services-reference.docx",
);

const colors = {
  blue: "2E74B5",
  darkBlue: "1F4D78",
  muted: "5F6B7A",
  border: "D9E2F3",
  lightFill: "E8EEF5",
  softFill: "F7F9FC",
  darkText: "223041",
};

const bodyText = (text, options = {}) =>
  new Paragraph({
    spacing: { after: 120, line: 300, ...(options.spacing || {}) },
    children: [
      new TextRun({
        text,
        font: "Calibri",
        size: options.size || 22,
        color: options.color || colors.darkText,
        bold: !!options.bold,
        italics: !!options.italics,
      }),
    ],
    ...options.paragraph,
  });

const bullet = (text) =>
  new Paragraph({
    text,
    bullet: { level: 0 },
    spacing: { after: 80, line: 300 },
  });

const sectionHeading = (text, level = 1) =>
  new Paragraph({
    heading: level === 1 ? HeadingLevel.HEADING_1 : HeadingLevel.HEADING_2,
    spacing: { before: level === 1 ? 280 : 220, after: 120 },
    children: [
      new TextRun({
        text,
        color: level === 1 ? colors.blue : colors.darkBlue,
        bold: true,
        size: level === 1 ? 28 : 24,
        font: "Calibri",
      }),
    ],
  });

const cellParagraph = (text, bold = false) =>
  new Paragraph({
    spacing: { after: 20, line: 280 },
    children: [
      new TextRun({
        text: text ?? "",
        font: "Calibri",
        size: 20,
        bold,
        color: colors.darkText,
      }),
    ],
  });

function makeCell(text, width, options = {}) {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    shading: options.fill
      ? { type: ShadingType.CLEAR, color: "auto", fill: options.fill }
      : undefined,
    margins: { top: 80, bottom: 80, left: 120, right: 120 },
    verticalAlign: AlignmentType.CENTER,
    borders: {
      top: { style: BorderStyle.SINGLE, size: 1, color: colors.border },
      bottom: { style: BorderStyle.SINGLE, size: 1, color: colors.border },
      left: { style: BorderStyle.SINGLE, size: 1, color: colors.border },
      right: { style: BorderStyle.SINGLE, size: 1, color: colors.border },
    },
    children: Array.isArray(text) ? text : [cellParagraph(text, !!options.bold)],
  });
}

function makeTable(headers, rows, widths) {
  return new Table({
    width: { size: 9360, type: WidthType.DXA },
    indent: { size: 120, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    rows: [
      new TableRow({
        tableHeader: true,
        children: headers.map((header, index) =>
          makeCell(header, widths[index], { fill: colors.lightFill, bold: true }),
        ),
      }),
      ...rows.map(
        (row) =>
          new TableRow({
            children: row.map((value, index) =>
              makeCell(value, widths[index], {
                fill: row._fill && index === 0 ? colors.softFill : undefined,
              }),
            ),
          }),
      ),
    ],
  });
}

function methodTable(title, rows) {
  return [
    sectionHeading(title, 2),
    makeTable(
      ["Method", "Backend Call / Storage", "Purpose"],
      rows,
      [1800, 3400, 4160],
    ),
  ];
}

const doc = new Document({
  creator: "OpenAI Codex",
  title: "Self-Service Visualization Services Reference",
  description: "Service-level reference for backend integration, local fallbacks, and debugging in the self-service visualization feature.",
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
                  color: colors.border,
                  size: 4,
                  space: 1,
                },
              },
              spacing: { before: 120 },
              children: [
                new TextRun({
                  text: "Self-Service Services Reference  ",
                  font: "Calibri",
                  size: 18,
                  color: colors.muted,
                }),
                new TextRun({
                  children: [PageNumber.CURRENT],
                  font: "Calibri",
                  size: 18,
                  color: colors.muted,
                }),
              ],
            }),
          ],
        }),
      },
      children: [
        new Paragraph({
          spacing: { after: 40 },
          children: [
            new TextRun({
              text: "Self-Service Visualization Services Reference",
              font: "Calibri",
              bold: true,
              size: 34,
              color: colors.blue,
            }),
          ],
        }),
        new Paragraph({
          spacing: { after: 220 },
          children: [
            new TextRun({
              text: "Scope: projects/my-app/src/app/self-service-visualization/",
              font: "Calibri",
              italics: true,
              size: 20,
              color: colors.muted,
            }),
          ],
        }),
        bodyText(
          "This document explains the service layer that supports the self-service visualization feature. It is intended as a handoff reference for backend wiring, fallback behavior, and debugging. The services are backend-first, but most of them still preserve localStorage as a continuity path when an API call fails.",
        ),

        sectionHeading("1. Service Layer Overview"),
        bullet("self-service-api.utils.ts centralizes base URL resolution and response unwrapping so the other services can tolerate multiple backend response envelopes."),
        bullet("self-service-dataset.service.ts owns file upload, entity discovery, entity data fetch, computed-query execution, dataset preview/rows, formula persistence, and DEAM sync."),
        bullet("self-service-chart.service.ts owns chart type lookup and saved chart CRUD."),
        bullet("self-service-dashboard.service.ts owns dashboard draft lifecycle, saved dashboard CRUD, and publish or unpublish actions."),
        bullet("self-service-computation-library.service.ts owns reusable formula library CRUD and version restore."),
        bullet("All services depend on Angular HttpClient and are provided in root, so the component consumes them as application-wide singletons."),

        sectionHeading("2. URL Configuration"),
        bodyText(
          "Base URL selection happens in self-service-api.utils.ts. For normal self-service APIs, the code prefers environment.SELF_SERVICE_API_URL and falls back to environment.URL. File upload has a dedicated override through environment.SELF_SERVICE_UPLOAD_API_URL because the upload endpoint can live on a different path from the rest of the feature.",
        ),
        makeTable(
          ["Configuration Key", "Used By", "Behavior"],
          [
            [
              "SELF_SERVICE_API_URL",
              "All service files through buildSelfServiceApiUrl()",
              "Primary base URL for entity APIs, chart APIs, dashboard APIs, computation library APIs, and DEAM sync.",
            ],
            [
              "URL",
              "Fallback in buildSelfServiceApiUrl()",
              "Used only when SELF_SERVICE_API_URL is absent or not a string.",
            ],
            [
              "SELF_SERVICE_UPLOAD_API_URL",
              "SelfServiceDatasetService.uploadDataset()",
              "Optional dedicated upload URL. If missing or blank, the upload falls back to buildSelfServiceApiUrl('/csv/upload-multiple').",
            ],
          ],
          [2300, 2500, 4560],
        ),

        sectionHeading("3. Utility File: self-service-api.utils.ts"),
        bodyText(
          "This file is the common adapter between raw environment configuration and the backend services. If requests go to the wrong host, or if backend response envelopes change shape, this is the first file to inspect.",
        ),
        ...methodTable("Main Exports", [
          [
            "buildSelfServiceApiUrl(path)",
            "Environment-driven URL builder",
            "Normalizes trailing slash in the configured base URL, normalizes the incoming path, and returns the final absolute API URL.",
          ],
          [
            "getSelfServiceUploadApiUrl()",
            "Environment-driven upload URL builder",
            "Resolves a dedicated upload endpoint when configured; otherwise routes upload traffic through the standard self-service base URL.",
          ],
          [
            "unwrapArray(response, keys)",
            "Response parser",
            "Extracts arrays from direct array responses or from known wrapper keys such as items, data, results, charts, or dashboards.",
          ],
          [
            "unwrapObject(response, keys)",
            "Response parser",
            "Extracts an object from wrappers such as data, item, chart, or dashboard and falls back to the root object when possible.",
          ],
          [
            "extractStringArray(values)",
            "Response parser",
            "Normalizes a generic array into trimmed string values; used by the entity dropdown API.",
          ],
        ]),
        bodyText("Debug focus:", { bold: true, spacing: { before: 120, after: 60 } }),
        bullet("Wrong host or path: verify SELF_SERVICE_API_URL and SELF_SERVICE_UPLOAD_API_URL in the active environment file."),
        bullet("Empty lists from a working backend: verify the response wrapper key still matches unwrapArray() expectations."),
        bullet("Object payload unexpectedly null: verify the response contract against unwrapObject() and add the real wrapper key if needed."),

        sectionHeading("4. Dataset Service: self-service-dataset.service.ts"),
        bodyText(
          "This is the heaviest service in the folder. It supports both file-based and entity-based data entry into the feature. It also carries the transition logic from old local formula persistence to backend-first formula storage.",
        ),
        ...methodTable("Main Methods", [
          [
            "uploadDataset(files)",
            "POST getSelfServiceUploadApiUrl() with multipart FormData",
            "Uploads one or more files using repeated file fields. Returns dataset metadata when the backend provides it, otherwise null on failure.",
          ],
          [
            "getEntities(entityGroup)",
            "GET /getAllEntities/{entityGroup}",
            "Loads entity names for the Select Entities dropdown. Current default group is NontimeSeriesEntities.",
          ],
          [
            "getEntityRows(entityName)",
            "POST /{entityName}/dynamic_filter with { uuid: null }",
            "Fetches the initial table rows for the selected entity before any custom computation payload is executed.",
          ],
          [
            "executeEntityQuery(payload)",
            "POST /persistComputedColumn",
            "Executes the dynamic formula builder payload with entityName, attributesList, and filterList, and returns the backend-generated rows.",
          ],
          [
            "getDatasetPreview(datasetId)",
            "GET /api/dvm/self-service/datasets/{datasetId}/preview",
            "Loads the backend preview payload for an uploaded dataset.",
          ],
          [
            "getDatasetRows(datasetId, offset, limit)",
            "GET /api/dvm/self-service/datasets/{datasetId}/rows",
            "Loads paged dataset rows by query params and is suited for large uploaded datasets.",
          ],
          [
            "deleteDataset(datasetId)",
            "DELETE /api/dvm/self-service/datasets/{datasetId}",
            "Deletes a persisted dataset on the backend. Failure is swallowed and returns void.",
          ],
          [
            "getFormulas(datasetId, fileName)",
            "GET /api/dvm/self-service/datasets/{datasetId}/formulas or localStorage fallback",
            "Loads computed columns, row filter, and custom aggregations. If datasetId is absent or the API fails, it falls back to local file-name keyed storage.",
          ],
          [
            "saveFormulas(datasetId, fileName, payload)",
            "PUT /api/dvm/self-service/datasets/{datasetId}/formulas or localStorage fallback",
            "Persists the dataset formula state and preserves offline continuity through localStorage when the API is unavailable.",
          ],
          [
            "syncToDeam(payload)",
            "POST /api/deam/upload",
            "Sends a payload to the DEAM integration endpoint without a local fallback.",
          ],
        ]),
        bodyText("Key payload contracts:", { bold: true, spacing: { before: 120, after: 60 } }),
        bullet("DatasetFormulaPayload: computedColumns, rowFilter, customAggregations."),
        bullet("EntityFilterPayload: operator, attributeName, attributeValue, logicalOperator."),
        bullet("ExecuteEntityQueryPayload: entityName, optional attributesList, optional filterList."),
        bodyText("Fallback behavior:", { bold: true, spacing: { before: 120, after: 60 } }),
        bullet("File upload, entity list, entity rows, executeEntityQuery, preview, dataset rows, and DEAM sync are backend-only from a functional standpoint. Their observable returns null, empty arrays, or raw failures depending on the method."),
        bullet("Formula load and save preserve a localStorage fallback keyed by file name under dvm.selfService.datasetFormulas."),
        bullet("deleteDataset() deliberately degrades to a no-op when the API fails."),
        bodyText("Debug focus:", { bold: true, spacing: { before: 120, after: 60 } }),
        bullet("Upload returns 400: verify multipart behavior and confirm the interceptor is not forcing Content-Type application/json on FormData."),
        bullet("Entity dropdown empty: inspect getEntities() and verify the response is a flat string array or can still be normalized by extractStringArray()."),
        bullet("Entity selected but table empty: verify the entity-specific dynamic_filter URL and confirm the request body still matches { uuid: null }."),
        bullet("Execute on Computations fails: inspect executeEntityQuery() and confirm the component is sending entityName, attributesList, and filterList without the old uuid field."),
        bullet("Formulas disappear after refresh: inspect getFormulas(), saveFormulas(), and the fileName key the component is using."),

        sectionHeading("5. Chart Service: self-service-chart.service.ts"),
        bodyText(
          "This service manages the chart catalog and saved chart CRUD. It also strips full in-memory datasets out of the backend payload before save, while preserving datasetId in the config that goes over the wire.",
        ),
        ...methodTable("Main Methods", [
          [
            "listChartTypes<T>()",
            "GET /api/dvm/self-service/chart-types",
            "Loads the supported chart type registry from backend. Returns an empty array if the call fails.",
          ],
          [
            "listCharts<T>()",
            "GET /api/dvm/self-service/charts with localStorage fallback",
            "Loads saved charts from backend and falls back to local cache when the backend is unavailable or returns no items.",
          ],
          [
            "getChart<T>(chartId)",
            "GET /api/dvm/self-service/charts/{chartId} with localStorage fallback",
            "Loads a specific chart definition or falls back to a matching locally cached chart by id.",
          ],
          [
            "saveChart(chart)",
            "POST or PUT /api/dvm/self-service/charts with localStorage fallback",
            "Creates or updates a chart based on id presence. dataset is removed from the payload, while datasetId is propagated into both root and config payloads.",
          ],
          [
            "deleteChart(chartId)",
            "DELETE /api/dvm/self-service/charts/{chartId} with localStorage fallback",
            "Deletes the chart remotely and locally removes it from cache if the API call fails.",
          ],
          [
            "replaceLocalCache(charts)",
            "localStorage only",
            "Overwrites the local chart cache. Used to keep client cache aligned after broader component-level refreshes.",
          ],
        ]),
        bodyText("Fallback behavior:", { bold: true, spacing: { before: 120, after: 60 } }),
        bullet("Saved chart reads and writes fall back to dvm.selfService.savedCharts in localStorage."),
        bullet("Chart type registry does not have a local fallback; the method just returns an empty array on API failure."),
        bodyText("Debug focus:", { bold: true, spacing: { before: 120, after: 60 } }),
        bullet("Chart save reaches backend with too much data: inspect toBackendPayload() and confirm dataset is still deleted before send."),
        bullet("Saved charts show locally but not from backend: inspect unwrapArray() expectations and the backend response envelope for charts."),
        bullet("Chart update creates duplicates: inspect id presence before saveChart() decides between POST and PUT."),

        sectionHeading("6. Dashboard Service: self-service-dashboard.service.ts"),
        bodyText(
          "This service owns both the short-lived dashboard draft and the longer-lived saved dashboard records. It keeps the UI usable even when the dashboard APIs are unavailable by falling back to localStorage for draft and saved dashboard state.",
        ),
        ...methodTable("Main Methods", [
          [
            "getDraft<T>()",
            "GET /api/dvm/self-service/dashboards/draft with localStorage fallback",
            "Loads the current dashboard draft for the builder flow.",
          ],
          [
            "saveDraft<T>(draft)",
            "PUT /api/dvm/self-service/dashboards/draft with localStorage fallback",
            "Persists the draft state and is the main target for debounced auto-save from the component.",
          ],
          [
            "listDashboards<T>()",
            "GET /api/dvm/self-service/dashboards with localStorage fallback",
            "Loads the saved dashboard list and falls back when the backend is empty or unavailable.",
          ],
          [
            "getDashboard<T>(dashboardId)",
            "GET /api/dvm/self-service/dashboards/{dashboardId} with localStorage fallback",
            "Loads one saved dashboard by id or falls back to the locally cached record.",
          ],
          [
            "saveDashboard<T>(dashboard)",
            "POST or PUT /api/dvm/self-service/dashboards with localStorage fallback",
            "Creates or updates a dashboard based on id presence and merges the backend response over the input object.",
          ],
          [
            "deleteDashboard(dashboardId)",
            "DELETE /api/dvm/self-service/dashboards/{dashboardId} with localStorage fallback",
            "Deletes the dashboard remotely and removes it locally when the API delete fails.",
          ],
          [
            "publishDashboard(dashboardId)",
            "POST /api/dvm/self-service/dashboards/{dashboardId}/publish",
            "Publishes a dashboard and returns publishedAt. On failure it fabricates a local timestamp so the UI can still move forward.",
          ],
          [
            "unpublishDashboard(dashboardId)",
            "POST /api/dvm/self-service/dashboards/{dashboardId}/unpublish",
            "Requests dashboard unpublish. On failure it returns null rather than throwing.",
          ],
          [
            "replaceLocalDashboardCache(dashboards)",
            "localStorage only",
            "Overwrites the locally cached saved dashboards list.",
          ],
        ]),
        bodyText("Fallback behavior:", { bold: true, spacing: { before: 120, after: 60 } }),
        bullet("Draft state falls back to dvm.selfService.dashboardDraft."),
        bullet("Saved dashboards fall back to dvm.selfService.savedDashboards."),
        bullet("publishDashboard() does not have a true storage fallback; it only returns a synthetic publishedAt timestamp when the server call fails."),
        bodyText("Debug focus:", { bold: true, spacing: { before: 120, after: 60 } }),
        bullet("Draft not restoring after reload: inspect getDraft(), saveDraft(), and the debounce path in the component."),
        bullet("Saved dashboard list empty from backend: inspect unwrapArray() wrapper keys and whether the backend uses dashboards, data, or another list key."),
        bullet("Publish appears successful but backend state is missing: remember publishDashboard() can synthesize a timestamp on catchError, so verify the network response rather than relying only on UI state."),

        sectionHeading("7. Computation Library Service: self-service-computation-library.service.ts"),
        bodyText(
          "This service stores reusable column and aggregation expressions that the component can present as a user-managed library. It also preserves version history per entry and exposes a restore endpoint for older expressions.",
        ),
        ...methodTable("Main Methods", [
          [
            "list()",
            "GET /api/dvm/self-service/computation-library with localStorage fallback",
            "Loads the computation library entries and falls back when the API returns nothing or fails.",
          ],
          [
            "create(entry)",
            "POST /api/dvm/self-service/computation-library with localStorage fallback",
            "Creates a new reusable computation entry.",
          ],
          [
            "update(entry)",
            "PUT /api/dvm/self-service/computation-library/{id} with localStorage fallback",
            "Updates an existing computation entry in backend or local cache.",
          ],
          [
            "delete(entryId)",
            "DELETE /api/dvm/self-service/computation-library/{id} with localStorage fallback",
            "Deletes a library item and removes it from local cache if the server call fails.",
          ],
          [
            "restoreVersion(entryId, versionIndex)",
            "POST /api/dvm/self-service/computation-library/{id}/versions/{versionIndex}/restore",
            "Requests the backend to restore an older version of an entry. On failure the method returns null.",
          ],
        ]),
        bodyText("Model shape:", { bold: true, spacing: { before: 120, after: 60 } }),
        bullet("ComputationLibraryEntry contains id, kind, name, optional label, expression, optional description, createdAt, updatedAt, and versions[]."),
        bullet("kind is restricted to column or aggregation, which keeps the library aligned to the two major reusable computation types in the UI."),
        bodyText("Fallback behavior:", { bold: true, spacing: { before: 120, after: 60 } }),
        bullet("The main local cache key is dvm.selfService.computationLibrary."),
        bullet("restoreVersion() does not attempt a local restore fallback; it simply returns null on failure."),
        bodyText("Debug focus:", { bold: true, spacing: { before: 120, after: 60 } }),
        bullet("Entries not loading: inspect list() and verify the backend list wrapper still matches unwrapArray() keys."),
        bullet("Create or update appears successful but data disappears after refresh: check whether the backend accepted the record or whether the UI is only seeing the local fallback path."),
        bullet("Restore version button does nothing: inspect restoreVersion() and confirm the backend actually implements the versions/{index}/restore endpoint."),

        sectionHeading("8. End-to-End Runtime Sequence"),
        bullet("Page load: the component calls chart, dashboard, and computation-library services to hydrate builder state."),
        bullet("Upload path: the component calls uploadDataset(); after successful upload it refreshes entities and can continue with dataset preview or formula loading."),
        bullet("Entity path: the component first calls getEntities(), then getEntityRows(entityName) when the user chooses an entity, and finally executeEntityQuery(payload) when the user runs formulas and filters."),
        bullet("Chart path: render and save actions use the chart service for chart type registry and chart CRUD."),
        bullet("Dashboard path: draft autosave and save or publish actions use the dashboard service."),

        sectionHeading("9. What To Check First During Production Issues"),
        bullet("Wrong endpoint or wrong host: inspect self-service-api.utils.ts and the active environment file before touching component logic."),
        bullet("Data exists in Network tab but UI list is empty: inspect unwrapArray() and unwrapObject() assumptions first."),
        bullet("Feature works until refresh: inspect which methods have local fallbacks and which methods are backend-only."),
        bullet("Behavior differs between upload flow and entity flow: inspect which dataset service method is being used because the two paths hit different endpoints and payloads."),
        bullet("UI shows success with no persisted backend state: inspect catchError fallbacks in chart, dashboard, and computation-library services because several methods intentionally degrade to local success paths."),
      ],
    },
  ],
});

fs.mkdirSync(path.dirname(outPath), { recursive: true });
const buffer = await Packer.toBuffer(doc);
fs.writeFileSync(outPath, buffer);
console.log(outPath);
