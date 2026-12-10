
import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  SafeAreaView,
  Image,
  Text,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  ActivityIndicator,
  Alert,
} from 'react-native';

import { useRouter } from 'expo-router';
import { RFValue } from 'react-native-responsive-fontsize';
import BackButton from '@/components/BackButton2';
import { signInWithGoogle } from '@/services/googleAuth';

export default function StudentLogin() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);

      const user = await signInWithGoogle();

      // Usuário cancelou a seleção da conta
      if (!user) return;

      // Obtém o primeiro nome da conta Google
      const firstName = user.displayName?.trim().split(/\s+/)[0] || '';

      router.replace({
        pathname: '/Screens/Profile',
        params: { name: firstName },
      });
    } catch (error) {
      console.error('Erro no login Google:', error);

      Alert.alert(
        'Erro',
        'Não foi possível entrar com sua conta Google. Tente novamente.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleContinueWithoutLogin = () => {
    router.replace('/Screens/Hello');
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <SafeAreaView style={styles.rootContainer}>
          <BackButton />

          {/* Logo */}
          <View style={styles.sectionContainer}>
            <View style={styles.logos}>
              <Image
                source={require('@/assets/images/logoinicial.png')}
                style={styles.image2}
              />
            </View>
          </View>

          {/* Caixa de login */}
          <View style={styles.caixa}>
            <Text style={styles.bomDiaText}>Bem-vindo!</Text>

            <Text style={styles.textoInput}>
              Entre com sua conta Google para acessar recursos exclusivos para estudantes.{"\n"}
              Qualquer conta Google pode ser utilizada, não precisa ser institucional do IFPE.
            </Text>

            {/* Botão Google */}
            <TouchableOpacity
              style={[
                styles.botao,
                { backgroundColor: loading ? '#ccc' : '#2A5224' },
              ]}
              onPress={handleGoogleLogin}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <View style={styles.botaoConteudo}>
                  <View style={styles.googleLogoContainer}>
                    <Image
                      source={require('@/assets/images/google-logo.png')}
                      style={styles.googleLogo}
                      resizeMode="contain"
                    />
                  </View>

                  <Text style={styles.botaoText}>Entrar com Google</Text>
                </View>
              )}
            </TouchableOpacity>

            {/* Continuar sem login */}
            <TouchableOpacity
              style={styles.botaoSemLogin}
              onPress={handleContinueWithoutLogin}
              disabled={loading}
            >
              <Text style={styles.botaoSemLoginText}>
                Continuar sem login
              </Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#2A5224',
  },

  sectionContainer: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },

  image2: {
    height: '50%',
    resizeMode: 'contain',
    marginBottom: '25%',
  },

  logos: {
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },

  caixa: {
    width: '100%',
    minHeight: '35%',
    backgroundColor: 'white',
    position: 'absolute',
    bottom: 0,
    padding: '5%',
    justifyContent: 'flex-start',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },

  bomDiaText: {
    fontSize: RFValue(24),
    fontWeight: 'bold',
    alignSelf: 'flex-start',
    marginBottom: '3%',
  },

  textoInput: {
    fontSize: RFValue(15),
    marginBottom: '7%',
    alignSelf: 'flex-start',
  },

  botao: {
    width: '90%',
    minHeight: 50,
    paddingVertical: '3%',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },

  botaoText: {
    color: 'white',
    fontSize: RFValue(14),
    fontWeight: 'bold',
  },

  botaoSemLogin: {
    width: '90%',
    paddingVertical: '4%',
    alignItems: 'center',
    alignSelf: 'center',
    marginTop: '2%',
  },

  botaoSemLoginText: {
    color: '#2A5224',
    fontSize: RFValue(13),
    fontWeight: 'bold',
  },
  botaoConteudo: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 10,
},

googleLogoContainer: {
  width: 28,
  height: 28,
  backgroundColor: '#FFFFFF',
  borderRadius: 5,
  alignItems: 'center',
  justifyContent: 'center',
},

googleLogo: {
  width: 30,
  height: 30,
},
});
