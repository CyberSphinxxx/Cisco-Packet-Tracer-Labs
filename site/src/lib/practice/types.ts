export type QuizBlueprintId = 'ccna-v1.1' | 'ccna-v2.0';
export type QuizTrack = 'ccna' | 'ccst' | 'network-plus' | 'course' | 'topic' | 'skills' | 'troubleshooting';
export type QuizKind = 'mock' | 'domain' | 'course' | 'drill' | 'skills' | 'case';
export type QuizStatus = 'draft' | 'published';
export type QuizDifficulty = 'beginner' | 'intermediate' | 'advanced';
export type QuizItemType = 'single' | 'multi' | 'matching' | 'ordering' | 'input' | 'structured';
export type InputFormat = 'ipv4' | 'ipv6' | 'ipv4-cidr' | 'ipv6-cidr' | 'integer' | 'binary' | 'text-exact';
export type StructuredFieldFormat = InputFormat | 'choice' | 'cli-exact';
export type CourseId = 'itn' | 'srwe' | 'ensa';

export interface QuizSource {
  title: string;
  url: string;
}

export interface QuizOption {
  id: string;
  text: string;
}

export interface StructuredField {
  id: string;
  label: string;
  format: StructuredFieldFormat;
  points: number;
  options?: QuizOption[];
  placeholder?: string;
}

export interface TopologyNode {
  id: string;
  label: string;
  kind: 'pc' | 'switch' | 'router' | 'server' | 'firewall' | 'ap' | 'cloud' | 'other';
}

export interface TopologyLink {
  from: string;
  to: string;
  label: string;
}

export interface QuizExhibit {
  kind: 'code' | 'table' | 'topology' | 'text';
  title: string;
  text?: string;
  alt?: string;
  columns?: string[];
  rows?: string[][];
  nodes?: TopologyNode[];
  links?: TopologyLink[];
}

export interface ObjectiveRef {
  blueprint: QuizBlueprintId;
  objective: string;
}

export interface SingleAnswer {
  optionId: string;
}

export interface MultiAnswer {
  optionIds: string[];
}

export interface MatchingAnswer {
  pairs: { leftId: string; rightId: string }[];
}

export interface OrderingAnswer {
  optionIds: string[];
}

export interface InputAnswer {
  format: InputFormat;
  value: string;
  alternatives?: string[];
}

export interface StructuredAnswer {
  values: Record<string, string>;
  alternatives?: Record<string, string[]>;
}

export interface QuizItem {
  id: string;
  type: QuizItemType;
  prompt: string;
  points: number;
  difficulty: QuizDifficulty;
  sourceIds: string[];
  explanation: string;
  answer: SingleAnswer | MultiAnswer | MatchingAnswer | OrderingAnswer | InputAnswer | StructuredAnswer;
  options?: QuizOption[];
  selectCount?: number;
  left?: QuizOption[];
  right?: QuizOption[];
  fields?: StructuredField[];
  hints?: string[];
  exhibit?: QuizExhibit;
  scenarioId?: string;
  primaryDomain?: string;
  objectiveRefs?: ObjectiveRef[];
  relatedLabIds?: string[];
  relatedToolSlugs?: string[];
}

export interface QuizSet {
  schemaVersion: 1;
  setVersion: number;
  status: QuizStatus;
  id: string;
  slug: string;
  title: string;
  description: string;
  track: QuizTrack;
  kind: QuizKind;
  blueprint: QuizBlueprintId | null;
  difficulty: QuizDifficulty;
  estimatedMinutes: number;
  sourceAccessDate: string;
  provenance: string;
  sources: Record<string, QuizSource>;
  items: QuizItem[];
  course?: CourseId;
  primaryDomain?: string;
  relatedLabIds?: string[];
  relatedToolSlugs?: string[];
}

export interface PublicSetPayload extends QuizSet {
  contentHash: string;
}

export type SupportedMode = 'study' | 'timed' | 'untimed';

export interface CatalogEntry {
  id: string;
  slug: string;
  title: string;
  description: string;
  track: QuizTrack;
  kind: QuizKind;
  blueprint: QuizBlueprintId | null;
  difficulty: QuizDifficulty;
  estimatedMinutes: number;
  setVersion: number;
  contentHash: string;
  itemCount: number;
  totalPoints: number;
  supportedModes: SupportedMode[];
  domainDistribution: Record<string, number>;
  itemTypes: Record<QuizItemType, number>;
  course?: CourseId;
  primaryDomain?: string;
  objectives: string[];
  relatedLabIds: string[];
  relatedToolSlugs: string[];
  hasExhibits: boolean;
  dataUrl: string;
}

