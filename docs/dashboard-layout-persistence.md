# Dashboard Layout Persistence

## Requirement

The required behavior is:

1. A user can edit widget positions and sizes on the dashboard.
2. Clicking save should send the full layout to an API, not only to local storage.
3. When the dashboard loads, it should fetch the saved layout and apply it.
4. Admin users can save a shared default layout.
5. Normal users should first see the shared default layout.
6. A normal user can save a personal override.
7. On the next login, that user should see the personal override instead of the shared default.

## Current Frontend Behavior

The frontend is already wired for this flow.

Toolbar actions:

- `Edit Layout`
- `Cancel`
- `Save My Layout`
- `Save As Default`

`Save As Default` is shown only for admin users.

Admin detection:

- if `layoutPersistence.adminRoles` is configured in dashboard JSON, those roles are used
- otherwise, any Keycloak role containing `admin` is treated as admin

## Current Screen Configuration

Current screen JSON:

- [all-chart-1.json](C:\Users\raviraj.meena_simadv\edit-func\projects\my-app\public\assets\dashboard-config\all-chart-1.json:17)

Current persistence block:

```json
"layoutPersistence": {
  "apiUrl": "http://localhost:4200/spriced/platform",
  "method": "post",
  "requestData": {
    "dashboardId": "all-chart-1"
  },
  "layoutKey": "layout",
  "responsePath": "responseList.0.data.0.savedState"
}
```

## Is It Making An API Call?

Yes.

When save is clicked, the dashboard now makes an API call if `layoutPersistence.apiUrl` is configured.

Code path:

- save entry: [dashboard.component.ts](C:\Users\raviraj.meena_simadv\edit-func\projects\my-app\src\app\dashboard\dashboard.component.ts:1517)
- API save call: [dashboard.component.ts](C:\Users\raviraj.meena_simadv\edit-func\projects\my-app\src\app\dashboard\dashboard.component.ts:1811)
- request build: [dashboard.component.ts](C:\Users\raviraj.meena_simadv\edit-func\projects\my-app\src\app\dashboard\dashboard.component.ts:1864)
- HTTP execution: [config.service.ts](C:\Users\raviraj.meena_simadv\edit-func\libs\shared\libraries\generic-shared-library\src\lib\shared-services\config.service.ts:293)

## How Save Works Now

### Save My Layout

Flow:

1. User clicks `Save My Layout`
2. Frontend builds the current layout snapshot
3. Frontend writes the snapshot to local storage as a fallback
4. Frontend sends the same snapshot to the API with `scopeType: USER`

Code:

- button action: [dashboard.component.ts](C:\Users\raviraj.meena_simadv\edit-func\projects\my-app\src\app\dashboard\dashboard.component.ts:1040)
- save logic: [dashboard.component.ts](C:\Users\raviraj.meena_simadv\edit-func\projects\my-app\src\app\dashboard\dashboard.component.ts:1517)

Request shape:

```json
{
  "requestData": {
    "dashboardId": "all-chart-1",
    "scopeType": "USER",
    "scopeId": "user-123",
    "userId": "user-123",
    "username": "layout.user",
    "roleIds": ["admin"],
    "layout": {
      "version": 1,
      "layouts": {
        "lg": []
      }
    }
  }
}
```

### Save As Default

Flow:

1. Admin clicks `Save As Default`
2. Frontend builds the current layout snapshot
3. Frontend does not write local storage
4. Frontend sends the snapshot to the API with `scopeType: GLOBAL`

Code:

- button action: [dashboard.component.ts](C:\Users\raviraj.meena_simadv\edit-func\projects\my-app\src\app\dashboard\dashboard.component.ts:1044)
- permission check: [dashboard.component.ts](C:\Users\raviraj.meena_simadv\edit-func\projects\my-app\src\app\dashboard\dashboard.component.ts:267)

Request shape:

```json
{
  "requestData": {
    "dashboardId": "all-chart-1",
    "scopeType": "GLOBAL",
    "scopeId": "GLOBAL",
    "userId": "user-123",
    "username": "layout.user",
    "roleIds": ["admin"],
    "layout": {
      "version": 1,
      "layouts": {
        "lg": []
      }
    }
  }
}
```

## How Load Works Now

On dashboard load:

1. Frontend reads `layoutPersistence`
2. Frontend sends a load request to the API
3. Frontend includes current user context
4. Frontend expects the backend to resolve the correct layout
5. If the API fails or returns no layout, frontend falls back to local storage

Code:

