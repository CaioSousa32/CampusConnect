import React, { useState, useEffect } from 'react';
import {
  View, StyleSheet, SafeAreaView, Image, Text, TextInput, TouchableOpacity,
  KeyboardAvoidingView, TouchableWithoutFeedback, Keyboard
} from 'react-native';
import BackButton from "@/components/BackButton2";
import { useRouter, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { RFValue } from 'react-native-responsive-fontsize';

export default function Hello() {
  const [name, setName] = useState('');
  const router = useRouter();
  const params = useLocalSearchParams<{ name?: string }>();

  useEffect(() => {
    if (params.name) {
      setName(params.name);
    }
  }, [params.name]);

  const handleEnter = async () => {
    const trimmedName = name.trim();

    if (!trimmedName) return;

    try {
      console.log(`Nome enviado: ${trimmedName}`);

      await AsyncStorage.setItem('userName', trimmedName);
      await AsyncStorage.setItem('hasCompletedOnboarding', 'true');

      router.replace({
        pathname: '/Screens/Home',
        params: { name: trimmedName },
      });
    } catch (error) {
      console.error('Erro ao salvar nome:', error);
    }
  };

  const getGreeting = () => {
    const hours = new Date().getHours();
    if (hours < 12) return "Bom dia!";
    else if (hours < 18) return "Boa tarde!";
    else return "Boa noite!";
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <KeyboardAvoidingView style={{ flex: 1 }}>
        <SafeAreaView style={styles.rootContainer}>
          <View style={styles.sectionContainer}>
            <Image source={require('@/assets/images/fundo.png')} style={styles.imagef} />
            <View style={styles.logos}>
              <Image source={require('@/assets/images/logoCCinicial.gif')} style={styles.image2} />
            </View>
          </View>

          <View style={styles.caixa}>
            <Text style={styles.bomDiaText}>{getGreeting()}</Text>
            <Text style={styles.textoInput}>Como você quer ser chamado?</Text>

            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Digite seu nome"
            />
            <TouchableOpacity
              style={[
                styles.botao,
                { backgroundColor: name.trim() ? '#2A5A06' : '#ccc' },
              ]}
              onPress={handleEnter}
              disabled={!name.trim()}
            >
              <Text style={styles.botaoText}>Entrar</Text>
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
    backgroundColor: '#fff'
  },
  imagef: {
    width: '100%',
    height: '100%',
    position: 'absolute',
    top: 0,
    left: 0
  },
  image2: {
    height: 250,
    resizeMode: 'contain',
    marginBottom: '30%'
  },
  logos: {
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    resizeMode: 'contain'
  },
  sectionContainer: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center'
  },
  caixa: {
    width: '100%',
    minHeight: 200,
    backgroundColor: 'white',
    position: 'absolute',
    bottom: 0,
    padding: '5%',
    justifyContent: 'flex-start',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20
  },
  bomDiaText: {
    fontSize: RFValue(24),
    fontWeight: 'bold',
    marginBottom: '3%',
    alignSelf: 'flex-start'
  },
  textoInput: {
    fontSize: RFValue(15),
    marginBottom: '4%',
    alignSelf: 'flex-start'
  },
  input: {
    width: '95%',
    height: 50,
    borderColor: '#001E01',
    borderWidth: 2,
    borderRadius: 5,
    paddingLeft: '4%',
    fontSize: RFValue(14),
    marginBottom: '5%',
    alignSelf: 'center'
  },
  botao: {
    width: '90%',
    paddingVertical: '3%',
    borderRadius: 8,
    alignItems: 'center',
    alignSelf: 'center'
  },
  botaoText: {
    color: 'white',
    fontSize: RFValue(14),
    fontWeight: 'bold'
  },
});
