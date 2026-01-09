import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/auth-context';
import { getAllClassrooms, getVotingWinner, listVotingsByClassroom } from '@/database/operations';
import { VotingSession } from '@/database/schema';

export default function AdminVotacoesScreen() {
  const { isAdmin } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<Array<{ session: VotingSession; turmaNome: string; winnerName: string | null; total: number | null }>>([]);

  useEffect(() => {
    async function load() {
      try {
        const turmas = await getAllClassrooms();
        const allSessions: Array<{ session: VotingSession; turmaNome: string; winnerName: string | null; total: number | null }> = [];
        
        for (const t of turmas) {
          const sessions = await listVotingsByClassroom(t.id);
          const closedSessions = sessions.filter((s) => s.status === 'closed');
          
          for (const s of closedSessions) {
            const w = await getVotingWinner(s.id);
            allSessions.push({
              session: s,
              turmaNome: `${t.nome} — ${t.serie}`,
              winnerName: w?.nome ?? null,
              total: w?.total ?? null,
            });
          }
        }
        
        setItems(allSessions);
      } catch (e) {
        Alert.alert('Erro', 'Não foi possível carregar as votações.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (!isAdmin()) {
    return (
      <ThemedView style={styles.center}>
        <ThemedText>Sem permissão</ThemedText>
      </ThemedView>
    );
  }

  if (loading) {
    return (
      <ThemedView style={styles.center}>
        <ActivityIndicator size="large" color="#4CAF50" />
        <ThemedText style={{ marginTop: 12 }}>Carregando...</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <ThemedView style={styles.content}>
        <ThemedText style={styles.title}>Votações Realizadas</ThemedText>
        {items.length === 0 && (
          <ThemedText style={styles.empty}>Nenhuma votação encerrada.</ThemedText>
        )}

        {items.map(({ session, turmaNome, winnerName, total }) => (
          <ThemedView key={session.id} style={styles.sessionCard}>
            <ThemedText style={styles.turmaName}>{turmaNome}</ThemedText>
            <ThemedText style={styles.sessionLine}>
              Votação #{session.id} • Encerrada
            </ThemedText>
            <ThemedText style={styles.sessionSub}>
              Criada: {new Date(session.created_at).toLocaleString('pt-BR')}
            </ThemedText>
            <ThemedText style={styles.sessionSub}>
              Encerrada: {session.closed_at ? new Date(session.closed_at).toLocaleString('pt-BR') : '—'}
            </ThemedText>
            <ThemedText style={styles.winnerLine}>
              Vencedor: {winnerName ?? '—'}{total != null ? ` • ${total} voto(s)` : ''}
            </ThemedText>
          </ThemedView>
        ))}

        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <ThemedText style={styles.backText}>Voltar</ThemedText>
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
  turmaName: { fontSize: 16, fontWeight: '700', color: '#4CAF50', marginBottom: 4 },
  turmaBlock: { marginBottom: 16 },
  turmaTitle: { fontSize: 16, fontWeight: '700', color: '#222', marginBottom: 8 },
  sessionCard: { padding: 12, borderWidth: 1, borderColor: '#ddd', borderRadius: 8, backgroundColor: '#fff', marginBottom: 8 },
  sessionLine: { fontSize: 14, fontWeight: '600', color: '#222' },
  sessionSub: { fontSize: 12, color: '#666', marginTop: 2 },
  winnerLine: { fontSize: 13, color: '#2E7D32', marginTop: 4, fontWeight: '600' },
  empty: { fontSize: 13, color: '#666' },
  backButton: { marginTop: 12, padding: 14, borderRadius: 8, backgroundColor: '#4CAF50', alignItems: 'center' },
  backText: { color: '#fff', fontWeight: '600' },
});