export interface PracticeCatalog {
  schemaVersion: 1;
  generatedAt: string;
  setCount: number;
  itemCount: number;
  sets: CatalogEntry[];
}

export type QuizResponse =
  | { optionId: string }
  | { optionIds: string[] }
  | { pairs: { leftId: string; rightId: string }[] }
  | string
  | Record<string, string>;

export interface FieldGradeDetail {
  fieldId: string;
  label: string;
  answered: boolean;
  valid: boolean;
  correct: boolean;
  earnedPoints: number;
  possiblePoints: number;
  expectedDisplay: string;
  actualDisplay: string;
  error?: string;
}

export interface ItemGradeResult {
  itemId: string;
  answered: boolean;
  invalid: boolean;
  correct: boolean;
  partial: boolean;
  earnedPoints: number;
  possiblePoints: number;
  validationError?: string;
  fieldDetails?: FieldGradeDetail[];
}

export type AttemptMode = 'study' | 'timed' | 'untimed' | 'review';
export type AttemptStatus = 'active' | 'submitted' | 'expired' | 'abandoned';

export interface DomainScoreSummary {
  domainId: string;
  label: string;
  earnedPoints: number;
  possiblePoints: number;
  itemCount: number;
  correctCount: number;
  accuracyPercent: number;
}

export interface AttemptSummary {
  earnedPoints: number;
  possiblePoints: number;
  percent: number;
  correctCount: number;
  partialCount: number;
  incorrectCount: number;
  unansweredCount: number;
  totalItems: number;
  durationMs: number;
  domainBreakdown: DomainScoreSummary[];
}

export interface AttemptRecord {
  id: string;
  setId: string;
  setSlug: string;
  setTitle: string;
  setVersion: number;
  contentHash: string;
  snapshotKey: string;
  track: QuizTrack;
  kind: QuizKind;
  blueprint: QuizBlueprintId | null;
  mode: AttemptMode;
  status: AttemptStatus;
  seed: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  strictForwardOnly: boolean;
  accommodatedTiming: boolean;
  questionOrder: string[];
  optionOrders: Record<string, string[]>;
  matchingRightOrders: Record<string, string[]>;
  responses: Record<string, QuizResponse>;
  checkedIds: string[];
  flaggedIds: string[];
  hintUsage: Record<string, number>;
  cursor: number;
  startedAt: number;
  lastSavedAt: number;
  deadlineAt: number | null;
  pausedAt: number | null;
  accumulatedPauseMs: number;
  completedAt: number | null;
  gradePolicyVersion: number;
  revision: number;
  itemGrades?: Record<string, ItemGradeResult>;
  summary?: AttemptSummary;
  virtualSourceRefs?: { setId: string; setVersion: number; itemId: string }[];
}

export interface SetSnapshot {
  snapshotKey: string;
  setId: string;
  setVersion: number;
  contentHash: string;
  savedAt: number;
  set: QuizSet;
}

export interface ReviewQueueItem {
  key: string;
  setId: string;
  setSlug: string;
  setVersion: number;
  itemId: string;
  blueprint: QuizBlueprintId | null;
  primaryDomain?: string;
  lastOutcome: 'correct' | 'partial' | 'incorrect' | 'unanswered';
  streak: number;
  intervalDays: number;
  lastAttemptAt: number;
  dueAt: number;
  archived: boolean;
  archiveReason?: string;
}

export interface BookmarkRecord {
  key: string;
  kind: 'item' | 'set';
  setId: string;
  setSlug: string;
  setVersion: number;
  itemId?: string;
  title: string;
  blueprint: QuizBlueprintId | null;
  createdAt: number;
}

export interface ManualLabCompletion {
  key: string;
  setId: string;
  labId: string;
  completedAt: number;
  checkedSteps: string[];
  notes?: string;
}

export interface DownloadRecord {
  slug: string;
  setId: string;
  setVersion: number;
  contentHash: string;
  status: 'ready' | 'failed';
  downloadedAt: number;
  cacheName: string;
  resources: string[];
  totalBytes: number;
}

export interface PracticePrefs {
  schemaVersion: 1;
  preferredBlueprint: QuizBlueprintId;
  preferredMode: SupportedMode;
  targetPercent: number;
  accommodatedMultiplier: 1 | 1.5 | 2;
  keyboardShortcuts: boolean;
  dailyGoalItems: number;
}

export interface BackupPayload {
  schemaVersion: 1;
  exportedAt: string;
  origin: string;
  prefs: PracticePrefs;
  attempts: AttemptRecord[];
  snapshots: SetSnapshot[];
  review: ReviewQueueItem[];
  bookmarks: BookmarkRecord[];
  manualLabs: ManualLabCompletion[];
}
