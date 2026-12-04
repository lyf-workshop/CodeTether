# CodeTether validation sources from November 2026

This collection preserves supporting code from desktop and Android validation on November 19–22. The directory names follow the original work areas. The sources are historical snapshots. The project baseline is v0.1.0-alpha.6, commit `e495940792b611b21d025defa1e1c5a7d8e6d58b`.

## Supporting files

| Work area | Material |
| --- | --- |
| [November 20 UI demo](codetether-audit-1120-demo/) | Synthetic host fixture and Playwright browser, stress and video checks. |
| [D3A native validation](codetether-d3a-native/) | Python scripts for preparing and serving the validation build, interacting with the Windows desktop app and capturing evidence. The JavaScript probe inspects the UI. |
| [D3B review](codetether-d3b-review/) | Review build's local static server. |
| [UI formatting snapshot](codetether-ui-audit-20261120/format-lf-58bdd707a0ec406b855b77919acaf036/apps/web/src/components/app-shell/command-palette.tsx) | Command palette source from the formatting check. This was the sole file with new content across the two UI source snapshots. |
| [W0E title bar payload](w0e-native-titlebar-overlay-payload/native_capture.py) | Windows capture script for the named title bar test window. |

The browser scripts resolve the installed Playwright package and its matching Chromium. The host fixture imports the built host package from this checkout. The demo stores generated data under the OS temporary directory by default. Set `CODETETHER_AUDIT_DIR` to choose another directory. The D3A scripts use `CODETETHER_D3A_DIR` for the native test build and `CODETETHER_D3A_EVIDENCE_DIR` for the capture destination. The D3B server uses `CODETETHER_D3B_WEB_DIR` for its prepared site. These settings replace the original workstation paths.

## Related Git worktrees

| Original location | Branch under `archive/2026-12-04-f-drive/` | Commit |
| --- | --- | --- |
| `codetether-d3a-native/base` | `codetether-d3a-native-base` | `6fb9dd3c73d95f5c954c6c178db707da139b2121` |
| `codetether-d3b-baseline` | `codetether-d3b-baseline` | `5aa8ae5adffcffd91b59ccef919bcd9d574885cb` |
| `w0e-native-titlebar-overlay` | `w0e-native-titlebar-overlay` | `dfbd97ca5f9bdb3054b0208fc81618c88695e6c3` |

## Coverage

Both November 20 UI snapshots contained 1,319 ordinary files apiece. Git object comparisons against the baseline history, including a comparison with CRLF normalized to LF, identified the single formatting snapshot file linked above. The 89 files in the Android source tar and the 89 files in the unpacked Android source selection also matched existing objects. The W0E overlay commit carries the same Rust host supervisor and both Tauri configuration files found in the standalone payload.

The collection omits runtime databases, session records, screenshots, recordings, logs, machine settings, dependencies, built executables and other generated outputs. The W0E supervisor, W0E desktop, W0E title bar and W0F merge target directories hold Rust build outputs. The incremental backup holds compiler artifacts.
