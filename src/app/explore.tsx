import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import RenderHtml from 'react-native-render-html';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const STORAGE_KEY = 'fridge_ingredients';
const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;

export default function RecipeScreen() {
  const colors = useTheme();
  const { width } = useWindowDimensions();
  const [loading, setLoading] = useState(false);
  const [recipesHtml, setRecipesHtml] = useState<string>('');
  const [error, setError] = useState<string>('');

  const suggest = useCallback(async () => {
    setError('');
    setRecipesHtml('');

    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    const ingredients: string[] = stored ? JSON.parse(stored) : [];

    if (ingredients.length === 0) {
      setError('食材が登録されていません。ホーム画面で食材を追加してください。');
      return;
    }

    if (!GEMINI_API_KEY) {
      setError('API キーが設定されていません。.env ファイルを確認してください。');
      return;
    }

    setLoading(true);
    try {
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
      // コードブロックが含まれていた場合に除去
      const cleaned = raw.replace(/```html\n?/g, '').replace(/```\n?/g, '').trim();
      setRecipesHtml(cleaned);
    } catch (e: unknown) {
      if (axios.isAxiosError(e)) {
        setError(`エラーが発生しました: ${e.response?.data?.error?.message ?? e.message}`);
      } else {
        setError('予期しないエラーが発生しました。');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const tagsStyles = {
    h2: { color: colors.text, fontSize: 20, fontWeight: '700' as const, marginTop: 24, marginBottom: 8 },
    h3: { color: colors.text, fontSize: 16, fontWeight: '600' as const, marginTop: 16, marginBottom: 4 },
    p: { color: colors.text, fontSize: 15, lineHeight: 24 },
    li: { color: colors.text, fontSize: 15, lineHeight: 24 },
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ThemedText type="title" style={styles.title}>
          🍳 料理提案
        </ThemedText>

        <TouchableOpacity
          style={[styles.button, { backgroundColor: '#208AEF' }, loading && styles.buttonDisabled]}
          onPress={suggest}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <ThemedText style={styles.buttonText}>料理を提案してもらう</ThemedText>
          )}
        </TouchableOpacity>

        {error ? (
          <ThemedView type="backgroundElement" style={styles.errorBox}>
            <ThemedText style={{ color: '#e55' }}>{error}</ThemedText>
          </ThemedView>
        ) : null}

        {recipesHtml ? (
          <ScrollView style={styles.resultScroll} showsVerticalScrollIndicator={false}>
            <ThemedView type="backgroundElement" style={styles.resultBox}>
              <RenderHtml
                contentWidth={width - Spacing.three * 2 - Spacing.three * 2}
                source={{ html: recipesHtml }}
                tagsStyles={tagsStyles}
              />
            </ThemedView>
          </ScrollView>
        ) : !loading && !error ? (
          <ThemedView style={styles.emptyContainer}>
            <ThemedText type="small" style={{ color: colors.textSecondary }}>
              ボタンを押すと食材に合った料理を提案します
            </ThemedText>
          </ThemedView>
        ) : null}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: {
    flex: 1,
    paddingHorizontal: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.three,
  },
  title: {
    marginVertical: Spacing.three,
  },
  button: {
    borderRadius: Spacing.two,
    paddingVertical: Spacing.three,
    alignItems: 'center',
    marginBottom: Spacing.three,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  errorBox: {
    padding: Spacing.three,
    borderRadius: Spacing.two,
    marginBottom: Spacing.three,
  },
  resultScroll: { flex: 1 },
  resultBox: {
    padding: Spacing.three,
    borderRadius: Spacing.two,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
