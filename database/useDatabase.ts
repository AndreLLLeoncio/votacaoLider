import { useEffect, useState } from 'react';
import { initDatabase } from './schema';

export function useDatabase() {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    async function initialize() {
      try {
        console.log('Iniciando banco de dados...');
        await initDatabase();
        console.log('Banco de dados inicializado com sucesso!');
        setIsReady(true);
      } catch (err) {
        setError(err as Error);
        console.error('Erro ao inicializar banco de dados:', err);
      }
    }

    initialize();
  }, []);

  return { isReady, error };
}
