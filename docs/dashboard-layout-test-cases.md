# Dashboard Layout Test Cases

## Purpose

This document summarizes the dashboard layout scenarios currently covered in code for the email-based layout persistence flow used by screens such as:

- `all-chart-1.json`
- `all-chart-2.json`

It focuses on:

- current `layoutPersistence` keys
- expected runtime behavior
- dashboard-specific test cases already written in `dashboard.component.spec.ts`

## Current `layoutPersistence` Keys

Source examples:

- `projects/my-app/public/assets/dashboard-config/all-chart-1.json`
- `projects/my-app/public/assets/dashboard-config/all-chart-2.json`

Current block:

```json
"layoutPersistence": {
  "emailOwnerMode": true,
  "dashboard_id": "all-chart-1.json",
  "allowDefaultSave": false,
  "personalSaveLabel": "Save Layout",
  "adminEmails": [
    "kasthuri.siddartha@simadvisorytech.com"
  ],
  "fallbackAdminEmails": [
    "kasthuri.siddartha@simadvisorytech.com"
  ],
  "load": {
    "apiUrl": "http://localhost:8085/spriced/platform/dashboard_layouts/dynamic_filter",
    "method": "post",
    "skipDefaultPayload": true,
    "includeRequestContext": false,
    "customPayload": {},
    "responsePath": "layout_json"
  },
  "save": {
    "apiUrl": "http://localhost:8085/spriced/platform",
    "method": "post",
    "layoutKey": "layout_json",
    "skipDefaultPayload": true,
    "includeRequestContext": false,
    "customPayload": {
      "responseList": [],
      "entity": "dashboard_layouts",
      "batchId": "test",
      "workflowId": "ABC-123",
      "endpoints": [],
      "version": "1.0"
    }
  }
}
```

### Key Meaning

| Key | Meaning |
|---|---|
| `emailOwnerMode` | enables email-based layout ownership logic |
| `allowDefaultSave` | when `false`, `Save As Default` is hidden |
| `personalSaveLabel` | label shown on the normal save button |
| `adminEmails` | emails treated as `Admin` role during save |
| `fallbackAdminEmails` | ordered list used when user has no saved layout |
| `dashboard_id` | screen identifier to send in payload and use when matching returned rows |
| `load.apiUrl` | API used to read existing layout rows |
| `load.method` | HTTP method for load request |
| `load.skipDefaultPayload` | send exact custom payload instead of default wrapper logic |
| `load.includeRequestContext` | do not auto-add old scope/user context fields |
| `load.customPayload` | base custom payload for load; email is injected at runtime |
| `load.responsePath` | path used to read layout JSON from lookup response |
| `save.apiUrl` | API used to insert or update layout row |
| `save.method` | HTTP method for save request |
| `save.layoutKey` | snapshot goes into `requestData.layout_json` |
| `save.skipDefaultPayload` | send exact custom wrapper for save |
| `save.includeRequestContext` | do not auto-add old scope-based fields |
| `save.customPayload` | static wrapper fields for save request |

## Expected Runtime Behavior

### Load Flow

1. Get logged-in user email from Keycloak.
2. Call load API with:

```json
{
  "email_id": ["loggedinuser@email.com"],
  "dashboard_id": ["all-chart-1.json"]
}
```

3. Ignore any returned row whose `dashboard_id` does not match the current screen.
4. If a user row exists for the matching `dashboard_id`, use that layout.
5. If user row does not exist, try each email in `fallbackAdminEmails`.
6. If an admin row exists for the matching `dashboard_id`, use that admin layout as fallback.
7. If no API layout is found, use browser fallback or JSON default layout.

### Save Flow

1. If current loaded layout belongs to the logged-in user and has `uuid`, send:
   - `operation = update`
   - `uuid = loaded uuid`
   - `layout_json = current layout snapshot`
2. If current user does not have a saved row and is using fallback admin layout, send:
   - `operation = insert`
   - `layout_json = current layout snapshot`
3. If current user has a saved row but `uuid` is missing, do not send `insert`; block save and log an error.

### Final Save Payload

The runtime HTTP request includes the saved grid snapshot inside `requestData.layout_json`.

