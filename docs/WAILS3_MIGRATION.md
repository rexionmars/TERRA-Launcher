# Preparação de Migração: Wails v2 → Wails v3 (foco em Updater)

Documento de preparação baseado no estado atual de `TERRA-Launcher` (`github.com/wailsapp/wails/v2 v2.13.0`) e no CLI **`wails3 v3.2.0`** já instalado em `/Users/fox/go/bin/wails3`.

> **Escopo:** esta etapa **não** inclui translucidez nativa de janela / Liquid Glass do macOS. O foco é preparar a migração limpa para o Wails v3 com o **In-App Updater (`app.Updater`)**.

---

## 1. Auditoria da superfície Wails v2 no repositório

A migração neste app é pequena e bem isolada:

| Arquivo | Uso atual de Wails v2 | Ação na migração para v3 |
| --- | --- | --- |
| `go.mod` | `github.com/wailsapp/wails/v2 v2.13.0` | Trocar para `github.com/wailsapp/wails/v3` |
| `main.go` | `wails.Run(&options.App{...})` com `Bind: []interface{}{app}` | Separar em `application.New(...)`, `application.NewService(app)` e `app.Window.NewWithOptions(...)` |
| `app.go` | `wailsruntime.BrowserOpenURL(a.ctx, url)` (linhas 185 e 198) | Usar `app.Browser.OpenURL(url)` (sem precisar carregar `a.ctx` para browser) |
| `account.go`, `activity.go`, `catalog.go`, `config.go`, `github.go`, `installed*.go`, `open*.go`, `types.go` | **Zero** imports de Wails | Sem alteração estrutural |
| `frontend/src/App.tsx` | `../wailsjs/go/main/App`, `../wailsjs/go/models` | Trocar pelos bindings gerados por `wails3 generate bindings` |
| `frontend/src/ProfilePage.tsx` | `../wailsjs/go/main/App`, `../wailsjs/go/models`, `BrowserOpenURL` em `../wailsjs/runtime/runtime` | Trocar para `@wailsio/runtime` (`Browser.OpenURL`) e novos bindings |
| `frontend/src/EarthdataTokenCard.tsx` | `../wailsjs/go/main/App` | Trocar pelos novos bindings |
| `frontend/src/ActivityCalendar.tsx` | `../wailsjs/go/main/App` | Trocar pelos novos bindings |

---

## 2. Configuração alvo do Updater (`rexionmars/TERRA-Launcher`)

O `app.Updater` nativo do Wails v3 atualiza o **próprio binário do Launcher** via GitHub Releases, com:
- provider nativo `github.New(...)`
- verificação criptográfica de assinatura (quando configurada)
- troca atômica do executável (*atomic swap*)
- eventos `updater:*` no barramento para a UI (progresso, disponível, reinício)

Esboço direto para o `main.go` no Wails v3:

```go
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

func main() {
	service := NewApp()

	app := application.New(application.Options{
		Name: "TERRA Launcher",
		Services: []application.Service{
			application.NewService(service),
		},
		Assets: application.AssetOptions{
			Handler: application.AssetFileServerFS(assets),
		},
	})
	service.app = app

	gh, err := github.New(github.Config{
		Repository: "rexionmars/TERRA-Launcher",
	})
	if err != nil {
		log.Fatalf("configure github updater: %v", err)
	}

	if err := app.Updater.Init(updater.Config{
		CurrentVersion: LauncherVersion, // idealmente injetada via -ldflags="-X main.LauncherVersion=..."
		Providers:      []updater.Provider{gh},
	}); err != nil {
		log.Fatalf("init updater: %v", err)
	}

	app.Window.NewWithOptions(application.WebviewWindowOptions{
		Title:     "TERRA Launcher",
		Width:     1080,
		Height:    760,
		MinWidth:  860,
		MinHeight: 620,
		BackgroundColour: application.NewRGB(22, 22, 22),
	})

	// Opcional: checagem assíncrona no startup (ou disparada via botão no Launcher)
	go func() {
		if err := app.Updater.CheckAndInstall(context.Background()); err != nil {
			log.Printf("launcher update check failed: %v", err)
		}
	}()

	if err := app.Run(); err != nil {
		log.Fatal(err)
	}
}
```

### Ponto de atenção sobre os assets de release
- O `github.DefaultAssetMatcher` do Wails v3 casa **binários puros** por SO/arquitetura (ex.: `TERRA-Launcher-darwin-arm64`, `TERRA-Launcher-windows-amd64.exe`, `TERRA-Launcher-linux-amd64`) e ignora automaticamente sidecars (`.sha256`, `.sig`) e instaladores (`-installer`).
- Para atualizar o **próprio Launcher**, publique o binário direto no release de `rexionmars/TERRA-Launcher` (ou configure um `AssetMatcher` customizado se usar outro padrão de nome).
- Para os apps gerenciados (`rexionmars/TERRA` e `rexionmars/TERRA-Ground-Truth`), o `app.Updater` do Launcher **não** substitui bundles irmãos automaticamente — o `catalog.go` continua usando `github.go` e `AssetPatterns` (`.dmg`, `.zip`, `.exe`, `.AppImage`), e cada app pode adotar seu próprio `app.Updater` quando migrar.

---

## 3. Checklist para executar a migração

1. Criar branch dedicada (ex.: `feat/wails3-updater`) mantendo `master` estável em v2.
2. Verificar ambiente local: `wails3 setup` (`wails3` já está em `v3.2.0`).
3. Parametrizar `LauncherVersion` em `app.go` para permitir injeção em build via `-ldflags="-X main.LauncherVersion=x.y.z"`.
4. Atualizar `go.mod` para `github.com/wailsapp/wails/v3` e ajustar `main.go` + as 2 chamadas de `BrowserOpenURL` em `app.go`.
5. Gerar os novos bindings: `wails3 generate bindings` e atualizar os imports nos 4 arquivos de `frontend/src/`.
6. Conectar os eventos `updater:*` na interface (banner discreto ou ação na toolbar para checar/aplicar atualização do Launcher).
7. Configurar o workflow de release de `rexionmars/TERRA-Launcher` publicando os binários puros (e opcionalmente assinatura) compatíveis com o updater.
8. Validar `wails3 dev`, `wails3 build` e um ciclo real de update (`0.1.0` → `0.1.1`) em release de teste.
