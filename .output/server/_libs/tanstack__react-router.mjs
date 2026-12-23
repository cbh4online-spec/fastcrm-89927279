import { o as useRouter } from "./@tanstack/react-router~server-CjQQnes2~router-o0t_-tPG~_id-CY_VH2KC~_id-BfNhHtyT~_id-~j6ftar7h+[...].mjs";
import "./@tanstack/react-router~router-o0t_-tPG~_id-CY_VH2KC~_id-BfNhHtyT~_id-CYW4YR4l~_id-BTW~hp0e2soz+[...].mjs";
//#region node_modules/@tanstack/react-router/dist/esm/useLocation.js
/**
* Read the current location from the router state with optional selection.
* Useful for subscribing to just the pieces of location you care about.
*
* Options:
* - `select`: Project the `location` object to a derived value
* - `structuralSharing`: Enable structural sharing for stable references
*
* @returns The current location (or selected value).
* @link https://tanstack.com/router/latest/docs/framework/react/api/router/useLocationHook
*/
function useLocation(opts) {
	const router = useRouter();
	{
		const location = router.stores.location.get();
		return opts?.select ? opts.select(location) : location;
	}
}
//#endregion
export { useLocation as t };
