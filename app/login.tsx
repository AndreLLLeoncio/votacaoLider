import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, TextInput } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/context/auth-context';
import { loginUser } from '@/database/operations';
import { resetDatabase } from '@/database/reset';

export default function LoginScreen() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  const { login } = useAuth();

  const handleReset = async () => {
    Alert.alert(
      'Resetar Banco',
      'ATENÇÃO: Isso vai deletar TODOS os dados e recriar apenas o admin. Continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'RESETAR',
          style: 'destructive',
          onPress: async () => {
            try {
              await resetDatabase();
              Alert.alert('Sucesso', 'Banco resetado!\n\nAdmin criado:\nUsuário: admin\nSenha: admin123');
            } catch (error) {
              Alert.alert('Erro', 'Erro ao resetar banco: ' + error);
              console.error('Erro ao resetar:', error);
            }
          },
        },
      ]
    );
  };

  const handleLogin = async () => {
    if (!username || !password) {
      Alert.alert('Erro', 'Preencha todos os campos');
      return;
    }

    setLoading(true);
    try {
      const user = await loginUser(username, password);
      
      if (user) {
        login(user);
        Alert.alert(
          'Sucesso!',
          `Bem-vindo, ${user.nome}! ${user.tipo === 'admin' ? '(Admin)' : ''}`,
          [
            {
              text: 'OK',
              onPress: () => router.replace('/(tabs)'),
            },
          ]
        );
      } else {
        Alert.alert('Erro', 'Usuário ou senha incorretos');
      }
    } catch (error) {
      Alert.alert('Erro', 'Erro ao fazer login. Tente novamente.');
      console.error('Erro no login:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ThemedView style={styles.content}>
        <ThemedText style={styles.title}>Login</ThemedText>
        <ThemedText style={styles.subtitle}>Sistema de Votação</ThemedText>

        <TextInput
          style={styles.input}
          placeholder="Nome de usuário"
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
        />

        <ThemedView style={styles.passwordContainer}>
          <TextInput
            style={styles.passwordInput}
            placeholder="Senha"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
          />
          <Pressable
            style={styles.eyeButton}
            onPress={() => setShowPassword(!showPassword)}
          >
            <Ionicons 
              name={showPassword ? 'eye' : 'eye-off'} 
              size={24} 
              color="#666" 
            />
          </Pressable>
        </ThemedView>

        <Pressable 
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleLogin}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <ThemedText style={styles.buttonText}>Entrar</ThemedText>
          )}
        </Pressable>

        {/* <Pressable 
          style={styles.resetButton}
          onPress={handleReset}
        >
          <ThemedText style={styles.resetText}>🗑️ Resetar Banco</ThemedText>
        </Pressable> */}

      </ThemedView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    width: '80%',
    maxWidth: 400,
    padding: 20,
  },
  title: {
    padding: 10,
    fontSize: 45,
    height: 65,
    fontWeight: 'bold',
    marginBottom: 0,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 40,
    textAlign: 'center',
    opacity: 0.7,
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingHorizontal: 16,
    marginBottom: 16,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    marginBottom: 16,
    backgroundColor: '#fff',
    paddingRight: 8,
  },
  passwordInput: {
    flex: 1,
    height: 50,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  eyeButton: {
    padding: 8,
  },
  eyeIcon: {
    fontSize: 20,
  },
  button: {
    height: 50,
    backgroundColor: '#4CAF50',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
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
  linkButton: {
    marginTop: 20,
    padding: 12,
    alignItems: 'center',
  },
  linkText: {
    color: '#4CAF50',
    fontSize: 16,
  },
  resetButton: {
    marginTop: 20,
    padding: 12,
    alignItems: 'center',
    backgroundColor: '#ffebee',
    borderRadius: 8,
  },
  resetText: {
    color: '#c62828',
    fontSize: 14,
    fontWeight: '600',
  },
});
