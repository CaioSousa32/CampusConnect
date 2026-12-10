import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, ActivityIndicator, StyleSheet, BackHandler } from 'react-native';
import { getFirestore, collection, getDocs, orderBy, query, where, Timestamp } from '@react-native-firebase/firestore';
import BackButton from '@/components/BackButton';
import { RFValue } from 'react-native-responsive-fontsize';
import { useRouter } from 'expo-router';
import { Feather, MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

const db = getFirestore();

const USERS_CACHE_KEY = '@campusconnect_users_cache';
const USERS_LAST_SYNC_KEY = '@campusconnect_users_last_sync';

const UserListScreen = () => {
  const [users, setUsers] = useState<{ id: string; model: string; createdAt: Date }[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const backAction = () => {
      router.push('/Screens/RestrictedAccess');
      return true;
    };
    const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
    return () => backHandler.remove();
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadUsers = async () => {
      try {
        // 1. Recupera os usuários armazenados localmente
        const cachedData = await AsyncStorage.getItem(USERS_CACHE_KEY);
        const lastSync = await AsyncStorage.getItem(USERS_LAST_SYNC_KEY);

        let cachedUsers: {
          id: string;
          model: string;
          createdAt: Date;
        }[] = [];

        if (cachedData) {
          const parsed = JSON.parse(cachedData);

          cachedUsers = parsed.map((user: any) => ({
            ...user,
            createdAt: user.createdAt
              ? new Date(user.createdAt)
              : new Date(0),
          }));

          if (isMounted) {
            setUsers(cachedUsers);
            setLoading(false);
          }
        }

        // 2. Primeira consulta: baixa todos os usuários
        if (!lastSync) {
          const syncStartedAt = new Date();

          const q = query(
            collection(db, 'users'),
            orderBy('createdAt', 'desc')
          );

          const snapshot = await getDocs(q);

          const userList = snapshot.docs.map(doc => ({
            id: doc.id,
            model: doc.data().model || 'Modelo desconhecido',
            createdAt: doc.data().createdAt?.toDate() || new Date(0),
          }));

          if (!isMounted) return;

          setUsers(userList);

          await AsyncStorage.setItem(
            USERS_CACHE_KEY,
            JSON.stringify(
              userList.map(user => ({
                ...user,
                createdAt: user.createdAt.toISOString(),
              }))
            )
          );

          await AsyncStorage.setItem(
            USERS_LAST_SYNC_KEY,
            syncStartedAt.toISOString()
          );

          return;
        }

        // 3. Próximas consultas: busca somente registros recentes
        const syncStartedAt = new Date();

        // Margem de segurança para evitar perder cadastros
        // realizados durante uma sincronização anterior.
        const lastSyncDate = new Date(lastSync);
        const queryStartDate = new Date(
          lastSyncDate.getTime() - 60 * 1000
        );

        const q = query(
          collection(db, 'users'),
          where(
            'createdAt',
            '>=',
            Timestamp.fromDate(queryStartDate)
          ),
          orderBy('createdAt', 'asc')
        );

        const snapshot = await getDocs(q);

        // 4. Junta os novos registros com os já armazenados
        const usersMap = new Map(
          cachedUsers.map(user => [user.id, user])
        );

        snapshot.docs.forEach(doc => {
          usersMap.set(doc.id, {
            id: doc.id,
            model: doc.data().model || 'Modelo desconhecido',
            createdAt: doc.data().createdAt?.toDate() || new Date(0),
          });
        });

        const updatedUsers = Array.from(usersMap.values())
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

        if (!isMounted) return;

        setUsers(updatedUsers);

        // 5. Atualiza o cache e a data da sincronização
        await AsyncStorage.setItem(
          USERS_CACHE_KEY,
          JSON.stringify(
            updatedUsers.map(user => ({
              ...user,
              createdAt: user.createdAt.toISOString(),
            }))
          )
        );

        await AsyncStorage.setItem(
          USERS_LAST_SYNC_KEY,
          syncStartedAt.toISOString()
        );

      } catch (error) {
        console.error('Erro ao consultar usuários:', error);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadUsers();

    return () => {
      isMounted = false;
    };
  }, []);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#007aff" />
        <Text style={styles.loadingText}>Carregando usuários...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <BackButton destination="/Screens/RestrictedAccess" />
      <Text style={styles.title}>Lista de Usuários</Text>
      <View style={styles.separator} />
      <Text style={styles.subtitle}>Total: {users.length}</Text>
      <FlatList
        data={users}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.deviceRow}>
              <MaterialIcons name="phone-android" size={20} color="#0f172a" style={styles.deviceIcon} />
              <Text style={styles.modelText}>{item.model}</Text>
            </View>
            <Text style={styles.idText}>{item.id}</Text>
            <View style={styles.dateContainer}>
              <Feather name="clock" size={14} color="#64748b" />
              <Text style={styles.dateText}>
                {item.createdAt?.toLocaleString('pt-BR', {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </Text>
            </View>
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    padding: 16,
    paddingTop: '6%',
    alignItems: 'center',
  },
  separator: {
    width: "100%",
    height: 2,
    backgroundColor: "#000",
    marginBottom: 20,
  },
  title: {
    fontSize: RFValue(22),
    fontWeight: 'bold',
    color: '#0f172a',
    textAlign: 'center',
    marginTop: '10%',
  },
  subtitle: {
    fontSize: RFValue(16),
    color: '#475569',
    marginBottom: 20,
    textAlign: 'center',
  },
  list: {
    paddingBottom: 20,
    alignItems: 'center',
  },
  card: {
    backgroundColor: '#fff',
    padding: 18,
    marginBottom: 14,
    borderRadius: 16,
    width: 320,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 4,
    alignItems: 'flex-start',
  },
  deviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  deviceIcon: {
    marginRight: 8,
  },
  modelText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
  },
  idText: {
    fontSize: 12,
    color: '#94a3b8',
    marginBottom: 8,
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateText: {
    fontSize: 12,
    color: '#64748b',
    marginLeft: 4,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#555',
    textAlign: 'center',
  },
});

export default UserListScreen;
