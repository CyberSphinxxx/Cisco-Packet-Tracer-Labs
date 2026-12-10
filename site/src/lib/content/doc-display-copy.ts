/**
 * Presentation-only concise display summaries for the /docs/ guide catalog.
 * Canonical Markdown under docs/ and full article pages remain unchanged.
 */
export interface DocDisplayMeta {
  summary: string;
  label?: string;
}

export const DOC_DISPLAY_META: Record<string, DocDisplayMeta> = {
  'installation': {
    summary: 'Official download sources, Cisco registration steps, and safe installer verification for Packet Tracer.',
    label: 'Setup',
  },
  'getting-started': {
    summary: 'Repository layout, prerequisites, and a practical workflow for running Packet Tracer labs effectively.',
    label: 'Setup',
  },
  'cisco-ios-cheatsheet': {
    summary: 'Quick reference of IOS command modes, navigation shortcuts, and core configuration syntax.',
    label: 'CLI reference',
  },
  'troubleshooting': {
    summary: 'Bottom-up OSI diagnostic checklist for resolving physical, Layer 2, and routing faults in Packet Tracer.',
    label: 'Diagnostics',
  },
  'binary-subnet-math': {
    summary: 'Subnet masks, CIDR prefix lengths, bitwise AND logic, and IPv4 subnet boundary calculations.',
    label: 'CCNA Domain 1.0',
  },
  'encapsulation-and-pdus': {
    summary: 'Data encapsulation, decapsulation, and Protocol Data Units (PDUs) across network stack layers.',
    label: 'CCST Domain 1.0',
  },
  'ethernet-frames': {
    summary: 'IEEE 802.3 Ethernet II frame fields, EtherType values, and Frame Check Sequence (FCS) error detection.',
    label: 'CCNA Domain 2.0',
  },
  'ipv4-address-anatomy': {
    summary: '32-bit IPv4 structure, RFC 1918 private vs. public ranges, and host default gateway forwarding logic.',
    label: 'CCNA Domain 1.0',
  },
  'mac-arp-forwarding': {
    summary: 'EUI-48 MAC addressing, ARP request/reply resolution, and switch MAC table forwarding behavior.',
    label: 'CCNA Domain 2.0',
  },
  'networking-today': {
    summary: 'Foundational network architectures, end and intermediary device roles, and common topologies.',
    label: 'CCST Domain 1.0',
  },
  'number-systems': {
    summary: 'Binary (Base-2), Decimal (Base-10), and Hexadecimal (Base-16) positional conversions for networking.',
    label: 'CCNA Domain 1.0',
  },
  'osi-tcpip-models': {
    summary: 'Side-by-side comparison of the 7-layer OSI reference model and the 4-layer TCP/IP protocol suite.',
    label: 'CCNA Domain 1.0',
  },
  'physical-layer-media': {
    summary: 'Copper cabling standards, single-mode and multimode optical fiber, wireless signaling, and encoding.',
    label: 'CCST Domain 3.0',
  },
  'coverage-matrix': {
    summary: 'Tracks competency coverage, review status, and Packet Tracer verification across the lab library.',
    label: 'Library index',
  },
  'lab-index': {
    summary: 'Complete catalog index of all Packet Tracer labs, foundation guides, and learning sequences.',
    label: 'Library index',
  },
  'migration-map': {
    summary: 'Maps legacy academic-year activity numbers to the current clean-room topical lab structure.',
    label: 'Provenance',
  },
  'provenance-and-licensing': {
    summary: 'Ownership, non-affiliation statement, CC BY-SA 4.0 / MIT licensing split, and verification policy.',
    label: 'Policy & license',
  },
};

export function getDocDisplaySummary(slug: string, fallback?: string | null): string {
  return DOC_DISPLAY_META[slug]?.summary ?? fallback ?? '';
}

export function getDocDisplayLabel(slug: string): string | undefined {
  return DOC_DISPLAY_META[slug]?.label;
}
