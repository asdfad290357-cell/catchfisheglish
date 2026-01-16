// 示例block数据，用于初始化和测试

export interface Unit {
  start: number;
  end: number;
  text: string;
}

export interface Block {
  id: string;
  title: string;
  originalText: string;
  words: string[];
  blankedIndices: number[];
  units: Unit[];
  tags: string[];
  createdAt: number;
  updatedAt: number;
  lastPracticed?: number;
  proficiency?: number;
}

// 文本分词函数
function tokenizeText(text: string): string[] {
  const words: string[] = [];
  let current = "";
  const punctuation = /[.,!?;:'"()\[\]{}\/\\]/;
  
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === " " || punctuation.test(char)) {
      if (current) {
        words.push(current);
        current = "";
      }
    } else {
      current += char;
    }
  }
  
  if (current) words.push(current);
  return words;
}

// 预设的示例blocks（带预定义units）
export const SAMPLE_BLOCKS: Block[] = [
  {
    id: 'block-1',
    title: 'Public Investment in Education',
    originalText: 'One compelling reason why public investment in education yields long-term social return is that sufficient funding enables institutions to hire well-qualified teachers, develop comprehensive curricula, and provide modern learning facilities. Unlike immediate economic gains from other sectors, investment in education cultivates a well-educated population that drives innovation, strengthens social stability, and enhances national competitiveness. Therefore, strategic public spending on education should be viewed as essential to sustainable national development rather than a discretionary budget item.',
    words: [],
    blankedIndices: [],
    units: [
      { start: 1, end: 2, text: 'compelling reason' },
      { start: 4, end: 5, text: 'public investment' },
      { start: 9, end: 11, text: 'long-term social return' },
      { start: 14, end: 15, text: 'sufficient funding' },
      { start: 31, end: 33, text: 'immediate economic gains' },
      { start: 41, end: 42, text: 'well-educated population' },
      { start: 48, end: 49, text: 'social stability' },
      { start: 54, end: 56, text: 'strategic public spending' },
      { start: 64, end: 66, text: 'sustainable national development' },
    ],
    tags: ['教育', '经济', '政策'],
    createdAt: Date.now() - 7 * 24 * 60 * 60 * 1000,
    updatedAt: Date.now() - 2 * 24 * 60 * 60 * 1000,
    lastPracticed: Date.now() - 2 * 24 * 60 * 60 * 1000,
    proficiency: 0.7,
  },
  {
    id: 'block-2',
    title: 'Technology and Lifelong Learning',
    originalText: 'In the modern workplace, technological advancement has fundamentally transformed how people acquire and apply knowledge. As artificial intelligence and automation increasingly handle routine tasks, workers must embrace lifelong learning to remain competitive. This shift requires individuals to develop digital literacy, master new digital tools, and adapt to emerging technologies throughout their careers. Consequently, educational institutions and employers must collaborate to create flexible learning pathways that support continuous skill development in an increasingly volatile job market.',
    words: [],
    blankedIndices: [],
    units: [
      { start: 2, end: 3, text: 'modern workplace' },
      { start: 5, end: 6, text: 'technological advancement' },
      { start: 17, end: 18, text: 'artificial intelligence' },
      { start: 23, end: 24, text: 'routine tasks' },
      { start: 28, end: 29, text: 'lifelong learning' },
      { start: 40, end: 41, text: 'digital tools' },
      { start: 45, end: 46, text: 'emerging technologies' },
      { start: 70, end: 72, text: 'volatile job market' },
    ],
    tags: ['科技', '教育'],
    createdAt: Date.now() - 5 * 24 * 60 * 60 * 1000,
    updatedAt: Date.now() - 1 * 24 * 60 * 60 * 1000,
    lastPracticed: Date.now() - 1 * 24 * 60 * 60 * 1000,
    proficiency: 0.5,
  },
  {
    id: 'block-3',
    title: 'Environmental Responsibility',
    originalText: 'Environmental protection represents both governmental responsibility and individual action. While policymakers establish regulations to limit industrial pollution and promote renewable energy, citizens contribute through conscious consumption choices that reduce energy consumption and minimize excessive waste. Although some argue that environmental benefits should not compromise economic convenience, growing evidence suggests that ecological sustainability and long-term prosperity are inherently interconnected, making environmental awareness a collective imperative rather than an optional virtue.',
    words: [],
    blankedIndices: [],
    units: [
      { start: 0, end: 1, text: 'Environmental protection' },
      { start: 3, end: 4, text: 'governmental responsibility' },
      { start: 6, end: 7, text: 'individual action' },
      { start: 23, end: 24, text: 'energy consumption' },
      { start: 27, end: 28, text: 'excessive waste' },
      { start: 33, end: 34, text: 'environmental benefits' },
      { start: 39, end: 40, text: 'economic convenience' },
      { start: 46, end: 47, text: 'ecological sustainability' },
      { start: 58, end: 59, text: 'environmental awareness' },
    ],
    tags: ['环保', '政策'],
    createdAt: Date.now() - 3 * 24 * 60 * 60 * 1000,
    updatedAt: Date.now() - 3 * 24 * 60 * 60 * 1000,
    lastPracticed: Date.now() - 3 * 24 * 60 * 60 * 1000,
    proficiency: 0.3,
  },
  {
    id: 'block-4',
    title: 'Parental Influence on Child Development',
    originalText: 'Parental influence during the early years significantly shapes a child\'s cognitive and emotional development. Through daily interaction and modeling behavior, parents establish patterns that affect how children process emotional responses, develop self-discipline, and build social skills. While formal education provides structured knowledge, parental guidance creates the foundational attitudes and values that determine how effectively children utilize educational opportunities and navigate personal growth throughout their lives.',
    words: [],
    blankedIndices: [],
    units: [
      { start: 0, end: 1, text: 'Parental influence' },
      { start: 4, end: 5, text: 'early years' },
      { start: 15, end: 16, text: 'daily interaction' },
      { start: 26, end: 27, text: 'emotional responses' },
      { start: 30, end: 30, text: 'self-discipline' },
      { start: 34, end: 35, text: 'social skills' },
      { start: 43, end: 44, text: 'parental guidance' },
      { start: 62, end: 63, text: 'personal growth' },
    ],
    tags: ['教育', '心理'],
    createdAt: Date.now() - 1 * 24 * 60 * 60 * 1000,
    updatedAt: Date.now(),
    lastPracticed: Date.now(),
    proficiency: 0.9,
  },
];

// 初始化示例数据到localStorage
export function initializeSampleData() {
  const existingData = localStorage.getItem('applet-blocks');
  if (!existingData) {
    // 为每个block生成words和blankedIndices
    const processedBlocks = SAMPLE_BLOCKS.map(block => {
      const words = tokenizeText(block.originalText);
      const blankedIndices = new Set<number>();
      block.units.forEach(unit => {
        for (let i = unit.start; i <= unit.end; i++) {
          blankedIndices.add(i);
        }
      });
      
      return {
        ...block,
        words,
        blankedIndices: Array.from(blankedIndices),
      };
    });
    
    localStorage.setItem('applet-blocks', JSON.stringify(processedBlocks));
  }
}