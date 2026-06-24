require('dotenv').config({ path: '.env.local' });
const { getFirebaseAdmin } = require('./src/lib/firebaseAdmin.ts');

try {
  console.log("Variável carregada:", process.env.FIREBASE_SERVICE_ACCOUNT ? "Sim" : "Não");
  
  // Como é ts, não podemos fazer require direto sem ts-node, vamos ler o arquivo env e testar o parse
  const serviceAccountStr = process.env.FIREBASE_SERVICE_ACCOUNT;
  let serviceAccount = JSON.parse(serviceAccountStr);
  console.log("Parse bem sucedido. Project ID:", serviceAccount.project_id);
} catch (e) {
  console.error("Erro:", e.message);
}
