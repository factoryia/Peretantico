import { Agent } from "@convex-dev/agent";
import { components } from "../../../_generated/api";
import { TANTICO_AGENT_PROMPT } from "../constants";
import { openaiChatModel } from "../openai";
import { searchProfileByNumber } from "../tools/searchProfileByNumber";
import { getSpecialDateToday } from "../tools/getSpecialDateToday";
import { listServices } from "../tools/listServices";
import { getServiceFields } from "../tools/getServiceFields";
import { validateServiceField } from "../tools/validateServiceField";
import { createApplicantProfile } from "../tools/createApplicantProfile";
import { createRequest } from "../tools/createRequest";
import { getRequestStatus } from "../tools/getRequestStatus";
import { escalateToHuman } from "../tools/escalateToHuman";

const agentComponent = components.agent;

export const tanticoAgent = new Agent(agentComponent, {
  name: "Tantico",
  languageModel: openaiChatModel,
  instructions: TANTICO_AGENT_PROMPT,
  maxSteps: 8,
  tools: {
    searchProfileByNumber,
    getSpecialDateToday,
    listServices,
    getServiceFields,
    validateServiceField,
    createApplicantProfile,
    createRequest,
    getRequestStatus,
    escalateToHuman,
  },
});
