import { comparePassword, hashPassword } from '@/utils/crypto';
import { Classroom, getDatabase, User, VotingSession } from './schema';

// ========== DEBUG ==========

export async function listAllUsers(): Promise<User[]> {
  const db = await getDatabase();
  const users = await db.getAllAsync<User>('SELECT * FROM usuarios');
  console.log('Todos os usuários no banco:', users);
  return users;
}

export async function resetAdminPassword(): Promise<void> {
  const db = await getDatabase();
  const hashedPassword = await hashPassword('admin123');
  await db.runAsync(
    'UPDATE usuarios SET senha = ? WHERE nome = "admin"',
    [hashedPassword]
  );
  console.log('Senha do admin resetada para: admin123');
}

// ========== USUÁRIOS ==========

export async function loginUser(nome: string, senha: string): Promise<User | null> {
  const db = await getDatabase();
  
  console.log('Tentando login com:', nome);
  
  const user = await db.getFirstAsync<User>(
    'SELECT * FROM usuarios WHERE nome = ?',
    [nome]
  );
  
  console.log('Usuário encontrado:', user ? 'Sim' : 'Não');
  
  if (!user) {
    return null;
  }
  
  // Verificar senha com bcrypt
  console.log('Verificando senha...');
  const isPasswordValid = await comparePassword(senha, user.senha);
  console.log('Senha válida:', isPasswordValid);
  
  return isPasswordValid ? user : null;
}

export async function createUser(
  nome: string,
  senha: string,
  tipo: 'normal' | 'admin',
  turma_id: number | null
): Promise<number> {
  console.log('=== createUser - OPERATIONS ===');
  console.log('Params:', { nome, senha, tipo, turma_id });
  
  const db = await getDatabase();
  console.log('Database obtida');
  
  // Hashear senha antes de salvar
  console.log('Hasheando senha...');
  const hashedPassword = await hashPassword(senha);
  console.log('Senha hasheada');
  
  console.log('Inserindo no banco...');
  const result = await db.runAsync(
    'INSERT INTO usuarios (nome, senha, tipo, turma_id) VALUES (?, ?, ?, ?)',
    [nome, hashedPassword, tipo, turma_id]
  );
  console.log('Insert executado. ID:', result.lastInsertRowId);
  return result.lastInsertRowId;
}

export async function getUserById(id: number): Promise<User | null> {
  const db = await getDatabase();
  const user = await db.getFirstAsync<User>(
    'SELECT * FROM usuarios WHERE id = ?',
    [id]
  );
  return user || null;
}

export async function getUsersByClassroom(turma_id: number): Promise<User[]> {
  const db = await getDatabase();
  const users = await db.getAllAsync<User>(
    'SELECT * FROM usuarios WHERE turma_id = ? AND tipo = "normal"',
    [turma_id]
  );
  return users;
}

// Alterar senha do usuário autenticado
export async function changeUserPassword(
  userId: number,
  oldPassword: string,
  newPassword: string
): Promise<boolean> {
  console.log('=== changeUserPassword - OPERATIONS ===');
  console.log('UserId:', userId);

  const db = await getDatabase();
  const user = await db.getFirstAsync<User>(
    'SELECT * FROM usuarios WHERE id = ?',
    [userId]
  );

  if (!user) {
    console.error('Usuário não encontrado');
    return false;
  }

  // Validar senha atual
  const isValid = await comparePassword(oldPassword, user.senha);
  if (!isValid) {
    console.warn('Senha atual incorreta');
    return false;
  }

  // Gerar novo hash
  const newHash = await hashPassword(newPassword);
  await db.runAsync('UPDATE usuarios SET senha = ? WHERE id = ?', [newHash, userId]);
  console.log('Senha atualizada com sucesso');
  return true;
}

export async function updateUser(
  id: number,
  nome: string,
  senha: string,
  turma_id: number | null
): Promise<void> {
  const db = await getDatabase();
  
  // Hashear nova senha antes de atualizar
  const hashedPassword = await hashPassword(senha);
  
  await db.runAsync(
    'UPDATE usuarios SET nome = ?, senha = ?, turma_id = ? WHERE id = ?',
    [nome, hashedPassword, turma_id, id]
  );
}

export async function deleteUser(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM usuarios WHERE id = ?', [id]);
}

// ========== TURMAS ==========

export async function createClassroom(
  nome: string,
  serie: string,
  professor_id: number
): Promise<number> {
  const db = await getDatabase();
  const result = await db.runAsync(
    'INSERT INTO turmas (nome, serie, professor_id) VALUES (?, ?, ?)',
    [nome, serie, professor_id]
  );
  return result.lastInsertRowId;
}

export async function getAllClassrooms(): Promise<Classroom[]> {
  const db = await getDatabase();
  const classrooms = await db.getAllAsync<Classroom>('SELECT * FROM turmas');
  return classrooms;
}

export async function getClassroomById(id: number): Promise<Classroom | null> {
  const db = await getDatabase();
  const classroom = await db.getFirstAsync<Classroom>(
    'SELECT * FROM turmas WHERE id = ?',
    [id]
  );
  return classroom || null;
}

export async function getClassroomsByProfessor(professor_id: number): Promise<Classroom[]> {
  const db = await getDatabase();
  const classrooms = await db.getAllAsync<Classroom>(
    'SELECT * FROM turmas WHERE professor_id = ?',
    [professor_id]
  );
  return classrooms;
}

