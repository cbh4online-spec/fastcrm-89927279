//#region node_modules/.nitro/vite/services/ssr/assets/chunkRecovery-D7xbsMWj.js
var CHUNK_RECOVERY_KEY = "app:chunk-recovery-attempted";
var RECOVERY_QUERY_KEY = "app-refresh";
/** Tempo máximo de espera pela limpeza do service worker/caches antes de recarregar. */
var RECOVERY_STEP_TIMEOUT_MS = 3e3;
var isChunkLoadError = (error) => {
	const message = (typeof error === "string" ? error : error?.message) ?? "";
	return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|ChunkLoadError/i.test(message);
};
var withTimeout = (promise, ms) => Promise.race([promise, new Promise((resolve) => setTimeout(resolve, ms))]);
var clearApplicationCaches = async () => {
	if (!("caches" in window)) return;
	const cacheNames = await window.caches.keys();
	await Promise.all(cacheNames.filter((name) => /workbox|precache|vite|fastcrm/i.test(name)).map((name) => window.caches.delete(name)));
};
var unregisterServiceWorkers = async () => {
	if (!("serviceWorker" in navigator)) return;
	const registrations = await navigator.serviceWorker.getRegistrations();
	await Promise.all(registrations.map((registration) => registration.unregister()));
};
var reloadWithCacheBypass = () => {
	const nextUrl = new URL(window.location.href);
	nextUrl.searchParams.set(RECOVERY_QUERY_KEY, Date.now().toString());
	window.location.replace(nextUrl.toString());
};
var recoveryInFlight = null;
async function recoverFromChunkError(force = false) {
	if (recoveryInFlight) return recoveryInFlight;
	try {
		if (!force && sessionStorage.getItem(CHUNK_RECOVERY_KEY)) return false;
		sessionStorage.setItem(CHUNK_RECOVERY_KEY, "1");
	} catch {
		if (!force) return false;
	}
	recoveryInFlight = (async () => {
		await withTimeout(Promise.allSettled([unregisterServiceWorkers(), clearApplicationCaches()]), RECOVERY_STEP_TIMEOUT_MS);
		reloadWithCacheBypass();
		return true;
	})();
	return recoveryInFlight;
}
function markChunkRecoverySuccessful() {
	const currentUrl = new URL(window.location.href);
	if (currentUrl.searchParams.has(RECOVERY_QUERY_KEY)) {
		currentUrl.searchParams.delete(RECOVERY_QUERY_KEY);
		window.history.replaceState(window.history.state, "", currentUrl.toString());
	}
	window.setTimeout(() => {
		try {
			sessionStorage.removeItem(CHUNK_RECOVERY_KEY);
		} catch {}
	}, 1e4);
}
//#endregion
export { markChunkRecoverySuccessful as n, recoverFromChunkError as r, isChunkLoadError as t };
