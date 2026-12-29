package main

import (
	"context"
	"fmt"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"sync"

	"github.com/wailsapp/wails/v3/pkg/application"
)

// LauncherVersion is the version of the launcher itself. Override at build
// time with: -ldflags="-X main.LauncherVersion=x.y.z".
var LauncherVersion = "0.1.0"

// App is the Wails v3 service backend.
type App struct {
	app         *application.App
	mu          sync.RWMutex
	accountMu   sync.Mutex
	customPaths map[string]string
	releaseURLs map[string]string
}

// NewApp creates the launcher backend and loads the user's custom paths.
func NewApp() *App {
	cfg := loadConfig()
	return &App{
		customPaths: cfg.CustomPaths,
		releaseURLs: make(map[string]string),
	}
}

func (a *App) setApp(app *application.App) {
	a.mu.Lock()
	defer a.mu.Unlock()
	a.app = app
}

// GetState returns every app, its installed version and the latest release.
// force bypasses the short-lived GitHub cache.
func (a *App) GetState(force bool) (LauncherState, error) {
	a.mu.RLock()
	customPaths := make(map[string]string, len(a.customPaths))
	for id, path := range a.customPaths {
		customPaths[id] = path
	}
	a.mu.RUnlock()

	apps := make([]AppInfo, len(appCatalog))
	var wg sync.WaitGroup
	for i, def := range appCatalog {
		wg.Add(1)
		go func(index int, definition appDefinition) {
			defer wg.Done()
			apps[index] = buildAppInfo(definition, customPaths[definition.ID], force)
		}(i, def)
	}
	wg.Wait()

	a.mu.Lock()
	for _, info := range apps {
		if info.ReleaseURL != "" {
			a.releaseURLs[info.ID] = info.ReleaseURL
		}
	}
	a.mu.Unlock()

	return LauncherState{
		Apps:     apps,
		Account:  a.GetAccount(),
		Version:  LauncherVersion,
		Platform: runtime.GOOS,
	}, nil
}

func buildAppInfo(def appDefinition, customPath string, force bool) AppInfo {
	info := AppInfo{
		ID:          def.ID,
		Name:        def.Name,
		Tagline:     def.Tagline,
		Description: def.Description,
		Repo:        def.Repo,
		Icon:        def.Icon,
		Accent:      def.Accent,
		CustomPath:  customPath,
	}

	installed := detectInstalled(def, customPath)
	info.Installed = installed.Found
	info.InstalledVersion = normalizeVersion(installed.Version)
	info.InstallPath = installed.Path
	info.Development = installed.Development

	releases, err := fetchReleases(def.Repo, force)
	if err != nil {
		info.Error = err.Error()
		if info.Installed {
			info.Status = "installed"
		} else {
			info.Status = "error"
		}
		return info
	}

	latest := pickLatestRelease(releases)
	if latest == nil {
		if info.Installed {
			info.Status = "installed"
		} else {
			info.Status = "no-release"
		}
		return info
	}

	info.LatestVersion = normalizeVersion(latest.TagName)
	info.LatestTag = latest.TagName
	info.ReleaseURL = latest.HTMLURL
	if info.ReleaseURL == "" {
		info.ReleaseURL = fmt.Sprintf("https://github.com/%s/releases", def.Repo)
	}
	info.ReleaseNotes = truncateText(latest.Body, 4000)
	info.PublishedAt = latest.PublishedAt
	info.AssetCount = len(latest.Assets)
	info.ReleaseHasAssets = len(latest.Assets) > 0
	info.PlatformAsset, info.PlatformAssetURL = pickPlatformAsset(latest.Assets, runtime.GOOS, runtime.GOARCH, def)

	if info.Installed && info.InstalledVersion != "" && info.LatestVersion != "" {
		info.UpdateAvailable = compareVersions(info.LatestVersion, info.InstalledVersion) > 0
	}

	switch {
	case info.Installed && info.UpdateAvailable:
		info.Status = "update"
	case info.Installed:
		info.Status = "installed"
	default:
		info.Status = "not-installed"
	}

	return info
}

// OpenApp launches an installed TERRA app.
func (a *App) OpenApp(id string) error {
	def, ok := findApp(id)
	if !ok {
		return fmt.Errorf("unknown application: %s", id)
	}

	a.mu.RLock()
	customPath := a.customPaths[id]
	a.mu.RUnlock()

	installed := detectInstalled(def, customPath)
	if !installed.Found {
		return fmt.Errorf("%s is not installed", def.Name)
	}
	if installed.Path == "" {
		return fmt.Errorf("could not locate the executable for %s; set the application path", def.Name)
	}
	return openAppPath(installed.Path)
}

