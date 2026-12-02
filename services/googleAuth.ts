
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithCredential,
  signOut,
} from '@react-native-firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
} from '@react-native-firebase/firestore';

async function saveGoogleProfile(user: any) {
  const db = getFirestore();
  const profileRef = doc(db, 'profiles', user.uid);

  const snapshot = await getDoc(profileRef);

  const profileData = {
    name: user.displayName || '',
    email: user.email || '',
    photoURL: user.photoURL || null,
    updatedAt: new Date(),

    ...(!snapshot.exists
      ? {
        displayName:
          user.displayName?.trim().split(/\s+/)[0] || 'Estudante',
        enrollment: '',
        course: '',
        period: '',
        shift: '',
        birthDate: '',
        sex: 'Prefiro não informar',
        phone: '',
        avatar: 'google',
        preferences: {
          academicNotifications: true,
          eventNotifications: true,
          opportunityNotifications: true,
        },
        createdAt: new Date(),
      }
      : {}),
  };

  await setDoc(profileRef, profileData, { merge: true });
  
  await AsyncStorage.setItem(
    'userName',
    user.displayName?.trim().split(/\s+/)[0] || 'Estudante'
  );

  console.log('✅ Perfil Google registrado no Firestore:', user.uid);
}

// Web Client ID obtido do google-services.json
const WEB_CLIENT_ID =
  '960095233739-3eb6pc2ik7slktrgs3a2j47msr66cfpl.apps.googleusercontent.com';

let isConfigured = false;

function configureGoogleSignIn() {
  if (isConfigured) return;

  GoogleSignin.configure({
    webClientId: WEB_CLIENT_ID,
  });

  isConfigured = true;
}

export async function signInWithGoogle() {
  try {
    // Configura o Google Sign-In
    configureGoogleSignIn();

    // Verifica os serviços do Google Play
    await GoogleSignin.hasPlayServices({
      showPlayServicesUpdateDialog: true,
    });

    // Abre a seleção de contas Google
    const response = await GoogleSignin.signIn();

    // Usuário cancelou o login
    if (response.type === 'cancelled') {
      return null;
    }

    // Obtém o token de autenticação
    const idToken = response.data.idToken;

    if (!idToken) {
      throw new Error('Não foi possível obter o ID Token do Google.');
    }

    const authInstance = getAuth();

    const credential = GoogleAuthProvider.credential(idToken);

    const userCredential = await signInWithCredential(
      authInstance,
      credential
    );

    const user = userCredential.user;

    // Registra ou atualiza o perfil no Firestore
    await saveGoogleProfile(user);

    return user;
  } catch (error) {
    console.error('[Google Auth] Erro no login:', error);
    throw error;
  }
}

export async function signOutGoogle() {
  try {
    // Garante que o Google Sign-In esteja configurado
    configureGoogleSignIn();

    // Encerra a sessão Google
    await GoogleSignin.signOut();

    // Encerra a sessão Firebase
    const authInstance = getAuth();
    await signOut(authInstance);

    console.log('[Google Auth] Logout realizado com sucesso.');

  } catch (error) {
    console.error('[Google Auth] Erro ao sair:', error);
    throw error;
  }
}
