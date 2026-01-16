import { useState, useMemo, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus } from "lucide-react";
import BlockCard from "./BlockCard";

interface Unit {
  start: number;
  end: number;
  text: string;
}

interface Block {
  id: string;
  title: string;
  originalText: string;
  words: string[];
  blankedIndices: number[];
  units: Unit[];
  tags: string[];
  createdAt: number;
  updatedAt: number;
}

// LocalStorage工具函数
function getBlocks(): Block[] {
  const data = localStorage.getItem('applet-blocks');
  return data ? JSON.parse(data) : [];
}

function getTags(): string[] {
  const data = localStorage.getItem('applet-tags');
  return data ? JSON.parse(data) : [];
}

function initializeSampleData(): void {
  const existingBlocks = getBlocks();
  
  // 如果已有数据，不重复初始化
  if (existingBlocks.length > 0) return;
  
  // 创建示例blocks
  const sampleBlocks = createSampleBlocks();
  localStorage.setItem('applet-blocks', JSON.stringify(sampleBlocks));
  
  // 初始化tags（如果没有）
  const existingTags = getTags();
  if (existingTags.length === 0) {
    const defaultTags = ['教育', '经济', '政策', '科技', '环保', '雅思小作文', '雅思大作文'];
    localStorage.setItem('applet-tags', JSON.stringify(defaultTags));
  }
}

