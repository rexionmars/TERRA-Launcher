package main

import (
	"context"
	"embed"
	"log"

	"github.com/wailsapp/wails/v3/pkg/application"
	"github.com/wailsapp/wails/v3/pkg/updater"
	"github.com/wailsapp/wails/v3/pkg/updater/providers/github"
)

//go:embed all:frontend/dist
var assets embed.FS

// launcherPublicKey is the optional trust root used to verify signed launcher
// releases (Ed25519 / Ed25519ph / ECDSA-P256, PEM or raw). When empty, releases
// with a SHA256SUMS digest still install; releases carrying a signature fail
// closed by design.
var launcherPublicKey []byte

func main() {
	service := NewApp()

	app := application.New(application.Options{
		Name:        "TERRA Launcher",
		Description: "Opens the TERRA desktop applications and checks their latest GitHub releases.",
		Services: []application.Service{
			application.NewService(service),
		},
		Assets: application.AssetOptions{
			Handler: application.AssetFileServerFS(assets),
		},
		Mac: application.MacOptions{
			ApplicationShouldTerminateAfterLastWindowClosed: true,
		},
	})
	service.setApp(app)

	gh, err := github.New(github.Config{
		Repository: "rexionmars/TERRA-Launcher",
	})
	if err != nil {
		log.Printf("updater: failed to configure GitHub provider: %v", err)
	} else if err := app.Updater.Init(updater.Config{
		CurrentVersion: LauncherVersion,
		Providers:      []updater.Provider{gh},
		PublicKey:      launcherPublicKey,
	}); err != nil {
		log.Printf("updater: init failed: %v", err)
	}

	app.Window.NewWithOptions(application.WebviewWindowOptions{
		Title:            "TERRA Launcher",
		Width:            1080,
		Height:           760,
		MinWidth:         860,
		MinHeight:        620,
		BackgroundColour: application.NewRGB(22, 22, 22),
		URL:              "/",
	})

	menu := app.Menu.New()
	appMenu := menu.AddSubmenu("TERRA Launcher")
	appMenu.Add("Check for Updates…").OnClick(func(*application.Context) {
		go func() {
			if err := app.Updater.CheckAndInstall(context.Background()); err != nil {
				app.Logger.Error("launcher update flow", "error", err)
			}
		}()
	})
	appMenu.AddSeparator()
	appMenu.Add("Quit").OnClick(func(*application.Context) { app.Quit() })
	app.Menu.SetApplicationMenu(menu)

	for _, name := range []string{
		updater.EventUpdateAvailable,
		updater.EventDownloadProgress,
		updater.EventUpdateReady,
		updater.EventError,
	} {
		evt := name
		app.Event.On(evt, func(e *application.CustomEvent) {
			app.Logger.Info("updater", "event", evt, "data", e.Data)
		})
	}

	if err := app.Run(); err != nil {
		log.Fatal(err)
	}
}
