import { useState, useMemo, useRef, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ArrowLeft, X, Plus, Save } from "lucide-react";
import { toast } from "sonner";

interface Unit {
  start: number;
  end: number;
  text: string;
}

interface Token {
  type: 'word' | 'punctuation' | 'space';
  text: string;
  wordIndex?: number;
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

// 预设文段
const PRESET_BLOCKS = {
  'block a': `In recent years, the widespread use of social media has attracted significant attention due to its profound influence on interpersonal communication. While critics argue that excessive reliance on digital platforms undermines face-to-face interactions and may lead to social isolation, it is undeniable that these tools facilitate instant information exchange and global connectivity. For instance, individuals can maintain relationships across continents, access educational resources, and participate in online communities that promote cultural understanding. Therefore, when used responsibly, social media serves as a powerful instrument for enhancing both personal and societal development.`
};

// 预设Tags
const DEFAULT_TAGS = ['教育', '经济', '政策', '科技', '环保', '雅思小作文', '雅思大作文'];

// LocalStorage工具函数
const STORAGE_KEYS = {
  BLOCKS: 'applet-blocks',
  TAGS: 'applet-tags'
};

function getBlocks(): Block[] {
  const data = localStorage.getItem(STORAGE_KEYS.BLOCKS);
  return data ? JSON.parse(data) : [];
}

function saveBlock(block: Block): void {
  const blocks = getBlocks();
  const index = blocks.findIndex(b => b.id === block.id);
  if (index >= 0) {
    blocks[index] = block;
  } else {
    blocks.push(block);
  }
  localStorage.setItem(STORAGE_KEYS.BLOCKS, JSON.stringify(blocks));
}

function getBlockById(id: string): Block | null {
  const blocks = getBlocks();
  return blocks.find(b => b.id === id) || null;
}

function getTags(): string[] {
  const data = localStorage.getItem(STORAGE_KEYS.TAGS);
  if (!data) {
    // 初始化预设tags
    localStorage.setItem(STORAGE_KEYS.TAGS, JSON.stringify(DEFAULT_TAGS));
    return DEFAULT_TAGS;
  }
  return JSON.parse(data);
}

function saveTags(tags: string[]): void {
  localStorage.setItem(STORAGE_KEYS.TAGS, JSON.stringify(tags));
}

export default function TextBlankEditor() {
  const [, params] = useRoute("/edit/:id?");
  const [, setLocation] = useLocation();
  const blockId = params?.id;
  const isEditMode = !!blockId;

  const [showPreEditDialog, setShowPreEditDialog] = useState(!isEditMode);
  const [preEditTitle, setPreEditTitle] = useState("");
  const [preEditText, setPreEditText] = useState("");
  
  const [currentBlockId, setCurrentBlockId] = useState(blockId || `block-${Date.now()}`);
  const [title, setTitle] = useState("Untitled Document");
  const [text, setText] = useState("");
  const [blankedIndices, setBlankedIndices] = useState<Set<number>>(new Set());
  const [isEditingText, setIsEditingText] = useState(false);
  const [tempText, setTempText] = useState(text);

  // Tag管理相关状态
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [availableTags, setAvailableTags] = useState<string[]>([]);
  const [newTagInput, setNewTagInput] = useState("");
  const [showTagInput, setShowTagInput] = useState(false);

  // 滑动选择相关状态
  const [isDragging, setIsDragging] = useState(false);
  const [tempSelectedIndices, setTempSelectedIndices] = useState<Set<number>>(new Set());
  const dragStartIndexRef = useRef<number | null>(null);

  // 加载已有block（编辑模式）
  useEffect(() => {
    if (isEditMode && blockId) {
      const block = getBlockById(blockId);
      if (block) {
        setCurrentBlockId(block.id);
        setTitle(block.title);
        setText(block.originalText);
        setBlankedIndices(new Set(block.blankedIndices));
        setSelectedTags(block.tags);
        setShowPreEditDialog(false);
      } else {
        toast.error("未找到该文档");
        setLocation("/");
      }
    }
  }, [isEditMode, blockId, setLocation]);

  // 加载可用tags
  useEffect(() => {
    setAvailableTags(getTags());
  }, []);

  // 计算预编辑文本的词数
  const preEditWordCount = useMemo(() => {
    return preEditText.trim().split(/\s+/).filter(w => w).length;
  }, [preEditText]);

  // 解析文本为tokens（包含单词、标点、空格）
  const { tokens, words } = useMemo(() => {
    if (!text) return { tokens: [], words: [] };
    
    const tokenList: Token[] = [];
    const wordList: string[] = [];
    let current = "";
    
    const punctuation = /[.,!?;:'"()\[\]{}\/\\]/;
    
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      
      if (char === " ") {
        if (current) {
          tokenList.push({
            type: 'word',
            text: current,
            wordIndex: wordList.length
          });
          wordList.push(current);
          current = "";
        }
        tokenList.push({ type: 'space', text: ' ' });
      } else if (punctuation.test(char)) {
        if (current) {
          tokenList.push({
            type: 'word',
            text: current,
            wordIndex: wordList.length
          });
          wordList.push(current);
          current = "";
        }
        tokenList.push({ type: 'punctuation', text: char });
      } else {
        current += char;
      }
    }
    
    if (current) {
      tokenList.push({
        type: 'word',
        text: current,
        wordIndex: wordList.length
      });
      wordList.push(current);
    }
    
    return { tokens: tokenList, words: wordList };
  }, [text]);

  // 计算 Units
  const units = useMemo(() => {
    const sortedIndices = Array.from(blankedIndices).sort((a, b) => a - b);
    const result: Unit[] = [];

    if (sortedIndices.length === 0) return result;

    // 辅助函数：检查两个单词索引之间是否有标点符号
    const hasPunctuationBetween = (wordIndex1: number, wordIndex2: number): boolean => {
      // 找到这两个单词在tokens中的位置
      let token1Pos = -1;
      let token2Pos = -1;
      
      for (let i = 0; i < tokens.length; i++) {
        if (tokens[i].type === 'word') {
          if (tokens[i].wordIndex === wordIndex1) token1Pos = i;
          if (tokens[i].wordIndex === wordIndex2) token2Pos = i;
        }
      }
      
      if (token1Pos === -1 || token2Pos === -1) return false;
      
      // 检查两个位置之间是否有标点符号
      for (let i = token1Pos + 1; i < token2Pos; i++) {
        if (tokens[i].type === 'punctuation') {
          return true;
        }
      }
      
      return false;
    };

    let start = sortedIndices[0];
    let end = sortedIndices[0];

    for (let i = 1; i < sortedIndices.length; i++) {
      const currentIndex = sortedIndices[i];
      const prevIndex = sortedIndices[i - 1];
      
      // 检查是否相邻且中间没有标点符号
      if (currentIndex === prevIndex + 1 && !hasPunctuationBetween(prevIndex, currentIndex)) {
        // 相邻且无标点，扩展当前unit
        end = currentIndex;
      } else {
        // 不相邻或有标点，保存当前unit，开始新unit
        result.push({
          start,
          end,
          text: words.slice(start, end + 1).join(" "),
        });
        start = currentIndex;
        end = currentIndex;
      }
    }

    // 保存最后一个unit
    result.push({
      start,
      end,
      text: words.slice(start, end + 1).join(" "),
    });

    return result;
  }, [blankedIndices, words, tokens]);

  // Tag管理函数
  const addTag = (tag: string) => {
    if (!selectedTags.includes(tag)) {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const removeTag = (tag: string) => {
    setSelectedTags(selectedTags.filter(t => t !== tag));
  };

  const createNewTag = () => {
    const trimmed = newTagInput.trim();
    if (!trimmed) {
      toast.error("标签名称不能为空");
      return;
    }
    if (availableTags.includes(trimmed)) {
      toast.error("该标签已存在");
      return;
    }
    
    // 添加到全局tags
    const newTags = [...availableTags, trimmed];
    setAvailableTags(newTags);
    saveTags(newTags);
    
    // 添加到当前选中
    addTag(trimmed);
    setNewTagInput("");
    setShowTagInput(false);
    toast.success("标签已创建");
  };

  const handleMouseDown = (index: number) => {
    setIsDragging(true);
    dragStartIndexRef.current = index;
    setTempSelectedIndices(new Set([index]));
  };

  const handleMouseEnter = (index: number) => {
    if (isDragging) {
      setTempSelectedIndices((prev) => {
        const newSet = new Set(prev);
        newSet.add(index);
        return newSet;
      });
    }
  };

  const handleMouseUp = () => {
    if (isDragging) {
      if (tempSelectedIndices.size === 1 && dragStartIndexRef.current !== null) {
        const singleIndex = Array.from(tempSelectedIndices)[0];
        if (singleIndex === dragStartIndexRef.current) {
          toggleWord(singleIndex);
        } else {
          setBlankedIndices((prev) => {
            const newSet = new Set(prev);
            newSet.add(singleIndex);
            return newSet;
          });
        }
      } else if (tempSelectedIndices.size > 1) {
        setBlankedIndices((prev) => {
          const newSet = new Set(prev);
          tempSelectedIndices.forEach(index => {
            newSet.add(index);
          });
          return newSet;
        });
      }
    }
    setIsDragging(false);
    setTempSelectedIndices(new Set());
    dragStartIndexRef.current = null;
  };

  const handleClick = (index: number) => {
    // onClick事件已经被handleMouseUp处理了
  };

  const toggleWord = (index: number) => {
    setBlankedIndices((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(index)) {
        newSet.delete(index);
      } else {
        newSet.add(index);
      }
      return newSet;
    });
  };

  const deleteUnit = (unit: Unit) => {
    setBlankedIndices((prev) => {
      const newSet = new Set(prev);
      for (let i = unit.start; i <= unit.end; i++) {
        newSet.delete(i);
      }
      return newSet;
    });
  };

  const handleUpdateText = () => {
    const wordCount = tempText.trim().split(/\s+/).length;
    if (wordCount > 500) {
      toast.error("文本超过500词限制");
      return;
    }
    setText(tempText);
    setBlankedIndices(new Set());
    setIsEditingText(false);
    toast.success("文本已更新");
  };

  const handleEnterEdit = () => {
    if (!preEditText.trim()) {
      toast.error("请输入文本内容");
      return;
    }
    
    if (preEditWordCount > 500) {
      toast.error("文本超过500词限制");
      return;
    }

    setTitle(preEditTitle || "Untitled Document");
    setText(preEditText);
    setShowPreEditDialog(false);
    toast.success("进入编辑模式");
  };

  const handleSave = () => {
    if (!text.trim()) {
      toast.error("请先添加文本内容");
      return;
    }

    const block: Block = {
      id: currentBlockId,
      title: title || "Untitled Document",
      originalText: text,
      words,
      blankedIndices: Array.from(blankedIndices),
      units,
      tags: selectedTags,
      createdAt: isEditMode ? (getBlockById(currentBlockId)?.createdAt || Date.now()) : Date.now(),
      updatedAt: Date.now()
    };

    saveBlock(block);
    toast.success(isEditMode ? "文档已更新" : "文档已保存");
    setLocation("/");
  };

  return (
    <>
      {/* 悬窗预编辑模式 */}
      <Dialog open={showPreEditDialog} onOpenChange={setShowPreEditDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>创建新文档</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium">文档标题</label>
              <Input
                value={preEditTitle}
                onChange={(e) => setPreEditTitle(e.target.value)}
                placeholder="输入文档标题..."
              />
            </div>
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-sm font-medium">正文内容</label>
                <select
                  className="rounded-md border border-input bg-background px-3 py-1.5 text-sm"
                  onChange={(e) => {
                    if (e.target.value) {
                      setPreEditText(PRESET_BLOCKS[e.target.value as keyof typeof PRESET_BLOCKS]);
                      setPreEditTitle(e.target.value);
                    }
                  }}
                  defaultValue=""
                >
                  <option value="">加载预设文段...</option>
                  {Object.keys(PRESET_BLOCKS).map((key) => (
                    <option key={key} value={key}>
                      {key}
                    </option>
                  ))}
                </select>
              </div>
              <Textarea
                value={preEditText}
                onChange={(e) => setPreEditText(e.target.value)}
                className="min-h-[300px] font-mono text-base"
                placeholder="输入或粘贴英文文本（限制500词）...&#10;&#10;可以回车换行分段"
              />
              <div className="mt-2 text-sm text-muted-foreground">
                当前词数：{preEditWordCount} / 500
              </div>
            </div>
            <Button 
              onClick={handleEnterEdit}
              className="w-full"
              disabled={!preEditText.trim() || preEditWordCount > 500}
            >
              进入编辑
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="flex h-screen flex-col">
        {/* 顶部工具栏 */}
        <div className="space-y-3 border-b px-4 py-3">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => setLocation("/")}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="max-w-md border-none text-lg font-semibold shadow-none focus-visible:ring-0"
            />
            <div className="flex-1" />
            <span className="text-sm text-muted-foreground">当前为编辑模式</span>
            <Button size="sm" onClick={handleSave}>
              <Save className="mr-2 h-4 w-4" />
              保存并返回
            </Button>
          </div>

          {/* Tag管理区域 */}
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium">标签:</span>
            <div className="flex flex-wrap items-center gap-2">
              {selectedTags.map((tag) => (
                <Badge key={tag} variant="secondary" className="gap-1">
                  {tag}
                  <button
                    onClick={() => removeTag(tag)}
                    className="ml-1 hover:text-destructive"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
              
              {!showTagInput ? (
                <>
                  <select
                    className="rounded-md border border-input bg-background px-2 py-1 text-sm"
                    onChange={(e) => {
                      if (e.target.value) {
                        addTag(e.target.value);
                        e.target.value = "";
                      }
                    }}
                    value=""
                  >
                    <option value="">选择标签...</option>
                    {availableTags
                      .filter(tag => !selectedTags.includes(tag))
                      .map((tag) => (
                        <option key={tag} value={tag}>
                          {tag}
                        </option>
                      ))}
                  </select>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowTagInput(true)}
                  >
                    <Plus className="mr-1 h-3 w-3" />
                    新建标签
                  </Button>
                </>
              ) : (
                <div className="flex items-center gap-2">
                  <Input
                    value={newTagInput}
                    onChange={(e) => setNewTagInput(e.target.value)}
                    placeholder="输入新标签..."
                    className="h-8 w-32 text-sm"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') createNewTag();
                      if (e.key === 'Escape') {
                        setShowTagInput(false);
                        setNewTagInput("");
                      }
                    }}
                    autoFocus
                  />
                  <Button size="sm" onClick={createNewTag}>
                    确认
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setShowTagInput(false);
                      setNewTagInput("");
                    }}
                  >
                    取消
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 主内容区 */}
        <div className="flex flex-1 overflow-hidden">
          {/* 文本编辑区 */}
          <div className="flex-1 overflow-auto p-8">
            <div className="mx-auto max-w-4xl">
              {isEditingText ? (
                <div className="space-y-4">
                  <Textarea
                    value={tempText}
                    onChange={(e) => setTempText(e.target.value)}
                    className="min-h-[300px] font-mono text-base"
                    placeholder="粘贴或输入英文文本（限制500词）..."
                  />
                  <div className="flex items-center gap-3">
                    <Button onClick={handleUpdateText}>确认更新</Button>
                    <Button
                      variant="outline"
                      onClick={() => setIsEditingText(false)}
                    >
                      取消
                    </Button>
                    <span className="text-sm text-muted-foreground">
                      当前词数：{tempText.trim().split(/\s+/).filter(w => w).length} / 500
                    </span>
                  </div>
                </div>
              ) : (
                <div 
                  className="flex flex-wrap items-baseline leading-loose text-base select-none"
                  style={{ lineHeight: '2.5' }}
                  onMouseUp={handleMouseUp}
                  onMouseLeave={handleMouseUp}
                >
                  {tokens.map((token, index) => {
                    if (token.type === 'word' && token.wordIndex !== undefined) {
                      const wordIndex = token.wordIndex;
                      const isPermanentBlanked = blankedIndices.has(wordIndex);
                      const isTempSelected = tempSelectedIndices.has(wordIndex);
                      const isHighlighted = isPermanentBlanked || isTempSelected;
                      
                      return (
                        <button
                          key={index}
                          onMouseDown={() => handleMouseDown(wordIndex)}
                          onMouseEnter={() => handleMouseEnter(wordIndex)}
                          onClick={() => handleClick(wordIndex)}
                          className={`
                            rounded border px-1.5 py-0.5 transition-colors cursor-pointer
                            ${
                              isHighlighted
                                ? "border-primary bg-primary/20 text-foreground hover:bg-primary/30"
                                : "border-border/20 hover:border-border/50 hover:bg-muted/20"
                            }
                            ${isTempSelected && !isPermanentBlanked ? "opacity-80" : ""}
                          `}
                        >
                          {token.text}
                        </button>
                      );
                    } else {
                      return (
                        <span key={index} className="text-foreground pointer-events-none">
                          {token.text}
                        </span>
                      );
                    }
                  })}
                </div>
              )}
            </div>
          </div>

          {/* 右侧语料抽屉 */}
          <div className="w-80 border-l bg-muted/30 p-6">
            <h3 className="mb-4 font-semibold">语料列表</h3>
            <div className="space-y-2">
              {units.length === 0 ? (
                <div className="text-sm text-muted-foreground">暂无语料</div>
              ) : (
                units.map((unit, index) => (
                  <div
                    key={index}
                    className="group flex items-start gap-2 rounded-md border bg-card p-3 text-sm"
                  >
                    <div className="flex-1">{unit.text}</div>
                    <button
                      onClick={() => deleteUnit(unit)}
                      className="opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      <X className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}