export async function updateClassroom(
  id: number,
  nome: string,
  serie: string
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE turmas SET nome = ?, serie = ? WHERE id = ?',
    [nome, serie, id]
  );
}

export async function deleteClassroom(id: number): Promise<void> {
  const db = await getDatabase();
  // Remover referências de usuários primeiro
  await db.runAsync('UPDATE usuarios SET turma_id = NULL WHERE turma_id = ?', [id]);
  // Deletar a turma
  await db.runAsync('DELETE FROM turmas WHERE id = ?', [id]);
}

// ========== VOTAÇÃO ==========

export async function startVoting(turma_id: number, titulo?: string): Promise<number> {
  console.log('=== startVoting === turma:', turma_id, 'titulo:', titulo);
  const db = await getDatabase();
  // Garantir que não exista votação aberta para a turma
  const active = await db.getFirstAsync<VotingSession>(
    'SELECT * FROM votacoes WHERE turma_id = ? AND status = "open"',
    [turma_id]
  );
  if (active) {
    throw new Error('Já existe uma votação aberta para esta turma');
  }
  const result = await db.runAsync(
    'INSERT INTO votacoes (turma_id, status, titulo) VALUES (?, "open", ?)',
    [turma_id, titulo ?? null]
  );
  console.log('Votação iniciada. ID:', result.lastInsertRowId);
  return result.lastInsertRowId;
}

export async function getActiveVotingByClassroom(turma_id: number): Promise<VotingSession | null> {
  const db = await getDatabase();
  const session = await db.getFirstAsync<VotingSession>(
    'SELECT * FROM votacoes WHERE turma_id = ? AND status = "open" ORDER BY id DESC LIMIT 1',
    [turma_id]
  );
  return session ?? null;
}

export async function listCandidatesByClassroom(turma_id: number): Promise<User[]> {
  const db = await getDatabase();
  const users = await db.getAllAsync<User>(
    'SELECT * FROM usuarios WHERE turma_id = ? AND tipo = "normal"',
    [turma_id]
  );
  return users;
}

export async function castVote(votacao_id: number, eleitor_id: number, candidato_id: number): Promise<void> {
  console.log('=== castVote ===', { votacao_id, eleitor_id, candidato_id });
  const db = await getDatabase();

  // Checar votação aberta
  const session = await db.getFirstAsync<VotingSession>(
    'SELECT * FROM votacoes WHERE id = ?',
    [votacao_id]
  );
  if (!session) throw new Error('Votação não encontrada');
  if (session.status !== 'open') throw new Error('Votação encerrada');

  // Buscar usuários
  const eleitor = await db.getFirstAsync<User>('SELECT * FROM usuarios WHERE id = ?', [eleitor_id]);
  const candidato = await db.getFirstAsync<User>('SELECT * FROM usuarios WHERE id = ?', [candidato_id]);
  if (!eleitor || !candidato) throw new Error('Eleitor ou candidato inválido');

  // Garantir que ambos pertencem à turma da votação
  if (eleitor.turma_id !== session.turma_id || candidato.turma_id !== session.turma_id) {
    throw new Error('Eleitor e candidato devem pertencer à mesma turma da votação');
  }

  // Impedir voto no próprio usuário (opcional)
  if (eleitor_id === candidato_id) {
    throw new Error('Não é permitido votar em si mesmo');
  }

  // Inserir voto (UNIQUE no banco garante 1 voto por eleitor)
  await db.runAsync(
    'INSERT INTO votos (votacao_id, eleitor_id, candidato_id) VALUES (?, ?, ?)',
    [votacao_id, eleitor_id, candidato_id]
  );
}

export async function getVotingResults(votacao_id: number): Promise<Array<{ candidato_id: number; nome: string; total: number }>> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ candidato_id: number; total: number; nome: string }>(
    `SELECT v.candidato_id as candidato_id, u.nome as nome, COUNT(*) as total
     FROM votos v
     JOIN usuarios u ON u.id = v.candidato_id
     WHERE v.votacao_id = ?
     GROUP BY v.candidato_id
     ORDER BY total DESC, nome ASC`,
    [votacao_id]
  );
  return rows;
}

export async function closeVoting(votacao_id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE votacoes SET status = 'closed', closed_at = datetime('now') WHERE id = ?`,
    [votacao_id]
  );
}

export async function listVotingsByClassroom(turma_id: number): Promise<VotingSession[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<VotingSession>(
    'SELECT * FROM votacoes WHERE turma_id = ? ORDER BY id DESC',
    [turma_id]
  );
  return rows;
}

export async function hasUserVoted(votacao_id: number, eleitor_id: number): Promise<boolean> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM votos WHERE votacao_id = ? AND eleitor_id = ?',
    [votacao_id, eleitor_id]
  );
  return (row?.count ?? 0) > 0;
}

export async function getLatestClosedVotingByClassroom(turma_id: number): Promise<VotingSession | null> {
  const db = await getDatabase();
  const session = await db.getFirstAsync<VotingSession>(
    `SELECT * FROM votacoes WHERE turma_id = ? AND status = 'closed' ORDER BY id DESC LIMIT 1`,
    [turma_id]
  );
  return session ?? null;
}

export async function getVotingWinner(votacao_id: number): Promise<{ candidato_id: number; nome: string; total: number } | null> {
  const results = await getVotingResults(votacao_id);
  if (!results || results.length === 0) return null;
  return results[0];
}
