import type { AgentProvider, AgentRequest, AgentChunk, AgentResponse } from '../types';
import { getMockTemplate } from './templates';

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export class MockProvider implements AgentProvider {
  readonly name = 'mock';

  async invoke(
    request: AgentRequest,
    onChunk: (chunk: AgentChunk) => void,
    signal?: AbortSignal,
  ): Promise<AgentResponse> {
    const template = getMockTemplate(request.role, request.context.currentVersion);
    const text = template.content;
    const chunkSize = 2;

    for (let i = 0; i < text.length; i += chunkSize) {
      if (signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }
      onChunk({
        type: 'text',
        content: text.substring(i, i + chunkSize),
      });
      await sleep(30);
    }

    return {
      role: request.role,
      status: 'completed',
      content: text,
      deliverable: template.deliverable,
    };
  }
}
