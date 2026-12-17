import axios from 'axios';

const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;

export async function suggestRecipes(ingredients: string[]): Promise<string> {
  if (!GEMINI_API_KEY) {
    throw new Error('API キーが設定されていません。.env ファイルを確認してください。');
  }

  const prompt = `あなたは優秀な料理アドバイザーです。以下の食材をもとに、作れる料理を3〜5つ提案してください。
各料理について以下の内容を含めてください：
- 料理名
- 料理の説明（どんな料理か、特徴など）
- 必要な材料（分量も含めて詳細に）
- 詳細な調理手順（各ステップをわかりやすく）
- 調理のコツやポイント

回答は必ずHTML形式で出力してください。以下の構造を使ってください：

<h2>料理名</h2>
<p>料理の説明</p>
<h3>材料</h3>
<ul>
  <li>材料と分量</li>
</ul>
<h3>調理手順</h3>
<ol>
  <li>手順の詳細</li>
</ol>
<h3>コツ・ポイント</h3>
<p>調理のコツ</p>

冷蔵庫にある食材: ${ingredients.join('、')}

HTMLタグのみ出力し、\`\`\`html などのコードブロックは含めないでください。`;

  const response = await axios.post(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${GEMINI_API_KEY}`,
    {
      contents: [{ parts: [{ text: prompt }] }],
    },
    {
      headers: { 'Content-Type': 'application/json' },
    },
  );

  const raw = response.data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  return raw.replace(/```html\n?/g, '').replace(/```\n?/g, '').trim();
}
