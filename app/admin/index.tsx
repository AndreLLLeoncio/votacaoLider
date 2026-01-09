import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/auth-context';
import {
  closeVoting,
  getActiveVotingByClassroom,
  getAllClassrooms,
  getVotingResults,
  listAllUsers,
  startVoting
} from '@/database/operations';
import { Classroom, User, VotingSession } from '@/database/schema';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';

export default function AdminScreen() {
  const { user, isAdmin, logout } = useAuth();
  const router = useRouter();
  const [turmas, setTurmas] = useState<Classroom[]>([]);
  const [usuarios, setUsuarios] = useState<User[]>([]);
  const [ativosPorTurma, setAtivosPorTurma] = useState<Record<number, VotingSession | null>>({});
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!isAdmin()) {
      Alert.alert('Acesso Negado', 'Você não tem permissão para acessar esta área');
      router.replace('/(tabs)');
      return;
    }
    loadData();
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => {
    try {
      const [turmasData, usuariosData] = await Promise.all([
        getAllClassrooms(),
        listAllUsers()
      ]);
      setTurmas(turmasData);
      setUsuarios(usuariosData);
      const sessions = await Promise.all(
        turmasData.map(async (t) => ({ id: t.id, session: await getActiveVotingByClassroom(t.id) }))
      );
      const map: Record<number, VotingSession | null> = {};
      sessions.forEach((s) => { map[s.id] = s.session ?? null; });
      setAtivosPorTurma(map);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleLogout = () => {
    Alert.alert('Sair', 'Deseja sair do sistema?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        onPress: () => {
          logout();
          router.replace('/login');
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.container}>
      <ThemedView style={styles.header}>
        <ThemedText style={styles.title}>Painel Administrativo</ThemedText>
        <ThemedText style={styles.subtitle}>Olá, {user?.nome}</ThemedText>
      </ThemedView>

      <ThemedView style={styles.section}>
        <ThemedView style={styles.sectionHeader}>
          <ThemedText style={styles.sectionTitle}>Gerenciar Turmas</ThemedText>
          <Pressable
            style={styles.addButton}
            onPress={() => router.push('/admin/create-classroom')}
          >
            <ThemedText style={styles.addButtonText}>+ Nova Turma</ThemedText>
          </Pressable>
          <Pressable
            style={[styles.addButton, { marginLeft: 8 }]}
            onPress={() => router.push('/admin/votacoes')}
          >
            <ThemedText style={styles.addButtonText}>Votações</ThemedText>
          </Pressable>
        </ThemedView>

        {turmas.length === 0 ? (
          <ThemedText style={styles.emptyText}>Nenhuma turma cadastrada</ThemedText>
        ) : (
          turmas.map((turma) => (
            <ThemedView
              key={turma.id}
              style={styles.card}
            >
              <ThemedText style={styles.cardTitle}>
                {turma.nome} - {turma.serie}
              </ThemedText>

              {ativosPorTurma[turma.id] ? (
                <>
                  <ThemedText style={styles.badgeOpen}>Votação aberta</ThemedText>
                  <ThemedView style={styles.actionsRow}>
                    <Pressable
                      style={[styles.smallButton, styles.buttonDanger]}
                      onPress={async () => {
                        try {
                          await closeVoting(ativosPorTurma[turma.id]!.id);
                          Alert.alert('Votação encerrada', 'A votação foi encerrada com sucesso.');
                          await loadData();
                        } catch (e) {
                          Alert.alert('Erro', 'Não foi possível encerrar a votação.');
                          console.error(e);
                        }
                      }}
                    >
                      <ThemedText style={styles.smallButtonText}>Encerrar</ThemedText>
                    </Pressable>
                    <Pressable
                      style={[styles.smallButton, styles.buttonPrimaryOutline]}
                      onPress={async () => {
                        try {
                          const results = await getVotingResults(ativosPorTurma[turma.id]!.id);
                          if (!results || results.length === 0) {
                            Alert.alert('Resultados', 'Ainda não há votos.');
                            return;
                          }
                          const lines = results.map((r, i) => `${i + 1}. ${r.nome} — ${r.total} voto(s)`);
                          Alert.alert('Parcial', lines.join('\n'));
                        } catch (e) {
                          Alert.alert('Erro', 'Não foi possível obter os resultados.');
                          console.error(e);
                        }
                      }}
                    >
                      <ThemedText style={styles.smallButtonText}>Ver resultado</ThemedText>
                    </Pressable>
                  </ThemedView>
                </>
              ) : (
                <ThemedView style={styles.actionsRow}>
                  <Pressable
                    style={[styles.smallButton, styles.buttonPrimary]}
                    onPress={async () => {
                      try {
                        await startVoting(turma.id, `Eleição de líder — ${turma.nome}`);
                        Alert.alert('Votação aberta', 'Alunos desta turma já podem votar.');
                        await loadData();
                      } catch (e: any) {
                        Alert.alert('Erro', e?.message || 'Não foi possível abrir a votação.');
                        console.error(e);
                      }
                    }}
                  >
                    <ThemedText style={styles.smallButtonText}>Abrir votação</ThemedText>
                  </Pressable>
                </ThemedView>
              )}
            </ThemedView>
          ))
        )}
      </ThemedView>

      <ThemedView style={styles.section}>
        <ThemedView style={styles.sectionHeader}>
          <ThemedText style={styles.sectionTitle}>Gerenciar Usuários</ThemedText>
          <Pressable
            style={styles.addButton}
            onPress={() => router.push('/admin/create-user')}
          >
            <ThemedText style={styles.addButtonText}>+ Novo Usuário</ThemedText>
          </Pressable>
        </ThemedView>

        {usuarios.length === 0 ? (
          <ThemedText style={styles.emptyText}>Nenhum usuário cadastrado</ThemedText>
        ) : (
          usuarios.map((usuario) => (
            <ThemedView key={usuario.id} style={styles.card}>
              <ThemedText style={styles.cardTitle}>{usuario.nome}</ThemedText>
              <ThemedText style={styles.cardSubtitle}>
                {usuario.tipo === 'admin' ? '👨‍💼 Admin' : '👨‍🎓 Aluno'}
                {usuario.turma_id ? ` • Turma ID: ${usuario.turma_id}` : ' • Sem turma'}
              </ThemedText>
            </ThemedView>
          ))
        )}
      </ThemedView>

      <Pressable style={styles.logoutButton} onPress={handleLogout}>
        <ThemedText style={styles.logoutText}>Sair</ThemedText>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 20,
    paddingTop: 60,
    backgroundColor: '#4CAF50',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#fff',
    opacity: 0.9,
  },
  section: {
    padding: 16,
    marginTop: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  addButton: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  addButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  card: {
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#222',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
    backgroundColor: '#fff',
  },
  smallButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    flex: 1,
  },
  smallButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 13,
  },
  buttonPrimary: {
    backgroundColor: '#66BB6A',
  },
  buttonPrimaryOutline: {
    backgroundColor: '#42A5F5',
  },
  buttonDanger: {
    backgroundColor: '#EF5350',
  },
  badgeOpen: {
    marginTop: 8,
    alignSelf: 'flex-start',
    backgroundColor: '#E8F5E9',
    borderColor: '#4CAF50',
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    color: '#2E7D32',
    fontSize: 12,
    fontWeight: '600',
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#666',
    marginTop: 4,
  },
  emptyText: {
    textAlign: 'center',
    color: '#666',
    padding: 20,
    fontSize: 15,
  },
  logoutButton: {
    margin: 16,
    padding: 16,
    backgroundColor: '#f44336',
    borderRadius: 8,
    alignItems: 'center',
     marginBottom: 80,
  },
  logoutText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
