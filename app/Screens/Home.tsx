import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, FlatList, StyleSheet, BackHandler, Alert, ToastAndroid, Linking, Image } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import { useNotifications } from '../context/NotificationsContext';  // Importando o hook do contexto
import { getAuth } from '@react-native-firebase/auth'; // Atualizado
import Share from 'react-native-share';
import { RFValue } from "react-native-responsive-fontsize";
import DeviceInfo from 'react-native-device-info';
import { getFirestore, doc, getDoc, setDoc } from '@react-native-firebase/firestore';
import {
  getRemoteConfig,
  fetchAndActivate,
  getBoolean,
} from '@react-native-firebase/remote-config';

const avatarImages: Record<string, any> = {
  avatar1: require('../../assets/images/Avatar/avatar1.png'),
  avatar2: require('../../assets/images/Avatar/avatar2.png'),
  avatar3: require('../../assets/images/Avatar/avatar3.png'),
  avatar4: require('../../assets/images/Avatar/avatar4.png'),
  avatar5: require('../../assets/images/Avatar/avatar5.png'),
  avatar6: require('../../assets/images/Avatar/avatar6.png'),
  avatar7: require('../../assets/images/Avatar/avatar7.png'),
  avatar8: require('../../assets/images/Avatar/avatar8.png'),
  avatar9: require('../../assets/images/Avatar/avatar9.png'),
  avatar10: require('../../assets/images/Avatar/avatar10.png'),
  avatar11: require('../../assets/images/Avatar/avatar11.png'),
};

