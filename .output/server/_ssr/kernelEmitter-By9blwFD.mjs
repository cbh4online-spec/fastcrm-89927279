import { t as supabase } from "./client-47dmfLgg.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/kernelEmitter-By9blwFD.js
/**
* Generate a unique request correlation ID (UUID v4).
* Used to trace a user action across UI → edge function → DB.
*/
function generateRequestId() {
	return crypto.randomUUID();
}
/**
* Emit a kernel event via the kernel-ingest-event edge function.
* Fire-and-forget by default.
*/
async function emitKernelEvent(params) {
	try {
		const correlation_id = params.correlation_id ?? generateRequestId();
		await supabase.functions.invoke("kernel-ingest-event", { body: {
			actor_type: "user",
			schema_version: 1,
			occurred_at: (/* @__PURE__ */ new Date()).toISOString(),
			...params,
			correlation_id
		} });
	} catch (err) {
		console.warn("[KernelEmitter] Failed to emit event:", err.message);
	}
}
//#endregion
export { generateRequestId as n, emitKernelEvent as t };
