import { hashPassword } from '@/utils/crypto';
import * as SQLite from 'expo-sqlite';
import { registerClearInstance } from './reset';

const DB_NAME = 'votacao.db';

let databaseInstance: SQLite.SQLiteDatabase | null = null;

// Registrar função para limpar instância
registerClearInstance(() => {
  databaseInstance = null;
});

export interface User {
  id: number;
  nome: string;
  senha: string;
  tipo: 'normal' | 'admin';
  turma_id: number | null;
}

export interface Classroom {
  id: number;
  nome: string;
  serie: string;
  professor_id: number;
}

export interface VotingSession {
  id: number;
  turma_id: number;
  status: 'open' | 'closed';
  titulo: string | null;
  created_at: string;
  closed_at: string | null;
}

export interface Vote {
  id: number;
  votacao_id: number;
  eleitor_id: number;
  candidato_id: number;
  created_at: string;
}

export async function initDatabase() {
  const db = await SQLite.openDatabaseAsync(DB_NAME, {
    enableChangeListener: true,
  });
  
  databaseInstance = db;

  // Criar tabela de turmas
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS turmas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      serie TEXT NOT NULL,
      professor_id INTEGER,
      FOREIGN KEY (professor_id) REFERENCES usuarios(id)
    );
  `);

  // Criar tabela de usuários
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      senha TEXT NOT NULL,
      tipo TEXT NOT NULL CHECK(tipo IN ('normal', 'admin')),
      turma_id INTEGER,
      FOREIGN KEY (turma_id) REFERENCES turmas(id)
    );
  `);

  // Criar índices para melhor performance
  await db.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_usuarios_nome ON usuarios(nome);
    CREATE INDEX IF NOT EXISTS idx_usuarios_turma ON usuarios(turma_id);
    CREATE INDEX IF NOT EXISTS idx_turmas_professor ON turmas(professor_id);
  `);

  // Tabela de votações (uma votação por turma por vez)
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS votacoes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      turma_id INTEGER NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('open','closed')) DEFAULT 'open',
      titulo TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      closed_at TEXT,
      FOREIGN KEY (turma_id) REFERENCES turmas(id)
    );
  `);

  // Tabela de votos (um voto por eleitor em cada votação)
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS votos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      votacao_id INTEGER NOT NULL,
      eleitor_id INTEGER NOT NULL,
      candidato_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (votacao_id) REFERENCES votacoes(id),
      FOREIGN KEY (eleitor_id) REFERENCES usuarios(id),
      FOREIGN KEY (candidato_id) REFERENCES usuarios(id),
      UNIQUE (votacao_id, eleitor_id)
    );
  `);

  // Índices para votações e votos
  await db.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_votacoes_turma ON votacoes(turma_id);
    CREATE INDEX IF NOT EXISTS idx_votos_votacao ON votos(votacao_id);
    CREATE INDEX IF NOT EXISTS idx_votos_candidato ON votos(candidato_id);
  `);

  // Inserir dados iniciais (admin padrão) se não existir
  const result = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM usuarios WHERE tipo = "admin"');
  
  console.log('Verificando admin existente:', result);
  
  if (result && result.count === 0) {
    console.log('Criando admin pela primeira vez...');
    // Criar admin padrão com senha hasheada
    const hashedPassword = await hashPassword('admin123');
    console.log('Hash criado, inserindo no banco...');
    await db.runAsync(
      'INSERT INTO usuarios (nome, senha, tipo, turma_id) VALUES (?, ?, ?, ?)',
      ['admin', hashedPassword, 'admin', null]
    );
    console.log('Usuário admin padrão criado: admin/admin123');
  } else {
    console.log('Admin já existe, não criando novamente');
  }

  return db;
}

export async function getDatabase() {
  // Garantir inicialização completa (tabelas, índices e admin)
  if (!databaseInstance) {
    await initDatabase();
  }
  return databaseInstance as SQLite.SQLiteDatabase;
}
