import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, TextInput } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/auth-context';
import { createClassroom } from '@/database/operations';

export default function CreateClassroomScreen() {
  const [nome, setNome] = useState('');
  const [serie, setSerie] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { user } = useAuth();

  const handleCreate = async () => {
    if (!nome || !serie) {
      Alert.alert('Erro', 'Preencha todos os campos');
      return;
    }

    if (!user) {
      Alert.alert('Erro', 'Usuário não autenticado');
      return;
    }

    setLoading(true);
    try {
      await createClassroom(nome, serie, user.id);
      
      Alert.alert('Sucesso!', 'Turma criada com sucesso!', [
        {
          text: 'OK',
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      Alert.alert('Erro', 'Erro ao criar turma. Tente novamente.');
      console.error('Erro ao criar turma:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <ThemedView style={styles.content}>
        <ThemedText style={styles.title}>Nova Turma</ThemedText>

        <ThemedText style={styles.label}>Nome da Turma</ThemedText>
        <TextInput
          style={styles.input}
          placeholder="Ex: 1º Ano A"
          placeholderTextColor="#999"
          value={nome}
          onChangeText={setNome}
        />

        <ThemedText style={styles.label}>Série</ThemedText>
        <TextInput
          style={styles.input}
          placeholder="Ex: 1º Ano"
          placeholderTextColor="#999"
          value={serie}
          onChangeText={setSerie}
        />

        <Pressable
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleCreate}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <ThemedText style={styles.buttonText}>Criar Turma</ThemedText>
          )}
        </Pressable>

        <Pressable style={styles.cancelButton} onPress={() => router.back()}>
          <ThemedText style={styles.cancelText}>Cancelar</ThemedText>
        </Pressable>
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingTop: 60,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 30,
    color: '#ddd',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 12,
    color: '#ddd',
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 16,
    fontSize: 16,
    backgroundColor: '#fff',
    color: '#222',
  },
  button: {
    height: 50,
    backgroundColor: '#4CAF50',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 30,
  },
  buttonDisabled: {
    backgroundColor: '#81C784',
    opacity: 0.7,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  cancelButton: {
    marginTop: 22,
    padding: 16,
    alignItems: 'center',
    backgroundColor: '#383737ff',
    borderRadius: 8,
  },
  cancelText: {
    color: '#ddd',
    fontSize: 16,
  },
});
