import { describe, it, expect } from 'vitest';
import { getFlowById, getFlowsByNetwork, getSendMoneyFlow } from '@/flow-engine/registry';

describe('registry', () => {
  it('returns the MTN send-money flow', () => {
    expect(getSendMoneyFlow('mtn').id).toBe('mtn.send-to-momo-user');
  });
  it('returns the Telecel send-money flow', () => {
    expect(getSendMoneyFlow('telecel').id).toBe('telecel.send-to-telecel-user');
  });
  it('looks up by id', () => {
    expect(getFlowById('mtn.send-to-momo-user')).toBeDefined();
    expect(getFlowById('does-not-exist')).toBeUndefined();
  });
  it('filters by network', () => {
    expect(getFlowsByNetwork('mtn').every((f) => f.network === 'mtn')).toBe(true);
  });
});
