import type { AgentProvider } from './types';

class AgentRegistry {
  private providers = new Map<string, AgentProvider>();

  register(name: string, provider: AgentProvider): void {
    this.providers.set(name, provider);
  }

  get(name: string): AgentProvider {
    const p = this.providers.get(name);
    if (!p) throw new Error(`Agent provider "${name}" not registered`);
    return p;
  }

  has(name: string): boolean {
    return this.providers.has(name);
  }

  list(): string[] {
    return Array.from(this.providers.keys());
  }
}

export const registry = new AgentRegistry();
