import { NextResponse } from 'next/server';
import { getFirebaseAdmin } from '@/lib/firebaseAdmin';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

export async function GET(request: Request) {
  try {
    // Pegar o token de autenticação do header
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Acesso não autorizado' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    getFirebaseAdmin(); // Garante a inicialização
    
    // Verificar quem está pedindo
    let decodedToken;
    try {
      decodedToken = await getAuth().verifyIdToken(token);
    } catch (e) {
      return NextResponse.json({ error: 'Token inválido ou expirado' }, { status: 401 });
    }

    const email = decodedToken.email?.toLowerCase();
    if (!email) {
      return NextResponse.json({ error: 'Usuário não tem e-mail válido' }, { status: 403 });
    }

    // Aqui podemos verificar se o email é admin. 
    // Para ser seguro, teríamos que checar no Firestore ou SUPER_ADMINS, mas 
    // como a página é protegida pelo front-end, isso é uma camada extra.
    // Vamos garantir a segurança buscando os admins dinâmicos do Firestore.
    const db = getFirestore();
    const adminDoc = await db.collection('mural_settings').doc('admin_config').get();
    const dynamicAdmins = adminDoc.exists ? (adminDoc.data()?.admins || []) : [];
    
    // Lista fixa de Super Admins da aplicação (temos que espelhar a do front-end)
    const SUPER_ADMINS = ['daniellasillva@rioeduca.net', 'marcellaribeiro@rioeduca.net', 'otonduarte@rioeduca.net'];
    
    if (!SUPER_ADMINS.includes(email) && !dynamicAdmins.includes(email)) {
      return NextResponse.json({ error: 'Acesso negado. Apenas administradores podem exportar dados.' }, { status: 403 });
    }

    // Pega todos os usuários do Firebase Auth
    const listUsersResult = await getAuth().listUsers(1000); // 1000 é o máximo por página
    const authUsers = listUsersResult.users;

    // Pega os Nomes Completos da coleção users no Firestore
    const usersSnapshot = await db.collection('users').get();
    const firestoreUsers = new Map();
    usersSnapshot.forEach(doc => {
      firestoreUsers.set(doc.id, doc.data());
    });

    // Monta o CSV
    let csv = '\uFEFF'; // BOM para o Excel ler acentos no CSV
    csv += 'Email;Nome Completo;Nome na Plataforma;Data de Cadastro\n';

    authUsers.forEach(userRecord => {
      const dbUser = firestoreUsers.get(userRecord.uid) || {};
      
      const userEmail = userRecord.email || '';
      const fullName = dbUser.fullName || '';
      const platformName = userRecord.displayName || dbUser.displayName || '';
      const createdAt = new Date(userRecord.metadata.creationTime || Date.now()).toLocaleDateString('pt-BR');

      // Escapa aspas para o CSV
      const safeEmail = `"${userEmail.replace(/"/g, '""')}"`;
      const safeFullName = `"${fullName.replace(/"/g, '""')}"`;
      const safePlatformName = `"${platformName.replace(/"/g, '""')}"`;
      
      csv += `${safeEmail};${safeFullName};${safePlatformName};${createdAt}\n`;
    });

    // Retorna como um arquivo de download
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="usuarios_programa_presenca.csv"'
      }
    });

  } catch (error: any) {
    console.error('Erro na exportação de usuários:', error);
    return NextResponse.json({ error: 'Erro interno ao gerar arquivo', details: error.message }, { status: 500 });
  }
}
