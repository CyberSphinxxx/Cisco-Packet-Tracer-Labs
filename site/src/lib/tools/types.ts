/**
 * Shared types for the Networking Tools hub, pure computation modules, and UI.
 */

export type ToolCategory =
  | 'ipv4'
  | 'ipv6'
  | 'cisco'
  | 'utilities'
  | 'practice'
  | 'routing'
  | 'traffic'
  | 'operations'
  | 'planning';

export type ToolMode =
  | 'calculator'
  | 'converter'
  | 'generator'
  | 'reference'
  | 'simulator'
  | 'analyzer'
  | 'visualizer'
  | 'practice'
  | 'planner';

export interface ToolSource {
  label: string;
  href: string;
}

export interface ToolDefinition {
  /** Stable identifier across categories and routes. */
  id: string;
  difficulty?: 'Intermediate' | 'Advanced' | 'Expert';
  /** Route segment under /tools/<slug>/. */
  slug: string;
  /** Display title. */
  name: string;
  /** Concise one-line description for hub cards, meta tags, and search. */
  shortDescription: string;
  category: ToolCategory;
  mode: ToolMode;
  /** Search keywords and aliases (e.g. wildcard, VLSM, CIDR). */
  keywords: string[];
  /** Existing Packet Tracer lab IDs (e.g. PTL-0002). */
  relatedLabIds: string[];
  /** Whether to link the capstone project. */
  includeCapstone?: boolean;
  /** Concise explanation points rendered statically on the tool page. */
  howItWorks: string[];
  /** Primary standards or documentation references. */
  sources: ToolSource[];
  /** Icon key rendered by ToolIcon.astro. */
  icon:
    | 'subnet'
    | 'binary'
    | 'vlsm'
    | 'mask'
    | 'route'
    | 'range'
    | 'classify'
    | 'overlap'
    | 'ipv6'
    | 'eui64'
    | 'acl'
    | 'vlan'
    | 'dhcp'
    | 'ospf'
    | 'stp'
    | 'roas'
    | 'password'
    | 'mac'
    | 'base'
    | 'bandwidth'
    | 'ports'
    | 'practice'
    | 'planner';
  /** Only implemented tools are published as routes and listed publicly. */
  implemented: boolean;
}

export interface ToolCategoryMeta {
  id: ToolCategory;
  label: string;
  description: string;
  tagClass: 'tag-blue' | 'tag-orange';
}

/** Standard typed error for pure tool computation functions. */
export interface ToolError {
  ok: false;
  field?: string;
  message: string;
  hint?: string;
}

export interface ToolSuccess<T> {
  ok: true;
  data: T;
  warnings?: string[];
}

export type ToolResult<T> = ToolSuccess<T> | ToolError;
