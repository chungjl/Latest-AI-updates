import { useMemo, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Copy,
  FileText,
  GitMerge,
  RadioTower,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import type { ApiPayload, CategoryStat, DailyBrief, IntelEvent, NewsItem, Source, SystemStatus } from "../types";
import { formatDate, getItemTime, shortNumber } from "../utils";

type ReportViewProps = {
  payload: ApiPayload;
  dailyBrief: DailyBrief | null;
  briefLoading: boolean;
  events: IntelEvent[];
  categories: CategoryStat[];
  sources: Source[];
  status: SystemStatus | null;
  onGenerateBrief: () => void | Promise<void>;
};

function formatBriefDate(value?: string) {
  if (!value) return "今日";
  const [year, month, day] = value.split("-");
  if (!year || !month || !day) return value;
  return `${year} 年 ${Number(month)} 月 ${Number(day)} 日`;
}

function countBySource(items: NewsItem[]) {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(item.source, (counts.get(item.source) || 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
}

function buildReportText(params: {
  title: string;
  dateLabel: string;
  totalItems: number;
  highValueItems: NewsItem[];
  dailyBrief: DailyBrief | null;
  events: IntelEvent[];
  topCategories: CategoryStat[];
}) {
  const lines = [
    `${params.title}（${params.dateLabel}）`,
    `覆盖 ${params.totalItems} 条资讯，识别 ${params.highValueItems.length} 个高价值信号，聚合 ${params.events.length} 个事件。`,
    "",
    "简报亮点：",
    ...(params.dailyBrief?.highlights?.length
      ? params.dailyBrief.highlights
          .slice(0, 5)
          .map((item, index) => `${index + 1}. ${item.one_liner} - ${item.why_important}`)
      : ["暂无已生成简报亮点。"]),
    "",
    "分类热度：",
    ...(params.topCategories.length
      ? params.topCategories.map(([category, count], index) => `${index + 1}. ${category}: ${count} 条`)
      : ["暂无分类数据。"]),
    "",
    "重点事件：",
    ...(params.events.length
      ? params.events.slice(0, 5).map((event, index) => `${index + 1}. ${event.title}（${event.article_count} 条）`)
      : ["暂无事件聚合。"]),
    "",
    "高价值资讯：",
    ...(params.highValueItems.length
      ? params.highValueItems.slice(0, 6).map((item, index) => `${index + 1}. ${item.title} - ${item.url}`)
      : ["暂无高价值资讯。"]),
  ];
  return lines.join("\n");
}

export function ReportView({
  payload,
  dailyBrief,
  briefLoading,
  events,
  categories,
  sources,
  status,
  onGenerateBrief,
}: ReportViewProps) {
  const [copied, setCopied] = useState(false);
  const items = payload.items;
  const highValueItems = useMemo(
    () =>
      items
        .filter((item) => item.importance >= 4)
        .sort((a, b) => {
          if (b.importance !== a.importance) return b.importance - a.importance;
          return new Date(getItemTime(b)).getTime() - new Date(getItemTime(a)).getTime();
        }),
    [items],
  );
  const topCategories = useMemo(() => categories.filter(([category]) => category !== "全部").slice(0, 5), [categories]);
  const topSources = useMemo(() => countBySource(items).slice(0, 5), [items]);
  const latestRefresh = status?.refresh_history[0];
  const enabledSourceCount = sources.filter((source) => source.enabled).length || payload.stats?.sources || topSources.length;
  const sourceErrorCount = Math.max(payload.errors?.length || 0, sources.filter((source) => !!source.last_error).length);
  const dateLabel = formatBriefDate(dailyBrief?.brief_date);
  const reportTitle = dailyBrief?.title || "AI 情报报告";
  const reportText = useMemo(
    () =>
      buildReportText({
        title: reportTitle,
        dateLabel,
        totalItems: items.length,
        highValueItems,
        dailyBrief,
        events,
        topCategories,
      }),
    [dailyBrief, dateLabel, events, highValueItems, items.length, reportTitle, topCategories],
  );

  async function copyReport() {
    if (!navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(reportText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="reportView">
      <section className="reportHero">
        <div>
          <p className="reportKicker">Daily Report</p>
          <h3>{reportTitle}</h3>
          <p>
            汇总当前资讯池、事件聚合、分类热度和来源状态，作为今天的 AI 情报阅读入口。
          </p>
          <div className="reportHeroMeta">
            <span>
              <CalendarDays size={16} />
              {dateLabel}
            </span>
            <span>
              <Activity size={16} />
              {payload.last_updated ? formatDate(payload.last_updated) : "尚未刷新"}
            </span>
            <span>
              <RadioTower size={16} />
              {shortNumber(enabledSourceCount)} 个渠道
            </span>
          </div>
        </div>
        <div className="reportActions">
          <button type="button" className="reportSecondaryButton" onClick={copyReport}>
            <Copy size={17} />
            {copied ? "已复制" : "复制报告"}
          </button>
          <button type="button" className="reportPrimaryButton" onClick={onGenerateBrief} disabled={briefLoading}>
            <Sparkles size={17} />
            {briefLoading ? "生成中" : dailyBrief ? "重新生成简报" : "生成简报"}
          </button>
        </div>
      </section>

      <section className="reportStatGrid" aria-label="报告指标">
        <div className="reportStat">
          <span>资讯覆盖</span>
          <strong>{shortNumber(items.length)}</strong>
          <small>当前资讯池</small>
        </div>
        <div className="reportStat">
          <span>高价值信号</span>
          <strong>{shortNumber(highValueItems.length)}</strong>
          <small>重要度 4 以上</small>
        </div>
        <div className="reportStat">
          <span>事件聚合</span>
          <strong>{shortNumber(events.length)}</strong>
          <small>跨来源线索</small>
        </div>
        <div className={sourceErrorCount ? "reportStat warning" : "reportStat ok"}>
          <span>来源状态</span>
          <strong>{sourceErrorCount ? `${sourceErrorCount} 个` : "正常"}</strong>
          <small>{sourceErrorCount ? "需关注来源" : "最近抓取稳定"}</small>
        </div>
      </section>

      <div className="reportGrid">
        <section className="panel reportSection reportSectionMain">
          <div className="panelHeader">
            <div>
              <h3>简报亮点</h3>
              <p>{dailyBrief?.generated_at ? `生成时间：${formatDate(dailyBrief.generated_at)}` : "尚未生成今日简报"}</p>
            </div>
            <FileText size={24} />
          </div>

          {dailyBrief?.highlights?.length ? (
            <div className="reportHighlightList">
              {dailyBrief.highlights.map((item, index) => (
                <a href={item.url} target="_blank" rel="noreferrer" key={`${item.url}-${index}`}>
                  <span>{index + 1}</span>
                  <div>
                    <strong>{item.one_liner}</strong>
                    <p>{item.why_important}</p>
                    <small>{item.source || item.category || "AI 情报"}</small>
                  </div>
                  <ArrowUpRight size={17} />
                </a>
              ))}
            </div>
          ) : (
            <div className="empty">还没有今日简报。可以先生成简报，再查看完整亮点。</div>
          )}
        </section>

        <section className="panel reportSection">
          <div className="panelHeader">
            <div>
              <h3>分类热度</h3>
              <p>按当前资讯池统计</p>
            </div>
            <BadgeCheck size={24} />
          </div>
          <div className="reportRankList">
            {topCategories.map(([category, count], index) => (
              <div className="reportRankRow" key={category}>
                <span>{index + 1}</span>
                <strong>{category}</strong>
                <em>{count} 条</em>
              </div>
            ))}
            {topCategories.length === 0 && <div className="miniEmpty">暂无分类数据</div>}
          </div>
        </section>

        <section className="panel reportSection">
          <div className="panelHeader">
            <div>
              <h3>重点事件</h3>
              <p>优先展示聚合文章较多的事件</p>
            </div>
            <GitMerge size={24} />
          </div>
          <div className="reportEventList">
            {events.slice(0, 4).map((event) => (
              <a href={`/api/events/${event.id}`} target="_blank" rel="noreferrer" key={event.id}>
                <strong>{event.title}</strong>
                <span>
                  {event.category} · {event.article_count} 条 · {event.source_count} 个来源
                </span>
              </a>
            ))}
            {events.length === 0 && <div className="miniEmpty">暂无事件聚合</div>}
          </div>
        </section>

        <section className="panel reportSection reportSectionMain">
          <div className="panelHeader">
            <div>
              <h3>高价值资讯</h3>
              <p>按重要度和发布时间排序</p>
            </div>
            <Sparkles size={24} />
          </div>
          <div className="reportSignalList">
            {highValueItems.slice(0, 6).map((item) => (
              <a href={item.url} target="_blank" rel="noreferrer" key={item.id}>
                <div>
                  <span>{item.source}</span>
                  <strong>{item.title}</strong>
                  <p>{item.ai_one_liner || item.summary}</p>
                </div>
                <em>{item.importance}</em>
              </a>
            ))}
            {highValueItems.length === 0 && <div className="empty">当前资讯池里暂无高价值信号。</div>}
          </div>
        </section>

        <section className="panel reportSection">
          <div className="panelHeader">
            <div>
              <h3>来源与刷新</h3>
              <p>覆盖来源和最近刷新结果</p>
            </div>
            {sourceErrorCount ? <TriangleAlert size={24} /> : <CheckCircle2 size={24} />}
          </div>
          <div className="reportSourceRows">
            <div>
              <span>启用渠道</span>
              <strong>{shortNumber(enabledSourceCount)}</strong>
            </div>
            <div>
              <span>最近新增</span>
              <strong>{latestRefresh ? shortNumber(latestRefresh.new_items) : "--"}</strong>
            </div>
            <div>
              <span>调度状态</span>
              <strong>{status?.config.scheduler.enabled ? "已开启" : "未开启"}</strong>
            </div>
            <div>
              <span>最近完成</span>
              <strong>{latestRefresh?.finished_at ? formatDate(latestRefresh.finished_at) : "--"}</strong>
            </div>
          </div>
          <div className="reportSourceList">
            {topSources.map(([source, count]) => (
              <div key={source}>
                <span>{source}</span>
                <strong>{count}</strong>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
