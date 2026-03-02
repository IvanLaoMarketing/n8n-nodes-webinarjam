/**
 * WebinarJam API Credentials for n8n
 *
 * @author Ivan Lao <info@laoivan.com>
 * @website https://laoivan.com
 * @package @ivanlaomarketing/n8n-nodes-webinarjam
 * @license MIT
 */

import { ICredentialTestRequest, ICredentialType, INodeProperties } from 'n8n-workflow';

export class WebinarJamApi implements ICredentialType {
	name = 'webinarJamApi';
	displayName = 'WebinarJam API';
	documentationUrl =
		'https://support.webinarjam.com/support/solutions/articles/153000168633';
	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description:
				'Your 64-character WebinarJam API Key. Find it at: Dashboard → any event → Advanced → API Custom Integration. Note: API access requires prior approval at Profile → API.',
		},
	];

	// API Key goes in the POST body (NOT in headers).
	// The key is injected manually in GenericFunctions.ts via URLSearchParams.
	// The credential test directly assembles a minimal POST body to validate the key.
	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://api.webinarjam.com/webinarjam',
			url: '/webinars',
			method: 'POST',
			headers: {
				'Content-Type': 'application/x-www-form-urlencoded',
			},
			body: 'api_key={{$credentials.apiKey}}',
		},
	};
}
