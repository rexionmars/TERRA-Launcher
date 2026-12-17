package main

// AppInfo is the state of one TERRA application, as shown by the launcher.
type AppInfo struct {
	ID          string `json:"id"`
	Name        string `json:"name"`
	Tagline     string `json:"tagline"`
	Description string `json:"description"`
	Repo        string `json:"repo"`
	Icon        string `json:"icon"`
	Accent      string `json:"accent"`

	Installed        bool   `json:"installed"`
	InstalledVersion string `json:"installedVersion"`
	InstallPath      string `json:"installPath"`
	CustomPath       string `json:"customPath"`
	Development      bool   `json:"development"`

	LatestVersion    string `json:"latestVersion"`
	LatestTag        string `json:"latestTag"`
	ReleaseURL       string `json:"releaseUrl"`
	ReleaseNotes     string `json:"releaseNotes"`
	PublishedAt      string `json:"publishedAt"`
	UpdateAvailable  bool   `json:"updateAvailable"`
	ReleaseHasAssets bool   `json:"releaseHasAssets"`
	AssetCount       int    `json:"assetCount"`
	PlatformAsset    string `json:"platformAsset"`
	PlatformAssetURL string `json:"platformAssetUrl"`

	Status string `json:"status"`
	Error  string `json:"error"`
}

// AccountInfo is the profile of the TERRA account signed in on this machine.
type AccountInfo struct {
	ID          string `json:"id"`
	SignedIn    bool   `json:"signedIn"`
	DisplayName string `json:"displayName"`
	Email       string `json:"email"`
	AvatarURI   string `json:"avatarUri"`
	CoverURI    string `json:"coverUri"`
	BadgeURI    string `json:"badgeUri"`
	Error       string `json:"error,omitempty"`
}

// LauncherState is what the frontend asks for on every refresh.
type LauncherState struct {
	Apps     []AppInfo   `json:"apps"`
	Account  AccountInfo `json:"account"`
	Version  string      `json:"version"`
	Platform string      `json:"platform"`
}

type installedApp struct {
	Found       bool
	Version     string
	Path        string
	Development bool
}

type githubAsset struct {
	Name               string `json:"name"`
	BrowserDownloadURL string `json:"browser_download_url"`
	Size               int64  `json:"size"`
}

type githubRelease struct {
	TagName     string        `json:"tag_name"`
	Name        string        `json:"name"`
	HTMLURL     string        `json:"html_url"`
	Body        string        `json:"body"`
	Draft       bool          `json:"draft"`
	Prerelease  bool          `json:"prerelease"`
	PublishedAt string        `json:"published_at"`
	Assets      []githubAsset `json:"assets"`
}
