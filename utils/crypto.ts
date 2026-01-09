import * as Crypto from 'expo-crypto';

// Salt fixo para simplificar (em produção, use um salt por usuário)
const SALT = 'votacao_lider_salt_2026';

export async function hashPassword(password: string): Promise<string> {
  console.log('Hasheando senha:', password);
  // Combinar senha com salt antes de fazer hash
  const saltedPassword = password + SALT;
  const hash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    saltedPassword
  );
  console.log('Hash gerado:', hash);
  return hash;
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  try {
    console.log('Comparando senha...');
    console.log('Senha fornecida:', password);
    console.log('Hash no banco:', hash);
    
    // Gerar hash da senha fornecida
    const passwordHash = await hashPassword(password);
    
    // Comparar os hashes
    const result = passwordHash === hash;
    console.log('Resultado da comparação:', result);
    return result;
  } catch (error) {
    console.error('Erro ao comparar senha:', error);
    return false;
  }
}
