# Shared Library Two-Way Push & Merge Workflow

This document describes the workflow for managing the shared library submodule and keeping it synchronized across multiple projects.

## Repository Structure

```
┌─────────────────────────────────────────────────────────┐
│                  SHARED LIBRARY REPO                     │
│  https://github.com/ajaysim321/shared-submodule-library │
│                                                          │
│  • Generic components                                    │
│  • Shared services                                       │
│  • Utilities                                             │
└─────────────────────────────────────────────────────────┘
                            │
           ┌────────────────┼────────────────┐
           │                │                │
           ▼                ▼                ▼
┌──────────────────┐ ┌──────────────────┐ ┌──────────────────┐
│   my-offhighway  │ │   my-core-app    │ │   my-app (DVM)   │
│   Project Repo   │ │   Project Repo   │ │   Project Repo   │
│                  │ │                  │ │                  │
│ libs/shared/ ◄───┼─┼──────────────────┼─┼── Submodule      │
│ custom/          │ │ custom/          │ │ custom/          │
└──────────────────┘ └──────────────────┘ └──────────────────┘
```

## Versioning Strategy

### Shared Library Versioning

The shared library uses **Semantic Versioning (SemVer)**: `MAJOR.MINOR.PATCH`

| Version Part | When to Increment | Example |
|--------------|-------------------|---------|
| **MAJOR** | Breaking changes to component APIs, service interfaces | `2.0.0` |
| **MINOR** | New features, new components, backward-compatible changes | `1.1.0` |
| **PATCH** | Bug fixes, performance improvements, documentation | `1.0.1` |

**Version Tags in Shared Library:**
```bash
# Tag format: v{MAJOR}.{MINOR}.{PATCH}
v1.0.0    # Initial release
v1.1.0    # Added new component
v1.1.1    # Bug fix
v2.0.0    # Breaking API change
```

### Project Versioning

Each project maintains its own version independent of the shared library. Track which shared library version is used in:
- `package.json` (custom field)
- `.gitmodules` (submodule commit)

## Workflow: Updating Shared Library

### Scenario 1: Pull Latest Changes from Shared Library

When the shared library has been updated and you want to pull the changes into your project:

```bash
# 1. Navigate to your project root
cd /path/to/dvm_visualization_tool

# 2. Update the submodule to latest
git submodule update --remote libs/shared

# 3. Verify the update
cd libs/shared
git log -1  # Check the latest commit
cd ../..

# 4. Test your application
npm run start

# 5. If everything works, commit the submodule update
git add libs/shared
git commit -m "chore: update shared library to latest version"
git push
```

### Scenario 2: Update to Specific Version

When you want to use a specific version of the shared library:

```bash
# 1. Navigate to the submodule
cd libs/shared

# 2. Fetch all tags and branches
git fetch --all --tags

# 3. Checkout the specific version
git checkout v1.2.0

# 4. Go back to project root
cd ../..

# 5. Commit the submodule reference
git add libs/shared
git commit -m "chore: pin shared library to v1.2.0"
git push
```

### Scenario 3: Contribute Changes Back to Shared Library

When you've made improvements in your project that should be in the shared library:

```bash
# 1. Navigate to the submodule
cd libs/shared

# 2. Create a feature branch
git checkout -b feature/new-component

# 3. Make your changes to the shared library files
# Edit files in libs/shared/libraries/generic-shared-library/src/...

# 4. Commit and push to the shared library repo
git add .
git commit -m "feat: add new component"
git push origin feature/new-component

# 5. Create a Pull Request in the shared library repo
# Go to https://github.com/ajaysim321/shared-submodule-library
# Create PR from feature/new-component to main

# 6. After PR is merged, update your project to use the new version
cd ../..
git submodule update --remote libs/shared
git add libs/shared
git commit -m "chore: update shared library with new component"
git push
```

## Workflow: Managing Custom Overrides

### When to Override vs. Contribute

| Situation | Action |
|-----------|--------|
| Bug fix in shared component | Contribute back to shared library |
| New generic feature | Contribute back to shared library |
| Project-specific customization | Create override in `custom/` folder |
| Temporary workaround | Create override, then contribute permanent fix |

### Creating an Override

```bash
# 1. Create the custom component folder
mkdir -p custom/global-components/button

# 2. Copy the original component as a starting point
cp libs/shared/libraries/generic-shared-library/src/lib/global-components/button/* \
   custom/global-components/button/

# 3. Modify the custom component as needed
# Edit custom/global-components/button/button.component.ts

# 4. Update the index file to use your override
# Edit custom/global-components/index.ts
# Comment out: export { ButtonComponent } from '../../libs/shared/...';
# Add: export { ButtonComponent } from './button/button.component';
```

## Commands Reference

### Initial Setup (New Project)

```bash
# Clone the project repository
git clone <project-repo-url>
cd <project-name>

# Initialize and update submodules
git submodule init
git submodule update

# Install dependencies
npm install

# Start development
npm run start
```

### Adding Shared Library to New Project

```bash
# Add the shared library as a submodule
git submodule add https://github.com/ajaysim321/shared-submodule-library.git libs/shared

# Commit the addition
git add .gitmodules libs/shared
git commit -m "chore: add shared library submodule"
```

### Daily Development Commands

```bash
# Pull latest project changes (includes submodule references)
git pull
git submodule update

# Update shared library to latest
git submodule update --remote libs/shared

# Check submodule status
git submodule status

# View submodule log
cd libs/shared && git log --oneline -5 && cd ../..
```

### Version Management Commands

```bash
# List all available versions (tags)
cd libs/shared
git fetch --tags
git tag -l

# Switch to a specific version
git checkout v1.2.0
cd ../..
git add libs/shared
git commit -m "chore: update shared library to v1.2.0"

# Create a new version in shared library
cd libs/shared
git checkout main
git pull
git tag -a v1.3.0 -m "Release v1.3.0"
git push origin v1.3.0
```

## Best Practices

### 1. Pin Versions in Production

For production deployments, always pin to a specific tag:
```bash
cd libs/shared
git checkout v1.2.0  # Use specific version, not 'main'
```

### 2. Test Before Updating

Before updating the shared library:
1. Create a feature branch in your project
2. Update the submodule
3. Run all tests
4. Test manually
5. Merge only after verification

### 3. Document Breaking Changes

When making breaking changes to the shared library:
1. Update the CHANGELOG.md in the shared library
2. Increment the MAJOR version
3. Document migration steps
4. Notify all project teams

### 4. Keep Overrides Minimal

- Only override what's necessary
- Document why each override exists
- Regularly review overrides for potential contribution back to shared library

### 5. Sync Regularly

- Update shared library weekly in development environments
- Review shared library changelog before updates
- Keep custom overrides up-to-date with shared library API changes

## Troubleshooting

### Submodule Shows Modified

```bash
# If submodule shows modified but you haven't changed it
cd libs/shared
git status
git checkout .  # Discard local changes
cd ../..
```

### Merge Conflicts in Submodule

```bash
# If you have conflicts in submodule reference
git checkout --theirs libs/shared  # or --ours
git submodule update
```

### Submodule Not Initialized

```bash
# If submodule folder is empty
git submodule init
git submodule update
```

### Reset Submodule to Tracked Commit

```bash
# Reset submodule to the commit tracked by the parent repo
git submodule update --init --force
```
