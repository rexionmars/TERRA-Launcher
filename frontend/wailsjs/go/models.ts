export namespace main {
	
	export class AccountInfo {
	    id: string;
	    signedIn: boolean;
	    displayName: string;
	    email: string;
	    avatarUri: string;
	    coverUri: string;
	    badgeUri: string;
	    error?: string;
	
	    static createFrom(source: any = {}) {
	        return new AccountInfo(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.signedIn = source["signedIn"];
	        this.displayName = source["displayName"];
	        this.email = source["email"];
	        this.avatarUri = source["avatarUri"];
	        this.coverUri = source["coverUri"];
	        this.badgeUri = source["badgeUri"];
	        this.error = source["error"];
	    }
	}
	export class AppInfo {
	    id: string;
	    name: string;
	    tagline: string;
	    description: string;
	    repo: string;
	    icon: string;
	    accent: string;
	    installed: boolean;
	    installedVersion: string;
	    installPath: string;
	    customPath: string;
	    development: boolean;
	    latestVersion: string;
	    latestTag: string;
	    releaseUrl: string;
	    releaseNotes: string;
	    publishedAt: string;
	    updateAvailable: boolean;
	    releaseHasAssets: boolean;
	    assetCount: number;
	    platformAsset: string;
	    platformAssetUrl: string;
	    status: string;
	    error: string;
	
	    static createFrom(source: any = {}) {
	        return new AppInfo(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.name = source["name"];
	        this.tagline = source["tagline"];
	        this.description = source["description"];
	        this.repo = source["repo"];
	        this.icon = source["icon"];
	        this.accent = source["accent"];
	        this.installed = source["installed"];
	        this.installedVersion = source["installedVersion"];
	        this.installPath = source["installPath"];
	        this.customPath = source["customPath"];
	        this.development = source["development"];
	        this.latestVersion = source["latestVersion"];
	        this.latestTag = source["latestTag"];
	        this.releaseUrl = source["releaseUrl"];
	        this.releaseNotes = source["releaseNotes"];
	        this.publishedAt = source["publishedAt"];
	        this.updateAvailable = source["updateAvailable"];
	        this.releaseHasAssets = source["releaseHasAssets"];
	        this.assetCount = source["assetCount"];
	        this.platformAsset = source["platformAsset"];
	        this.platformAssetUrl = source["platformAssetUrl"];
	        this.status = source["status"];
	        this.error = source["error"];
	    }
	}
	export class LauncherState {
	    apps: AppInfo[];
	    account: AccountInfo;
	    version: string;
	    platform: string;
	
	    static createFrom(source: any = {}) {
	        return new LauncherState(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.apps = this.convertValues(source["apps"], AppInfo);
	        this.account = this.convertValues(source["account"], AccountInfo);
	        this.version = source["version"];
	        this.platform = source["platform"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

