# Dashboard Layout Persistence

## Purpose

This feature allows dashboard widget positions and sizes to be saved and loaded from an API instead of only using local storage.

It supports two save scopes:

- `Save My Layout`: personal layout for the logged-in user
- `Save As Default`: shared default layout, intended for admins

## Requirement Summary

The required behavior is:

1. Admin can save a default dashboard layout.
2. A normal user should first see the default layout.
3. A normal user can change the layout and save a personal override.
4. On the next login, that user should see their own saved layout.

## Current UI

The dashboard toolbar now has:

- `Edit Layout`
- `Cancel`
- `Save My Layout`
- `Save As Default`

`Save As Default` is shown only for admin users.

Admin detection currently works like this:

- if `layoutPersistence.adminRoles` is configured in dashboard JSON, those roles are used
- otherwise, any Keycloak role containing `admin` is treated as admin

## JSON Configuration

Example from `all-chart-1.json`:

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

Optional admin role config:

```json
"layoutPersistence": {
  "apiUrl": "http://localhost:4200/spriced/platform",
  "method": "post",
  "requestData": {
    "dashboardId": "all-chart-1"
  },
  "layoutKey": "layout",
  "responsePath": "responseList.0.data.0.savedState",
  "adminRoles": ["admin", "super_admin"]
}
```

## Save Request Shape

### Save My Layout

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

## Load Behavior

The frontend sends a resolve request with user context and expects the backend to return the correct layout.

Recommended backend resolution order:

1. `USER` layout for the logged-in user and dashboard
2. if not found, `GLOBAL` layout for that dashboard
3. if not found, use the dashboard JSON layout

That is what makes personal override work correctly without losing the admin default.

## Local Storage Behavior

Local storage is still used as a fallback only for personal saves.

- personal save writes local storage
- default save does not write local storage

This avoids accidentally turning a shared default save into a personal browser override.

## Suggested Table Design

One simple table is enough:

```sql
create table dashboard_layouts (
    id bigint primary key,
    tenant_id varchar(100) not null,
    dashboard_id varchar(100) not null,
    scope_type varchar(20) not null,
    scope_id varchar(100) not null,
    layout_json jsonb not null,
    created_by varchar(100) not null,
    updated_by varchar(100) not null,
    created_at timestamp not null,
    updated_at timestamp not null,
    constraint uq_dashboard_scope unique (tenant_id, dashboard_id, scope_type, scope_id)
);
```

Meaning of scope:

- `GLOBAL` + `GLOBAL`: shared default layout
- `USER` + `<userId>`: personal layout for one user

## Backend Responsibility

The frontend now sends enough data, but the backend must:

1. validate who is allowed to save `GLOBAL`
2. save `USER` and `GLOBAL` separately
3. resolve `USER` first, then `GLOBAL`
4. return layout using the configured `responsePath`

## Frontend Files

Main files involved:

- `projects/my-app/src/app/dashboard/dashboard.component.ts`
- `projects/my-app/src/app/dashboard/dashboard.component.html`
- `projects/my-app/src/app/dashboard/dashboard.component.scss`
- `projects/my-app/public/assets/dashboard-config/all-chart-1.json`
- `libs/shared/libraries/generic-shared-library/src/lib/shared-services/config.service.ts`

