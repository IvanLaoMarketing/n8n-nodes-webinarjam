/**
 * WebinarJam API Generic Functions
 *
 * Shared utilities for the WebinarJam n8n node.
 * Handles authentication, request construction, rate limiting and error handling.
 *
 * WebinarJam API characteristics:
 * - Always POST to https://api.webinarjam.com/webinarjam/{endpoint}
 * - Content-Type: application/x-www-form-urlencoded (standard URLSearchParams, NOT PHP-style)
 * - api_key must be in EVERY request body
 * - Always returns HTTP 200; business errors in body: { status: 'error', message: '...' }
 * - Rate limit: 20 calls/sec → HTTP 429 → retry after 1000ms (max 3 retries)
 *
 * @author Ivan Lao <info@laoivan.com>
 * @website https://laoivan.com
 * @package @ivanlaomarketing/n8n-nodes-webinarjam
 * @license MIT
 */

import {
	IDataObject,
	IExecuteFunctions,
	ILoadOptionsFunctions,
	IPollFunctions,
	NodeApiError,
} from 'n8n-workflow';

const BASE_URL = 'https://api.webinarjam.com/webinarjam';

/**
 * Makes an authenticated POST request to the WebinarJam API.
 *
 * @param endpoint - API path segment without leading slash (e.g. 'webinars', 'register')
 * @param body     - Additional POST body parameters (api_key is added automatically)
 * @returns        Parsed JSON response object
 */
export async function webinarJamApiRequest(
	this: IExecuteFunctions | ILoadOptionsFunctions | IPollFunctions,
	endpoint: string,
	body: IDataObject = {},
): Promise<IDataObject> {
	const credentials = await this.getCredentials('webinarJamApi');

	// Build standard URLSearchParams (NOT qs/PHP-style arrays)
	const params = new URLSearchParams();
	params.set('api_key', credentials.apiKey as string);

	for (const [key, value] of Object.entries(body)) {
		// Skip undefined, null, and empty string — avoids sending spurious blank fields
		if (value !== undefined && value !== null && value !== '') {
			params.set(key, String(value));
		}
	}

	const maxRetries = 3;
	let retries = 0;

	while (retries <= maxRetries) {
		let rawResponse: string;

		try {
			rawResponse = (await this.helpers.request({
				method: 'POST',
				url: `${BASE_URL}/${endpoint}`,
				headers: {
					'Content-Type': 'application/x-www-form-urlencoded',
				},
				body: params.toString(),
				json: false,
			})) as string;
		} catch (error) {
			// HTTP-level 429 is thrown by the request helper (not returned as HTTP 200)
			const httpCode = (error as { statusCode?: number }).statusCode;
			if (httpCode === 429) {
				if (retries < maxRetries) {
					retries++;
					await new Promise((resolve) => setTimeout(resolve, 1000));
					continue;
				}
				throw new Error('WebinarJam API: rate limit exceeded. Max retries reached.');
			}
			throw error;
		}

		let parsed: IDataObject;
		try {
			parsed = JSON.parse(rawResponse) as IDataObject;
		} catch {
			throw new Error(`WebinarJam API returned invalid JSON: ${rawResponse}`);
		}

		// Business-level error check (API always returns HTTP 200 even for errors)
		if (
			String(parsed['status']).toLowerCase() === 'error'
		) {
			throw new NodeApiError(this.getNode(), parsed as never, {
				message: `WebinarJam API Error: ${(parsed['message'] as string | undefined) ?? 'Unknown error'}`,
			});
		}

		return parsed;
	}

	throw new Error('WebinarJam API: max retries exceeded (rate limit)');
}
