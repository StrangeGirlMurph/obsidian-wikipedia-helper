import { requestUrl } from "obsidian";

export function sortResponsesByTitle<T extends { title?: string }>(titles: string[], responses: T[]): T[] {
	return responses.sort((a, b) => titles.indexOf(a.title ?? "") - titles.indexOf(b.title ?? ""));
}

export function titlesToURLParameter(titles: string[]) {
	return titles.map((title) => encodeURIComponent(title)).join("|");
}

export class RateLimitError extends Error {
	retryAfter: number | null;
	constructor(retryAfter: number | null = null) {
		super(
			retryAfter
				? `Rate limit hit. Please wait ${retryAfter} seconds and try again.`
				: "Rate limit hit. Please try again later."
		);
		this.name = "RateLimitError";
		this.retryAfter = retryAfter;
	}
}

export async function fetchData<T = any>(url: string): Promise<T | null> {
	const response = await requestUrl({
		url,
		headers: {
			"User-Agent":
				"Obsidian-Wikipedia-Helper/2.7.4 (https://github.com/StrangeGirlMurph/obsidian-wikipedia-search; mailto:work@murphy.science)",
		},
	}).catch((e) => {
		if (e && e.status === 429) {
			const retryAfterStr = e.headers?.["retry-after"] || e.headers?.["Retry-After"];
			const retryAfter = retryAfterStr ? parseInt(retryAfterStr, 10) : null;
			throw new RateLimitError(Number.isNaN(retryAfter) ? null : retryAfter);
		}
		return null;
	});

	// Request failed
	if (!response) return null;

	// Request failed with status
	if (response.status !== 200) {
		return null;
	}

	try {
		return response.json;
	} catch {
		// The page wasn't in JSON. There probably isn't an API in this language.
		return null;
	}
}

export async function fetchAll<T>(
	url: string,
	getPageResults: (response: any) => T[] | undefined
): Promise<T[] | null> {
	const results: T[] = [];
	let continuationParams = "";

	while (true) {
		const response = await fetchData(url + continuationParams);
		if (!response) return null;

		const pageResults = getPageResults(response);
		if (!pageResults) return null;
		results.push(...pageResults);

		if (!response.continue) return results;
		continuationParams = Object.entries(response.continue as Record<string, string>)
			.map(([key, value]) => `&${key}=${encodeURIComponent(value)}`)
			.join("");
	}
}
