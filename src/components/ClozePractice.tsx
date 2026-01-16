import { useState, useMemo, useEffect, useRef } from "react";
import { useRoute, useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Settings, ArrowLeft, Volume2 } from "lucide-react";
import { tokenize } from "@/lib/tokenize";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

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
function getBlockById(id: string): Block | null {
  const data = localStorage.getItem('applet-blocks');
  if (!data) return null;
  const blocks: Block[] = JSON.parse(data);
  return blocks.find(b => b.id === id) || null;
}

// Mock中文翻译数据
const MOCK_TRANSLATIONS: Record<string, string> = {
  'compelling reason': '令人信服的理由',
  'public investment': '公共投资',
  'long-term social return': '长期社会回报',
  'sufficient funding': '充足的资金',
  'immediate economic gains': '即时经济收益',
  'well-educated population': '受过良好教育的人口',
  'social stability': '社会稳定',
  'strategic public spending': '战略性公共支出',
  'sustainable national development': '可持续的国家发展',
  'technological advancement': '技术进步',
  'modern workplace': '现代职场',
  'artificial intelligence': '人工智能',
  'routine tasks': '常规任务',
  'lifelong learning': '终身学习',
  'digital tools': '数字工具',
  'emerging technologies': '新兴技术',
  'volatile job market': '不稳定的就业市场',
  'environmental protection': '环境保护',
  'governmental responsibility': '政府责任',
  'individual action': '个人行动',
  'energy consumption': '能源消耗',
  'excessive waste': '过度浪费',
  'environmental benefits': '环境效益',
  'economic convenience': '经济便利',
  'ecological sustainability': '生态可持续性',
  'environmental awareness': '环境意识',
  'parental influence': '父母影响',
  'early years': '早年',
  'daily interaction': '日常互动',
  'emotional responses': '情绪反应',
  'supportive environments': '支持性环境',
  'self-discipline': '自律',
  'social skills': '社交技能',
  'parental guidance': '父母指导',
  'personal growth': '个人成长',
};

// 获取翻译
function getTranslation(unitText: string): string | null {
  return MOCK_TRANSLATIONS[unitText.toLowerCase()] || null;
}

// 播放听写音频
function playDictation(text: string) {
  if ('speechSynthesis' in window) {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.85; // 稍慢，便于听写
    speechSynthesis.speak(utterance);
  } else {
    toast.error('您的浏览器不支持语音播放');
  }
}

