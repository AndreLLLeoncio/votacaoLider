import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/auth-context';
import { getActiveVotingByClassroom, getLatestClosedVotingByClassroom, getVotingWinner, hasUserVoted } from '@/database/operations';
import { VotingSession } from '@/database/schema';

export default function HomeScreen() {
  const { user, isAdmin, logout } = useAuth();
  const router = useRouter();
  const [activeVoting, setActiveVoting] = useState<VotingSession | null>(null);
  const [latestWinner, setLatestWinner] = useState<{ nome: string; total: number } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (isAdmin()) {
      router.push('/admin/' as any);
    }
    async function loadVoting() {
      try {
        if (user && user.tipo === 'normal' && user.turma_id) {
          const session = await getActiveVotingByClassroom(user.turma_id);
          setActiveVoting(session ?? null);
          const closed = await getLatestClosedVotingByClassroom(user.turma_id);
          if (closed) {
            const participated = await hasUserVoted(closed.id, user.id);
            if (participated) {
              const winner = await getVotingWinner(closed.id);
              setLatestWinner(winner ? { nome: winner.nome, total: winner.total } : null);
            } else {
              setLatestWinner(null);
            }
          } else {
            setLatestWinner(null);
          }
        } else {
          setActiveVoting(null);
          setLatestWinner(null);
        }
      } catch (e) {
        setActiveVoting(null);
        setLatestWinner(null);
      }
    }
    loadVoting();
  }, [user]);

  return (
    <ScrollView style={styles.container}>
      <ThemedView style={styles.content}>
        <ThemedView style={styles.navbar}>
          <ThemedText style={styles.subtitle}>Sistema de Votação</ThemedText>
          <ThemedView style={styles.menuContainer}>
            <Pressable style={styles.navButton} onPress={() => setMenuOpen(!menuOpen)}>
              <ThemedText style={styles.navButtonText}>⋯</ThemedText>
            </Pressable>
            {menuOpen && (
              <ThemedView style={styles.dropdown}>
                <Pressable style={styles.dropdownItem} onPress={() => {
                  setMenuOpen(false);
                  router.push('/change-password');
                }}>
                  <ThemedText style={styles.dropdownText}>Mudar Senha</ThemedText>
                </Pressable>
                <Pressable style={[styles.dropdownItem, styles.dropdownItemLast]} onPress={() => {
                  Alert.alert('Sair', 'Tem certeza que deseja sair?', [
                    { text: 'Cancelar', style: 'cancel' },
                    {
                      text: 'Sair',
                      style: 'destructive',
                      onPress: () => {
                        logout();
                        router.replace('/login');
                      },
                    },
                  ]);
                }}>
                  <ThemedText style={[styles.dropdownText, styles.dropdownLogout]}>Sair</ThemedText>
                </Pressable>
              </ThemedView>
            )}
          </ThemedView>
        </ThemedView>

        <ThemedText style={styles.title}>Bem-vindo, {user?.nome}!</ThemedText>
      
      
      {activeVoting && (
          <ThemedView style={styles.banner}>
            <ThemedText style={styles.bannerTitle}>Votação aberta na sua turma</ThemedText>
            <ThemedText style={styles.bannerSubtitle}>Participe escolhendo seu líder de sala.</ThemedText>
            <Pressable style={styles.voteButton} onPress={() => router.push('/vote')}>
              <ThemedText style={styles.voteButtonText}>Votar agora</ThemedText>
            </Pressable>
          </ThemedView>
        )}

        {!activeVoting && latestWinner && (
          <ThemedView style={styles.bannerClosed}>
            <ThemedText style={styles.bannerTitle}>Resultado da última votação</ThemedText>
            <ThemedText style={styles.bannerSubtitle}>Vencedor: {latestWinner.nome} — {latestWinner.total} voto(s)</ThemedText>
          </ThemedView>
        )}
      
      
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
  navbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  menuContainer: {
    position: 'relative',
  },
  dropdown: {
    position: 'absolute',
    top: 40,
    right: 0,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 6,
    overflow: 'hidden',
    zIndex: 1000,
    minWidth: 140,
  },
  dropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  dropdownItemLast: {
    borderBottomWidth: 0,
  },
  dropdownText: {
    fontSize: 14,
    color: '#333',
  },
  dropdownLogout: {
    color: '#d32f2f',
    fontWeight: '600',
  },
  banner: {
    backgroundColor: '#E8F5E9',
    borderWidth: 1,
    borderColor: '#4CAF50',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  bannerClosed: {
    backgroundColor: '#E3F2FD',
    borderWidth: 1,
    borderColor: '#2196F3',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  bannerTitle: { fontSize: 16, fontWeight: '700', color: '#2E7D32' },
  bannerSubtitle: { fontSize: 13, color: '#2E7D32', marginTop: 2 },
  voteButton: { marginTop: 10, backgroundColor: '#4CAF50', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 6 },
  voteButtonText: { color: '#fff', fontWeight: '600' },
  navButton: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  navButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 32,
  },
  subtitle: {
    fontSize: 18,
    opacity: 0.9,
    fontWeight: '500',
  },
});
