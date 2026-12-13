<p align="center">
  <img src="docs/img/marks/terra-open-initiative.png" alt="TERRA Open Initiative logo" width="220"><br>
  An independent, nongovernmental initiative dedicated to the development of scientific research and tools for Earth Observation and Remote Sensing, with applications addressing challenges associated with the United Nations Sustainable Development Goals (SDGs).
</p>

# TERRA Launcher

Desktop application and portal of the **TERRA Open Initiative**. It brings the TERRA Earth Observation and TERRA Ground Truth applications together in a single window.

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/img/apps/terra-laucher-home.png" alt="TERRA Launcher interface showing the Applications section" width="100%"><br>
      <em>Applications: detect, open, and track releases.</em>
    </td>
    <td align="center" width="50%">
      <img src="docs/img/apps/terra-launcher-profile.png" alt="TERRA Launcher interface showing the home section" width="100%"><br>
      <em>Profile: Acitivity history and profile custom.</em>
    </td>
  </tr>
</table>

## Contents

- [Features](#features)
- [Applications](#applications)
- [Development](#development)
- [Repository structure](#repository-structure)
- [Data and settings](#data-and-settings)
- [Licensing](#licensing)

---

## Features

- Identifies installed copies of the applications.
- Compares installed versions against GitHub releases.
- Opens installed applications and release pages.
- Manages the shared TERRA account from **Profile**: registration, sign-in, sign-out, edits to display name and images, and the NASA Earthdata user token used by Ground Truth.

The launcher **does not download or install updates**. It opens the release page matching the release shown in the interface, and the application card warns when that release has no binary files. The profile reflects changes made in either TERRA application when the launcher returns to the foreground.

## Applications

The launcher detects, opens, and tracks releases of the TERRA applications.

<table>
  <tr>
    <th align="center" width="50%">TERRA Earth Observation</th>
    <th align="center" width="50%">TERRA Ground Truth</th>
  </tr>
  <tr>
    <td align="center" valign="top">
      <img src="docs/img/marks/terra-eo-patch.png" alt="TERRA Earth Observation emblem" width="120">
    </td>
    <td align="center" valign="top">
      <img src="docs/img/marks/terra-ground-truth-patch.png" alt="TERRA Ground Truth emblem" width="120">
    </td>
  </tr>
  <tr>
    <td valign="top">
      Desktop application for satellite image analysis and the investigation of changes on the Earth's surface.
      <ul>
        <li>Different image analysis and classification methods.</li>
        <li>Comparison of model results and investigation of classification errors.</li>
        <li>Assessment of differences across regions and time periods.</li>
        <li>Analysis of vegetation, surface water, and radar.</li>
        <li>Agricultural field boundaries and overlay with public geospatial records.</li>
      </ul>
    </td>
    <td valign="top">
      Geospatial annotation and dataset development tool for Computer Vision applications.
      <ul>
        <li>Annotation of satellite images and frames extracted from videos.</li>
        <li>Recording of road conditions, mud traps, and other features of tropical environments.</li>
        <li>Designed for hard-to-reach regions.</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td align="center" valign="top">
      <img src="docs/img/apps/terra-eo-model-trafegability-predict.png" alt="TERRA Earth Observation interface showing school layers, route segments, and CBERS-4A imagery" width="100%"><br>
      <em>Geospatial layers and satellite imagery.</em>
    </td>
    <td align="center" valign="top">
      <img src="docs/img/apps/terra-ground-truth-frame-note.png" alt="TERRA Ground Truth interface showing vehicle annotations on a stretch of the BR-230 highway with geographic context" width="100%"><br>
      <em>Frame logging, annotations, and geographic context.</em>
    </td>
  </tr>
  <tr>
    <td align="center"><sub>Repository: private</sub></td>
    <td align="center"><sub>Repository: public</sub></td>
  </tr>
</table>

---

## Development

All commands must be run from the root of this repository.

### 1. Requirements

- Go 1.26
- Node.js 20.19 or later
- Wails v2.13.0

```sh
go install github.com/wailsapp/wails/v2/cmd/wails@v2.13.0
```

### 2. Private `TERRA-account` module

The launcher imports the private module `github.com/rexionmars/TERRA-account v0.1.0`. You need read access to that repository and must configure Go accordingly:

```sh
go env -w GOPRIVATE=github.com/rexionmars/*
```

To develop the account package and the launcher together, create a `go.work` file at the root (ignored by Git) pointing to your `TERRA-account` checkout:

```go
go 1.26.0

use (
	.
	../TERRA-account
)
```

### 3. Build and run

```sh
wails dev     # development with live reload
wails build   # produces the packaged application
```

The output of `wails build` is saved to `build/bin`:

| System | Generated file |
|---|---|
| macOS | `TERRA Launcher.app` |
| Windows | `TERRA-Launcher.exe` |
| Linux | `TERRA-Launcher` |

### 4. Checks

```sh
gofmt -l .
go vet ./...
cd frontend && npm run build
```

### GitHub authentication

The Earth Observation repository is private; the Ground Truth repository is public. When available, the launcher sends a token, in this order of priority:

1. `GITHUB_TOKEN`
2. `GH_TOKEN`
3. The token returned by `gh auth token`, if the GitHub CLI is authenticated

Without a token, the private repository responds with a 404 and the card reports that the lookup failed.

---

## Repository structure

| File or folder | Purpose |
|---|---|
| `main.go` | Wails window and bindings |
| `app.go` | State, installed applications, custom paths, opening applications and release pages |
| `catalog.go` | Application names, repositories, colors, and release file patterns |
| `github.go` | GitHub API, token lookup, caching, and release selection |
| `installed_*.go` | Per-platform detection of installations |
| `open_*.go` | Per-platform opening of installed applications |
| `account.go` | Reading and updating the shared TERRA account |
| `types.go` | Types sent to the interface |
| `wails.json`, `go.mod` | Application configuration and dependencies |
| `frontend/` | React and TypeScript interface |
| `build/` | Per-platform assets and packaging settings |

## Data and settings

- **Installed applications:** the platform's usual installation locations, followed by custom paths saved for each application. Custom paths allow portable or development versions outside `/Applications`.
- **Releases:** up to the 30 most recent releases of each repository, fetched through the GitHub API and cached in memory for 10 minutes. **Check releases** forces a new lookup.
- **Account:** the shared profile and session are stored in `TERRA-Account` in the user's configuration folder. The launcher uses `TERRA-account` for sign-in, sign-out, and profile updates. The account package may remove expired sessions when opening the folder.
- **Activity:** the profile calendar reads each application's own local records: inference runs from `terra/geosense.db` for TERRA Earth Observation, and answer or frame saves from the `annotations.sqlite` of every Ground Truth project listed for the account. Launcher launches are not counted.

The launcher configuration is stored at `terra-launcher/config.json` inside the user's configuration folder:

| System | Path |
|---|---|
| macOS | `~/Library/Application Support/terra-launcher/config.json` |
| Windows | `%AppData%\terra-launcher\config.json` |
| Linux | `$XDG_CONFIG_HOME/terra-launcher/config.json` or `~/.config/terra-launcher/config.json` |

---

## Licensing

<!-- TODO: state the launcher's code license and add a LICENSE file. -->

- **Launcher code:** see the `LICENSE` file in this repository.
- **Third-party materials, data, and resources:** remain subject to their respective licenses and terms of use.
