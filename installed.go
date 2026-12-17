package main

import (
	"os"
	"path/filepath"
	"regexp"
	"strings"
)

// versionInFilename matches versions embedded in portable file names, such as
// TERRA-macOS-arm64-v0.10.0.zip. It is only a fallback: bundle metadata is
// more reliable when available.
var versionInFilename = regexp.MustCompile(`(?i)(?:^|[^0-9])v?(\d+\.\d+(?:\.\d+)?)`)

func detectInstalled(def appDefinition, customPath string) installedApp {
	if customPath != "" {
		if app, ok := inspectCustomPath(def, customPath); ok {
			return app
		}
	}
	return detectInstalledPlatform(def)
}

func inspectCustomPath(def appDefinition, path string) (installedApp, bool) {
	info, err := os.Stat(path)
	if err != nil {
		return installedApp{}, false
	}

	if info.IsDir() {
		if isAppBundle(path) {
			return installedApp{
				Found:       true,
				Path:        path,
				Version:     versionFromBundle(path),
				Development: isDevBuildPath(path),
			}, true
		}
		if devApp, ok := findDevBuild(def, path); ok {
			return devApp, true
		}
		return installedApp{}, false
	}

	return installedApp{
		Found:       true,
		Path:        path,
		Version:     versionFromFilename(path),
		Development: isDevBuildPath(path),
	}, true
}

func isAppBundle(path string) bool {
	if strings.HasSuffix(strings.ToLower(path), ".app") {
		return true
	}
	_, err := os.Stat(filepath.Join(path, "Contents", "Info.plist"))
	return err == nil
}

func isDevBuildPath(path string) bool {
	clean := filepath.ToSlash(filepath.Clean(path))
	return strings.Contains(clean, "/build/bin/") || strings.HasSuffix(clean, "/build/bin")
}

func findDevBuild(def appDefinition, repoPath string) (installedApp, bool) {
	buildBin := filepath.Join(repoPath, "build", "bin")
	entries, err := os.ReadDir(buildBin)
	if err != nil {
		return installedApp{}, false
	}

	if def.BundleName != "" {
		candidate := filepath.Join(buildBin, def.BundleName)
		if info, err := os.Stat(candidate); err == nil && info.IsDir() {
			return installedApp{
				Found:       true,
				Path:        candidate,
				Version:     versionFromBundle(candidate),
				Development: true,
			}, true
		}
	}

	for _, entry := range entries {
		if !entry.IsDir() || !strings.HasSuffix(strings.ToLower(entry.Name()), ".app") {
			continue
		}
		candidate := filepath.Join(buildBin, entry.Name())
		return installedApp{
			Found:       true,
			Path:        candidate,
			Version:     versionFromBundle(candidate),
			Development: true,
		}, true
	}

	for _, entry := range entries {
		if entry.IsDir() {
			continue
		}
		info, err := entry.Info()
		if err != nil || info.Mode()&0o111 == 0 {
			continue
		}
		candidate := filepath.Join(buildBin, entry.Name())
		return installedApp{
			Found:       true,
			Path:        candidate,
			Version:     versionFromFilename(candidate),
			Development: true,
		}, true
	}

	return installedApp{}, false
}

func versionFromFilename(path string) string {
	base := filepath.Base(path)
	if match := versionInFilename.FindStringSubmatch(base); len(match) == 2 {
		return match[1]
	}
	return ""
}
