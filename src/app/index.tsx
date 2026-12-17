import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const STORAGE_KEY = 'fridge_ingredients';

export default function HomeScreen() {
  const colors = useTheme();
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [inputText, setInputText] = useState('');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((value) => {
      if (value) setIngredients(JSON.parse(value));
    });
  }, []);

  const save = useCallback(async (items: string[]) => {
    setIngredients(items);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, []);

  const addIngredient = useCallback(() => {
    const trimmed = inputText.trim();
    if (!trimmed) return;
    if (ingredients.includes(trimmed)) {
      Alert.alert('すでに追加されています');
      return;
    }
    save([...ingredients, trimmed]);
    setInputText('');
  }, [inputText, ingredients, save]);

  const removeIngredient = useCallback(
    (item: string) => {
      save(ingredients.filter((i) => i !== item));
    },
    [ingredients, save],
  );

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ThemedText type="title" style={styles.title}>
          🧊 冷蔵庫の中身
        </ThemedText>

        {/* 入力エリア */}
        <ThemedView style={styles.inputRow}>
          <TextInput
            style={[
              styles.input,
              {
                color: colors.text,
                borderColor: colors.backgroundElement,
                backgroundColor: colors.backgroundElement,
              },
            ]}
            value={inputText}
            onChangeText={setInputText}
            onSubmitEditing={addIngredient}
            placeholder="食材を入力（例：卵、トマト）"
            placeholderTextColor={colors.textSecondary}
            returnKeyType="done"
          />
          <TouchableOpacity
            style={[styles.addButton, { backgroundColor: '#208AEF' }]}
            onPress={addIngredient}
          >
            <ThemedText style={styles.addButtonText}>追加</ThemedText>
          </TouchableOpacity>
        </ThemedView>

        {/* 食材リスト */}
        {ingredients.length === 0 ? (
          <ThemedView style={styles.emptyContainer}>
            <ThemedText type="small" style={{ color: colors.textSecondary }}>
              食材を追加してください
            </ThemedText>
          </ThemedView>
        ) : (
          <FlatList
            data={ingredients}
            keyExtractor={(item) => item}
            style={styles.list}
            renderItem={({ item }) => (
              <ThemedView
                type="backgroundElement"
                style={styles.ingredientRow}
              >
                <ThemedText style={styles.ingredientText}>{item}</ThemedText>
                <TouchableOpacity onPress={() => removeIngredient(item)}>
                  <ThemedText style={styles.deleteText}>✕</ThemedText>
                </TouchableOpacity>
              </ThemedView>
            )}
          />
        )}

        {/* 料理提案ボタン */}
        {ingredients.length > 0 && (
          <TouchableOpacity
            style={styles.suggestButton}
            onPress={() => router.push('/explore')}
          >
            <ThemedText style={styles.suggestButtonText}>🍳 この食材で料理を提案してもらう</ThemedText>
          </TouchableOpacity>
        )}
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
  inputRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginBottom: Spacing.three,
  },
  input: {
    flex: 1,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 16,
    borderWidth: 1,
  },
  addButton: {
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    justifyContent: 'center',
  },
  addButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  list: { flex: 1 },
  ingredientRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.two,
    marginBottom: Spacing.two,
  },
  ingredientText: { fontSize: 16 },
  deleteText: { fontSize: 18, color: '#888', paddingLeft: Spacing.two },
  suggestButton: {
    backgroundColor: '#FF6B35',
    borderRadius: Spacing.two,
    paddingVertical: Spacing.three,
    alignItems: 'center',
    marginTop: Spacing.three,
  },
  suggestButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});
