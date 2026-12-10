import type { AiGenTaskVO, AiRoundVO, AiScriptVO } from '@/api/mkt/ai';

/**
 * AI 成片创作台的纯逻辑（对照 owlviewpro `utils/marketing/workbench.ts`）：
 * 后端返回的 settingsJson / reverseJson / shotsJson / flagsJson 解析、选中项规则、状态文案与时长展示。
 */

/** 轮次实体（后端直接返回 MktAiRound，含拆解字段） */
export type RoundView = AiRoundVO & {
  reverseJson?: string;
  reverseOriginal?: string;
  quotaHoldId?: number;
};

/** 脚本实体（后端直接返回 MktAiScript，含合规标记） */
export type ScriptView = AiScriptVO & {
  flagsJson?: string;
  taskIdsJson?: string;
  adaptationJson?: string;
  createTime?: string;
};

/** 左栏选中项：原片固定用 "ref"，脚本用字符串化 ID */
export const REF_SELECTION = 'ref';

export type Selection = typeof REF_SELECTION | string;

export interface RoundSettings {
  platform?: string;
  language?: string;
  angles?: string[];
  textModel?: string;
  videoModel?: string;
  description?: string;
  refVideoDurationSec?: number;
  [key: string]: unknown;
}

export interface ScriptShot {
  start: number;
  end: number;
  shot?: string;
  camera?: string;
  scene?: string;
  narration?: string;
  refShot?: number | null;
}

export interface ReverseShot {
  id?: string | number;
  start: number;
  end: number;
  shotSize?: string;
  camera?: string;
  action?: string;
  dialogue?: string;
  productRole?: string;
  productInFrame?: string;
  keyColors: string[];
  isOpening3s?: boolean;
}

export interface ReverseView {
  overall: { whyViral?: string; style?: string; narrativeArc?: string };
  shots: ReverseShot[];
  brands: string[];
  claims: string[];
  /** 模型没按 JSON 输出时，原文兜底 */
  raw?: string;
}

export interface FactsView {
  name: string;
  category: string;
  audience: string;
  cta: string;
  anchors: string[];
  sellingPoints: string[];
  prohibited: string[];
  /** 事实卡没按 JSON 输出时，原文兜底 */
  raw?: string;
  /** 原始对象，保存时保留不认识的字段 */
  extra: Record<string, unknown>;
}

