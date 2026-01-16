import { Badge } from "@/components/ui/badge";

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

interface BlockCardProps {
  block: Block;
  onClick: () => void;
}

function getRelativeTime(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  const hours = Math.floor(diff / (1000 * 60 * 60));
  
  if (hours < 1) return "刚刚";
  if (hours < 24) return `${hours}小时前`;
  if (hours < 48) return "昨天";
  return `${Math.floor(hours / 24)}天前`;
}

export default function BlockCard({ block, onClick }: BlockCardProps) {
  // 提取首句（前30个字符）
  const firstSentence = block.originalText.slice(0, 30) + 
    (block.originalText.length > 30 ? "..." : "");
  
  // 模拟熟练度（基于units数量，0-1范围）
  const proficiency = Math.min(block.units.length / 10, 1);
  
  // 计算左侧色条颜色（从浅到深的蓝色）
  const hue = 220; // 蓝色色相
  const lightness = 0.7 - (proficiency * 0.3); // 0.7 到 0.4
  const chroma = 0.1 + (proficiency * 0.1); // 0.1 到 0.2
  const barColor = `oklch(${lightness} ${chroma} ${hue})`;
  
  return (
    <button
      onClick={onClick}
      className="group relative flex w-full overflow-hidden rounded-lg border border-border/30 bg-card text-left transition-colors hover:bg-accent/5"
    >
      {/* 左侧色条 */}
      <div 
        className="w-1.5 flex-shrink-0"
        style={{ backgroundColor: barColor }}
      />
      
      {/* 卡片内容 */}
      <div className="flex flex-1 flex-col gap-2 p-4">
        {/* 标题 */}
        <h3 className="text-base font-semibold text-foreground">
          {block.title}
        </h3>
        
        {/* 首句预览 */}
        <p className="text-sm text-muted-foreground">
          {firstSentence}
        </p>
        
        {/* Tags */}
        {block.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {block.tags.map((tag) => (
              <Badge 
                key={tag} 
                variant="secondary" 
                className="rounded-full px-2 py-0.5 text-xs"
              >
                {tag}
              </Badge>
            ))}
          </div>
        )}
        
        {/* 元信息：unit数量 + 上次练习时间 */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{block.units.length} units</span>
          <span>·</span>
          <span>{getRelativeTime(block.updatedAt)}</span>
        </div>

        {/* Hover提示 - 右下角 */}
        <div className="mt-auto flex justify-end">
          <span className="text-xs text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
            ▶ 开始练习
          </span>
        </div>
      </div>
    </button>
  );
}