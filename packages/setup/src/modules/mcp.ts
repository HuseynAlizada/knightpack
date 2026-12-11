import fs from 'node:fs';
import path from 'node:path';

import { isCancel, multiselect, text } from '@clack/prompts';

import { getPackageDir } from '../core/templates.js';
import { defineModule, emptyPlan } from '../core/defineModule.js';
import { isJsonObject, parseJson, readJsonObject, toJsonText } from '../core/fsUtils.js';

import type { IJsonObject, IModuleIo, IProjectContext, TJsonValue } from '../core/types.js';

interface IServerTemplate {
  label: string;
  env: string[];
  server: IJsonObject;
}

interface IMcpAnswer {
  serverIds: string[];
  gitlabApiUrl: string;
}

function getServerTemplates(): Record<string, IServerTemplate> {
  const templatePath = path.join(getPackageDir('@naic/mcp-config'), 'templates', 'servers.json');
  return JSON.parse(fs.readFileSync(templatePath, 'utf8')) as Record<string, IServerTemplate>;
}

function getDefaultGitlabApiUrl(ctx: IProjectContext) {
  const host =
    ctx.gitRemoteHost && ctx.gitRemoteHost !== 'github.com' ? ctx.gitRemoteHost : 'gitlab.com';
  return `https://${host}/api/v4`;
}

async function askMcp(ctx: IProjectContext, io: IModuleIo): Promise<IMcpAnswer> {
  const serverTemplates = getServerTemplates();
  const allServerIds = Object.keys(serverTemplates);
  const defaultAnswer = {
    serverIds: allServerIds,
    gitlabApiUrl: getDefaultGitlabApiUrl(ctx),
  };
  if (!io.isInteractive) return defaultAnswer;

  const serverIds = await multiselect<string>({
    message: 'Which MCP servers?',
    required: true,
    initialValues: allServerIds,
    options: allServerIds.map((serverId) => ({
      value: serverId,
      label: serverTemplates[serverId].label,
    })),
  });
  if (isCancel(serverIds)) throw new Error('Cancelled');
  if (!serverIds.includes('gitlab')) return { ...defaultAnswer, serverIds };

  const gitlabApiUrl = await text({
    message: 'GitLab API URL',
    initialValue: defaultAnswer.gitlabApiUrl,
  });
  if (isCancel(gitlabApiUrl)) throw new Error('Cancelled');
  return { serverIds, gitlabApiUrl };
}

function fillPlaceholders(value: TJsonValue, gitlabApiUrl: string): TJsonValue {
  return parseJson(JSON.stringify(value).replaceAll('{{GITLAB_API_URL}}', gitlabApiUrl)) ?? value;
}

export default defineModule<IMcpAnswer>({
  tier: 'optional',
  id: 'mcp',
  label: 'MCP servers',
  hint: '.mcp.json for Jira, GitLab, Slack',
  detect(ctx) {
    const mcpConfig = readJsonObject(path.join(ctx.cwd, '.mcp.json'));
    if (!mcpConfig) return 'missing';
    const servers = isJsonObject(mcpConfig.mcpServers) ? mcpConfig.mcpServers : {};
    const hasAll = Object.keys(getServerTemplates()).every((serverId) => serverId in servers);
    return hasAll ? 'installed' : 'partial';
  },
  ask: askMcp,
  plan(_ctx, answer) {
    const plan = emptyPlan();
    const serverTemplates = getServerTemplates();
    const mcpServers: IJsonObject = {};
    for (const serverId of answer.serverIds) {
      mcpServers[serverId] = fillPlaceholders(
        serverTemplates[serverId].server,
        answer.gitlabApiUrl,
      );
    }
    plan.files.push({
      path: '.mcp.json',
      kind: 'json',
      content: toJsonText({ mcpServers }),
    });

    const requiredEnv = answer.serverIds.flatMap((serverId) => serverTemplates[serverId].env);
    if (requiredEnv.length)
      plan.notes.push(`Each developer sets in their shell profile: ${requiredEnv.join(', ')}.`);
    if (answer.serverIds.some((serverId) => serverId !== 'gitlab')) {
      plan.notes.push('Jira/Slack servers sign in with OAuth on first use (/mcp in Claude Code).');
    }
    return plan;
  },
});