// OpenRelease opens the GitHub release page of an app. The URL is the one
// returned by the last state read, so it points at the exact release shown in
// the interface. The releases list is the fallback when no release was read.
func (a *App) OpenRelease(id string) error {
	def, ok := findApp(id)
	if !ok {
		return fmt.Errorf("unknown application: %s", id)
	}
	a.mu.RLock()
	app := a.app
	releaseURL := a.releaseURLs[id]
	a.mu.RUnlock()
	if app == nil {
		return fmt.Errorf("launcher is not ready")
	}

	base := fmt.Sprintf("https://github.com/%s/", def.Repo)
	if !strings.HasPrefix(releaseURL, base) {
		releaseURL = fmt.Sprintf("https://github.com/%s/releases", def.Repo)
	}
	return app.Browser.OpenURL(releaseURL)
}

// OpenRepo opens the GitHub repository of an app.
func (a *App) OpenRepo(id string) error {
	def, ok := findApp(id)
	if !ok {
		return fmt.Errorf("unknown application: %s", id)
	}
	a.mu.RLock()
	app := a.app
	a.mu.RUnlock()
	if app == nil {
		return fmt.Errorf("launcher is not ready")
	}
	return app.Browser.OpenURL(fmt.Sprintf("https://github.com/%s", def.Repo))
}

// CheckLauncherUpdate triggers the Wails v3 in-app updater flow for TERRA Launcher.
func (a *App) CheckLauncherUpdate() error {
	a.mu.RLock()
	app := a.app
	a.mu.RUnlock()
	if app == nil {
		return fmt.Errorf("launcher is not ready")
	}
	go func() {
		if err := app.Updater.CheckAndInstall(context.Background()); err != nil {
			app.Logger.Error("launcher update flow", "error", err)
		}
	}()
	return nil
}

// SetCustomPath remembers where an app is installed. It is useful for
// portable builds and for development builds outside /Applications.
func (a *App) SetCustomPath(id, path string) error {
	if _, ok := findApp(id); !ok {
		return fmt.Errorf("unknown application: %s", id)
	}

	path = strings.TrimSpace(path)
	if path == "" {
		return a.ClearCustomPath(id)
	}

	path = normalizeCustomPath(path)
	info, err := os.Stat(path)
	if err != nil {
		return fmt.Errorf("path not found: %s", path)
	}
	if !info.IsDir() && info.Mode()&0o111 == 0 {
		return fmt.Errorf("path is not an executable application: %s", path)
	}

	absolute, err := filepath.Abs(path)
	if err != nil {
		return err
	}

	a.mu.Lock()
	defer a.mu.Unlock()
	a.customPaths[id] = absolute
	if err := saveConfig(launcherConfig{CustomPaths: a.customPaths}); err != nil {
		return fmt.Errorf("could not save the configuration: %w", err)
	}
	return nil
}

// ClearCustomPath removes the manual path of an app.
func (a *App) ClearCustomPath(id string) error {
	if _, ok := findApp(id); !ok {
		return fmt.Errorf("unknown application: %s", id)
	}

	a.mu.Lock()
	defer a.mu.Unlock()
	delete(a.customPaths, id)
	if err := saveConfig(launcherConfig{CustomPaths: a.customPaths}); err != nil {
		return fmt.Errorf("could not save the configuration: %w", err)
	}
	return nil
}

// GetAccount returns the TERRA account signed in on this machine. The
// applications call Current when their window comes back to the front, so the
// launcher reads it again on focus as well: a sign-in or sign-out made in one
// of them is seen without checking the releases.
func (a *App) GetAccount() AccountInfo {
	a.accountMu.Lock()
	defer a.accountMu.Unlock()
	return readAccount()
}

// GetVersion returns the launcher version.
func (a *App) GetVersion() string {
	return LauncherVersion
}

// GetPlatform returns the current operating system.
func (a *App) GetPlatform() string {
	return runtime.GOOS
}

func normalizeCustomPath(path string) string {
	if i := strings.Index(path, ".app/Contents/MacOS/"); i >= 0 {
		return path[:i+len(".app")]
	}
	return strings.TrimRight(path, "/")
}
