import { BLUEPRINTS, KIND_LABELS, TRACK_META } from './blueprints';
import type { CatalogEntry } from './types';

export interface PracticeSetSeo {
  seoTitle: string;
  description: string;
  audience: string;
  gradingNote: string;
  illustrativeExample: {
    heading: string;
    prompt: string;
    walkthrough: string;
  };
}

const SAMPLE_CONCEPTS: { match: RegExp; heading: string; prompt: string; walkthrough: string }[] = [
  {
    match: /ipv4|flsm|vlsm|subnet|binary/i,
    heading: 'Illustrative subnetting concept (study example)',
    prompt: 'Determine the network boundary and usable host count for a /27 allocation.',
    walkthrough: 'A /27 prefix leaves 5 host bits (2^5 = 32 addresses per block, 30 usable LAN hosts after reserving network and broadcast). Compare multiples of 32 in the fourth octet before launching the timed drill.',
  },
  {
    match: /ipv6|dual-stack/i,
    heading: 'Illustrative IPv6 concept (study example)',
    prompt: 'Distinguish a /64 LAN prefix from a /127 point-to-point router link.',
    walkthrough: 'LAN interfaces use /64 to support SLAAC and neighbor discovery, while router-to-router links may use /127 (RFC 6164). Remember IPv6 has no broadcast address.',
  },
  {
    match: /vlan|trunk|inter-vlan/i,
    heading: 'Illustrative switching concept (study example)',
    prompt: 'Verify why frames from VLAN 20 fail to cross an 802.1Q trunk.',
    walkthrough: 'Check both ends with show interfaces trunk: confirm the link is trunking, VLAN 20 exists in the active VLAN database, and VLAN 20 appears in the allowed VLAN list with matching native VLANs.',
  },
  {
    match: /stp|etherchannel|lacp/i,
    heading: 'Illustrative redundancy concept (study example)',
    prompt: 'Diagnose why two bundled interfaces stay independent instead of forming an LACP EtherChannel.',
    walkthrough: 'Verify matching speed, duplex, trunk/access mode, native VLAN, and compatible LACP modes (active/active or active/passive) across every member port before inspecting Spanning Tree root election.',
  },
  {
    match: /ospf/i,
    heading: 'Illustrative OSPF concept (study example)',
    prompt: 'Identify common causes when two directly connected OSPFv2 routers stay in EXSTART or INIT.',
    walkthrough: 'Confirm matching subnet masks, hello/dead timers, area IDs, non-passive interfaces, unique router IDs, and matching interface MTU settings.',
  },
  {
    match: /static|route|gateway/i,
    heading: 'Illustrative routing concept (study example)',
    prompt: 'Select which route wins when 10.10.0.0/16 and 10.10.4.0/24 both exist in the routing table.',
    walkthrough: 'Routers always select the longest prefix match (/24 over /16) for packet forwarding regardless of administrative distance or metric.',
  },
  {
    match: /dhcp|dns|nat|pat/i,
    heading: 'Illustrative IP services concept (study example)',
    prompt: 'Trace why hosts on VLAN 20 fail to lease an address from a central DHCP server in VLAN 10.',
    walkthrough: 'DHCPDISCOVER broadcasts stop at the Layer 3 gateway unless ip helper-address is configured on the client-facing SVI or subinterface.',
  },
  {
    match: /acl|ssh|security|port/i,
    heading: 'Illustrative security concept (study example)',
    prompt: 'Predict what happens when an extended ACL contains only one explicit deny entry.',
    walkthrough: 'Cisco IOS appends an implicit deny ip any any at the end of every ACL, so at least one explicit permit statement is required to allow remaining traffic.',
  },
];

export function buildPracticeSetSeo(entry: CatalogEntry): PracticeSetSeo {
  const kindLabel = KIND_LABELS[entry.kind];
  const trackLabel = TRACK_META[entry.track].label;
  const bpSuffix = entry.blueprint ? ` (${BLUEPRINTS[entry.blueprint].shortLabel})` : '';
  const seoTitle = `${entry.title}${bpSuffix} — ${entry.itemCount}-Item Practice ${kindLabel} | itnetworking`;

  const rawDesc = `${entry.description} ${entry.itemCount} scored items, ~${entry.estimatedMinutes} min, browser-graded in study, timed, or untimed mode.`;
  const description = rawDesc.length <= 165 ? rawDesc : `${entry.description} (${entry.itemCount} items, ${entry.estimatedMinutes} min, local grading).`.slice(0, 165);

  const audience =
    entry.track === 'ccna'
      ? `Learners preparing for ${entry.blueprint ? BLUEPRINTS[entry.blueprint].label : 'CCNA 200-301'} exam objectives using original browser-graded practice.`
      : entry.track === 'course'
        ? `Students reviewing ${trackLabel} milestones with independent course-aligned questions.`
        : `Students building hands-on fluency in ${entry.title.toLowerCase()} before or alongside Packet Tracer labs.`;

  const gradingNote =
    entry.track === 'skills' || entry.track === 'troubleshooting'
      ? 'Browser-graded structured/case tasks with illustrative CLI output and topologies (not live Cisco IOS emulation or an official PTSA exam). Pair with the linked Packet Tracer .pkt labs for full simulator practice.'
      : 'Graded locally in your browser with automatic IndexedDB progress saving. Original independent study material, not an official Cisco exam or pass guarantee.';

  const matched =
    SAMPLE_CONCEPTS.find((c) => c.match.test(`${entry.slug} ${entry.title}`)) ??
    SAMPLE_CONCEPTS[0];

  return {
    seoTitle,
    description,
    audience,
    gradingNote,
    illustrativeExample: {
      heading: matched.heading,
      prompt: matched.prompt,
      walkthrough: matched.walkthrough,
    },
  };
}
