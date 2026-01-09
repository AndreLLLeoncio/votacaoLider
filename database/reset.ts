import * as FileSystem from 'expo-file-system/legacy';
import { initDatabase } from './schema';

// Importar a variável de instância (vamos criar uma função para resetá-la)
let clearDatabaseInstance: (() => void) | null = null;

export function registerClearInstance(clearFn: () => void) {
  clearDatabaseInstance = clearFn;
}

export async function resetDatabase(): Promise<void> {
  try {
    // Limpar a instância em memória
    if (clearDatabaseInstance) {
      clearDatabaseInstance();
    }
    
    const dbPath = `${FileSystem.documentDirectory}SQLite/votacao.db`;
    
    // Verificar se o arquivo existe
    const fileInfo = await FileSystem.getInfoAsync(dbPath);
    
    if (fileInfo.exists) {
      // Deletar o banco de dados
      await FileSystem.deleteAsync(dbPath);
      console.log('Banco de dados deletado');
    }
    
    // Reinicializar o banco
    await initDatabase();
    console.log('Banco de dados recriado com sucesso');
  } catch (error) {
    console.error('Erro ao resetar banco:', error);
    throw error;
  }
}
