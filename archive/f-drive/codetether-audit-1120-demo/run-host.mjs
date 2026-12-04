import { readFile, mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { HostEventPublisher } from '../../../apps/host/dist/api/host-event-publisher.js'
import { HostService } from '../../../apps/host/dist/api/host-service.js'
import { LocalHttpServer } from '../../../apps/host/dist/api/local-http-server.js'
import { WorkspacePolicy } from '../../../apps/host/dist/api/workspace-policy.js'
import { ConversationStore } from '../../../apps/host/dist/persistence/index.js'
class FakeAgentRuntime {
  provider = 'codex'
  startConversationCalls = []
  resumeConversationCalls = []
  startTurnCalls = []
  approvalDecisions = []
  #conversationSequence = 0
  #turnSequence = 0
  #eventListeners = new Set()
  #approvalListeners = new Set()
  #failureListeners = new Set()

  subscribeEvents(listener) {
    this.#eventListeners.add(listener)
    return () => this.#eventListeners.delete(listener)
  }

  subscribeFailures(listener) {
    this.#failureListeners.add(listener)
    return () => this.#failureListeners.delete(listener)
  }

  subscribeApprovals(onRequest, onResolved) {
    const subscription = { onRequest, onResolved }
    this.#approvalListeners.add(subscription)
    return () => this.#approvalListeners.delete(subscription)
  }

  async startConversation(options) {
    const providerThreadId = `provider-thread-attention-${String(++this.#conversationSequence)}`
    this.startConversationCalls.push({ options, providerThreadId })
    return { providerThreadId }
  }

  async resumeConversation(options) {
    this.resumeConversationCalls.push(options)
    return { providerThreadId: options.providerThreadId }
  }

  async startTurn(options) {
    const providerTurnId = `provider-turn-attention-${String(++this.#turnSequence)}`
    this.startTurnCalls.push({ options, providerTurnId })
    return { providerTurnId }
  }

  async interruptTurn() {}

  emit(event) {
    for (const listener of this.#eventListeners) listener(event)
  }

  requestApproval(options) {
    const request = {
      providerRequestId: options.providerRequestId,
      providerApprovalId: options.providerApprovalId,
      providerThreadId: options.threadId,
      providerTurnId: options.turnId,
      ...(options.providerItemId === undefined
        ? {}
        : { providerItemId: options.providerItemId }),
      kind: options.kind,
      summary: options.summary,
      respond: (decision) => {
        this.approvalDecisions.push({
          providerRequestId: options.providerRequestId,
          decision,
        })
        if (options.autoResolve === true) {
          this.resolveApproval({
            providerRequestId: options.providerRequestId,
            providerApprovalId: options.providerApprovalId,
            providerThreadId: options.threadId,
            providerTurnId: options.turnId,
            ...(options.providerItemId === undefined
              ? {}
              : { providerItemId: options.providerItemId }),
            decision,
          })
        }
      },
    }
    for (const subscription of this.#approvalListeners) {
      subscription.onRequest(request)
    }
  }

  resolveApproval(resolution) {
    for (const subscription of this.#approvalListeners) {
      subscription.onResolved(resolution)
    }
  }

  async close() {
    this.#eventListeners.clear()
    this.#approvalListeners.clear()
    this.#failureListeners.clear()
  }
}

async function createStartedConversation(harness, suffix, text) {
  const created = await postJson(harness.baseUrl, '/api/v1/conversations', {
    actionId: `act_attention_create_${suffix}`,
    provider: 'codex',
    projectId: harness.projectId,
    machineId: harness.machineId,
  })
  assert.equal(created.status, 201)
  const conversationId = created.body.data.conversation.conversationId
  const thread = harness.runtime.startConversationCalls.at(-1)
  const started = await postJson(
    harness.baseUrl,
    `/api/v1/conversations/${conversationId}/turns`,
    {
      actionId: `act_attention_turn_${suffix}`,
      input: { type: 'text', text },
    },
  )
  assert.equal(started.status, 202)
  const turn = harness.runtime.startTurnCalls.at(-1)
  return {
    conversationId,
    publicTurnId: started.body.data.turn.turnId,
    providerThreadId: thread.providerThreadId,
    providerTurnId: turn.providerTurnId,
  }
}

function providerIdentity(binding) {
  return {
    provider: 'codex',
    threadId: binding.providerThreadId,
    turnId: binding.providerTurnId,
  }
}

async function getJson(baseUrl, path) {
  const response = await fetch(`${baseUrl}${path}`, {
    headers: { Origin: origin },
  })
  return { status: response.status, body: await response.json() }
}

async function postJson(baseUrl, path, body) {
  const response = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify(body),
  })
  return { status: response.status, body: await response.json() }
}


