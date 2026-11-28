import { Wiki } from "src/main";
import { Article } from "../utils/searchModal";
import { fetchAll, fetchData } from "../utils/toolsAPI";

export async function getWikiArticles(
	query: string,
	languageCode: string,
	wiki: Wiki,
	limit: number
): Promise<Article[] | null> {
	// https://en.wiktionary.org/w/api.php?format=json&action=opensearch&profile=fuzzy&redirects=resolve&search=Wikipedia
	const url =
		getAPIBaseURL(wiki, languageCode) +
		"&action=opensearch" +
		"&profile=fuzzy" +
		"&redirects=resolve" +
		`&limit=${limit ?? 10}` +
		"&search=" +
		encodeURIComponent(query);
	const response = await fetchData(url);
	if (!response) return null;
	return response[1].map((title: string, index: number) => ({
		title,
		url: response[3][index],
		languageCode,
	}));
}

export async function getWikiCategoryMembers(
	categoryTitle: string,
	languageCode: string,
	wiki: Wiki
): Promise<string | null> {
	// https://en.wikipedia.org/w/api.php?action=query&cmtitle=Category:Automotive_part_stubs&format=json&list=categorymembers&cmlimit=max
	const url =
		getAPIBaseURL(wiki, languageCode) +
		"&action=query" +
		"&list=categorymembers" +
		"&cmlimit=max" +
		`&cmtitle=${encodeURIComponent(categoryTitle)}`;
	const members = await fetchAll<{ title: string }>(url, (response) => response?.query?.categorymembers);
	if (!members) return null;

	return members.map((member) => member.title).join(", ");
}

export async function getWikiArticleCategories(
	title: string,
	languageCode: string,
	wiki: Exclude<Wiki, "Wikivoyage">
): Promise<string | null> {
	// https://en.wikipedia.org/w/api.php?format=json&redirects=1&action=query&prop=categories&cllimit=max&clshow=!hidden&titles=Wikipedia
	const url =
		getAPIBaseURL(wiki, languageCode) +
		"&action=query" +
		"&prop=categories" +
		"&cllimit=max" +
		"&clshow=!hidden" +
		`&titles=${encodeURIComponent(title)}`;

	const pages = await fetchAll<any>(url, (response) =>
		response?.query?.pages ? Object.values(response.query.pages) : undefined
	);
	if (!pages) return null;

	const categories = pages.flatMap((page: any) =>
		(page.categories ?? []).map((category: any) => category.title.split(":")[1])
	);

	return categories.length ? categories.join(", ") : null;
}

function getAPIBaseURL(wiki: Wiki, languageCode: string) {
	return `https://${languageCode}.${wiki.toLowerCase()}.org/w/api.php?format=json`;
}
