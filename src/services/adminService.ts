import { db } from "@/lib/firebase";
import { doc, getDocs, setDoc, deleteDoc, collection } from "firebase/firestore";

export async function getWhitelist(): Promise<string[]> {
  try {
    const querySnapshot = await getDocs(collection(db, "whitelist"));
    const emails: string[] = [];
    querySnapshot.forEach((doc) => {
      emails.push(doc.id);
    });
    return emails.sort();
  } catch (error) {
    console.error("Erro ao buscar whitelist:", error);
    return [];
  }
}

export async function addToWhitelist(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes("@")) throw new Error("E-mail inválido");
  
  await setDoc(doc(db, "whitelist", cleanEmail), { 
    status: "ativo", 
    addedAt: new Date().toISOString(),
    source: "admin_panel"
  });
}

export async function removeFromWhitelist(email: string): Promise<void> {
  await deleteDoc(doc(db, "whitelist", email));
}

export async function addMultipleToWhitelist(emails: string[]): Promise<number> {
  let count = 0;
  // Firebase client SDK não tem um batch grande simples sem limite, 
  // então vamos adicionar sequencialmente ou em Promise.all pequeno para CSV.
  // Como as listas escolares podem ter centenas, faremos em sequência rápida.
  for (const email of emails) {
    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail && cleanEmail.includes("@")) {
      await setDoc(doc(db, "whitelist", cleanEmail), { 
        status: "ativo", 
        addedAt: new Date().toISOString(),
        source: "csv_upload"
      });
      count++;
    }
  }
  return count;
}

// --- Funções de Gestão de Administradores ---

export async function getAdmins(): Promise<string[]> {
  try {
    const querySnapshot = await getDocs(collection(db, "mural_admins"));
    const admins: string[] = [];
    querySnapshot.forEach((doc) => {
      admins.push(doc.id);
    });
    return admins.sort();
  } catch (error) {
    console.error("Erro ao buscar admins:", error);
    return [];
  }
}

export async function addAdmin(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes("@")) throw new Error("E-mail inválido");
  
  await setDoc(doc(db, "mural_admins", cleanEmail), { 
    status: "ativo", 
    addedAt: new Date().toISOString()
  });
}

export async function removeAdmin(email: string): Promise<void> {
  await deleteDoc(doc(db, "mural_admins", email));
}
