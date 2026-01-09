import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, TextInput } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { createUser, getAllClassrooms } from '@/database/operations';
import { Classroom } from '@/database/schema';

export default function CreateUserScreen() {
  const [nome, setNome] = useState('');
  const [tipo, setTipo] = useState<'normal' | 'admin'>('normal');
  const [turmas, setTurmas] = useState<Classroom[]>([]);
  const [turmaSelecionada, setTurmaSelecionada] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    loadTurmas();
  }, []);

  const loadTurmas = async () => {
    const data = await getAllClassrooms();
    setTurmas(data);
  };

  const handleCreate = async () => {
    console.log('=== INICIANDO CRIAÇÃO DE USUÁRIO ===');
    console.log('Nome:', nome);
    console.log('Tipo:', tipo);
    console.log('Turma selecionada:', turmaSelecionada);
    
    if (!nome) {
      console.log('ERRO: Nome vazio');
      Alert.alert('Erro', 'Preencha o nome do usuário');
      return;
    }

    setLoading(true);
    try {
      const senhapadrao = 'mudar321';
      console.log('Senha padrão:', senhapadrao);
      console.log('Chamando createUser...');
      
      const userId = await createUser(nome, senhapadrao, tipo, turmaSelecionada);
      console.log('Usuário criado com ID:', userId);
      
      Alert.alert('Sucesso!', 'Usuário criado com senha padrão: mudar321\n\nO usuário pode alterar a senha após o primeiro login.', [
        {
          text: 'OK',
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      console.error('ERRO AO CRIAR USUÁRIO:', error);
      Alert.alert('Erro', 'Erro ao criar usuário. Tente novamente.');
    } finally {
      setLoading(false);
      console.log('=== FIM DA CRIAÇÃO ===');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <ThemedView style={styles.content}>
        <ThemedText style={styles.title}>Novo Usuário</ThemedText>

        <ThemedText style={styles.label}>Nome Completo</ThemedText>
        <TextInput
          style={styles.input}
          placeholder="Digite o nome"
          placeholderTextColor="#999"
          value={nome}
          onChangeText={setNome}
          autoCapitalize="words"
        />

        <ThemedView style={styles.infoBox}>
          <ThemedText style={styles.infoText}>
            ℹ️ Senha padrão: mudar321
          </ThemedText>
          <ThemedText style={styles.infoSubtext}>
            O usuário poderá alterar após o primeiro login
          </ThemedText>
        </ThemedView>

        <ThemedText style={styles.label}>Tipo de Usuário</ThemedText>
        <ThemedView style={styles.tipoContainer}>
          <Pressable
            style={[styles.tipoOption, tipo === 'normal' && styles.tipoSelected]}
            onPress={() => setTipo('normal')}
          >
            <ThemedText style={styles.tipoText}>Aluno</ThemedText>
          </Pressable>

          <Pressable
            style={[styles.tipoOption, tipo === 'admin' && styles.tipoSelected]}
            onPress={() => setTipo('admin')}
          >
            <ThemedText style={styles.tipoText}>Professor/Admin</ThemedText>
          </Pressable>
        </ThemedView>

        {tipo === 'normal' && (
          <>
            <ThemedText style={styles.label}>Turma</ThemedText>
            <ThemedView style={styles.turmasContainer}>
              <Pressable
                style={[
                  styles.turmaOption,
                  turmaSelecionada === null && styles.turmaSelected,
                ]}
                onPress={() => setTurmaSelecionada(null)}
              >
                <ThemedText style={styles.turmaText}>Sem turma</ThemedText>
              </Pressable>

              {turmas.map((turma) => (
                <Pressable
                  key={turma.id}
                  style={[
                    styles.turmaOption,
                    turmaSelecionada === turma.id && styles.turmaSelected,
                  ]}
                  onPress={() => setTurmaSelecionada(turma.id)}
                >
                  <ThemedText style={styles.turmaText}>
                    {turma.nome} - {turma.serie}
                  </ThemedText>
                </Pressable>
              ))}
            </ThemedView>
          </>
        )}

        <Pressable
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleCreate}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <ThemedText style={styles.buttonText}>Criar Usuário</ThemedText>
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
  infoBox: {
    backgroundColor: '#E3F2FD',
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#2196F3',
  },
  infoText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1976D2',
    marginBottom: 4,
  },
  infoSubtext: {
    fontSize: 12,
    color: '#555',
  },
  tipoContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  tipoOption: {
    flex: 1,
    padding: 12,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  tipoSelected: {
    backgroundColor: '#E8F5E9',
    borderColor: '#4CAF50',
    borderWidth: 2,
  },
  tipoText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#222',
  },
  turmasContainer: {
    marginBottom: 20,
  },
  turmaOption: {
    padding: 12,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: '#fff',
  },
  turmaSelected: {
    backgroundColor: '#E8F5E9',
    borderColor: '#4CAF50',
    borderWidth: 2,
  },
  turmaText: {
    fontSize: 14,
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
    backgroundColor: '#525151ff',
    borderRadius: 8,
  },
  cancelText: {
    color: '#fffdfdff',
    fontSize: 16,
    fontWeight: '600',
  },
});
