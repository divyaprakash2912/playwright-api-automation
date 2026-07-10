import { APIRequestContext } from '@playwright/test';
import { ApiClient, ApiResponse } from '@/clients/ApiClient';
import { Config } from '@/config/config';
import type { CreateContactPayload, ContactQuery } from '@/models/TicketManagement';
import { COMMON_HEADERS } from '@/constants/headers';
import Logger from '@/helpers/Logger';

const TICKET_ENDPOINTS = {
  CREATE_CONTACT: '/ticketManagementService/contact/create',
  GET_CONTACTS: '/ticketManagementService/contact/list',
  UPDATE_CONTACT: '/ticketManagementService/contact/update',
  DELETE_CONTACT: '/ticketManagementService/contact/delete',
} as const;

const UA_TOKEN = process.env['X_UA_TOKEN'] ?? '';
const UBID = process.env['UBID'] ?? process.env['USER_TAGGING_UBID'] ?? 'unique12345';

function ticketHeaders(): Record<string, string> {
  return {
    ...COMMON_HEADERS,
    'x-ua-token': UA_TOKEN,
    'x-ubid': UBID,
  };
}

export class TicketManagementApi extends ApiClient {
  constructor(request: APIRequestContext) {
    super(request, Config.baseUrl, ticketHeaders());
  }

  createContact(payload: CreateContactPayload): Promise<ApiResponse> {
    Logger.info('Create ticket contact', { agencyId: payload.agencyId });
    return this.post(TICKET_ENDPOINTS.CREATE_CONTACT, { data: payload });
  }

  getContacts(query?: ContactQuery): Promise<ApiResponse> {
    Logger.info('Get ticket contacts');
    const params = query as Record<string, string | number | boolean> | undefined;
    return this.get(TICKET_ENDPOINTS.GET_CONTACTS, { params });
  }

  updateContact(payload: CreateContactPayload): Promise<ApiResponse> {
    Logger.info('Update ticket contact', { agencyId: payload.agencyId });
    return this.put(TICKET_ENDPOINTS.UPDATE_CONTACT, { data: payload });
  }

  deleteContact(contactId: string): Promise<ApiResponse> {
    Logger.info('Delete ticket contact', { contactId });
    return this.delete(`${TICKET_ENDPOINTS.DELETE_CONTACT}?contactId=${contactId}`);
  }
}
