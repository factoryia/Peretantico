/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as ResendOTP from "../ResendOTP.js";
import type * as admin from "../admin.js";
import type * as auth from "../auth.js";
import type * as authz from "../authz.js";
import type * as conversationState from "../conversationState.js";
import type * as coverageAreas from "../coverageAreas.js";
import type * as crons from "../crons.js";
import type * as dashboard from "../dashboard.js";
import type * as debug from "../debug.js";
import type * as distributorCredentials from "../distributorCredentials.js";
import type * as distributors from "../distributors.js";
import type * as emails from "../emails.js";
import type * as files from "../files.js";
import type * as findAccount from "../findAccount.js";
import type * as fixAdmin from "../fixAdmin.js";
import type * as http from "../http.js";
import type * as migrate_services from "../migrate_services.js";
import type * as payments from "../payments.js";
import type * as playground from "../playground.js";
import type * as profiles from "../profiles.js";
import type * as queue from "../queue.js";
import type * as queueWorkers from "../queueWorkers.js";
import type * as requests from "../requests.js";
import type * as seed from "../seed.js";
import type * as seedAdmin from "../seedAdmin.js";
import type * as services from "../services.js";
import type * as specialDates from "../specialDates.js";
import type * as system_ai_agents_tanticoAgent from "../system/ai/agents/tanticoAgent.js";
import type * as system_ai_constants from "../system/ai/constants.js";
import type * as system_ai_escalationReply from "../system/ai/escalationReply.js";
import type * as system_ai_kimi from "../system/ai/kimi.js";
import type * as system_ai_openai from "../system/ai/openai.js";
import type * as system_ai_requestCompletion from "../system/ai/requestCompletion.js";
import type * as system_ai_tools_createApplicantProfile from "../system/ai/tools/createApplicantProfile.js";
import type * as system_ai_tools_createRequest from "../system/ai/tools/createRequest.js";
import type * as system_ai_tools_escalateToHuman from "../system/ai/tools/escalateToHuman.js";
import type * as system_ai_tools_getRequestStatus from "../system/ai/tools/getRequestStatus.js";
import type * as system_ai_tools_getServiceFields from "../system/ai/tools/getServiceFields.js";
import type * as system_ai_tools_getSpecialDateToday from "../system/ai/tools/getSpecialDateToday.js";
import type * as system_ai_tools_listServices from "../system/ai/tools/listServices.js";
import type * as system_ai_tools_searchProfileByNumber from "../system/ai/tools/searchProfileByNumber.js";
import type * as system_ai_tools_validateServiceField from "../system/ai/tools/validateServiceField.js";
import type * as system_ai_unsupportedIntent from "../system/ai/unsupportedIntent.js";
import type * as system_ai_userProvidedData from "../system/ai/userProvidedData.js";
import type * as system_gemini from "../system/gemini.js";
import type * as system_requestFlow from "../system/requestFlow.js";
import type * as system_tanticoPrompt from "../system/tanticoPrompt.js";
import type * as transportationTypes from "../transportationTypes.js";
import type * as users from "../users.js";
import type * as whatsappBotState from "../whatsappBotState.js";
import type * as whatsappConfig from "../whatsappConfig.js";
import type * as ycloudBot from "../ycloudBot.js";
import type * as ycloudState from "../ycloudState.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  ResendOTP: typeof ResendOTP;
  admin: typeof admin;
  auth: typeof auth;
  authz: typeof authz;
  conversationState: typeof conversationState;
  coverageAreas: typeof coverageAreas;
  crons: typeof crons;
  dashboard: typeof dashboard;
  debug: typeof debug;
  distributorCredentials: typeof distributorCredentials;
  distributors: typeof distributors;
  emails: typeof emails;
  files: typeof files;
  findAccount: typeof findAccount;
  fixAdmin: typeof fixAdmin;
  http: typeof http;
  migrate_services: typeof migrate_services;
  payments: typeof payments;
  playground: typeof playground;
  profiles: typeof profiles;
  queue: typeof queue;
  queueWorkers: typeof queueWorkers;
  requests: typeof requests;
  seed: typeof seed;
  seedAdmin: typeof seedAdmin;
  services: typeof services;
  specialDates: typeof specialDates;
  "system/ai/agents/tanticoAgent": typeof system_ai_agents_tanticoAgent;
  "system/ai/constants": typeof system_ai_constants;
  "system/ai/escalationReply": typeof system_ai_escalationReply;
  "system/ai/kimi": typeof system_ai_kimi;
  "system/ai/openai": typeof system_ai_openai;
  "system/ai/requestCompletion": typeof system_ai_requestCompletion;
  "system/ai/tools/createApplicantProfile": typeof system_ai_tools_createApplicantProfile;
  "system/ai/tools/createRequest": typeof system_ai_tools_createRequest;
  "system/ai/tools/escalateToHuman": typeof system_ai_tools_escalateToHuman;
  "system/ai/tools/getRequestStatus": typeof system_ai_tools_getRequestStatus;
  "system/ai/tools/getServiceFields": typeof system_ai_tools_getServiceFields;
  "system/ai/tools/getSpecialDateToday": typeof system_ai_tools_getSpecialDateToday;
  "system/ai/tools/listServices": typeof system_ai_tools_listServices;
  "system/ai/tools/searchProfileByNumber": typeof system_ai_tools_searchProfileByNumber;
  "system/ai/tools/validateServiceField": typeof system_ai_tools_validateServiceField;
  "system/ai/unsupportedIntent": typeof system_ai_unsupportedIntent;
  "system/ai/userProvidedData": typeof system_ai_userProvidedData;
  "system/gemini": typeof system_gemini;
  "system/requestFlow": typeof system_requestFlow;
  "system/tanticoPrompt": typeof system_tanticoPrompt;
  transportationTypes: typeof transportationTypes;
  users: typeof users;
  whatsappBotState: typeof whatsappBotState;
  whatsappConfig: typeof whatsappConfig;
  ycloudBot: typeof ycloudBot;
  ycloudState: typeof ycloudState;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  agent: import("@convex-dev/agent/_generated/component.js").ComponentApi<"agent">;
};
