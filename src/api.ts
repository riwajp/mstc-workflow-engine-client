import axios from "axios";

const API_BASE = "http://localhost:3000/api/v1/workflow-engine";

const client = axios.create({
  baseURL: API_BASE,
  headers: {
    "Content-Type": "application/json",
  },
});

export const api = {
  // Workflows
  listWorkflows: async () => {
    const res = await client.get("/workflows");
    return res.data;
  },
  getWorkflow: async (id: string) => {
    const res = await client.get(`/workflows/${id}`);
    return res.data;
  },
  saveWorkflow: async (workflow: any) => {
    const res = await client.post("/workflows", workflow);
    return res.data;
  },
  deleteWorkflow: async (id: string) => {
    const res = await client.delete(`/workflows/${id}`);
    return res.data;
  },
  validateWorkflow: async (workflow: any) => {
    const res = await client.post("/workflows/validate", workflow);
    return res.data;
  },

  // Versions and Execution triggering
  listVersions: async (id: string) => {
    const res = await client.get(`/workflows/${id}/versions`);
    return res.data;
  },
  saveVersion: async (id: string, workflow: any) => {
    const res = await client.post(`/workflows/${id}/versions`, workflow);
    return res.data;
  },
  publishVersion: async (id: string, version: string) => {
    const res = await client.post(`/workflows/${id}/versions/${version}/publish`);
    return res.data;
  },
  executeWorkflow: async (id: string, version: string, initialState: any = {}, actorId?: string, isStepMode: boolean = false, workflow?: any) => {
    const res = await client.post(`/workflows/${id}/versions/${version}/execute`, {
      initialState,
      actorId,
      isStepMode,
      workflow,
    });
    return res.data;
  },

  // Executions
  listExecutions: async () => {
    const res = await client.get("/executions");
    return res.data;
  },
  getExecution: async (executionId: string) => {
    const res = await client.get(`/executions/${executionId}`);
    return res.data;
  },
  getAuditLogs: async (executionId: string) => {
    const res = await client.get(`/executions/${executionId}/audit`);
    return res.data;
  },
  stepExecution: async (executionId: string, actorId?: string) => {
    const res = await client.post(`/executions/${executionId}/step`, {
      actorId,
    });
    return res.data;
  },
  approveNode: async (executionId: string, nodeId: string, actorId: string, reviewData?: any) => {
    const res = await client.post(`/executions/${executionId}/nodes/${nodeId}/approve`, {
      actorId,
      reviewData,
    });
    return res.data;
  },
  rejectNode: async (executionId: string, nodeId: string, actorId: string, reason?: string) => {
    const res = await client.post(`/executions/${executionId}/nodes/${nodeId}/reject`, {
      actorId,
      reason,
    });
    return res.data;
  },

  // Deployments
  deployWorkflow: async (id: string, version: string) => {
    const res = await client.post(`/workflows/${id}/deploy`, { version });
    return res.data;
  },
  listDeployments: async () => {
    const res = await client.get("/deployments");
    return res.data;
  },
  getDeployment: async (id: string) => {
    const res = await client.get(`/deployments/${id}`);
    return res.data;
  },
  deleteDeployment: async (id: string) => {
    const res = await client.delete(`/deployments/${id}`);
    return res.data;
  },
  executeDeployment: async (id: string, initialState: any = {}, actorId?: string) => {
    const res = await client.post(`/deployments/${id}/execute`, { initialState, actorId });
    return res.data;
  },

  // Registry Catalog
  listNodeDefinitions: async () => {
    const res = await client.get("/registry/node-definitions");
    return res.data;
  },
  listSkills: async () => {
    const res = await client.get("/registry/skills");
    return res.data;
  },
  listHumanSkills: async () => {
    const res = await client.get("/registry/human-skills");
    return res.data;
  },
  listHumans: async () => {
    const res = await client.get("/registry/humans");
    return res.data;
  },
  triggerWorkflow: async (triggerId: string, payload: any = {}) => {
    const res = await client.post(`/triggers/${triggerId}`, payload);
    return res.data;
  },
};

export default api;