export interface FlagView {
  type: string;
  text: string;
  shot?: number;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const asRecord = (value: unknown): Record<string, unknown> => (isRecord(value) ? value : {});

const asString = (value: unknown): string => (value === null || value === undefined ? '' : String(value));

const asNumber = (value: unknown, fallback = 0): number => {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
};

const asList = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

const asStringList = (value: unknown): string[] =>
  asList(value)
    .map((item) => asString(item).trim())
    .filter(Boolean);

export const parseJson = (text?: string | null): unknown => {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

/** 本轮参数（平台、语言、角度、文本/视频模型、参考片时长） */
export const parseSettings = (round?: RoundView | null): RoundSettings => {
  const obj = asRecord(parseJson(round?.settingsJson));
  return {
    ...obj,
    platform: asString(obj.platform),
    language: asString(obj.language) || 'zh',
    angles: asStringList(obj.angles),
    textModel: asString(obj.textModel),
    videoModel: asString(obj.videoModel),
    description: asString(obj.description),
    refVideoDurationSec: obj.refVideoDurationSec == null ? undefined : asNumber(obj.refVideoDurationSec)
  };
};

/** 商品图（项目 productAssetJson 是 string[]） */
export const parseProductImages = (json?: string | null): string[] => asStringList(parseJson(json));

/** 参考片拆解：兼容 snake_case 与 `{ reverse_raw: "..." }` 包裹 */
export const parseReverse = (round?: RoundView | null): ReverseView => {
  const parsed = parseJson(round?.reverseJson);
  const obj = asRecord(parsed);
  const overall = asRecord(obj.overall ?? obj.overall_info);
  const shots = asList(obj.shots)
    .map((item) => {
      const shot = asRecord(item);
      return {
        id: shot.id == null ? undefined : (shot.id as string | number),
        start: asNumber(shot.start),
        end: asNumber(shot.end),
        shotSize: asString(shot.shotSize ?? shot.shot_size ?? shot.shot),
        camera: asString(shot.camera),
        action: asString(shot.action),
        dialogue: asString(shot.dialogue),
        productRole: asString(shot.productRole ?? shot.product_role),
        productInFrame: asString(shot.productInFrame ?? shot.product_in_frame),
        keyColors: asStringList(shot.keyColors ?? shot.key_colors),
        isOpening3s: Boolean(shot.isOpening3s ?? shot.is_opening3s)
      };
    })
    .filter((shot) => shot.end > shot.start || shot.action || shot.dialogue);

  const known = shots.length > 0 || Object.keys(overall).length > 0 || asList(obj.brands).length > 0 || asList(obj.claims).length > 0;
  const wrappedRaw = asString(obj.reverse_raw ?? obj.raw);
  const raw = wrappedRaw || (known ? '' : String(round?.reverseJson ?? ''));

  return {
    overall: {
      whyViral: asString(overall.whyViral ?? overall.why_viral),
      style: asString(overall.style),
      narrativeArc: asString(overall.narrativeArc ?? overall.narrative_arc)
    },
    shots,
    brands: asStringList(obj.brands),
    claims: asStringList(obj.claims),
    raw
  };
};

/** 商品事实卡：兼容 selling_points 是对象数组或字符串数组 */
export const parseFacts = (json?: string | null): FactsView => {
  const obj = asRecord(parseJson(json));
  const sellingSource = obj.selling_points ?? obj.sellingPoints;
  const sellingPoints = asList(sellingSource)
    .map((item) => (isRecord(item) ? asString(item.text ?? item.name ?? item.desc) : asString(item)).trim())
    .filter(Boolean);
  const name = asString(obj.name);
  const known = name || sellingPoints.length > 0 || asList(obj.anchors).length > 0 || asList(obj.prohibited).length > 0;
  const raw = asString(obj.raw ?? obj.facts_raw) || (known ? '' : String(json ?? ''));
  return {
    name,
    category: asString(obj.category),
    audience: asString(obj.audience),
    cta: asString(obj.cta),
    anchors: asStringList(obj.anchors),
    sellingPoints,
    prohibited: asStringList(obj.prohibited),
    raw,
    extra: obj
  };
};

/** 脚本分镜：后端当前恒定输出 []，有数据时按镜头展示与编辑旁白 */
export const parseShots = (json?: string | null): ScriptShot[] =>
  asList(parseJson(json))
    .map((item) => {
      const shot = asRecord(item);
      const start = asNumber(shot.start);
      return {
        start,
        end: asNumber(shot.end, start),
        shot: asString(shot.shot ?? shot.shotSize ?? shot.shot_size),
        camera: asString(shot.camera),
        scene: asString(shot.scene),
        narration: asString(shot.narration ?? shot.voice),
        refShot: shot.refShot == null && shot.ref_shot == null ? null : asNumber(shot.refShot ?? shot.ref_shot)
      };
    })
    .filter((shot) => shot.end > shot.start || shot.scene || shot.narration);

/** 合规标记（违禁词 / 背书 / 第三方品牌） */
export const parseFlags = (json?: string | null): FlagView[] =>
  asList(parseJson(json))
    .map((item) => {
      const flag = asRecord(item);
      return {
        type: asString(flag.type),
        text: asString(flag.text ?? flag.word),
        shot: flag.shot == null ? undefined : asNumber(flag.shot)
      };
    })
    .filter((flag) => flag.type || flag.text);

/** 左栏顺序：原片（有参考时）在前，脚本保持后端顺序 */
export const selectionKeys = (round?: RoundView | null, scripts: ScriptView[] = []): Selection[] => [
  ...(round?.refVideo ? [REF_SELECTION] : []),
  ...scripts.map((script) => String(script.id))
];

/** 进入一轮默认选中：第一份已出片脚本 → 原片 → 首份脚本（对照 owlviewpro） */
export const defaultSelection = (round?: RoundView | null, scripts: ScriptView[] = []): Selection | null => {
  const ready = scripts.find((script) => script.status === 'ready');
  if (ready) return String(ready.id);
  if (round?.refVideo) return REF_SELECTION;
  return scripts[0] ? String(scripts[0].id) : null;
};

/** 当前选中项不在这一轮时回落到默认 */
export const resolveSelection = (round: RoundView | null, scripts: ScriptView[], current: Selection | null): Selection | null => {
  const keys = selectionKeys(round, scripts);
  if (current && keys.includes(current)) return current;
  return defaultSelection(round, scripts);
};

/** 时间 t 落在第几个镜头；没有镜头返回 -1（对照 owlviewpro shotIndexAt） */
export const shotIndexAt = (shots: readonly { start: number; end: number }[], time: number): number => {
  if (shots.length === 0) return -1;
  const index = shots.findIndex((shot) => time < shot.end);
  return index === -1 ? shots.length - 1 : index;
};

/** 时长展示：最多一位小数，整数不带 .0（14.83 → 14.8s，15 → 15s） */
export const formatSeconds = (seconds?: number | null): string => {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return '--';
  return `${Math.round(seconds * 10) / 10}s`;
};

/** 画幅：平台 aspectRatio 形如 "9:16" */
export const parseAspect = (ratio?: string | null): [number, number] => {
  const [w, h] = String(ratio ?? '')
    .split(':')
    .map((item) => Number(item));
  return w > 0 && h > 0 ? [w, h] : [9, 16];
};

/** 环节短名（顶栏进度、左栏失败行用） */
export const STEP_SHORT: Record<string, string> = {
  facts: '事实卡',
  reverse: '拆解',
  follow: '跟拍',
  create: '创意'
};

export const STEP_NAME: Record<string, string> = {
  facts: '商品事实卡',
  reverse: '参考片拆解',
  follow: '跟拍脚本',
  create: '创意脚本'
};

export const stepKeyOf = (stepKey?: string | null): string => String(stepKey ?? '').replace(/^marketing\./, '');

export const STEP_STATUS_LABEL: Record<string, string> = {
  pending: '排队中',
  running: '进行中',
  succeeded: '已完成',
  failed: '失败',
  skipped: '已跳过'
};

export const ROUND_STATUS_LABEL: Record<string, string> = {
  pending: '排队中',
  running: '生成中',
  completed: '已完成',
  failed: '失败'
};

export const SCRIPT_STATUS_LABEL: Record<string, string> = {
  draft: '待出片',
  rendering: '出片中',
  ready: '已出片',
  failed: '出片失败'
};

export const TASK_STATUS_LABEL: Record<string, string> = {
  pending: '排队中',
  queued: '排队中',
  running: '生成中',
  submitted: '已提交',
  polling: '渲染中',
  succeeded: '已完成',
  failed: '失败',
  skipped: '已跳过'
};

export const FLAG_LABEL: Record<string, string> = {
  forbidden: '违禁词',
  claim: '夸大背书',
  brand: '第三方品牌'
};

/** 某个脚本的出片任务（后端按创建时间倒序，最新在前） */
export const takesOfScript = (tasks: AiGenTaskVO[], scriptId: number): AiGenTaskVO[] =>
  tasks.filter((task) => String(task.bizId) === String(scriptId) && task.status === 'succeeded' && task.outputUrl);

/** 脚本最新一次出片任务（含进行中 / 失败） */
export const latestTaskOfScript = (tasks: AiGenTaskVO[], scriptId: number): AiGenTaskVO | undefined =>
  tasks.find((task) => String(task.bizId) === String(scriptId));