const origin='http://127.0.0.1:5197'
const auditDir = process.env.CODETETHER_AUDIT_DIR || join(tmpdir(), 'codetether-audit-1120')
await mkdir(auditDir, {recursive:true})
const dir=await mkdtemp(join(auditDir, 'session-'))
const workspaces=['阅读器','工具样例'].map(name=>join(dir,name))
await Promise.all(workspaces.map(name=>mkdir(name)))
const runtime=new FakeAgentRuntime()
const publisher=new HostEventPublisher({epoch:randomUUID()})
const persistence=ConversationStore.open({databasePath:join(dir,'data','audit.sqlite3')})
const service=new HostService({runtime,publisher,workspacePolicy:await WorkspacePolicy.create(workspaces),hostVersion:'0.0.0-ui-audit',persistence})
await service.registerInitialProjectRoots(workspaces)
const projects=(await service.listProjects()).projects
const project=projects.find(p=>p.name==='阅读器')
const machineId=(await service.listMachines()).machines[0].machineId
const server=new LocalHttpServer({service,allowedOrigins:[origin],heartbeatMs:10000})
const baseUrl=await server.start(4437)
const harness={baseUrl,projectId:project.projectId,machineId,runtime}
const done=await createStartedConversation(harness,'complete','检查阅读器的行距，并运行相关测试。')
const approval=await createStartedConversation(harness,'approve','运行排版测试前，请先请求一次批准。')
const failed=await createStartedConversation(harness,'failed','检查导出流程的错误处理。')
const running=await createStartedConversation(harness,'running','整理阅读器的待办事项。')
function emit(binding,event){runtime.emit({...providerIdentity(binding),timestamp:new Date().toISOString(),...event})}
emit(done,{type:'tool.started',kind:'shell',name:'shell',command:'node --test layout.test.mjs',itemId:'shell1'})
emit(done,{type:'tool.output',stream:'stdout',output:'✔ paragraph spacing\n✔ compact layout\n2 tests passed',itemId:'shell1'})
emit(done,{type:'tool.completed',kind:'shell',name:'shell',command:'node --test layout.test.mjs',itemId:'shell1',success:true})
emit(done,{type:'file.changed',path:'src/reader.css',kind:'modified',diff:'@@ -1,3 +1,3 @@\n .reader {\n-  line-height: 1.4;\n+  line-height: 1.6;\n }'})
emit(done,{type:'turn.completed',finalMessage:'行距已调整为 1.6。两项布局测试通过。'})
runtime.requestApproval({...providerIdentity(approval),providerRequestId:'req-audit',providerApprovalId:'approval-ui',kind:'command',summary:'node --test layout.test.mjs',autoResolve:true})
emit(failed,{type:'turn.failed',error:{code:'provider_error',message:'provider error'}})
emit(running,{type:'message.delta',itemId:'message1',delta:'正在整理阅读器项目中的待办事项…'})
await writeFile(join(auditDir, 'session.json'),JSON.stringify({projectId:project.projectId,machineId,done:done.conversationId,approval:approval.conversationId,failed:failed.conversationId,running:running.conversationId,emptyId:projects.find(p=>p.name==='工具样例').projectId}))
console.log('audit fixture ready',baseUrl)
