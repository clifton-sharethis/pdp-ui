import type { EvalDict, FeatureImportanceRow, GainRow, PredictionRow } from "@/components/ModelReport/types";
import { AccessKey } from "@/models/AccessKey";
import type {
  LookalikeInsightEntry,
  LookalikeModelV2,
  LookalikeModelBatch,
  LookalikeModelDeliveryV2,
} from "@/models/LookalikeModelV2";
import { Audience, AudienceSchema } from "@/models/Audience";
import { AudienceFiltersSchema } from "@/models/Audience/AudienceFiltersSchema";
import { ClientKey } from "@/models/ClientKey";
import {
  ContextualSimilarityModel,
  ContextualSimilarityModelPayload,
} from "@/models/ContextualSimilarityModel";
import {
  Conversation,
  ConversationReply,
  ConversationSchema,
} from "@/models/Conversation";
import { Dataset, DatasetSchema } from "@/models/Dataset";
import {
  DatasetDeletionRequest,
  DatasetDeletionRequestSchema,
} from "@/models/DatasetDeletionRequest";
import { DemographicsInsightsData } from "@/models/DemographicsInsightsData";
import { Destination } from "@/models/Destination";
import { EnterpriseRequest } from "@/models/EnterpriseRequest";
import { EntryData } from "@/models/EntryData";
import { FreeTrialRequest } from "@/models/FreeTrialRequest";
import { FreeTrialResponse } from "@/models/FreeTrialResponse";
import { GeoMapData } from "@/models/GeoMapData";
import { ActionDelta } from "@/models/HistoryItem/Common";
import { DataTypes } from "@/models/HistoryItem/Graph";
import { InterestOverTimeData } from "@/models/InterestOverTimeData";
import {
  DeliveryCustomField,
  Member,
  Organization,
  OrganizationInvitation,
  OrganizationInvitationCreate,
  OrganizationUntransformed,
} from "@/models/Organization";
import { OrgDataSources, orgDataSourceSchema } from "@/models/OrgDataSources";
import { PredictorAttribute } from "@/models/PredictorAttribute";
import { QueryOptions } from "@/models/QueryOptions";
import { QueryResult } from "@/models/QueryResult";
import { S3AccessKey } from "@/models/S3AccessKey";
import {
  Taxonomy,
  TaxonomyNode,
  TreeNode,
  TaxonomyDeletionValidationResponse,
  UpdateTaxonomyConversationDeliveryParams,
  UpdateTaxonomyConversationDeliveryResponse,
} from "@/models/Taxonomy";
import { User } from "@/models/User";
import type { InsightEntry } from "@/stores/use-insights-store";

import deleteUndefinedProps from "../deleteUndefinedProps";
import { validate } from "../validate";
import {
  StreamCallbacks,
  getApiUrl,
  request,
  requestBlob,
  streamRequest,
} from "./request";

const baseUrl = getApiUrl();