export default function HomeScreen() {
  const [name, setName] = useState('Usuário');
  const { notifications, markAsRead, loadNotifications } = useNotifications(); // Acessando notificações e função de marcação
  const [hasNewNotification, setHasNewNotification] = useState(false);
  const router = useRouter();
  const [appStatus, setAppStatus] = useState('Status');
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [selectedAvatar, setSelectedAvatar] = useState('google');
  const [programacaoDisponivel, setProgramacaoDisponivel] = useState(false);

  const handleShare = async () => {
    try {
      const message = `🎉 O Campus Connect é para TODOS! 📲
  
  Se você é aluno do campus, independentemente do seu curso, seja Administração, Logística, Qualidade ou qualquer outro. Sim, você pode baixar e usar o nosso app! 🚀✨
  
  🔗 Baixe o app agora mesmo: 
  https://drive.google.com/drive/folders/11uO_ZQHb6lXatjIizyXNR4NHMaKUNIi4?usp=drive_link
  
  A equipe do Campus Connect agradece! 💚📚`;

      await Share.open({ message });
    } catch (error) {
      console.log('Erro ao compartilhar:', error);
    }
  };

  // Função para verificar se há notificações não lidas
  const checkUnreadNotifications = () => {
    const unreadNotifications = notifications.some((notification) => !notification.read);
    setHasNewNotification(unreadNotifications);
  };

  const compareVersions = (v1: string, v2: string): number => {
    const a = v1.split('.').map(Number);
    const b = v2.split('.').map(Number);

    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      const num1 = a[i] || 0;
      const num2 = b[i] || 0;

      if (num1 > num2) return 1;
      if (num1 < num2) return -1;
    }

    return 0;
  };

  const checkAppVersion = async () => {
    const currentVersion = DeviceInfo.getVersion();
    console.log('[Versão Atual]:', currentVersion);

    try {
      const lastCheckString = await AsyncStorage.getItem('lastVersionCheck');

      const now = new Date();
      const twelveHoursInMs = 12 * 60 * 60 * 1000;

      if (lastCheckString) {
        const lastCheckDate = new Date(lastCheckString);
        const diff = now.getTime() - lastCheckDate.getTime();

        console.log('[Última verificação]:', lastCheckDate.toLocaleString());

        if (diff < twelveHoursInMs) {
          console.log('[Verificação de versão já feita nas últimas 12 horas]');
          return;
        }
      }

      const db = getFirestore();
      const docRef = doc(db, 'app_version', 'current');
      const docSnap = await getDoc(docRef);

      if (docSnap.exists) {
        const data = docSnap.data();
        const latestVersion = data?.latest_version;
        const updateUrl = data?.update_url;
        const notes = data?.notes;

        console.log('[Versão mais recente no Firestore]:', latestVersion);

        // salva versão remota localmente
        await AsyncStorage.setItem('lastKnownLatestVersion', latestVersion);

        if (latestVersion && currentVersion !== latestVersion) {

          await AsyncStorage.setItem('appVersionStatus', 'desatualizado');
          setAppStatus('desatualizado');

          Alert.alert(
            'Atualização disponível',
            `Sua versão do aplicativo é ${currentVersion} \n\nA versão mais recente é ${latestVersion} \n\nNotas de atualização:\n${notes}`,
            [
              {
                text: 'Atualizar agora',
                onPress: () => {
                  if (updateUrl) Linking.openURL(updateUrl);
                }
              },
              {
                text: 'Lembrar novamente depois',
                style: 'cancel',
                onPress: async () => {
                  console.log('[Lembrar novamente em 12h]');
                  await AsyncStorage.setItem('lastVersionCheck', now.toISOString());
                }
              }
            ]
          );
        } else {
          console.log('[App está atualizado]');

          await AsyncStorage.setItem('appVersionStatus', 'atualizado');
          setAppStatus('atualizado');

          // Salva o horário da verificação só se estiver atualizado
          await AsyncStorage.setItem('lastVersionCheck', now.toISOString());
        }
      } else {
        console.log('[Documento não encontrado no Firestore]');
      }
    } catch (error) {
      console.error('[Erro ao verificar versão]:', error);
    }
  };

  const checkLocalVersion = async () => {
    const currentVersion = DeviceInfo.getVersion();

    const storedLatestVersion = await AsyncStorage.getItem('lastKnownLatestVersion');

    if (!storedLatestVersion) return;

    const result = compareVersions(currentVersion, storedLatestVersion);

    if (result >= 0) {
      await AsyncStorage.setItem('appVersionStatus', 'atualizado');
      setAppStatus('atualizado');
    } else {
      await AsyncStorage.setItem('appVersionStatus', 'desatualizado');
      setAppStatus('desatualizado');
    }
  };

  const saveUserIfNotExists = async () => {
    try {
      const db = getFirestore();
      const userId = await DeviceInfo.getUniqueId();

      const savedUserId = await AsyncStorage.getItem('@user_id');
      const isUserCreated = await AsyncStorage.getItem('@user_created');

      // Verifica se o dispositivo já foi registrado
      if (isUserCreated === 'true') {
        console.log('✅ O dispositivo', userId, 'já foi registrado no Firestore.');
        return;
      }

      if (savedUserId) {
        console.log('🆔 ID do dispositivo já salvo no AsyncStorage:', savedUserId);

        // Verifica se o dispositivo já existe no Firestore
        const userRef = doc(db, 'users', savedUserId);
        const docSnap = await getDoc(userRef);

        if (docSnap.exists) {
          console.log('✅ Dispositivo já existe no Firestore!');

          await AsyncStorage.setItem('@user_created', 'true');
          return;
        } else {
          console.log('⚠️ ID salvo no AsyncStorage, mas não existe no Firestore.');
        }
      }

      // Registra o dispositivo
      console.log('🆔 Novo ID gerado:', userId);

      await AsyncStorage.setItem('@user_id', userId);
      console.log('📦 ID do dispositivo registrado no AsyncStorage.');

      const userRef = doc(db, 'users', userId);
      const docSnap = await getDoc(userRef);

      if (!docSnap.exists) {
        await setDoc(userRef, {
          createdAt: new Date(),
          platform: DeviceInfo.getSystemName(),
          model: DeviceInfo.getModel(),
        });

        console.log('✅ Dispositivo salvo no Firestore!');

        await AsyncStorage.setItem('@user_created', 'true');
      } else {
        console.log('⚠️ Dispositivo já existe no Firestore.');

        await AsyncStorage.setItem('@user_created', 'true');
      }

    } catch (error) {
      console.error('❌ Erro ao salvar/verificar dispositivo:', error);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      console.log("Tela focada - Carregando nome...");

      // Carregar o nome após um tempo
      const fetchName = async () => {
        try {
          const storedName = await AsyncStorage.getItem('userName');
          const storedAvatar = await AsyncStorage.getItem('userAvatar');

          if (storedName) {
            setName(storedName);
          }

          const currentUser = getAuth().currentUser;

          setAvatarUri(currentUser?.photoURL || null);
          setSelectedAvatar(storedAvatar || 'google');

        } catch (error) {
          console.error('Erro ao carregar dados do perfil:', error);
        }
      };

      const checkStatus = async () => {
        const status = await AsyncStorage.getItem('appVersionStatus');
        console.log('O app esta:', status);
        setAppStatus(status || 'Status');
      };

      saveUserIfNotExists();
      fetchName();
      checkLocalVersion();
      checkAppVersion();
      checkStatus();

      // Função para lidar com o botão de voltar
      const backAction = () => {
        Alert.alert("Sair do Campus Connect", "Você realmente quer sair?", [
          { text: "Não", onPress: () => null, style: "cancel" },
          { text: "Sim", onPress: () => BackHandler.exitApp() }
        ]);
        return true;
      };

      // Adicionando o listener de back press
      const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
      return () => {
        console.log("Removendo listener de back press...");
        backHandler.remove(); // Remove o listener de back press
      };
    }, [])
  );

  // Carregar notificações ao focar na tela
  useFocusEffect(
    React.useCallback(() => {

      checkUnreadNotifications();

      return () => { };

    }, [notifications]) // Recarregar sempre que as notificações mudarem
  );
  // Função de manipulação de notificações
  const handleNotificationClick = async () => {
    console.log("🖱️ Clicado no botão de notificação...");
    console.log("🚀 Redirecionando para tela de notificações...");
    router.push('/Screens/Notifications');
  };

  const handleUpdateClick = async () => {
    console.log("🖱️ Clicado no botão de atualização...");
    router.push('/Screens/Update');
  };

  const getGreeting = () => {
    const hours = new Date().getHours();
    console.log("Hora atual: ", hours);
    if (hours < 12) {
      return "Bom dia";
    } else if (hours < 18) {
      return "Boa tarde";
    } else {
      return "Boa noite";
    }
  };

  const handleNameClick = () => {
    console.log("Clicado no nome para alteração...");
    Alert.alert(
      "Deseja alterar seu nome?",
      "",
      [
        { text: "Não", style: "cancel" },
        { text: "Sim", onPress: () => router.push("/Screens/Hello") },
      ]
    );
  };

  // Verifica se o usuário está autenticado no momento do clique
  const checkAuthentication = () => {
    const auth = getAuth(); // Uso do Firebase Auth atualizado

    const user = auth.currentUser; // Obtém o usuário autenticado
    if (user) {
      // Se o usuário estiver autenticado, redireciona para outra tela
      router.push("/Screens/Notification/UpdateNotification"); // Altere o caminho para a tela desejada
    } else {
      // Se o usuário não estiver autenticado, vai para a tela de login
      router.push("/Screens/Login");
    }
  };

  const handleProfileClick = () => {
    const user = getAuth().currentUser;

    if (user) {
      router.push("/Screens/Profile");
    } else {
      router.push("/Screens/StudentLogin");
    }
  };