- load call from dashboard init: [dashboard.component.ts](C:\Users\raviraj.meena_simadv\edit-func\projects\my-app\src\app\dashboard\dashboard.component.ts:626)
- load implementation: [dashboard.component.ts](C:\Users\raviraj.meena_simadv\edit-func\projects\my-app\src\app\dashboard\dashboard.component.ts:1794)
- request context build: [dashboard.component.ts](C:\Users\raviraj.meena_simadv\edit-func\projects\my-app\src\app\dashboard\dashboard.component.ts:1923)

Load request shape:

```json
{
  "requestData": {
    "dashboardId": "all-chart-1",
    "scopeType": "RESOLVE",
    "resolveScopes": ["USER", "GLOBAL"],
    "userId": "user-123",
    "username": "layout.user",
    "roleIds": ["admin"]
  }
}
```

## Required Backend Resolution Order

The backend should resolve layouts in this order:

1. personal user layout
2. shared default layout
3. dashboard JSON default layout

That means:

1. find `USER` layout for `dashboardId + userId`
2. if not found, find `GLOBAL` layout for `dashboardId`
3. if not found, return nothing and let frontend use the JSON layout

This is what gives the exact behavior you asked for:

- admin saves default
- normal user sees default first
- normal user overrides
- same user logs in again and sees the personal override

## Local Storage Behavior

Local storage still exists, but only as fallback.

- `Save My Layout` writes local storage and API
- `Save As Default` writes API only
- load falls back to local storage only if API does not return a saved layout

This avoids a shared default save being incorrectly stored as a personal browser override.

## Recommended Database Design

Use one main table for active layouts.

Optional: use one history table if you want audit/history of every change.

### Main Table

Table name:

- `dashboard_layouts`

Purpose:

- stores the latest active layout for each dashboard and scope

Recommended schema:

```sql
create table dashboard_layouts (
    id bigint generated always as identity primary key,
    tenant_id varchar(100) not null,
    dashboard_id varchar(150) not null,
    scope_type varchar(20) not null,
    scope_id varchar(150) not null,
    user_id varchar(150),
    username varchar(255),
    layout_version int not null default 1,
    layout_json jsonb not null,
    source varchar(30) not null default 'UI',
    is_active boolean not null default true,
    created_by varchar(150) not null,
    updated_by varchar(150) not null,
    created_at timestamp not null default current_timestamp,
    updated_at timestamp not null default current_timestamp,
    constraint ck_dashboard_layouts_scope_type
      check (scope_type in ('GLOBAL', 'USER')),
    constraint uq_dashboard_layouts_scope
      unique (tenant_id, dashboard_id, scope_type, scope_id)
);
```

### Column Details

| Column | Type | Required | Meaning |
|---|---|---|---|
| `id` | `bigint` | yes | surrogate primary key |
| `tenant_id` | `varchar(100)` | yes | tenant or client identifier |
| `dashboard_id` | `varchar(150)` | yes | dashboard screen key, for example `all-chart-1` |
| `scope_type` | `varchar(20)` | yes | `GLOBAL` or `USER` |
| `scope_id` | `varchar(150)` | yes | `GLOBAL` for shared default, or the actual user id for personal layout |
| `user_id` | `varchar(150)` | no | actual user who owns or created the layout |
| `username` | `varchar(255)` | no | readable username for audit/debugging |
| `layout_version` | `int` | yes | version from payload, currently `1` |
| `layout_json` | `jsonb` | yes | full saved layout object |
| `source` | `varchar(30)` | yes | usually `UI`; useful if imports or admin jobs are added later |
| `is_active` | `boolean` | yes | allows soft disable if needed |
| `created_by` | `varchar(150)` | yes | user who created the row |
| `updated_by` | `varchar(150)` | yes | user who last updated the row |
| `created_at` | `timestamp` | yes | row creation time |
| `updated_at` | `timestamp` | yes | last update time |

### Meaning Of Scope

| scope_type | scope_id | Meaning |
|---|---|---|
| `GLOBAL` | `GLOBAL` | shared default layout for everyone |
| `USER` | `user-123` | personal layout for one user |

### Example Rows

| tenant_id | dashboard_id | scope_type | scope_id | user_id | Meaning |
|---|---|---|---|---|---|
| `tenantA` | `all-chart-1` | `GLOBAL` | `GLOBAL` | `admin-001` | shared default saved by admin |
| `tenantA` | `all-chart-1` | `USER` | `user-123` | `user-123` | personal layout override |

### Required Indexes

```sql
create unique index uq_dashboard_layouts_scope
on dashboard_layouts (tenant_id, dashboard_id, scope_type, scope_id);

create index ix_dashboard_layouts_user_lookup
on dashboard_layouts (tenant_id, dashboard_id, user_id);

create index ix_dashboard_layouts_updated_at
on dashboard_layouts (updated_at desc);
```

Notes:

- the unique index prevents duplicate active rows for the same dashboard and scope
- the user lookup index helps when loading personal layouts first