export default function ClozePractice() {
  const [, params] = useRoute("/practice/:id");
  const [, setLocation] = useLocation();
  const blockId = params?.id;

  const [block, setBlock] = useState<Block | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  
  // 提示选项状态
  const [dictationHint, setDictationHint] = useState(false);
  const [chineseHint, setChineseHint] = useState(false);
  const [firstLetterHint, setFirstLetterHint] = useState(false);
  
  // 字号设置状态（从sessionStorage读取）
  const [fontSize, setFontSize] = useState<'small' | 'medium' | 'large'>(() => {
    const saved = sessionStorage.getItem('practice-font-size');
    return (saved as 'small' | 'medium' | 'large') || 'medium';
  });

  // 检查模式：immediate（立即检查）或 batch（批量检查）
  const [checkMode, setCheckMode] = useState<'immediate' | 'batch'>('immediate');
  
  // 错误反馈模式：answer（显示答案）、error-only（仅提示错误）、highlight（高亮错误位置）
  const [errorFeedbackMode, setErrorFeedbackMode] = useState<'answer' | 'error-only' | 'highlight'>('answer');
  
  // 用户输入状态
  const [userAnswers, setUserAnswers] = useState<Record<number, string>>({});
  
  // 判定状态：true=正确，false=错误，undefined=未判定
  const [checkedStatus, setCheckedStatus] = useState<Record<number, boolean | undefined>>({});
  
  // 抖动状态（用于动画）
  const [shakingUnits, setShakingUnits] = useState<Set<number>>(new Set());
  
  // 当前聚焦的unit
  const [focusedUnit, setFocusedUnit] = useState<number | null>(null);
  
  // 输入框引用（用于键盘导航）
  const inputRefs = useRef<Map<number, HTMLInputElement>>(new Map());

  // 字号对应的className和宽度倍率
  const fontSizeClass = {
    small: 'text-base',
    medium: 'text-lg',
    large: 'text-xl'
  }[fontSize];
  
  const fontSizeMultiplier = {
    small: 1,
    medium: 1.125,
    large: 1.25
  }[fontSize];

  // 保存字号设置到sessionStorage
  useEffect(() => {
    sessionStorage.setItem('practice-font-size', fontSize);
  }, [fontSize]);

  // 加载block数据
  useEffect(() => {
    if (!blockId) {
      toast.error("未找到练习ID");
      setLocation("/");
      return;
    }

    const loadedBlock = getBlockById(blockId);
    if (!loadedBlock) {
      toast.error("未找到该练习");
      setLocation("/");
      return;
    }

    setBlock(loadedBlock);
  }, [blockId, setLocation]);

  // 构建挖空单词索引集合
  const blankedWordIndices = useMemo(() => {
    if (!block) return new Set<number>();
    
    const indices = new Set<number>();
    block.units.forEach(unit => {
      for (let i = unit.start; i <= unit.end; i++) {
        indices.add(i);
      }
    });
    return indices;
  }, [block]);
  
  // 判定答案是否正确
  const checkAnswer = (userInput: string, correctAnswer: string): boolean => {
    const trimmedInput = userInput.trim();
    const trimmedAnswer = correctAnswer.trim();
    
    if (!trimmedInput) return false;
    
    const normalizedInput = trimmedInput.toLowerCase();
    const normalizedAnswer = trimmedAnswer.toLowerCase();
    
    // 检查空格数量是否一致（多词unit）
    const inputSpaces = (normalizedInput.match(/ /g) || []).length;
    const answerSpaces = (normalizedAnswer.match(/ /g) || []).length;
    if (inputSpaces !== answerSpaces) return false;
    
    return normalizedInput === normalizedAnswer;
  };
  
  // 处理输入变化
  const handleInputChange = (unitStart: number, value: string) => {
    setUserAnswers(prev => ({ ...prev, [unitStart]: value }));
  };
  
  // 立即检查单个unit
  const checkSingleUnit = (unitStart: number) => {
    if (!block) return;
    
    const unit = block.units.find(u => u.start === unitStart);
    if (!unit) return;
    
    const userInput = userAnswers[unitStart] || '';
    const isCorrect = checkAnswer(userInput, unit.text);
    
    setCheckedStatus(prev => ({ ...prev, [unitStart]: isCorrect }));
    
    if (!isCorrect) {
      // 触发抖动动画
      setShakingUnits(prev => new Set(prev).add(unitStart));
      setTimeout(() => {
        setShakingUnits(prev => {
          const newSet = new Set(prev);
          newSet.delete(unitStart);
          return newSet;
        });
      }, 500);
    }
  };
  
  // 批量检查所有unit
  const checkAllUnits = () => {
    if (!block) return;
    
    const newStatus: Record<number, boolean> = {};
    const errorUnits: number[] = [];
    
    block.units.forEach(unit => {
      const userInput = userAnswers[unit.start] || '';
      const isCorrect = checkAnswer(userInput, unit.text);
      newStatus[unit.start] = isCorrect;
      
      if (!isCorrect) {
        errorUnits.push(unit.start);
      }
    });
    
    setCheckedStatus(newStatus);
    
    // 触发所有错误unit的抖动
    if (errorUnits.length > 0) {
      setShakingUnits(new Set(errorUnits));
      setTimeout(() => {
        setShakingUnits(new Set());
      }, 500);
    }
  };
  
  // 清空错误unit的输入（批量模式点击重试）
  const clearErrorUnit = (unitStart: number) => {
    setUserAnswers(prev => {
      const newAnswers = { ...prev };
      delete newAnswers[unitStart];
      return newAnswers;
    });
    setCheckedStatus(prev => {
      const newStatus = { ...prev };
      delete newStatus[unitStart];
      return newStatus;
    });
    
    // 聚焦到该输入框
    setTimeout(() => {
      inputRefs.current.get(unitStart)?.focus();
    }, 0);
  };
  
  // 处理键盘事件
  const handleKeyDown = (e: React.KeyboardEvent, unitStart: number) => {
    if (!block) return;
    
    if (e.key === 'Enter') {
      e.preventDefault();
      if (checkMode === 'immediate') {
        checkSingleUnit(unitStart);
        
        // 如果正确，跳到下一个unit
        if (checkedStatus[unitStart] !== false) {
          const currentIndex = block.units.findIndex(u => u.start === unitStart);
          if (currentIndex < block.units.length - 1) {
            const nextUnit = block.units[currentIndex + 1];
            inputRefs.current.get(nextUnit.start)?.focus();
          }
        }
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const currentIndex = block.units.findIndex(u => u.start === unitStart);
      
      if (e.shiftKey) {
        // Shift+Tab: 上一个unit
        if (currentIndex > 0) {
          const prevUnit = block.units[currentIndex - 1];
          inputRefs.current.get(prevUnit.start)?.focus();
        }
      } else {
        // Tab: 下一个unit
        if (currentIndex < block.units.length - 1) {
          const nextUnit = block.units[currentIndex + 1];
          inputRefs.current.get(nextUnit.start)?.focus();
        }
      }
    }
  };
  
  // 切换检查模式时清空所有数据
  const handleModeChange = (newMode: string) => {
    if (newMode === checkMode) return;
    
    const hasData = Object.keys(userAnswers).length > 0 || Object.keys(checkedStatus).length > 0;
    
    if (hasData) {
      const confirmed = window.confirm('更换模式将会清空此次练习数据，确定继续吗？');
      if (!confirmed) return;
    }
    
    setCheckMode(newMode as 'immediate' | 'batch');
    setUserAnswers({});
    setCheckedStatus({});
    setShakingUnits(new Set());
  };
  
  // 计算输入框宽度
  const calculateInputWidth = (unit: Unit): number => {
    const words = block?.words.slice(unit.start, unit.end + 1) || [];
    const totalChars = words.reduce((sum, w) => sum + w.length, 0);
    const spaces = words.length - 1;
    return (totalChars + spaces) * fontSizeMultiplier;
  };
  
  // 高亮错误位置（错误模式C）
  const highlightErrors = (userInput: string, correctAnswer: string) => {
    const result: React.ReactNode[] = [];
    const maxLength = Math.max(userInput.length, correctAnswer.length);
    
    for (let i = 0; i < maxLength; i++) {
      const userChar = userInput[i] || '';
      const correctChar = correctAnswer[i] || '';
      
      if (userChar.toLowerCase() !== correctChar.toLowerCase()) {
        result.push(
          <span key={i} className="text-red-500 line-through">
            {userChar}
          </span>
        );
      } else {
        result.push(<span key={i}>{userChar}</span>);
      }
    }
    
    return result;
  };

  // 分词并渲染练习文本（包含输入框）
  const practiceContent = useMemo(() => {
    if (!block) return null;

    const { tokens, words } = tokenize(block.originalText);
    const result: React.ReactNode[] = [];
    const processedWordIndices = new Set<number>();
    
    // 动态行间距
    const hasAnyHint = firstLetterHint || chineseHint || dictationHint;
    const lineHeightClass = hasAnyHint ? 'leading-[2.5]' : 'leading-loose';
    
    let tokenIndex = 0;
    
    while (tokenIndex < tokens.length) {
      const token = tokens[tokenIndex];
      
      if (token.type === 'word' && token.wordIndex !== undefined) {
        const wordIndex = token.wordIndex;
        
        if (processedWordIndices.has(wordIndex)) {
          tokenIndex++;
          continue;
        }
        
        if (blankedWordIndices.has(wordIndex)) {
          const unit = block.units.find(u => wordIndex >= u.start && wordIndex <= u.end);
          
          if (unit) {
            for (let i = unit.start; i <= unit.end; i++) {
              processedWordIndices.add(i);
            }
            
            const unitWords = words.slice(unit.start, unit.end + 1);
            const translation = getTranslation(unit.text);
            const userInput = userAnswers[unit.start] || '';
            const status = checkedStatus[unit.start];
            const isShaking = shakingUnits.has(unit.start);
            const isFocused = focusedUnit === unit.start;
            const isLocked = status === true;
            
            result.push(
              <span 
                key={`unit-${unit.start}`} 
                className={cn(
                  "relative inline-block mr-1",
                  isShaking && "animate-shake"
                )}
              >
                {/* 输入框容器 - 三层结构 */}
                <span className={cn(
                  "relative inline-block rounded transition-all font-mono",
                  // 状态背景色
                  status === true && "bg-green-500/10",
                  status === false && "bg-red-500/10",
                  status === undefined && isFocused && "bg-primary/10",
                  status === undefined && !isFocused && "bg-transparent"
                )}>
                  {/* 底层：下划线 */}
                  <span className={cn(
                    "transition-colors",
                    status === true && "text-green-500/40",
                    status === false && "text-red-500/40",
                    status === undefined && "text-muted-foreground/40"
                  )}>
                    {unitWords.map((word, idx) => (
                      <span key={idx}>
                        {'_'.repeat(word.length)}
                        {idx < unitWords.length - 1 && ' '}
                      </span>
                    ))}
                  </span>
                  
                  {/* 中层：首字母提示（绝对定位在每个单词首字母位置） */}
                  {firstLetterHint && (
                    <span className="absolute top-0 left-0 pointer-events-none">
                      {unitWords.map((word, idx) => {
                        const hasInput = userInput.length > 0;
                        // 计算当前单词首字母的位置偏移
                        const offset = unitWords.slice(0, idx).reduce((sum, w) => sum + w.length + 1, 0);
                        
                        return (
                          <span 
                            key={idx}
                            className="absolute"
                            style={{ left: `${offset}ch` }}
                          >
                            <span 
                              className={cn(
                                "font-semibold",
                                hasInput ? "text-foreground" : "text-muted-foreground"
                              )}
                            >
                              {word[0]}
                            </span>
                          </span>
                        );
                      })}
                    </span>
                  )}
                  
                  {/* 顶层：透明输入框（用户输入覆盖在首字母提示上） */}
                  <input
                    ref={(el) => {
                      if (el) inputRefs.current.set(unit.start, el);
                    }}
                    type="text"
                    value={userInput}
                    onChange={(e) => handleInputChange(unit.start, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(e, unit.start)}
                    onFocus={() => {
                      setFocusedUnit(unit.start);
                      // 听写模式：聚焦时自动播放
                      if (dictationHint) {
                        playDictation(unit.text);
                      }
                    }}
                    onBlur={() => setFocusedUnit(null)}
                    onClick={() => {
                      if (status === false) {
                        clearErrorUnit(unit.start);
                      }
                    }}
                    disabled={isLocked}
                    className={cn(
                      "absolute top-0 left-0 bg-transparent border-0 outline-none font-mono",
                      "transition-all",
                      status === true && "text-green-600 cursor-not-allowed",
                      status === false && "text-red-600 cursor-pointer",
                      status === undefined && "text-foreground",
                      isLocked && "opacity-70"
                    )}
                    style={{ 
                      width: `${calculateInputWidth(unit)}ch`
                    }}
                  />
                </span>
                
                {/* 错误反馈 - 显示正确答案 */}
                {status === false && errorFeedbackMode === 'answer' && (
                  <span className="absolute -top-6 left-0 text-sm text-green-600 whitespace-nowrap">
                    ✓ {unit.text}
                  </span>
                )}
                
                {/* 错误反馈 - 高亮错误位置 */}
                {status === false && errorFeedbackMode === 'highlight' && userInput && (
                  <span className="absolute -top-6 left-0 text-sm whitespace-nowrap">
                    {highlightErrors(userInput, unit.text)}
                  </span>
                )}
                
                {/* 中文提示 */}
                {chineseHint && translation && (
                  <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 text-sm text-muted-foreground/80 whitespace-nowrap">
                    {translation}
                  </span>
                )}
              </span>
            );
          }
        } else {
          result.push(
            <span key={`word-${tokenIndex}`} className="text-foreground">
              {token.text}
            </span>
          );
          processedWordIndices.add(wordIndex);
        }
      } else {
        result.push(
          <span key={`token-${tokenIndex}`} className="text-foreground">
            {token.text}
          </span>
        );
      }
      
      tokenIndex++;
    }
    
    return <div className={`space-y-4 ${fontSizeClass} ${lineHeightClass}`}>{result}</div>;
  }, [block, blankedWordIndices, fontSizeClass, firstLetterHint, chineseHint, dictationHint, userAnswers, checkedStatus, shakingUnits, focusedUnit, checkMode, errorFeedbackMode]);

  if (!block) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-muted-foreground">加载中...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* 顶部信息区 */}
      <header className="border-b bg-card sticky top-0 z-20">
        <div className="mx-auto max-w-4xl px-6 py-6">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              {/* 返回按钮 */}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setLocation("/")}
                className="mb-4"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                返回
              </Button>

              {/* Block标题 */}
              <h1 className="mb-3 text-2xl font-semibold">{block.title}</h1>
              
              {/* Tags */}
              {block.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {block.tags.map((tag) => (
                    <Badge key={tag} variant="secondary">
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {/* 右侧控制区 */}
            <div className="flex items-center gap-3">
              {/* 模式切换 */}
              <ToggleGroup 
                type="single" 
                value={checkMode}
                onValueChange={handleModeChange}
                className="border rounded-md"
              >
                <ToggleGroupItem 
                  value="immediate" 
                  className="text-xs px-3"
                  title="更换模式将会清空此次练习数据"
                >
                  立即检查
                </ToggleGroupItem>
                <ToggleGroupItem 
                  value="batch"
                  className="text-xs px-3"
                  title="更换模式将会清空此次练习数据"
                >
                  批量检查
                </ToggleGroupItem>
              </ToggleGroup>
              
              {/* Settings按钮 */}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSettingsOpen(true)}
              >
                <Settings className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* 正文练习区 */}
      <main className="mx-auto max-w-4xl px-6 py-8">
        {practiceContent}
      </main>

      {/* 批量检查按钮（底部固定） */}
      {checkMode === 'batch' && (
        <div className="fixed bottom-0 left-0 right-0 border-t bg-background/95 backdrop-blur">
          <div className="mx-auto max-w-4xl px-6 py-4">
            <Button onClick={checkAllUnits} className="w-full" size="lg">
              检查
            </Button>
          </div>
        </div>
      )}

      {/* Settings抽屉 - 从右侧滑入 */}
      <Sheet open={settingsOpen} onOpenChange={setSettingsOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>提示设置</SheetTitle>
          </SheetHeader>
          <div className="space-y-6 py-6">
            {/* 听写提示 */}
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="text-sm font-medium">听写提示</div>
                <div className="text-sm text-muted-foreground">
                  播放单词发音
                </div>
              </div>
              <Switch
                checked={dictationHint}
                onCheckedChange={setDictationHint}
              />
            </div>

            {/* 中文提示 */}
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="text-sm font-medium">中文提示</div>
                <div className="text-sm text-muted-foreground">
                  显示中文释义
                </div>
              </div>
              <Switch
                checked={chineseHint}
                onCheckedChange={setChineseHint}
              />
            </div>

            {/* 首字母提示 */}
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="text-sm font-medium">首字母提示</div>
                <div className="text-sm text-muted-foreground">
                  显示单词首字母
                </div>
              </div>
              <Switch
                checked={firstLetterHint}
                onCheckedChange={setFirstLetterHint}
              />
            </div>

            {/* 分隔线 */}
            <div className="border-t" />

            {/* 错误反馈模式 */}
            <div className="space-y-3">
              <div className="text-sm font-medium">错误反馈</div>
              <RadioGroup 
                value={errorFeedbackMode} 
                onValueChange={(value) => setErrorFeedbackMode(value as 'answer' | 'error-only' | 'highlight')}
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="answer" id="error-answer" />
                  <Label htmlFor="error-answer" className="cursor-pointer">显示正确答案</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="error-only" id="error-only" />
                  <Label htmlFor="error-only" className="cursor-pointer">仅提示错误</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="highlight" id="error-highlight" />
                  <Label htmlFor="error-highlight" className="cursor-pointer">错误位置高亮</Label>
                </div>
              </RadioGroup>
            </div>

            {/* 分隔线 */}
            <div className="border-t" />

            {/* 字号大小 */}
            <div className="space-y-3">
              <div className="text-sm font-medium">字号大小</div>
              <RadioGroup value={fontSize} onValueChange={(value) => setFontSize(value as 'small' | 'medium' | 'large')}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="small" id="font-small" />
                  <Label htmlFor="font-small" className="cursor-pointer">小</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="medium" id="font-medium" />
                  <Label htmlFor="font-medium" className="cursor-pointer">中</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="large" id="font-large" />
                  <Label htmlFor="font-large" className="cursor-pointer">大</Label>
                </div>
              </RadioGroup>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}