const handleProgramacaoClick = async () => {
  const CACHE_KEY = 'programacao_disponivel';

  try {
    const remoteConfig = getRemoteConfig();

    remoteConfig.defaultConfig = {
      programacao_disponivel: false,
    };

    remoteConfig.settings = {
      minimumFetchIntervalMillis: 0,
      fetchTimeMillis: 10000,
    };

    // Recupera a última configuração salva no celular
    const cachedValue = await AsyncStorage.getItem(CACHE_KEY);

    // Tenta atualizar a configuração no Firebase
    try {
      await fetchAndActivate(remoteConfig);

      const disponivel = getBoolean(
        remoteConfig,
        'programacao_disponivel'
      );

      // Atualiza o cache local
      await AsyncStorage.setItem(
        CACHE_KEY,
        String(disponivel)
      );

      if (disponivel) {
        router.push('/Screens/DemoWeek');
      } else {
        ToastAndroid.show(
          'Programação disponível em breve',
          ToastAndroid.SHORT
        );
      }

      return;

    } catch (error) {
      console.log('Usando configuração local:', error);
    }

    // Se não conseguir consultar, utiliza o cache
    if (cachedValue === 'true') {
      router.push('/Screens/DemoWeek');
    } else if (cachedValue === 'false') {
      ToastAndroid.show(
        'Programação disponível em breve',
        ToastAndroid.SHORT
      );
    } else {
      ToastAndroid.show(
        'Sem conexão com a internet',
        ToastAndroid.SHORT
      );
    }

  } catch (error) {
    console.error('Erro ao verificar programação:', error);

    ToastAndroid.show(
      'Não foi possível verificar a programação',
      ToastAndroid.SHORT
    );
  }
};

  const mostrarEmBreve = () => {
  ToastAndroid.show(
    'Funcionalidade disponível em breve',
    ToastAndroid.SHORT
  );
};

