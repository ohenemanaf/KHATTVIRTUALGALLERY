# Contributing to KhattVirtualGallery

## 1. Development Workflow

1. **Branching**: Create feature branches from `main` using descriptive names:
   - `feat/gallery-atrium-lighting`
   - `fix/placard-aria-focus`
   - `docs/update-api-contracts`
2. **Commits**: Follow [Conventional Commits](https://www.conventionalcommits.org/):
   - `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`
3. **Pull Requests**: Every PR must pass linting, type-checking, and automated tests before merge.

## 2. Code Quality Standards

- **TypeScript (`apps/gallery`)**: Strict mode enabled (`"strict": true`). No `any` without explicit justification.
- **Python (`services/typography-engine`)**: Type annotations on all public functions, validated with `mypy`/`ruff`, formatted with `ruff format`.
- **Modularity**: Keep 3D scene components, state management, and API clients cleanly separated.
- **Accessibility**: All interactive 3D elements must have corresponding keyboard-navigable and screen-reader-accessible DOM controls.

## 3. Contract Changes

Any change to `contracts/artwork/v1/` requires:
1. Updating `artwork.schema.json`.
2. Updating both TypeScript interfaces and Pydantic models.
3. Updating `API_CONTRACTS.md` and fixture data.