export const API = {
  async getApiToken() {
    return request<User>(`${baseUrl}/token`, {
      method: "GET",
    });
  },

  async getUser() {
    return request<User>(`${baseUrl}/users/`, {
      method: "GET",
    });
  },

  async createUser({ email, name }: { email: string; name: string }) {
    return request<User>(`${baseUrl}/users`, {
      method: "POST",
      body: {
        email,
        name,
      },
    });
  },

  async updateUserById(id: string, changes: Partial<User>) {
    return request<User>(`${baseUrl}/users/${id}`, {
      method: "PUT",
      body: {
        ...changes,
      },
    });
  },

  async inviteOrganizationMember(invitation: OrganizationInvitationCreate) {
    return request<any>(`${baseUrl}/invitations`, {
      method: "POST",
      body: invitation,
    });
  },

  async deleteOrganizationMemberInvitation(invitationId: string) {
    return request<any>(`${baseUrl}/invitations/${invitationId}`, {
      method: "DELETE",
    });
  },

  async getPendingInvitations() {
    return request<OrganizationInvitation[]>(`${baseUrl}/invitations/pending`, {
      method: "GET",
    });
  },

  async getOrganizationInvitationsPending(organizationId: string) {
    return request<OrganizationInvitation[]>(
      `${baseUrl}/invitations/organization-pending?organization=${organizationId}&status=PENDING`,
      {
        method: "GET",
      }
    );
  },

  async acceptInvitation(invitationId: string) {
    return request<any>(`${baseUrl}/invitations/accept`, {
      method: "POST",
      body: {
        invitationId,
      },
    });
  },

  async rejectInvitation(invitationId: string) {
    return request<any>(`${baseUrl}/invitations/reject`, {
      method: "POST",
      body: {
        invitationId,
      },
    });
  },

  async updateOrganizationMemberRole({
    userId,
    role,
  }: {
    userId: string;
    role: string;
  }) {
    return request<any>(`${baseUrl}/organizations/user-role/${userId}`, {
      method: "PUT",
      body: {
        role,
      },
    });
  },

  async removeOrganizationMember(userId: string, organizationId: string) {
    return request<any>(
      `${baseUrl}/organizations/remove-user/${userId}?org=${organizationId}`,
      {
        method: "PUT",
      }
    );
  },

  async getSelf() {
    return request<User>(`${baseUrl}/users/self`, { method: "GET" });
  },

  async getOrganizations() {
    const fields = [
      "_id",
      "name",
      "logo",
      "features",
      "destinations",
      "audience_features",
      "taxonomy_features",
      "audience_delivery_fields",
      "default_data_source",
      "data_sources",
      "custom_attributes",
      "audience_insights",
      "models",
      "purchase_based_data",
      "disable_audience_builder",
      "hide_pending_data_insights",
    ];

    const queryParams = new URLSearchParams({
      fields: fields.join(","),
    });

    return request<QueryResult<Organization>>(
      `${baseUrl}/organizations?${queryParams.toString()}`,
      {
        method: "GET",
      }
    );
  },

  async getOrganizationsUntransformed() {
    const fields = [
      "_id",
      "name",
      "logo",
      "features",
      "destinations",
      "audience_features",
      "taxonomy_features",
      "custom_attributes",
      "audience_insights",
      "models",
    ];

    const queryParams = new URLSearchParams({
      fields: fields.join(","),
    });

    return request<QueryResult<OrganizationUntransformed>>(
      `${baseUrl}/organizations?${queryParams.toString()}`,
      {
        method: "GET",
        transformPayload: false,
      }
    );
  },

  // Dataset model reports downloads
  async downloadModelGainCsv(datasetId: string, seedId: string) {
    const url = `${baseUrl}/datasets/${datasetId}/${seedId}/gain.csv`;
    return requestBlob(url, { method: "GET" });
  },

  async downloadModelPlotsPdf(
    datasetId: string,
    seedId: string,
    mode: "inline" | "attachment" = "attachment"
  ) {
    const url = `${baseUrl}/datasets/${datasetId}/${seedId}/plots.pdf?mode=${mode}`;
    return requestBlob(url, { method: "GET" });
  },

  async downloadModelPlotSvg(
    datasetId: string,
    seedId: string,
    plotName: string
  ) {
    const url = `${baseUrl}/datasets/${datasetId}/${seedId}/plots/${plotName}?mode=inline`;
    return requestBlob(url, { method: "GET" });
  },

  async getModelReportEvalDict(datasetId: string, seedId: string) {
    return request<EvalDict>(
      `${baseUrl}/datasets/${datasetId}/${seedId}/eval-dict`,
      { method: "GET" }
    );
  },

  async getModelReportPredictions(datasetId: string, seedId: string) {
    return request<PredictionRow[]>(
      `${baseUrl}/datasets/${datasetId}/${seedId}/predictions`,
      { method: "GET" }
    );
  },

  async getModelReportFeatureImportance(datasetId: string, seedId: string) {
    return request<FeatureImportanceRow[]>(
      `${baseUrl}/datasets/${datasetId}/${seedId}/feature-importance`,
      { method: "GET" }
    );
  },

  async getModelReportGain(datasetId: string, seedId: string) {
    return request<GainRow[]>(
      `${baseUrl}/datasets/${datasetId}/${seedId}/gain-data`,
      { method: "GET" }
    );
  },

  async getOrganization(orgId: string) {
    const org = await request<Organization>(
      `${baseUrl}/organizations/${orgId}`,
      {
        method: "GET",
      }
    );
    return org;
  },

  async getOrganizationAccessKeys(orgId: string) {
    return request<AccessKey[]>(
      `${baseUrl}/organizations/${orgId}/s3-access-keys`,
      {
        method: "GET",
      }
    );
  },

  async generateNewAccessKey(orgId: string) {
    return request<AccessKey>(
      `${baseUrl}/organizations/${orgId}/s3-access-keys`,
      {
        method: "POST",
      }
    );
  },

  async uploadDatasetFile(datasetId: string, file: File) {
    const formData = new FormData();
    formData.append("file", file);

    return request<string>(`${baseUrl}/datasets/${datasetId}/upload`, {
      method: "POST",
      body: formData,
    });
  },

  async uploadDatasetTaxonomyCsv(datasetId: string, csv: string) {
    return request<Dataset>(`${baseUrl}/datasets/${datasetId}/taxonomy.csv`, {
      method: "PUT",
      body: JSON.stringify(csv),
      transformPayload: false,
      headers: { "Content-Type": "application/json" },
    });
  },

  async updateOrganization(id: string, organization: Partial<Organization>) {
    return request<Organization>(`${baseUrl}/organizations/${id}`, {
      method: "PUT",
      body: organization,
    });
  },

  async updateOrganizationDefaultDataSource(dataSourceId: string) {
    return request<any>(
      `${baseUrl}/organizations/default-data-source/${dataSourceId}`,
      {
        method: "PUT",
      }
    );
  },

  async getOrganizationMembers() {
    return request<{ users: Member[] }>(`${baseUrl}/organizations/users`, {
      method: "GET",
    });
  },

  async getCrud<T>(
    endpoint: string,
    options: QueryOptions,
    transformPayload = true
  ) {
    const cleanOptions = deleteUndefinedProps(options);
    return request<{ items: T[]; count: number }>(
      `${baseUrl}/${endpoint}?${new URLSearchParams(cleanOptions).toString()}`,
      {
        method: "GET",
        transformPayload,
      }
    );
  },

  async getAudienceCreatedByOptions() {
    return request<string[]>(
      `${baseUrl}/organizations/audiences/enum/created_by.email`,
      {
        method: "GET",
      }
    );
  },

  async getConversationCreatedByOptions() {
    return request<string[]>(`${baseUrl}/conversations/enum/created_by.email`, {
      method: "GET",
    });
  },

  async getDatasetsCreatedByOptions() {
    return request<string[]>(`${baseUrl}/datasets/enum/created_by.email`, {
      method: "GET",
    });
  },

  async getAudience(id: string): Promise<Audience> {
    const response = await request<Audience>(
      `${baseUrl}/conversations/audiences/${id}`,
      {
        method: "GET",
      }
    );

    return validate(AudienceSchema, response);
  },

  async getAudienceTagOptions() {
    return request<string[]>(
      `${baseUrl}/organizations/audiences/enum/apa.tags`,
      {
        method: "GET",
      }
    );
  },

  async getAudienceFiltersSchema() {
    return request<AudienceFiltersSchema>(
      `${baseUrl}/conversations/enums/audience-filters`,
      {
        method: "GET",
        transformPayload: false,
      }
    );
  },

  async loadDataset(id: string): Promise<Dataset> {
    const response = await request<Dataset>(`${baseUrl}/datasets/${id}`, {
      method: "GET",
    });

    return validate(DatasetSchema, response);
  },

  async datasetDeletionRequest(id: string): Promise<DatasetDeletionRequest> {
    const response = await request<DatasetDeletionRequest>(
      `${baseUrl}/datasets/${id}/deletion-request`,
      {
        method: "GET",
      }
    );

    return validate(DatasetDeletionRequestSchema, response);
  },

  async deleteDatasetConversations(id: string) {
    // Archives associated audiences/deliveries linked to the dataset,
    // enabling the dataset to be safely deleted afterwards.
    return request<{ message?: string }>(
      `${baseUrl}/datasets/${id}/conversations`,
      {
        method: "DELETE",
      }
    );
  },

  async createDataset(dataset: Dataset) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { _id, ...datasetWithoutId } = dataset;
    return request<Dataset>(`${baseUrl}/datasets`, {
      method: "POST",
      body: datasetWithoutId,
    });
  },

  async updateDataset(id: string, dataset: Dataset) {
    return request<Dataset>(`${baseUrl}/datasets/${id}`, {
      method: "PUT",
      body: dataset,
    });
  },

  async updateDatasetColumns(id: string, columns: Dataset["columns"]) {
    return request<Dataset>(`${baseUrl}/datasets/${id}`, {
      method: "PUT",
      body: { columns },
    });
  },

  async deleteDataset(id: string) {
    return request<Dataset>(`${baseUrl}/datasets/${id}/mark-for-deletion`, {
      method: "PUT",
    });
  },

  async getConversations(options: QueryOptions) {
    const cleanOptions = deleteUndefinedProps(options);
    return request<{ items: Conversation[]; count: number }>(
      `${baseUrl}/conversations?${new URLSearchParams(cleanOptions).toString()}`,
      {
        method: "GET",
      }
    );
  },

  async getConversationsByBatchId(batchId: string) {
    const params = new URLSearchParams({
      lookalike_model_batch_id: batchId,
      find_taxonomy_audiences: "true",
    });
    return request<{ items: Conversation[] }>(
      `${baseUrl}/conversations?${params.toString()}`,
      { method: "GET" }
    );
  },

  async removeConversation(id: string) {
    return request(`${baseUrl}/conversations/${id}`, {
      method: "DELETE",
    });
  },

  async loadConversation(id: string) {
    const response = await request<Conversation>(
      `${baseUrl}/conversations/${id}`,
      {
        method: "GET",
        skipTransformPaths: ["deliveries"],
      }
    );

    const conversation = await validate(ConversationSchema, response);

    return {
      ...conversation,
      history: conversation.history.map((item, index) => ({
        ...item,
        historyIndex: `${index}`,
      })),
    };
  },

  async loadOrgDataSources(id?: string) {
    const response = await request<{ dataSources: OrgDataSources[] }>(
      `${baseUrl}/organizations/data-sources/${id}`,
      {
        method: "GET",
      }
    );

    const orgDataSources = await validate(orgDataSourceSchema, response);

    return orgDataSources.dataSources;
  },

  async createConversation({
    dataSource,
  }: {
    dataSource: Conversation["dataSource"] | null;
  }) {
    const response = await request<Conversation>(`${baseUrl}/conversations`, {
      method: "POST",
      body: {
        ...(dataSource ? { dataSource } : {}),
      },
    });
    const conversation = await validate(ConversationSchema, response);

    return {
      ...conversation,
      history: conversation.history.map((item, index) => ({
        ...item,
        historyIndex: `${index}`,
      })),
    };
  },

  async updateConversation(id: string, conversation: Conversation) {
    const response = await request<Conversation>(
      `${baseUrl}/conversations/${id}`,
      {
        method: "PUT",
        body: conversation,
      }
    );

    const newConversation = await validate(ConversationSchema, response);

    return {
      ...newConversation,
      history: newConversation.history.map((item, index) => ({
        ...item,
        historyIndex: `${index}`,
      })),
    };
  },

  async replyConversation(
    id: string,
    reply: ConversationReply,
    callbacks: StreamCallbacks
  ) {
    const stream = await streamRequest(
      `${baseUrl}/conversations/${id}/chat/reply`,
      {
        method: "PUT",
        body: reply,
      },
      callbacks
    );

    return stream;
  },

  async applyConversationAction(
    id: string,
    payload: {
      thread: string;
      action_id?: string;
      delta?: ActionDelta;
      source_conversation_id?: string;
      data_source_id?: string;
      auto_apply?: boolean;
    }
  ) {
    return request<Conversation>(`${baseUrl}/conversations/${id}/chat/apply`, {
      method: "PUT",
      body: payload,
    });
  },

  /* use this enpoint to sync manual edits in the suggestions generated by the assistant */
  async updateConversationSuggestions(
    id: string,
    payload: {
      additions?: ActionDelta["additions"];
      removals?: ActionDelta["removals"];
      thread: string;
    }
  ) {
    return request<void>(`${baseUrl}/conversations/${id}/chat/suggestions`, {
      method: "PUT",
      body: payload,
    });
  },

  async saveConversationInsights(
    id: string,
    insights: InsightEntry[],
    orgId?: string
  ) {
    return request<Conversation>(`${baseUrl}/conversations/${id}/insights`, {
      method: "PUT",
      body: { insights, ...(orgId && { orgId }) },
    });
  },

  async getPromptSuggestions(conversationId: string, thread: string = "main") {
    return request<string[]>(
      `${baseUrl}/conversations/${conversationId}/chat/prompt-suggestions?thread=${encodeURIComponent(thread)}`,
      { method: "GET" }
    );
  },

  async getConversationTrainingArgumentsSchemaData() {
    return request<any>(
      `${baseUrl}/conversation_training_data/arguments-schema`,
      {
        method: "GET",
        transformPayload: false,
      }
    );
  },

  async postConversationTrainingData(data: any) {
    return request<any>(`${baseUrl}/conversation_training_data`, {
      method: "POST",
      body: data,
    });
  },

  async getGeoCountry(id: string) {
    return request<GeoMapData>(`${baseUrl}/conversations/${id}/geo-country`, {
      method: "GET",
    });
  },

  async getInterestOverTime(id: string) {
    return request<InterestOverTimeData>(
      `${baseUrl}/conversations/${id}/interest-over-time`,
      {
        method: "GET",
      }
    );
  },

  async getDemographics(id: string) {
    return request<DemographicsInsightsData>(
      `${baseUrl}/conversations/${id}/demographics`,
      {
        method: "GET",
        transformPayload: false,
      }
    );
  },

  async getScale(id: string) {
    return request<{
      description: string;
      value: number;
    }>(`${baseUrl}/conversations/${id}/scale`, {
      method: "GET",
    });
  },

  async calculateScale(payload: {
    audience: Partial<Conversation["audience"]>;
    data_source: string;
  }) {
    return request<{
      description: string;
      value: number;
    }>(`${baseUrl}/conversations/scale`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async queryConversation(
    id: string,
    {
      field,
      metric,
      type,
    }: {
      field: string;
      metric?: string;
      type: string;
    }
  ) {
    const query = new URLSearchParams();
    query.set("field", field);
    query.set("type", type);

    if (metric) {
      query.set("metric", metric);
    }

    const qs = query.toString();
    const path = `/conversations/${id}/query?${qs}`;
    return request<DataTypes>(`${baseUrl}${path}`, {
      method: "GET",
    });
  },

  async getEnhancedQuery(
    id: string,
    {
      field,
      metric,
      type,
    }: {
      field: string;
      metric?: string;
      type: string;
    }
  ) {
    const query = new URLSearchParams();
    query.set("field", field);
    query.set("type", type);

    if (metric) {
      query.set("metric", metric);
    }

    const qs = query.toString();
    const path = `/conversations/${id}/enhanced-query?${qs}`;
    return request<{
      data: DataTypes;
      selectedData: string[];
      title?: string;
      description?: string;
    }>(`${baseUrl}${path}`, {
      method: "GET",
    });
  },

  async getDataSourceInsightsQuery(
    id: string,
    {
      field,
      metric,
      type,
    }: {
      field: string;
      metric?: string;
      type: string;
    }
  ) {
    const query = new URLSearchParams();
    query.set("field", field);
    query.set("type", type);

    if (metric) {
      query.set("metric", metric);
    }

    const qs = query.toString();
    const path = `/conversations/${id}/data-source-query?${qs}`;
    return request<{
      data: DataTypes;
      selectedData: string[];
      title?: string;
      description?: string;
    }>(`${baseUrl}${path}`, {
      method: "GET",
    });
  },

  async getEntryData<Data>({
    conversationId,
    historyIndex,
  }: {
    conversationId: string;
    historyIndex: string;
  }) {
    const response = await request<{
      items: EntryData<Data>[];
    }>(
      `${baseUrl}/graph_data?conversation_id=${conversationId}&history_index=${historyIndex}`,
      {
        method: "GET",
      }
    );

    if (response.items.length === 0) {
      return null;
    }

    return response.items[0];
  },

  async createEntryData<Data>({
    conversationId,
    historyIndex,
    data,
  }: {
    conversationId: string;
    historyIndex: string;
    data: Data;
  }) {
    return request<EntryData<Data>>(`${baseUrl}/graph_data`, {
      method: "POST",
      body: {
        conversation_id: conversationId,
        history_index: historyIndex,
        data,
      },
    });
  },

  async getTrainingData({
    conversationId,
    historyIndex,
  }: {
    conversationId: string;
    historyIndex: string;
  }) {
    const response = await request<{ items?: any[] }>(
      `${baseUrl}/conversation_training_data?conversation_id=${conversationId}&history_index=${historyIndex}`,
      {
        method: "GET",
      }
    );

    if (response.items?.length === 0) {
      return null;
    }

    return response.items?.[0];
  },

  async getCategoryConcepts(category: string) {
    return request<
      Array<{
        name: string;
        size: number;
      }>
    >(`${baseUrl}/insights/category-word-cloud`, {
      method: "POST",
      body: {
        category,
      },
    });
  },

  async postEnterpriseRequest(data: EnterpriseRequest) {
    return request<any>(`${baseUrl}/enterprise_requests`, {
      method: "POST",
      body: data,
    });
  },

  async requestFreeTrial(data: FreeTrialRequest) {
    return request<any>(`${baseUrl}/free_trial_requests`, {
      method: "POST",
      body: data,
    });
  },

  async getFreeTrials() {
    return request<FreeTrialResponse>(`${baseUrl}/free_trial_requests/user`, {
      method: "GET",
    });
  },

  async getEnterpriseRequests() {
    return request<EnterpriseRequest>(`${baseUrl}/enterprise_requests/user`, {
      method: "GET",
    });
  },

  async uploadOrgLogo(logo: File) {
    const formData = new FormData();
    formData.append("logo", logo);

    return request<any>(`${baseUrl}/organizations/upload-logo`, {
      method: "PUT",
      body: formData,
    });
  },

  async getOrganizationS3Keys(organizationId: string) {
    return request<S3AccessKey[]>(
      `${baseUrl}/organizations/${organizationId}/s3-access-keys`,
      {
        method: "GET",
      }
    );
  },

  async archiveS3AccessKey(accessKey: string, organizationId: string) {
    return request<any>(
      `${baseUrl}/organizations/${organizationId}/s3-access-keys/${accessKey}`,
      {
        method: "DELETE",
      }
    );
  },

  async generateS3AccessKey(organizationId: string) {
    return request<S3AccessKey>(
      `${baseUrl}/organizations/${organizationId}/s3-access-keys`,
      {
        method: "POST",
      }
    );
  },

  async getOrganizationClientKeys(organizationId: string, clientType?: string) {
    const queryParams = new URLSearchParams();
    if (clientType) {
      queryParams.set("client_type", clientType);
    }
    const queryString = queryParams.toString();
    return request<ClientKey[]>(
      `${baseUrl}/organizations/${organizationId}/client-keys${queryString ? `?${queryString}` : ""}`,
      {
        method: "GET",
      }
    );
  },

  async generateOrganizationClientKey(
    organizationId: string,
    name: string,
    createdBy: string,
    clientType: string = "confidential"
  ) {
    return request<ClientKey>(
      `${baseUrl}/organizations/${organizationId}/client-keys`,
      {
        body: { name, created_by: createdBy, client_type: clientType },
        method: "POST",
      }
    );
  },

  async deleteOrganizationClientKey(
    clientKeyId: string,
    organizationId: string
  ) {
    return request<any>(
      `${baseUrl}/organizations/${organizationId}/client-keys/${clientKeyId}`,
      {
        method: "DELETE",
      }
    );
  },

  async getPredictorAttributes(query: string) {
    return request<PredictorAttribute[]>(
      `${baseUrl}/predictors?query=${query}`,
      {
        method: "GET",
      }
    );
  },

  async fetchSimilarKeywords(keywords: string[]) {
    return request<string[]>(`${baseUrl}/conversations/similar-keywords`, {
      method: "POST",
      body: {
        keywords,
      },
    });
  },

  async getKeywordSizes(conversationId: string, keywords: string[]) {
    return request<{ sizes: Record<string, number> }>(
      `${baseUrl}/conversations/${conversationId}/keyword-sizes`,
      {
        method: "POST",
        body: {
          keywords,
        },
        transformPayload: false,
      }
    );
  },

  async processAutoscaling(payload: {
    size: number;
    conversation: Conversation;
    description: string;
  }) {
    return request<{ _id: string }>(
      `${baseUrl}/conversations/autoscaling-processes`,
      {
        method: "POST",
        body: payload,
      }
    );
  },

  async getAutoscallingProcess(processId: string) {
    return request<{
      id: string;
      audience: Record<string, any>;
      description: string;
      keywords: string[];

      outputSize: number;
      progressPercentage: number;
      size: number;
      status: string;
      topics: {
        atoms: {
          keywords: string[];
        };
        kecc_type: string;
        name: string;
        sizes: {
          sharethis: number;
        };
      }[];

      createdAt: string;
      updatedAt: string;
    }>(`${baseUrl}/conversations/autoscaling-processes/${processId}`, {
      method: "GET",
    });
  },

  async getAutoscallingDescription(conversation: Conversation) {
    return request<{ description: string; reason: string }>(
      `${baseUrl}/conversations/autoscaling-description`,
      {
        method: "POST",
        body: {
          conversation,
        },
      }
    );
  },

  async getDatasourceSize(orgId: string, datasourceId: string) {
    return request<{
      description: string;
      value: number;
    }>(
      `${baseUrl}/organizations/data-source-size/?org_id=${orgId}&data_source_id=${datasourceId}`,
      {
        method: "GET",
      }
    );
  },

  async createTaxonomy({ name }: { name: string }) {
    return request<Taxonomy>(`${baseUrl}/taxonomies`, {
      method: "POST",
      body: {
        name,
      },
    });
  },

  async updateTaxonomy({
    taxonomyId,
    name,
  }: {
    taxonomyId: string;
    name: string;
  }) {
    return request<Taxonomy>(`${baseUrl}/taxonomies/${taxonomyId}`, {
      method: "PUT",
      body: {
        name,
      },
    });
  },

  async createTaxonomyNode({
    taxonomyId,
    name,
    parentId = 0,
    type,
    conversationId,
  }: {
    taxonomyId: string;
    name: string;
    parentId?: number;
    type: "folder" | "conversation";
    conversationId?: string;
  }) {
    return request<TaxonomyNode>(`${baseUrl}/taxonomies/${taxonomyId}/node`, {
      method: "POST",
      body: {
        name,
        parent_id: parentId,
        type,
        ...(conversationId && { conversation_id: conversationId }),
      },
    });
  },

  async createTaxonomyAudience({
    taxonomyId,
    name,
    parentId = 0,
  }: {
    taxonomyId: string;
    name: string;
    parentId?: number;
  }) {
    return request<TaxonomyNode>(
      `${baseUrl}/taxonomies/${taxonomyId}/node/conversation`,
      {
        method: "POST",
        body: {
          name,
          parent_id: parentId,
        },
      }
    );
  },

  async updateTaxonomyNode({
    taxonomyId,
    nodeId,
    name,
    parentId,
  }: {
    taxonomyId: string;
    nodeId: number;
    name?: string;
    parentId?: number;
  }) {
    return request<TaxonomyNode>(
      `${baseUrl}/taxonomies/${taxonomyId}/node/${nodeId}`,
      {
        method: "PUT",
        body: {
          ...(name !== undefined && { name }),
          ...(parentId !== undefined && { parent_id: parentId }),
        },
      }
    );
  },

  async deleteTaxonomy(taxonomyId: string) {
    return request<void>(`${baseUrl}/taxonomies/${taxonomyId}`, {
      method: "DELETE",
    });
  },

  async deleteTaxonomyNode(taxonomyId: string, nodeId: number) {
    return request<void>(`${baseUrl}/taxonomies/${taxonomyId}/node/${nodeId}`, {
      method: "DELETE",
    });
  },

  async getPublicTaxonomies() {
    return request<Taxonomy[]>(`${baseUrl}/taxonomies/public`, {
      method: "GET",
    });
  },

  async getConversationFromTaxonomyNode(
    taxonomyId: string,
    nodeId: string | number
  ) {
    return request<Conversation>(
      `${baseUrl}/taxonomies/${taxonomyId}/node/${nodeId}/conversation`,
      {
        method: "GET",
        skipTransformPaths: ["deliveries"],
      }
    );
  },

  async getTaxonomy(taxonomyId: string) {
    return request<Taxonomy>(`${baseUrl}/taxonomies/${taxonomyId}`, {
      method: "GET",
    });
  },

  async getTaxonomyTree(taxonomyId: string) {
    return request<TreeNode[]>(`${baseUrl}/taxonomies/${taxonomyId}/tree`, {
      method: "GET",
    });
  },

  async cloneTaxonomyNode({
    inputNodeId,
    inputTaxonomyId,
    outputParentId,
    outputTaxonomyId,
    rename,
  }: {
    inputNodeId: string;
    inputTaxonomyId: string;
    outputParentId: string;
    outputTaxonomyId: string;
    rename?: Record<string, string>;
  }) {
    return request<TaxonomyNode>(`${baseUrl}/taxonomies/node/clone`, {
      method: "POST",
      body: {
        input_node_id: inputNodeId,
        input_taxonomy_id: inputTaxonomyId,
        output_parent_id: outputParentId,
        output_taxonomy_id: outputTaxonomyId,
        ...(rename && { rename }),
      },
    });
  },

  async deliverTaxonomyNode({
    taxonomyId,
    nodeId,
    destinations,
    countries,
    api_integration_fields,
  }: {
    taxonomyId: string;
    nodeId: string;
    destinations: Partial<Destination>[];
    countries?: string[];
    api_integration_fields?: Record<string, string>;
  }) {
    return request<{
      successes: Array<{ _id: string; node_id: number }>;
      errors: Array<{ _id: string; node_id: number; error: string }>;
    }>(`${baseUrl}/taxonomies/${taxonomyId}/node/${nodeId}/deliver`, {
      method: "POST",
      body: {
        destinations,
        ...(countries && countries.length > 0 && { countries }),
        ...(api_integration_fields &&
          Object.keys(api_integration_fields).length > 0 && {
            api_integration_fields,
          }),
      },
    });
  },

  async validateTaxonomyForDeletion(taxonomyId: string) {
    return request<TaxonomyDeletionValidationResponse>(
      `${baseUrl}/taxonomies/${taxonomyId}/validate-for-deletion`,
      {
        method: "GET",
      }
    );
  },

  async validateTaxonomyNodeForDeletion(taxonomyId: string, nodeId: number) {
    return request<TaxonomyDeletionValidationResponse>(
      `${baseUrl}/taxonomies/${taxonomyId}/node/${nodeId}/validate-for-deletion`,
      {
        method: "GET",
      }
    );
  },

  async archiveTaxonomyConversationDelivery({
    conversationId,
    deliveryKey,
  }: {
    conversationId: string;
    deliveryKey: string;
  }) {
    return request<void>(
      `${baseUrl}/taxonomies/conversation/${conversationId}/delivery/archive`,
      {
        method: "PUT",
        body: {
          delivery_key: deliveryKey,
        },
      }
    );
  },

  async updateTaxonomyConversationDelivery({
    conversationId,
    deliveryKey,
    destinations,
    countries,
    api_integration_fields,
  }: UpdateTaxonomyConversationDeliveryParams) {
    return request<Partial<UpdateTaxonomyConversationDeliveryResponse>>(
      `${baseUrl}/taxonomies/conversation/${conversationId}/delivery`,
      {
        method: "PUT",
        body: {
          delivery_key: deliveryKey,
          ...(destinations && { destinations }),
          ...(countries && { countries }),
          ...(api_integration_fields && { api_integration_fields }),
        },
      }
    );
  },

  async bulkArchiveTaxonomyNodeDeliveries({
    taxonomyId,
    nodeId,
  }: {
    taxonomyId: string;
    nodeId: string | number;
  }) {
    return request<
      Array<{
        conversation_id: string;
        archived_delivery_keys: string[];
      }>
    >(`${baseUrl}/taxonomies/${taxonomyId}/node/${nodeId}/deliveries/archive`, {
      method: "PUT",
    });
  },

  async updateOrgDeliveryCustomFields({
    orgId,
    deliveryCustomFields,
  }: {
    orgId: string;
    deliveryCustomFields: DeliveryCustomField[];
  }) {
    return request<any>(
      `${baseUrl}/organizations/audience_delivery_fields/${orgId}`,
      {
        method: "PUT",
        body: {
          audience_delivery_fields: deliveryCustomFields,
        },
      }
    );
  },

  async searchPurchaseBasedData(
    query: string,
    type: "brands" | "categories" | "lifestyles"
  ) {
    return request<string[]>(
      `${baseUrl}/purchased-based-data?${new URLSearchParams({ query, type }).toString()}`,
      { method: "GET", transformPayload: false }
    );
  },

  async submitLookalikeModelDelivery({
    conversation_id,
    model_key,
    percentile,
  }: {
    conversation_id: string;
    model_key: string;
    percentile: number;
  }) {
    return request<any>(`${baseUrl}/lookalike-model-deliveries/`, {
      method: "POST",
      body: {
        conversation_id,
        model_key,
        percentile,
      },
    });
  },

  async submitLookalikeModelByDatasetId({
    dataset_id,
    percentile,
  }: {
    dataset_id: string;
    percentile: number;
  }) {
    return request<any>(`${baseUrl}/lookalike-model-deliveries/`, {
      method: "POST",
      body: {
        dataset_id,
        percentile,
      },
    });
  },

  async listContextualSimilarityModels() {
    const response = await request<
      ContextualSimilarityModel[] | { items?: ContextualSimilarityModel[] }
    >(`${baseUrl}/contextual_similarity_models`, {
      method: "GET",
    });

    if (Array.isArray(response)) {
      return response;
    }
    if (
      response &&
      typeof response === "object" &&
      Array.isArray(response.items)
    ) {
      return response.items;
    }
    return [];
  },

  async getContextualSimilarityModel(id: string) {
    return request<ContextualSimilarityModel>(
      `${baseUrl}/contextual_similarity_models/${id}`,
      {
        method: "GET",
        skipTransformPaths: ["insights"],
      }
    );
  },

  async saveCsmModelInsights(
    modelId: string,
    insights: InsightEntry[],
    orgId?: string
  ) {
    return request<ContextualSimilarityModel>(
      `${baseUrl}/contextual_similarity_models/${modelId}/insights`,
      {
        method: "PUT",
        body: { insights, ...(orgId && { orgId }) },
        skipTransformPaths: ["insights"],
      }
    );
  },

  async createContextualSimilarityModel(
    body: ContextualSimilarityModelPayload
  ) {
    return request<ContextualSimilarityModel>(
      `${baseUrl}/contextual_similarity_models`,
      {
        method: "POST",
        body,
      }
    );
  },

  async getLookalikeModels({}: {}) {
    return request<any>(`${baseUrl}/datasets/lookalike-models`, {
      method: "GET",
    });
  },

  async getLookalikeModelDeliveriesForConversation({
    conversation_id,
  }: {
    conversation_id: string;
  }) {
    return request<any>(
      `${baseUrl}/lookalike-model-deliveries/?conversation_id=${conversation_id}`,
      {
        method: "GET",
      }
    );
  },

  async getLookalikeModelDeliveriesForOrganization({
    organization_id,
  }: {
    organization_id: string;
  }) {
    return request<any>(
      `${baseUrl}/lookalike-model-deliveries/?organization_id=${organization_id}`,
      {
        method: "GET",
      }
    );
  },

  async createLookalikeModel({ name }: { name: string }) {
    return request<any>(`${baseUrl}/datasets`, {
      body: {
        category: "Single Seed Data",
        name: name,
      },
      method: "POST",
    });
  },

  async updateLookalikeModel({
    dataset_id,
    description,
    name,
    suppressSeedIds,
    turbo,
  }: {
    dataset_id: string;
    description: string;
    name: string;
    suppressSeedIds: boolean;
    turbo: boolean;
  }) {
    return request<any>(`${baseUrl}/datasets/${dataset_id}`, {
      body: {
        description: description,
        model_name: name,
        suppress_seed: suppressSeedIds,
        turbo: turbo,
      },
      method: "PUT",
    });
  },

  async getDatasetS3Size({ dataset_id }: { dataset_id: string }) {
    return request<any>(`${baseUrl}/datasets/${dataset_id}/s3-size`, {
      method: "GET",
    });
  },

  async updateContextualSimilarityModel(
    id: string,
    body: Partial<ContextualSimilarityModelPayload>
  ) {
    return request<ContextualSimilarityModel>(
      `${baseUrl}/contextual_similarity_models/${id}`,
      {
        method: "PUT",
        body,
      }
    );
  },

  /** Insights: audience scale (POST body `{ urls: string[] }`, canonical URLs). */
  async postContextualSimilarityInsightsScale(
    id: string,
    body: { urls: string[] }
  ) {
    return request<unknown>(
      `${baseUrl}/contextual_similarity_models/${id}/scale`,
      { method: "POST", body }
    );
  },

  /** Insights: model vs baseline for bar/overindex dimensions (no `urls` in body). */
  async postContextualSimilarityInsightsDataSourceComparison(
    id: string,
    body: { field: string; metric?: string; type?: string }
  ) {
    return request<unknown>(
      `${baseUrl}/contextual_similarity_models/${id}/data-source-comparison`,
      { method: "POST", body }
    );
  },

  /** Insights: demographics blob (all charts in one response). */
  async postContextualSimilarityInsightsDemographics(
    id: string,
    body: { urls: string[] }
  ) {
    return request<unknown>(
      `${baseUrl}/contextual_similarity_models/${id}/demographic-insights`,
      { method: "POST", body }
    );
  },

  /** Insights: selection vs full model for bar/overindex dimensions. */
  async postContextualSimilarityInsightsEnhanced(
    id: string,
    body: { field: string; metric?: string; type?: string; urls: string[] }
  ) {
    return request<unknown>(
      `${baseUrl}/contextual_similarity_models/${id}/enhanced-insights`,
      { method: "POST", body }
    );
  },

  /** Insights: geo and other raw `field` payloads (e.g. geo_iso, geo_subiso). */
  async postContextualSimilarityInsightsRaw(
    id: string,
    body: { field: string; metric?: string; type?: string; urls: string[] }
  ) {
    return request<unknown>(
      `${baseUrl}/contextual_similarity_models/${id}/raw-insights`,
      { method: "POST", body }
    );
  },

  // Lookalike Models v2
  async listLookalikeModelsV2(params?: { batchId?: string }) {
    const url = new URL(`${baseUrl}/lookalike_models`);
    if (params?.batchId) url.searchParams.set("batch_id", params.batchId);
    return request<{ items: LookalikeModelV2[] }>(url.toString(), {
      method: "GET",
    });
  },

  async getLookalikeModelV2(id: string) {
    return request<LookalikeModelV2>(`${baseUrl}/lookalike_models/${id}`, {
      method: "GET",
    });
  },

  async createLookalikeModelV2(body: {
    name: string;
    suppressSeed: boolean;
    turbo: boolean;
  }) {
    return request<LookalikeModelV2>(`${baseUrl}/lookalike_models`, {
      method: "POST",
      body,
    });
  },

  async deleteLookalikeModelV2(id: string) {
    return request<void>(`${baseUrl}/lookalike_models/${id}`, {
      method: "DELETE",
    });
  },

  async updateLookalikeModelV2(
    id: string,
    body: { name?: string; suppressSeed?: boolean }
  ) {
    return request<LookalikeModelV2>(`${baseUrl}/lookalike_models/${id}`, {
      method: "PUT",
      body,
    });
  },

  async listLookalikeModelBatches() {
    return request<{ items: LookalikeModelBatch[] }>(
      `${baseUrl}/lookalike_model_batches`,
      { method: "GET" }
    );
  },

  async getLookalikeModelBatch(id: string) {
    return request<LookalikeModelBatch>(
      `${baseUrl}/lookalike_model_batches/${id}`,
      { method: "GET" }
    );
  },

  async createLookalikeModelBatch(body: {
    name: string;
    suppressSeed: boolean;
  }) {
    return request<LookalikeModelBatch>(`${baseUrl}/lookalike_model_batches`, {
      method: "POST",
      body,
    });
  },

  async listLookalikeModelDeliveriesV2(params?: { lookalikeModelId?: string }) {
    const url = new URL(`${baseUrl}/lookalike_model_deliveries`);
    if (params?.lookalikeModelId)
      url.searchParams.set("lookalike_model_id", params.lookalikeModelId);
    return request<{ items: LookalikeModelDeliveryV2[] }>(url.toString(), {
      method: "GET",
    });
  },

  async createLookalikeModelDeliveryV2(body: {
    lookalikeModelId: string;
    percentile: number;
    countries: string[];
    name?: string;
    conversationId?: string;
  }) {
    return request<LookalikeModelDeliveryV2>(
      `${baseUrl}/lookalike_model_deliveries`,
      { method: "POST", body }
    );
  },

  // Lookalike Model v2 Insights
  async postLookalikeModelInsightsDemographics(id: string) {
    return request<unknown>(
      `${baseUrl}/lookalike_models/${id}/demographic-insights`,
      { method: "POST", body: {} }
    );
  },

  async postLookalikeModelInsightsDataSourceComparison(
    id: string,
    body: { field: string; metric?: string; type?: string }
  ) {
    return request<unknown>(
      `${baseUrl}/lookalike_models/${id}/data-source-comparison`,
      { method: "POST", body }
    );
  },

  async postLookalikeModelInsightsEnhanced(
    id: string,
    body: { field: string; metric?: string; type?: string }
  ) {
    return request<unknown>(
      `${baseUrl}/lookalike_models/${id}/enhanced-insights`,
      { method: "POST", body }
    );
  },

  async postLookalikeModelInsightsRaw(
    id: string,
    body: { field: string; metric?: string; type?: string }
  ) {
    return request<unknown>(
      `${baseUrl}/lookalike_models/${id}/raw-insights`,
      { method: "POST", body }
    );
  },

  async saveLookalikeModelInsights(
    id: string,
    insights: LookalikeInsightEntry[],
    orgId?: string
  ) {
    return request<LookalikeModelV2>(
      `${baseUrl}/lookalike_models/${id}/insights`,
      {
        method: "PUT",
        body: { insights, ...(orgId && { orgId }) },
        skipTransformPaths: ["insights"],
      }
    );
  },

  /**
   * Records a UI analytics event. Org/user identity is derived from the bearer
   * token server-side; only the event name and optional context are sent. Body
   * keys are decamelized to snake_case by the request wrapper.
   */
  async trackEvent(body: { eventName: string; conversationId?: string }) {
    return request<void>(`${baseUrl}/events`, { method: "POST", body });
  },

  async getOpenApiSpec() {
    return request<object>(`${baseUrl}/docs/openapi.json`, {
      method: "GET",
      transformPayload: false,
    });
  },
};
