export interface IPipelineStage {
  id: string;
  name: string;
  position: number;
  probability: number;
  type: 'open' | 'won' | 'lost';
}

export const DEFAULT_PIPELINE_STAGES: IPipelineStage[] = [
  { id: 'new', name: 'Qualification', position: 1, probability: 10, type: 'open' },
  { id: 'contacted', name: 'Needs Analysis', position: 2, probability: 20, type: 'open' },
  { id: 'proposal_sent', name: 'Proposal / Price Quote', position: 3, probability: 60, type: 'open' },
  { id: 'negotiation', name: 'Negotiation / Review', position: 4, probability: 80, type: 'open' },
  { id: 'won', name: 'Closed Won', position: 5, probability: 100, type: 'won' },
  { id: 'lost', name: 'Closed Lost', position: 6, probability: 0, type: 'lost' },
];