```json
{
  "requestData": {
    "dashboard_id": "all-chart-1.json",
    "email_id": "sid@gmail.com",
    "role": "User",
    "operation": "update",
    "uuid": "2e384f87-e58c-4be3-a0f0-f9cee982a791",
    "layout_json": {
      "version": 1,
      "layouts": {
        "lg": []
      }
    }
  },
  "responseList": [],
  "entity": "dashboard_layouts",
  "batchId": "test",
  "workflowId": "ABC-123",
  "endpoints": [],
  "version": "1.0"
}
```

## Dashboard-Specific Test Cases

Source:

- `projects/my-app/src/app/dashboard/dashboard.component.spec.ts`

### General Component Tests

| Test Case | What it validates |
|---|---|
| component creates successfully | dashboard component bootstraps |
| dashboard name defaults to below | default title placement |
| dashboard name moves to top/navbar | alternate title placement |

### Older Generic Persistence Tests

These still exist in the spec as general coverage for the earlier scope-based persistence flow.

| Test Case | What it validates |
|---|---|
| save sends layout snapshot in requestData | generic save request contains layout snapshot |
| default save uses global scope and no local override | shared/default save behavior |
| nested response path extraction works | layout extractor can read nested response path |

### Current Email-Based Layout Tests

| Test Case | What it validates |
|---|---|
| custom load payload is sent exactly | load request uses custom payload mode |
| custom save payload is sent exactly | save request uses custom payload wrapper |
| user without saved layout falls back to admin email | fallback admin lookup works |
| only the matching `dashboard_id` row is applied | response is filtered to the current screen |
| existing user layout saves with `update` and `uuid` | user-owned row updates correctly |
| admin fallback layout leads to `insert` for new user | new user creates own row after editing |
| existing user row without `uuid` does not downgrade to `insert` | prevents wrong save operation |

## Current Covered Business Scenarios

This is the short practical summary of the behavior currently implemented:

1. Existing user with saved layout:
   - load user layout
   - payload includes `dashboard_id`
   - payload includes `layout_json`
   - save uses `update` with `uuid`
2. New user with no saved layout:
   - load tries user email first
   - ignore rows for other dashboards
   - if not found, load fallback admin layout
   - if user edits and saves, save uses `insert`
   - payload includes `dashboard_id`
   - payload includes `layout_json`
3. User on admin fallback layout:
   - screen shows admin layout
   - user save creates personal layout
4. Existing user row without `uuid`:
   - save is blocked
   - frontend does not send wrong `insert`

### Scenario 1: Existing User Layout Present

Expected:

- load by current user email
- load also includes `dashboard_id`
- use that layout
- on save, send `operation = update`
- include `uuid`

Covered by:

- `should update the current user layout with uuid when a user record is already loaded`

### Scenario 2: New User With No Saved Layout

Expected:

- load by current user email returns nothing
- load includes `dashboard_id`
- try `fallbackAdminEmails`
- use admin layout for screen render
- when user saves, send `operation = insert`

Covered by:

- `should fall back to configured admin emails when the user has no saved layout`
- `should insert a new user layout when only an admin fallback layout was loaded`

### Scenario 3: API Returns Rows For Multiple Dashboards

Expected:

- load by current user email
- send configured `dashboard_id`
- ignore rows for other dashboard ids
- apply only the row whose `dashboard_id` matches the current screen

Covered by:

- `should apply only the persisted layout row that matches the configured dashboard_id`

### Scenario 4: Existing User Row But Missing UUID

Expected:

- treat it as an invalid update state
- do not send `insert`
- block save and log error

Covered by:

- `should not send insert when an existing user layout is missing uuid`

### Scenario 5: Role Resolution

Expected:

- if logged-in email is in `adminEmails`, role becomes `Admin`
- otherwise role becomes `User`

Covered indirectly by:

- admin fallback test data
- user update test
- new user insert test

## Verification Status

Current status:

- `npx ng build --configuration development` passes
- dashboard-specific tests are implemented in `dashboard.component.spec.ts`

Important note:

- targeted `ng test` execution is still blocked by an unrelated existing error in `projects/my-app/src/app/app.component.spec.ts`
- because of that, the dashboard spec file is documented as covered and expected behavior, but full automated runtime verification is still blocked by that unrelated app-level test

## Suggested Reading

- `docs/dashboard-layout-persistence.md`
- `projects/my-app/public/assets/dashboard-config/all-chart-1.json`
- `projects/my-app/public/assets/dashboard-config/all-chart-2.json`
- `projects/my-app/src/app/dashboard/dashboard.component.spec.ts`
