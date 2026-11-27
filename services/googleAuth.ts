
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithCredential,
  signOut,
} from '@react-native-firebase/auth';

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

    return userCredential.user;
  } catch (error) {
    console.error('[Google Auth] Erro no login:', error);
    throw error;
  }
}

export async function signOutGoogle() {
  try {
    const authInstance = getAuth();

    await signOut(authInstance);
    await GoogleSignin.signOut();
  } catch (error) {
    console.error('[Google Auth] Erro ao sair:', error);
    throw error;
  }
}