## Optional History Table

If you want to keep every save version, add a history table.

Table name:

- `dashboard_layout_history`

Purpose:

- stores an audit trail of all changes

Recommended schema:

```sql
create table dashboard_layout_history (
    history_id bigint generated always as identity primary key,
    layout_id bigint,
    tenant_id varchar(100) not null,
    dashboard_id varchar(150) not null,
    scope_type varchar(20) not null,
    scope_id varchar(150) not null,
    user_id varchar(150),
    username varchar(255),
    layout_version int not null,
    layout_json jsonb not null,
    action_type varchar(20) not null,
    changed_by varchar(150) not null,
    changed_at timestamp not null default current_timestamp
);
```

### History Column Meaning

| Column | Meaning |
|---|---|
| `history_id` | history row primary key |
| `layout_id` | reference to `dashboard_layouts.id` when applicable |
| `action_type` | `INSERT` or `UPDATE` |
| `changed_by` | user who performed save |
| `changed_at` | when the save happened |

Use this table only if you need:

- audit
- rollback
- who changed what and when

If you do not need those, the main table alone is enough.

## Mapping Frontend Payload To Database

| Frontend field | Database column |
|---|---|
| `requestData.dashboardId` | `dashboard_id` |
| `requestData.scopeType` | `scope_type` |
| `requestData.scopeId` | `scope_id` |
| `requestData.userId` | `user_id` |
| `requestData.username` | `username` |
| `requestData.layout.version` | `layout_version` |
| `requestData.layout` | `layout_json` |

Additional backend values:

- `tenant_id` should normally come from auth/session/header, not from the UI
- `created_by` and `updated_by` should come from authenticated user context

## Save Logic In Backend

### Personal Save

When request has:

- `scopeType = USER`
- `scopeId = <currentUserId>`

Backend should upsert one row in `dashboard_layouts`.

Example:

```sql
insert into dashboard_layouts (
    tenant_id,
    dashboard_id,
    scope_type,
    scope_id,
    user_id,
    username,
    layout_version,
    layout_json,
    created_by,
    updated_by
)
values (
    :tenant_id,
    :dashboard_id,
    'USER',
    :user_id,
    :user_id,
    :username,
    :layout_version,
    cast(:layout_json as jsonb),
    :actor_user_id,
    :actor_user_id
)
on conflict (tenant_id, dashboard_id, scope_type, scope_id)
do update set
    username = excluded.username,
    layout_version = excluded.layout_version,
    layout_json = excluded.layout_json,
    updated_by = excluded.updated_by,
    updated_at = current_timestamp;
```

### Shared Default Save

When request has:

- `scopeType = GLOBAL`
- `scopeId = GLOBAL`

Backend should upsert one global row for that dashboard.

Only admin users should be allowed to do this.

## Load Logic In Backend

When request has:

- `scopeType = RESOLVE`
- `resolveScopes = ['USER', 'GLOBAL']`
- `dashboardId`
- `userId`

Backend should do:

```sql
select layout_json
from dashboard_layouts
where tenant_id = :tenant_id
  and dashboard_id = :dashboard_id
  and scope_type = 'USER'
  and scope_id = :user_id
  and is_active = true;
```

If not found:

```sql
select layout_json
from dashboard_layouts
where tenant_id = :tenant_id
  and dashboard_id = :dashboard_id
  and scope_type = 'GLOBAL'
  and scope_id = 'GLOBAL'
  and is_active = true;
```

If still not found:

- return no saved layout
- frontend will use JSON-defined layout

## Minimum Backend Contract Needed

At minimum, the backend should:

1. accept `dashboardId`
2. accept `scopeType`
3. accept `scopeId`
4. accept the full `layout`
5. identify the actual logged-in user
6. allow only admins to save `GLOBAL`
7. resolve `USER` first, then `GLOBAL`
8. return the saved layout at the configured `responsePath`

## Frontend Files Involved

- [dashboard.component.ts](C:\Users\raviraj.meena_simadv\edit-func\projects\my-app\src\app\dashboard\dashboard.component.ts)
- [dashboard.component.html](C:\Users\raviraj.meena_simadv\edit-func\projects\my-app\src\app\dashboard\dashboard.component.html)
- [dashboard.component.scss](C:\Users\raviraj.meena_simadv\edit-func\projects\my-app\src\app\dashboard\dashboard.component.scss)
- [all-chart-1.json](C:\Users\raviraj.meena_simadv\edit-func\projects\my-app\public\assets\dashboard-config\all-chart-1.json)
- [config.service.ts](C:\Users\raviraj.meena_simadv\edit-func\libs\shared\libraries\generic-shared-library\src\lib\shared-services\config.service.ts)
