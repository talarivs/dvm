# Dashboard Layout Persistence

## Requirement

Current behavior for screens such as `all-chart-1.json` and `all-chart-2.json`:

1. The dashboard loads the layout saved for the logged-in user email.
2. The request also carries `dashboard_id` from the screen JSON.
3. If the user has no saved row, the dashboard tries fallback admin emails from the screen JSON, in order.
4. If the dashboard finds a matching admin row, it uses that layout as the screen default.
5. When the current user saves:
   - `update` is used if the loaded row belongs to that user and has `uuid`
   - `insert` is used if the user is editing an admin fallback layout and does not yet have a personal row
   - save is blocked if an existing user row exists but `uuid` is missing

## Current Screen Config

Example from [all-chart-1.json](C:\Users\raviraj.meena_simadv\edit-func\projects\my-app\public\assets\dashboard-config\all-chart-1.json:17):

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

## Load Flow

Frontend behavior:

1. Read the logged-in email from Keycloak.
2. Call the load API with:

```json
{
  "email_id": ["loggedinuser@email.com"],
  "dashboard_id": ["all-chart-1.json"]
}
```

3. Ignore any returned row whose `dashboard_id` does not match the current screen.
4. If a user row exists for the current `dashboard_id`, use that layout.
5. Otherwise try the `fallbackAdminEmails` list from the screen JSON, in order.
6. If no API layout is found, fall back to local storage and finally the JSON default layout.

The active layout is read from `layout_json`.

## Save Flow

When the user clicks save, the runtime HTTP payload includes the snapshot inside `requestData.layout_json`.

### Update

If the currently loaded row belongs to the logged-in user and contains `uuid`, frontend sends:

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

### Insert

If the user is editing only an admin fallback layout and does not yet own a row, frontend sends:

```json
{
  "requestData": {
    "dashboard_id": "all-chart-1.json",
    "email_id": "sid@gmail.com",
    "role": "User",
    "operation": "insert",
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

## How Email And Role Are Resolved

1. `email_id` comes from Keycloak `tokenParsed.email`.
2. If `tokenParsed.email` is missing, the code falls back to `preferred_username` only when it looks like an email.
3. `dashboard_id` comes from `layoutPersistence.dashboard_id` in the screen JSON.
4. `role = Admin` if the current email is listed in `adminEmails`.
5. Otherwise `role = User`.

## Database Shape

The backend should store the active layout in a table like `dashboard_layouts`.

Recommended columns:

| Column | Purpose |
|---|---|
| `uuid` or `id` | row identifier returned on load and reused for `update` |
| `tenant_id` | tenant or customer scope |
| `dashboard_id` | screen file key such as `all-chart-1.json` |
| `email_id` | layout owner email |
| `role` | `Admin` or `User` |
| `operation` | `insert` or `update` |
| `layout_json` | full saved layout snapshot |
| `created_at` | insert timestamp |
| `updated_at` | update timestamp |

## Backend Resolution

Load should resolve in this order:

1. current user email + matching `dashboard_id`
2. fallback admin emails from the screen JSON + matching `dashboard_id`
3. no match, let the frontend use local storage or the JSON default

Save should:

1. use `update` when the loaded user row has `uuid`
2. use `insert` when the user is creating a personal row after editing an admin fallback
3. reject an update when the row exists but `uuid` is missing

## Files Involved

- [dashboard.component.ts](C:\Users\raviraj.meena_simadv\edit-func\projects\my-app\src\app\dashboard\dashboard.component.ts)
- [dashboard.component.spec.ts](C:\Users\raviraj.meena_simadv\edit-func\projects\my-app\src\app\dashboard\dashboard.component.spec.ts)
- [all-chart-1.json](C:\Users\raviraj.meena_simadv\edit-func\projects\my-app\public\assets\dashboard-config\all-chart-1.json)
- [all-chart-2.json](C:\Users\raviraj.meena_simadv\edit-func\projects\my-app\public\assets\dashboard-config\all-chart-2.json)
