import { z } from 'astro/zod';

const whole = (max: number, min = 0) => z.number().int().min(min).max(max);
export const briefSchema = z.strictObject({
  title: z.string().trim().min(1).max(60),
  story: z.string().trim().min(1).max(500),
  people: z.array(whole(500, 1)).min(1).max(4),
  growth: whole(100, 1),
  budget: whole(2000000, 1000),
  target: z.enum(['99', '99.9', '99.95', '99.99']),
  mbps: whole(10, 1),
});
export type Brief = z.infer<typeof briefSchema>;
export const challenges: Record<string, Brief> = {
  startup: {
    title: 'Small Office Startup',
    people: [24],
    budget: 5000,
    growth: 25,
    target: '99',
    mbps: 3,
    story:
      'A creative agency is moving into its first office. Keep visiting clients away from the design files and leave room for the next round of hires.',
  },
  branch: {
    title: 'Multi-Branch Business',
    people: [72, 36, 24],
    budget: 35000,
    growth: 25,
    target: '99.9',
    mbps: 3,
    story:
      'Two shops need the inventory service at headquarters throughout the trading day. Size the backup circuits for the busiest hour.',
  },
  enterprise: {
    title: 'Enterprise Architecture',
    people: [260, 100, 80, 60],
    budget: 250000,
    growth: 30,
    target: '99.99',
    mbps: 4,
    story:
      'A 500-person company runs payroll in a private data center at HQ. Connect three branches using two providers. Keep every site online through a single edge, carrier or power-feed failure.',
  },
  school: {
    title: 'School Computer Lab',
    people: [80],
    budget: 12000,
    growth: 20,
    target: '99',
    mbps: 2,
    story:
      'Size a school network for simultaneous exam downloads. Isolate visiting families from the local exam server and reserve space for another class.',
  },
  hotel: {
    title: 'Hotel & Annex',
    people: [100, 50],
    budget: 50000,
    growth: 40,
    target: '99.9',
    mbps: 5,
    story:
      'Protect the hotel reservation service from visitors in two buildings. Decide whether the annex should send web traffic through reception.',
  },
  clinic: {
    title: 'Regional Hospital',
    people: [200, 50, 50],
    budget: 150000,
    growth: 25,
    target: '99.95',
    mbps: 5,
    story:
      'Two outpatient clinics share imaging services at the main hospital. Account for peak transfer rates and loss of either edge router.',
  },
  datacenter: {
    title: 'Data Center Expansion',
    people: [340, 180, 180],
    budget: 750000,
    growth: 50,
    target: '99.99',
    mbps: 6,
    story:
      'A research campus is adding two buildings. Protect the paths to the central compute cluster during link maintenance and size for next year’s workload.',
  },
  global: {
    title: 'International Offices',
    people: [400, 200, 150, 100],
    budget: 1500000,
    growth: 60,
    target: '99.99',
    mbps: 7,
    story:
      'Four regional offices share a private applications platform. Plan local web access or central inspection, and document the risks of concentrating traffic at HQ.',
  },
};
export const siteName = (i: number) => (i ? 'Branch ' + String.fromCharCode(64 + i) : 'HQ');
export const money = (v: number) => '$' + v.toLocaleString('en-US');
export const edges = [
  { name: 'R300', speed: 300, cost: 460 },
  { name: 'R1000', speed: 1000, cost: 1250 },
  { name: 'R5000', speed: 5000, cost: 4600 },
  { name: 'R10K', speed: 10000, cost: 9200 },
  { name: 'R40K', speed: 40000, cost: 24000 },
];
export const rates = [0, 100, 300, 500, 1000, 2500, 5000, 10000, 40000];
export const rent = [0, 55, 90, 140, 260, 490, 810, 1500, 4500];
export const switches = [
  { ports: 24, cost: 320 },
  { ports: 48, cost: 560 },
  { ports: 96, cost: 1120 },
];
const zone = z.strictObject({ cidr: z.string().max(24), vlan: whole(4094, 2) });
const site = z.strictObject({
  placement: z.enum(['Shared rack', 'Separate racks']),
  edge: whole(edges.length - 1),
  pair: z.boolean(),
  power: z.boolean(),
  primary: whole(rates.length - 1),
  backup: whole(rates.length - 1),
  model: whole(switches.length - 1),
  count: whole(48),
  core: z.enum(['Single', 'Stack']),
  policy: z.enum(['Open', 'Internet only', 'Block all']),
  staff: zone,
  guest: zone,
});
export const designSchema = z
  .strictObject({
    version: z.literal(1),
    brief: briefSchema,
    sites: z.array(site).min(1).max(4),
    server: zone,
    architecture: z.enum(['Central egress', 'Local breakout']),
    routing: z.enum(['Connected only', 'Static', 'OSPF', 'EIGRP']),
    notes: z.string().max(3000),
    author: z.string().max(48),
  })
  .refine((d) => d.sites.length === d.brief.people.length);
export type Design = z.infer<typeof designSchema>;
export type Office = Design['sites'][number];

export function starter(brief: Brief): Design {
  return {
    version: 1,
    brief,
    architecture: 'Central egress',
    routing: 'Connected only',
    author: '',
    notes: '',
    server: { cidr: '10.0.0.0/27', vlan: 30 },
    sites: brief.people.map((people, i) => ({
      placement: 'Shared rack',
      edge: 0,
      pair: false,
      power: false,
      primary: 1,
      backup: 0,
      model: 0,
      count: Math.ceil(people / 24),
      core: 'Single',
      policy: 'Open',
      staff: { cidr: '10.' + (i + 1) + '.0.0/24', vlan: 10 },
      guest: { cidr: '10.' + (i + 1) + '.8.0/26', vlan: 20 },
    })),
  };
}
export function sameBrief(a: Brief, b: Brief) {
  return JSON.stringify(briefSchema.parse(a)) === JSON.stringify(briefSchema.parse(b));
}
export function readSubmission(raw: unknown, brief: Brief) {
  const parsed = designSchema.safeParse(raw);
  if (!parsed.success || !sameBrief(parsed.data.brief, brief))
    throw new Error('Choose a version 1 design for the active brief.');
  return parsed.data;
}