const verificarLoginAntesDeMostrarEmBreve = () => {
  const user = getAuth().currentUser;

  if (!user) {
    ToastAndroid.show(
      'Você precisa fazer login para acessar esta funcionalidade',
      ToastAndroid.SHORT
    );
    return;
  }

  mostrarEmBreve();
};

  const menuItems = [
    {
      id: 18,
      label: 'Programação',
      icon: require('./Menuindex/Demow.png'),
      onPress: handleProgramacaoClick,
    },
    {
      id: 1,
      label: 'Calendário Acadêmico',
      icon: 'calendar-month' as const,
      onPress: () => {
        router.push("/Screens/Calendar");
        console.log('Academic Calendar');
      }
    },
    {
      id: 2,
      label: 'Cursos',
      icon: 'notebook-edit' as const,
      onPress: () => {
        router.push("/Screens/Cursos");
        console.log('Courses');
      }
    },
    {
      id: 3,
      label: 'Horários dos Ônibus',
      icon: 'bus-clock' as const,
      onPress: () => {
        router.push("/Screens/Linha");
        console.log('Horários do Ônibus');
      }
    },
    {
      id: 4,
      label: 'Horários das Aulas',
      icon: 'clock' as const,
      onPress: () => {
        router.push("/Screens/Aulas");
        console.log('Horários das aulas');
      }
    },
    {
      id: 17,
      label: 'Achados e Perdidos',
      icon: 'package-variant' as const,
      onPress: verificarLoginAntesDeMostrarEmBreve,
    },
    {
      id: 5,
      label: 'WhatsApp',
      icon: 'whatsapp' as const,
      onPress: () => {
        router.push("/Screens/Whats");
        console.log('WhatsApp');
      }
    },
    {
      id: 6,
      label: 'Contatos',
      icon: 'email' as const,
      onPress: () => {
        router.push("/Screens/Contato");
        console.log('Contacts');
      }
    },
    {
      id: 7,
      label: 'Acesso ao QAcadêmico',
      icon: 'web' as const,
      onPress: () => {
        Linking.openURL("https://qacademico.ifpe.edu.br/");
        console.log('QAcadêmico Access');
      }
    },
    {
      id: 8,
      label: 'Requerimentos CRADT',
      icon: 'file-document-edit' as const,
      onPress: () => {
        Linking.openURL("https://docs.google.com/forms/d/e/1FAIpQLSfny1cPy4j0pIMy1A8XL1mq9lf6ZoalVkhTpMwHdyjhQZhkAw/viewform");
        console.log('Forms');
      }
    },
    {
      id: 9,
      label: 'Bolsas e Estágios',
      icon: 'briefcase-account' as const,
      onPress: () => {
        router.push("/Screens/Bolsas");
        console.log('Scholarships');
      }
    },
    {
      id: 10,
      label: 'Núcleos de Apoio',
      icon: 'account-group' as const,
      onPress: () => {
        router.push("/Screens/Nucleos");
        console.log('Núcleos de Apoio');
      }
    },
    {
      id: 11,
      label: 'Setores',
      icon: 'office-building' as const,
      onPress: () => {
        router.push("/Screens/Setores");
        console.log('Departments');
      }
    },
    {
      id: 12,
      label: 'Serviço de Orientação Psicológica',
      icon: 'head-heart' as const,
      onPress: () => {
        console.log('Psychological Support');
        router.push("/Screens/Servico");
      }
    },
    {
      id: 13,
      label: 'Carteira de Estudante',
      icon: 'card-account-details' as const,
      onPress: () => {
        console.log('Carteira de estudante');
        router.push("/Screens/Carteira");
      }
    },
    {
      id: 14,
      label: 'Portal Campus Igarassu',
      icon: require('./Menuindex/Logoif.png'), // Caminho correto para a imagem
      onPress: () => {
        Linking.openURL("https://portal.ifpe.edu.br/igarassu/");
        console.log('Portal');
      },
    },
    {
      id: 15,
      label: 'Perguntas Frequentes',
      icon: 'help-circle' as const,
      onPress: () => router.push("/Screens/FAQ"),
    },
    {
      id: 19,
      label: 'Meu Perfil',
      icon: 'account-circle' as const,
      onPress: handleProfileClick,
    },
    {
      id: 16,
      label: 'Aulas Agora',
      icon: 'google-classroom' as const,
      onPress: verificarLoginAntesDeMostrarEmBreve,
    },
    {
      id: 16,
      label: 'Atualização',
      icon: 'sync-circle' as const,
      onPress: () => router.push("/Screens/Update"),
    },
    /*{
      id: 17,
      label: 'Administrador',
      icon: 'account-lock' as const,
      onPress: checkAuthentication,
    }
    */
  ];

  return (
    <View style={styles.container}>
      {/* Header com avatar, saudação e ícones */}
      <View style={styles.header}>

        <Pressable
          style={styles.profileHeader}
          onPress={handleProfileClick}
        >
          {selectedAvatar !== 'google' && avatarImages[selectedAvatar] ? (
            <Image
              source={avatarImages[selectedAvatar]}
              style={styles.headerAvatar}
            />
          ) : avatarUri ? (
            <Image
              source={{ uri: avatarUri }}
              style={styles.headerAvatar}
            />
          ) : (
            <View style={styles.headerAvatarFallback}>
              <MaterialCommunityIcons
                name="account"
                size={RFValue(27)}
                color="#35672D"
              />
            </View>
          )}

          <Text style={styles.greeting}>
            {getGreeting()}, {name}!
          </Text>
        </Pressable>

        <View style={styles.headerIcons}>
          {appStatus === 'desatualizado' && (
            <Pressable onPress={handleUpdateClick}>
              <Image
                source={require('../../assets/images/UpdateHome.gif')}
                style={styles.updateIcon}
              />
              <View style={styles.notificationBadge2} />
            </Pressable>
          )}

          <Pressable onPress={handleShare} style={styles.iconButton}>
            <MaterialCommunityIcons
              name="share-variant"
              size={28}
              color="black"
            />
          </Pressable>

          <Pressable
            onPress={handleNotificationClick}
            style={styles.notificationIcon}
          >
            {hasNewNotification && (
              <View style={styles.notificationBadge} />
            )}

            <MaterialCommunityIcons
              name="bell"
              size={28}
              color="black"
            />
          </Pressable>
        </View>
      </View>


      {/* Menu de opções */}
      <FlatList
        data={menuItems}
        keyExtractor={(item) => item.id.toString()}
        numColumns={2}
        contentContainerStyle={styles.gridContainer}
        renderItem={({ item }) => (
          <Pressable style={[ styles.menuButton, item.id === 18 && styles.menuButtonDestaque, ]} onPress={item.onPress}>
            {typeof item.icon === 'string' ? (
              // Se for string, usa um ícone da biblioteca
              <MaterialCommunityIcons name={item.icon as any} size={RFValue(52)} color="white" />
            ) : (
              // Se não for string, renderiza uma imagem PNG
              <Image
                source={item.icon}
                style={{
                  width: item.id === 18 ? RFValue(80) : RFValue(52),
                  height: item.id === 18 ? RFValue(80) : RFValue(52),
                }}
                resizeMode="contain"
              />

            )}
            <Text style={styles.buttonText}>{item.label}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#e8f5e9',
    padding: 16,
    paddingTop: 62,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  greeting: {
    fontSize: RFValue(20),
    fontWeight: 'bold',
    color: '#000',
    flexShrink: 1,
  },
  notificationIcon: {
    position: 'relative',
    padding: 8,
  },
  notificationBadge: {
    position: 'absolute',
    top: 7,
    right: 9,
    width: 10,
    height: 10,
    backgroundColor: 'red',
    borderRadius: 6,
  },
  notificationBadge2: {
    position: 'absolute',
    top: -1,
    right: 9,
    width: 10,
    height: 10,
    backgroundColor: 'red',
    borderRadius: 6,
  },
  gridContainer: {
    flexGrow: 1,
    justifyContent: 'flex-start',
  },
  menuButton: {
    flex: 1,
    aspectRatio: 1,
    backgroundColor: '#35672D',
    margin: 8,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  buttonText: {
    color: 'white',
    fontSize: RFValue(16),
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 8,
  },
  headerIcons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconButton: {
    marginRight: 12,
  },
  updateIcon: {
    width: 28,
    height: 28,
    marginRight: 12
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },

  headerAvatar: {
    width: RFValue(42),
    height: RFValue(42),
    borderRadius: RFValue(21),
    marginRight: 9,
    borderWidth: 2,
    borderColor: '#35672D',
  },

  headerAvatarFallback: {
    width: RFValue(42),
    height: RFValue(42),
    borderRadius: RFValue(21),
    marginRight: 9,
    backgroundColor: '#d5e8d2',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#35672D',
  },
  menuButtonDestaque: {
  backgroundColor: '#000000',
},

});
