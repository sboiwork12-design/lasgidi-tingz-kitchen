# Scope: Image Assets Update & Frontend Rebuild

## Architecture
- **Frontend Assets**: Images placed at project root.
- **Frontend Files**: `menu.html` (raw HTML) and `mount.tsx` (React client UI).
- **Build Pipeline**: `node build.js` compiles the TSX modules into `react-bundle.js`.

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| 1 | Asset Placement | Copy and rename the uploaded images from the artifacts folder to the project root | None | PLANNED |
| 2 | HTML Path Update | Update image source paths in `menu.html` for Asun Pasta, Asun Party Tray, Tropical Zobo 2L, Asun Tray - Small, and Tropical Zobo 4L. Set `object-fit: cover` and `object-position: center`. | M1 | PLANNED |
| 3 | React Path Update | Update focusRailItems image sources in `mount.tsx`. Set `object-fit: cover` and `object-position: center`. | M1 | PLANNED |
| 4 | Frontend Compilation | Run `node build.js` to compile the bundle. | M2, M3 | PLANNED |
| 5 | Integrity Audit & Verification | Run tests and Forensic Auditor check to ensure no breakage or violations. | M4 | PLANNED |

## Code Layout
- `menu.html` - Food menu page.
- `mount.tsx` - React entry point.
- `build.js` - Bundle builder.
- Root folder - Image destinations.
