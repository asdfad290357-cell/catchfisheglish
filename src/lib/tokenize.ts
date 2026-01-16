// 文本分词工具函数

export interface Token {
  type: 'word' | 'punctuation' | 'space';
  text: string;
  wordIndex?: number;
}

export interface TokenizeResult {
  tokens: Token[];
  words: string[];
}

/**
 * 将文本分解为tokens（单词、标点、空格）
 * 与编辑器使用相同的分词逻辑
 */
export function tokenize(text: string): TokenizeResult {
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
}