export default function BlockList() {
  const [, setLocation] = useLocation();
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [availableTags, setAvailableTags] = useState<string[]>([]);
  const [selectedTag, setSelectedTag] = useState<string>("");
  const [sortBy, setSortBy] = useState<"time" | "proficiency">("time");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [showStudyDialog, setShowStudyDialog] = useState(false);

  // 加载数据
  useEffect(() => {
    initializeSampleData(); // 首次加载时初始化示例数据
    setBlocks(getBlocks());
    setAvailableTags(getTags());
  }, []);

  // 筛选和排序
  const filteredBlocks = useMemo(() => {
    let result = blocks;
    
    // Tag筛选
    if (selectedTag) {
      result = result.filter(b => b.tags.includes(selectedTag));
    }
    
    // 排序
    result = [...result].sort((a, b) => {
      if (sortBy === "time") {
        const diff = a.updatedAt - b.updatedAt;
        return sortOrder === "asc" ? diff : -diff;
      } else {
        // 熟练度排序（模拟：基于units数量）
        const diff = a.units.length - b.units.length;
        return sortOrder === "asc" ? diff : -diff;
      }
    });
    
    return result;
  }, [blocks, selectedTag, sortBy, sortOrder]);

  // 模拟数据
  const mockStudyTime = "12";
  const totalUnits = blocks.reduce((sum, b) => sum + b.units.length, 0);

  // 空状态
  if (blocks.length === 0) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <Button
            size="lg"
            onClick={() => setLocation("/edit")}
          >
            <Plus className="mr-2 h-5 w-5" />
            新建文档
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* 学习记录Dialog */}
      <Dialog open={showStudyDialog} onOpenChange={setShowStudyDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>学习记录</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4 text-center">
            <p className="text-lg text-muted-foreground">
              你已连续学习 3 天
            </p>
            <p className="text-sm text-muted-foreground">
              （学习数据可视化，稍后上线）
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* 用户按钮 - 页面右上角 */}
      <div className="absolute right-6 top-6 z-10">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-sm font-semibold">
          U
        </div>
      </div>

      {/* 学习仪表盘区域 */}
      <div className="bg-background">
        <div className="mx-auto max-w-6xl px-6 py-3">
          <div className="rounded-xl border border-border/50 bg-card p-4 shadow-sm">
            <div className="flex gap-4">
              {/* 左侧：学习统计区域（可点击） */}
              <button
                onClick={() => setShowStudyDialog(true)}
                className="group relative flex flex-1 flex-col gap-2 rounded-lg p-3 text-left transition-all hover:bg-accent/5"
              >
                {/* Logo */}
                <div className="flex items-center">
                  <span className="text-2xl">🐟</span>
                </div>
                
                {/* 统计数据 */}
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">📊 今日已学习</span>
                    <span className="text-lg font-semibold">{mockStudyTime} min</span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">📚</span>
                    <span className="text-lg font-semibold">{totalUnits} Units</span>
                  </div>
                </div>
                
                {/* 本周累计 */}
                <div className="text-sm text-muted-foreground">
                  本周累计 1h30min
                </div>
                
                {/* Hover提示 */}
                <span className="text-xs text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
                  ↖ 点击查看学习数据
                </span>
              </button>

              {/* 右侧：学习模式卡片（纵向） */}
              <div className="flex w-64 flex-col gap-3">
                {/* 卡片1：语料库纯享闪卡练习 */}
                <button
                  onClick={() => setLocation("/practice/flashcard")}
                  className="group relative flex flex-col gap-2 rounded-lg border border-border/30 bg-card p-3 text-left transition-all hover:bg-accent/10"
                >
                  <div className="text-xs text-muted-foreground">
                    上次学到的语料
                  </div>
                  <div className="text-base font-semibold">
                    public investment
                  </div>
                  <span className="mt-auto text-center text-xs text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
                    开始练习
                  </span>
                </button>

                {/* 卡片2：易错单词拼写练习 */}
                <button
                  onClick={() => setLocation("/practice/spelling")}
                  className="group relative flex flex-col gap-2 rounded-lg border border-border/30 bg-card p-3 text-left transition-all hover:bg-accent/10"
                >
                  <div className="text-xs text-muted-foreground">
                    易错单词
                  </div>
                  <div className="text-base font-semibold">
                    environment
                  </div>
                  <span className="mt-auto text-center text-xs text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
                    开始练习
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Tag/排序/新建按钮 - 独立在框线外 */}
        <div className="mx-auto max-w-6xl px-6 py-3">
          <div className="flex items-center justify-between">
            {/* 左侧：Tag筛选 + 排序 */}
            <div className="flex items-center gap-3">
              {/* Tag筛选 */}
              <select
                value={selectedTag}
                onChange={(e) => setSelectedTag(e.target.value)}
                className="rounded-md border border-input bg-background px-3 py-1.5 text-sm"
              >
                <option value="">所有标签</option>
                {availableTags.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>

              {/* 排序方式 */}
              <select
                value={`${sortBy}-${sortOrder}`}
                onChange={(e) => {
                  const [by, order] = e.target.value.split('-');
                  setSortBy(by as "time" | "proficiency");
                  setSortOrder(order as "asc" | "desc");
                }}
                className="rounded-md border border-input bg-background px-3 py-1.5 text-sm"
              >
                <option value="time-desc">最近练习</option>
                <option value="time-asc">最早练习</option>
                <option value="proficiency-desc">熟练度高</option>
                <option value="proficiency-asc">熟练度低</option>
              </select>
            </div>

            {/* 右侧：新建文档按钮 */}
            <Button onClick={() => setLocation("/edit")}>
              <Plus className="mr-2 h-4 w-4" />
              新建文档
            </Button>
          </div>
        </div>
      </div>

      {/* Tag筛选激活时的闪卡练习按钮 */}
      {selectedTag && (
        <div className="border-b bg-accent/5">
          <div className="mx-auto max-w-6xl px-6 py-3">
            <Button variant="outline" className="w-full">
              <Zap className="mr-2 h-4 w-4" />
              纯享版闪卡练习 - {selectedTag}
            </Button>
          </div>
        </div>
      )}

      {/* Block卡片列表 */}
      <div className="mx-auto max-w-6xl px-6 py-8">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredBlocks.map((block) => (
            <BlockCard
              key={block.id}
              block={block}
              onClick={() => setLocation(`/practice/${block.id}`)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}