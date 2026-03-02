/**
 * WebinarJam Trigger Node for n8n (Polling)
 *
 * Polls the WebinarJam /registrants endpoint on a schedule and emits
 * only NEW registrants since the last successful poll.
 *
 * Why polling and not webhooks?
 * WebinarJam does NOT support outbound webhooks or real-time event callbacks.
 * This node implements n8n's polling trigger pattern as the alternative.
 *
 * How it works:
 * 1. On each poll, calls /registrants with date_range=1 (today)
 * 2. Compares signup_date of each registrant against lastPollTime
 * 3. Emits only registrants that signed up since the last poll
 * 4. Persists lastPollTime in workflow static data between polls
 *
 * Poll interval is configured in the n8n workflow's trigger settings.
 *
 * @author Ivan Lao <info@laoivan.com>
 * @website https://laoivan.com
 * @package @ivanlaomarketing/n8n-nodes-webinarjam
 * @license MIT
 */

import {
	IDataObject,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	IPollFunctions,
} from 'n8n-workflow';

import { webinarJamApiRequest } from './GenericFunctions';

export class WebinarJamTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'WebinarJam Trigger',
		name: 'webinarJamTrigger',
		icon: 'file:webinarjam.svg',
		group: ['trigger'],
		version: 1,
		description:
			'Triggers when new registrants sign up for a WebinarJam webinar (polling). Built by Ivan Lao (laoivan.com)',
		defaults: {
			name: 'WebinarJam Trigger',
		},
		polling: true,
		inputs: [],
		// String literal required here — avoids NodeConnectionTypes value/type conflict in trigger context
		outputs: ['main'] as never,
		credentials: [
			{
				name: 'webinarJamApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Webinar ID',
				name: 'webinarId',
				type: 'string',
				required: true,
				default: '',
				description:
					'The numeric ID of the webinar to monitor for new registrants. Get it by running a WebinarJam → Get Many node.',
			},
			{
				displayName: 'Schedule ID',
				name: 'scheduleId',
				type: 'number',
				default: 0,
				description:
					'Filter polling to a specific session. Get the schedule ID from the WebinarJam → Get node (schedules[].schedule). Use 0 to monitor all sessions.',
			},
		],
	};

	async poll(this: IPollFunctions): Promise<INodeExecutionData[][] | null> {
		// Retrieve persisted state scoped to this specific node instance
		const staticData = this.getWorkflowStaticData('node') as IDataObject;

		// Determine the cutoff time: last successful poll, or start of today on first run
		const lastPollTime = staticData['lastPollTime'] as string | undefined;
		const now = new Date();

		let lastPollDate: Date;
		if (lastPollTime) {
			lastPollDate = new Date(lastPollTime);
		} else {
			// First run: default to start of today to avoid emitting all historical registrants
			lastPollDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
		}

		const webinarId = this.getNodeParameter('webinarId') as string;
		const scheduleId = this.getNodeParameter('scheduleId') as number;

		// Build request — date_range: 1 = "today" reduces response size on the API side
		const body: IDataObject = {
			webinar_id: webinarId,
			date_range: 1,
		};

		if (scheduleId !== 0) {
			body['schedule_id'] = scheduleId;
		}

		let response: IDataObject;
		try {
			response = await webinarJamApiRequest.call(this, 'registrants', body);
		} catch (error) {
			// On API error, do NOT update lastPollTime — will retry next poll
			throw error;
		}

		// Update lastPollTime immediately after a successful API call
		staticData['lastPollTime'] = now.toISOString();

		// Extract registrants — WebinarJam wraps them inside a webinar object
		const webinarData = response['webinar'] as IDataObject | undefined;
		const allRegistrants: IDataObject[] =
			(webinarData?.['registrants'] as IDataObject[]) ??
			(response['registrants'] as IDataObject[]) ??
			[];

		// Filter: only emit registrants who signed up AFTER the last poll
		const newRegistrants = allRegistrants.filter((registrant) => {
			const signupTs = registrant['signup_date'];
			if (signupTs === undefined || signupTs === null) return false;

			// signup_date may be a Unix timestamp (integer seconds) or an ISO string
			let signupDate: Date;
			if (typeof signupTs === 'number') {
				signupDate = new Date(signupTs * 1000); // convert Unix seconds to ms
			} else {
				signupDate = new Date(String(signupTs));
			}

			return signupDate > lastPollDate;
		});

		if (newRegistrants.length === 0) {
			// Returning null tells n8n: no new data, suppress workflow execution
			return null;
		}

		return [
			newRegistrants.map((registrant) => ({
				json: registrant,
			})),
		];
	}
}
