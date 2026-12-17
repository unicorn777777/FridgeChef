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
import { suggestRecipes } from '@/lib/suggest';

const STORAGE_KEY = 'fridge_ingredients';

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

    setLoading(true);
    try {
      const html = await suggestRecipes(ingredients);
      setRecipesHtml(html);
    } catch (e: unknown) {
      if (axios.isAxiosError(e)) {
        setError(`エラーが発生しました: ${e.response?.data?.error?.message ?? e.message}`);
      } else if (e instanceof Error) {
        setError(e.message);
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
                contentWidth={width - Spacing.three * 4}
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
  title: { marginVertical: Spacing.three },
  button: {
    borderRadius: Spacing.two,
    paddingVertical: Spacing.three,
    alignItems: 'center',
    marginBottom: Spacing.three,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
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
