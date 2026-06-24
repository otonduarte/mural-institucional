import { initializeApp, getApps, cert } from 'firebase-admin/app';

// Função para formatar as chaves privadas que podem vir com quebras de linha estragadas do .env
const formatPrivateKey = (key: string) => {
  return key.replace(/\\n/g, '\n');
};

export function getFirebaseAdmin() {
  if (!getApps().length) {
    try {
      const serviceAccountStr = process.env.FIREBASE_SERVICE_ACCOUNT;
      if (!serviceAccountStr) {
        throw new Error('FIREBASE_SERVICE_ACCOUNT não configurado no .env.local');
      }

      let serviceAccount;
      try {
        serviceAccount = JSON.parse(serviceAccountStr);
      } catch (e) {
        throw new Error('FIREBASE_SERVICE_ACCOUNT não é um JSON válido. Verifique se copiou corretamente.');
      }

      initializeApp({
        credential: cert({
          projectId: serviceAccount.project_id,
          clientEmail: serviceAccount.client_email,
          privateKey: formatPrivateKey(serviceAccount.private_key),
        }),
      });
    } catch (error) {
      console.error('Erro ao inicializar Firebase Admin:', error);
      throw error;
    }
  }
}
