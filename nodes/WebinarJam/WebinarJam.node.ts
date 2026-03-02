/**
 * WebinarJam Node for n8n
 *
 * Provides integration with the WebinarJam webinar platform API.
 * List webinars, get webinar details (including schedule IDs),
 * register attendees, and query registrant data.
 *
 * Supported resources & operations:
 * - Webinar: List Webinars, Get a Webinar
 * - Registrant: Register a Person, Get Registrants
 *
 * IMPORTANT: To register a person, you MUST first call "Get a Webinar"
 * to obtain the schedule ID for the specific session you want to register for.
 *
 * @author Ivan Lao <info@laoivan.com>
 * @website https://laoivan.com
 * @package @ivanlaomarketing/n8n-nodes-webinarjam
 * @license MIT
 */

import {
	IDataObject,
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	NodeConnectionTypes,
	NodeOperationError,
} from 'n8n-workflow';

import { webinarJamApiRequest } from './GenericFunctions';

export class WebinarJam implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'WebinarJam',
		name: 'webinarJam',
		icon: 'file:webinarjam.svg',
		group: ['output'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Automate WebinarJam — Register attendees, list webinars and get registrant data. Built by Ivan Lao (laoivan.com)',
		defaults: {
			name: 'WebinarJam',
		},
		usableAsTool: true,
		inputs: ['main'],
		outputs: ['main'],
		credentials: [
			{
				name: 'webinarJamApi',
				required: true,
			},
		],
		properties: [
			// ── RESOURCE ────────────────────────────────────────────────────
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Registrant',
						value: 'registrant',
					},
					{
						name: 'Webinar',
						value: 'webinar',
					},
				],
				default: 'webinar',
			},

			// ── WEBINAR OPERATIONS ───────────────────────────────────────────
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: {
					show: {
						resource: ['webinar'],
					},
				},
				options: [
					{
						name: 'Get',
						value: 'get',
						description:
							'Get details and schedule IDs for a specific webinar',
						action: 'Get a webinar',
					},
					{
						name: 'Get Many',
						value: 'list',
						description: 'Return all webinars in the account',
						action: 'Get many webinars',
					},
				],
				default: 'list',
			},

			// ── REGISTRANT OPERATIONS ────────────────────────────────────────
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: {
					show: {
						resource: ['registrant'],
					},
				},
				options: [
					{
						name: 'Get Many',
						value: 'getAll',
						description:
							'Return a list of registrants for a webinar, with optional filters',
						action: 'Get many registrants',
					},
					{
						name: 'Register',
						value: 'register',
						description: 'Register a person for a specific webinar session',
						action: 'Register a person',
					},
				],
				default: 'register',
			},

			// ── WEBINAR → GET ────────────────────────────────────────────────
			{
				displayName: 'Webinar ID',
				name: 'webinarId',
				type: 'string',
				required: true,
				default: '',
				displayOptions: {
					show: {
						resource: ['webinar'],
						operation: ['get'],
					},
				},
				description: 'The numeric ID of the webinar. Get it from the "Get Many" operation.',
			},

			// ── REGISTRANT → REGISTER (required fields) ──────────────────────
			{
				displayName: 'Webinar ID',
				name: 'webinarId',
				type: 'string',
				required: true,
				default: '',
				displayOptions: {
					show: {
						resource: ['registrant'],
						operation: ['register'],
					},
				},
				description: 'The numeric ID of the webinar to register for',
			},
			{
				displayName: 'Schedule ID',
				name: 'schedule',
				type: 'string',
				required: true,
				default: '',
				displayOptions: {
					show: {
						resource: ['registrant'],
						operation: ['register'],
					},
				},
				description:
					'The schedule ID for the specific session. Get it from "Get a Webinar" → schedules[].schedule. For a series webinar, use ONLY the first schedule ID — the API auto-registers to subsequent sessions.',
			},
			{
				displayName: 'First Name',
				name: 'firstName',
				type: 'string',
				required: true,
				default: '',
				displayOptions: {
					show: {
						resource: ['registrant'],
						operation: ['register'],
					},
				},
			},
			{
				displayName: 'Email',
				name: 'email',
				type: 'string',
				placeholder: 'name@email.com',
				required: true,
				default: '',
				displayOptions: {
					show: {
						resource: ['registrant'],
						operation: ['register'],
					},
				},
			},

			// ── REGISTRANT → REGISTER (additional optional fields) ───────────
			{
				displayName: 'Additional Fields',
				name: 'additionalFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: {
					show: {
						resource: ['registrant'],
						operation: ['register'],
					},
				},
				options: [
					{
						displayName: 'Country',
						name: 'country',
						type: 'string',
						default: '',
						description:
							'Two-letter ISO country code (e.g. US, GB, IT). Required only if configured in the webinar settings.',
					},
					{
						displayName: 'IP Address',
						name: 'ip_address',
						type: 'string',
						default: '',
						description: "Registrant's IP address for geo-location purposes",
					},
					{
						displayName: 'Last Name',
						name: 'last_name',
						type: 'string',
						default: '',
						description:
							'Required only if the webinar is configured to require last name',
					},
					{
						displayName: 'Phone',
						name: 'phone',
						type: 'string',
						default: '',
						description:
							'Phone number digits only (no spaces, dashes or country code). Requires Phone Country Code.',
					},
					{
						displayName: 'Phone Country Code',
						name: 'phone_country_code',
						type: 'string',
						default: '',
						placeholder: '+39',
						description:
							'International dialing code with + prefix (e.g. +39, +1, +44). Required if phone is provided.',
					},
					{
						displayName: 'State',
						name: 'state',
						type: 'string',
						default: '',
						description:
							'State or region code (e.g. CA, NY). Mainly relevant for US registrants.',
					},
					{
						displayName: 'Timezone ID',
						name: 'timezone_id',
						type: 'number',
						default: 35,
						description:
							'WebinarJam internal timezone ID. Required only for registrants in Texas, USA (2=Mountain, 3=Central). Default 35 = America/New_York.',
					},
					{
						displayName: 'Twilio Consent',
						name: 'twilio_consent',
						type: 'boolean',
						default: false,
						description:
							'Whether the registrant has given consent for Twilio SMS reminders. Required if SMS is enabled in the webinar settings.',
					},
				],
			},

			// ── REGISTRANT → GET ALL (required field) ───────────────────────
			{
				displayName: 'Webinar ID',
				name: 'webinarId',
				type: 'string',
				required: true,
				default: '',
				displayOptions: {
					show: {
						resource: ['registrant'],
						operation: ['getAll'],
					},
				},
				description: 'The numeric ID of the webinar to query registrants for',
			},

			// ── REGISTRANT → GET ALL (optional filters) ──────────────────────
			{
				displayName: 'Filters',
				name: 'filters',
				type: 'collection',
				placeholder: 'Add Filter',
				default: {},
				displayOptions: {
					show: {
						resource: ['registrant'],
						operation: ['getAll'],
					},
				},
				options: [
					{
						displayName: 'Attended Live',
						name: 'attended_live',
						type: 'options',
						default: 0,
						options: [
							{ name: 'All', value: 0 },
							{ name: 'Attended Live', value: 1 },
							{ name: 'Did Not Attend', value: 2 },
							{ name: 'Left Before Timestamp', value: 3 },
							{ name: 'Left After Timestamp', value: 4 },
						],
						description: 'Filter registrants by live attendance status',
					},
					{
						displayName: 'Attended Live Timestamp',
						name: 'attended_live_timestamp',
						type: 'number',
						default: 0,
						description:
							'Timestamp in seconds. Used with "Attended Live" filter values 3 or 4.',
					},
					{
						displayName: 'Attended Replay',
						name: 'attended_replay',
						type: 'options',
						default: 0,
						options: [
							{ name: 'All', value: 0 },
							{ name: 'Watched Replay', value: 1 },
							{ name: 'Did Not Watch', value: 2 },
							{ name: 'Left Before Timestamp', value: 3 },
							{ name: 'Left After Timestamp', value: 4 },
						],
						description: 'Filter registrants by replay watch status',
					},
					{
						displayName: 'Attended Replay Timestamp',
						name: 'attended_replay_timestamp',
						type: 'number',
						default: 0,
						description:
							'Timestamp in seconds. Used with "Attended Replay" filter values 3 or 4.',
					},
					{
						displayName: 'Date Range',
						name: 'date_range',
						type: 'options',
						default: 0,
						options: [
							{ name: 'All Time', value: 0 },
							{ name: 'Today', value: 1 },
							{ name: 'Yesterday', value: 2 },
							{ name: 'This Week', value: 3 },
							{ name: 'Last Week', value: 4 },
							{ name: 'Last 7 Days', value: 5 },
							{ name: 'This Month', value: 6 },
							{ name: 'Last Month', value: 7 },
							{ name: 'Last 30 Days', value: 8 },
						],
						description: 'Filter registrants by signup date range',
					},
					{
						displayName: 'Page',
						name: 'page',
						type: 'number',
						default: 1,
						typeOptions: { minValue: 1 },
						description: 'Page number for paginated results (starts at 1)',
					},
					{
						displayName: 'Purchased',
						name: 'purchased',
						type: 'options',
						default: 0,
						options: [
							{ name: 'All', value: 0 },
							{ name: 'Purchased', value: 1 },
							{ name: 'Did Not Purchase', value: 2 },
						],
						description: 'Filter registrants by purchase status',
					},
					{
						displayName: 'Schedule ID',
						name: 'schedule_id',
						type: 'number',
						default: 0,
						description:
							'Filter by a specific session. Get the schedule ID from "Get a Webinar" → schedules[].schedule. Leave 0 for all sessions.',
					},
					{
						displayName: 'Search',
						name: 'search',
						type: 'string',
						default: '',
						description: 'Search registrants by name or email address',
					},
				],
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const resource = this.getNodeParameter('resource', i) as string;
				const operation = this.getNodeParameter('operation', i) as string;
				let responseData: IDataObject = {};

				// ── RESOURCE: WEBINAR ────────────────────────────────────────
				if (resource === 'webinar') {
					if (operation === 'list') {
						// POST /webinars — only api_key needed (injected by GenericFunctions)
						const response = await webinarJamApiRequest.call(this, 'webinars');
						// Unwrap the webinars array and return each webinar as a separate item
						const webinars = (response['webinars'] as IDataObject[]) ?? [];
						for (const webinar of webinars) {
							returnData.push({
								json: webinar,
								pairedItem: { item: i },
							});
						}
						continue;
					} else if (operation === 'get') {
						const webinarId = this.getNodeParameter('webinarId', i) as string;
						const response = await webinarJamApiRequest.call(this, 'webinar', {
							webinar_id: webinarId,
						});
						responseData = (response['webinar'] as IDataObject) ?? response;
					} else {
						throw new NodeOperationError(
							this.getNode(),
							`Unknown webinar operation: ${operation}`,
						);
					}
				}

				// ── RESOURCE: REGISTRANT ────────────────────────────────────
				else if (resource === 'registrant') {
					if (operation === 'register') {
						const webinarId = this.getNodeParameter('webinarId', i) as string;
						const schedule = this.getNodeParameter('schedule', i) as string;
						const firstName = this.getNodeParameter('firstName', i) as string;
						const email = this.getNodeParameter('email', i) as string;
						const additionalFields = this.getNodeParameter(
							'additionalFields',
							i,
						) as IDataObject;

						const body: IDataObject = {
							webinar_id: webinarId,
							schedule,
							first_name: firstName,
							email,
							...additionalFields,
						};

						const response = await webinarJamApiRequest.call(this, 'register', body);
						responseData = (response['user'] as IDataObject) ?? response;
					} else if (operation === 'getAll') {
						const webinarId = this.getNodeParameter('webinarId', i) as string;
						const filters = this.getNodeParameter('filters', i) as IDataObject;

						const body: IDataObject = {
							webinar_id: webinarId,
							...filters,
						};

						const response = await webinarJamApiRequest.call(this, 'registrants', body);
						// Unwrap the registrants array and return each as a separate item
						const webinarData = response['webinar'] as IDataObject | undefined;
						const registrants =
							(webinarData?.['registrants'] as IDataObject[]) ??
							(response['registrants'] as IDataObject[]) ??
							[];
						for (const registrant of registrants) {
							returnData.push({
								json: registrant,
								pairedItem: { item: i },
							});
						}
						continue;
					} else {
						throw new NodeOperationError(
							this.getNode(),
							`Unknown registrant operation: ${operation}`,
						);
					}
				} else {
					throw new NodeOperationError(
						this.getNode(),
						`Unknown resource: ${resource}`,
					);
				}

				returnData.push({
					json: responseData,
					pairedItem: { item: i },
				});
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: { error: (error as Error).message },
						pairedItem: { item: i },
					});
					continue;
				}
				throw error;
			}
		}

		return [returnData];
	}
}
