import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/auth-context';
import { castVote, getActiveVotingByClassroom, hasUserVoted, listCandidatesByClassroom } from '@/database/operations';
import { User, VotingSession } from '@/database/schema';

export default function VoteScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<VotingSession | null>(null);
  const [candidates, setCandidates] = useState<User[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [alreadyVoted, setAlreadyVoted] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        if (!user || !user.turma_id) {
          Alert.alert('Erro', 'Você não está em uma turma.');
          router.back();
          return;
        }
        const s = await getActiveVotingByClassroom(user.turma_id);
        setSession(s ?? null);
        if (!s) {
          Alert.alert('Votação', 'Não há votação ativa para sua turma.');
          router.back();
          return;
        }
        const list = await listCandidatesByClassroom(user.turma_id);
        // Remover o próprio usuário da lista de candidatos
        const filtered = list.filter((c) => c.id !== user.id);
        setCandidates(filtered);
        const voted = await hasUserVoted(s.id, user.id);
        setAlreadyVoted(voted);
      } catch (e) {
        Alert.alert('Erro', 'Não foi possível carregar a votação.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user]);

  const handleConfirm = async () => {
    if (!user || !session || selected === null) return;
    // Impedir voto em si mesmo
    if (selected === user.id) {
      Alert.alert('Votação', 'Você não pode votar em si mesmo.');
      return;
    }

    try {
      setLoading(true);
      await castVote(session.id, user.id, selected);
      Alert.alert('Voto registrado', 'Seu voto foi computado com sucesso!', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (e: any) {
      const message = String(e?.message || e);
      if (message.includes('UNIQUE') || message.includes('unique')) {
        Alert.alert('Votação', 'Você já votou nesta votação.');
      } else if (message.includes('votar em si mesmo')) {
        Alert.alert('Votação', 'Você não pode votar em si mesmo.');
      } else {
        Alert.alert('Erro', 'Não foi possível registrar seu voto.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <ThemedView style={styles.center}>
        <ActivityIndicator size="large" color="#4CAF50" />
        <ThemedText style={{ marginTop: 12 }}>Carregando...</ThemedText>
      </ThemedView>
    );
  }

  if (!session) return null;

  return (
    <ScrollView style={styles.container}>
      <ThemedView style={styles.content}>
        <ThemedText style={styles.title}>Votar — Sua Turma</ThemedText>
        {alreadyVoted && (
          <ThemedText style={styles.info}>Você já registrou seu voto nesta votação.</ThemedText>
        )}

        {candidates.map((c) => (
          <Pressable
            key={c.id}
            style={[styles.candidate, selected === c.id && styles.candidateSelected]}
            onPress={() => setSelected(c.id)}
            disabled={alreadyVoted}
          >
            <ThemedText style={styles.candidateName}>{c.nome}</ThemedText>
          </Pressable>
        ))}

        <Pressable
          style={[styles.button, (!selected || alreadyVoted) && styles.buttonDisabled]}
          onPress={handleConfirm}
          disabled={!selected || alreadyVoted}
        >
          <ThemedText style={styles.buttonText}>Confirmar voto</ThemedText>
        </Pressable>

        <Pressable style={styles.cancelButton} onPress={() => router.back()}>
          <ThemedText style={styles.cancelText}>Cancelar</ThemedText>
        </Pressable>
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, paddingTop: 60 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 16 },
  info: { marginBottom: 12, color: '#2E7D32' },
  candidate: {
    padding: 14,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    marginBottom: 10,
    backgroundColor: '#fff',
  },
  candidateSelected: { borderColor: '#4CAF50', borderWidth: 2, backgroundColor: '#E8F5E9' },
  candidateName: { fontSize: 16, fontWeight: '600', color: '#222' },
  button: {
    height: 50,
    backgroundColor: '#4CAF50',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  buttonDisabled: { backgroundColor: '#81C784', opacity: 0.7 },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  cancelButton: { marginTop: 12, padding: 16, alignItems: 'center' },
  cancelText: { color: '#666', fontSize: 16 },
});
