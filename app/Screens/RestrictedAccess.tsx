
import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    SafeAreaView,
    ActivityIndicator,
    Alert,
    ToastAndroid,
    BackHandler
} from 'react-native';

import { useRouter } from 'expo-router';
import { getAuth } from '@react-native-firebase/auth';
import {
    getFirestore,
    doc,
    getDoc,
} from '@react-native-firebase/firestore';

import BackButton from '@/components/BackButton2';

type AccessLevel = 'geral' | 'notifi' | 'usuarios' | 'demo' | 'achados';

export default function RestrictedAccess() {
    const router = useRouter();

    const [accessLevel, setAccessLevel] = useState<AccessLevel | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        checkAccess();
    }, []);
    useEffect(() => {
        const backAction = () => {
            router.push('/Screens/Home');
            return true;
        };
        const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
        return () => backHandler.remove();
    }, []);


    const checkAccess = async () => {
        try {
            const auth = getAuth();
            const user = auth.currentUser;

            if (!user) {
                router.replace('/Screens/StudentLogin');
                return;
            }

            const db = getFirestore();

            const authorizedRef = doc(db, 'authorizedUsers', user.uid);
            const authorizedSnap = await getDoc(authorizedRef);

            if (
                !authorizedSnap.exists ||
                authorizedSnap.data()?.active !== true
            ) {
                Alert.alert(
                    'Acesso restrito',
                    'Sua conta não possui autorização.',
                    [{ text: 'OK', onPress: () => router.back() }]
                );
                return;
            }

            const level = authorizedSnap.data()?.level;

            const validLevels: AccessLevel[] = [
                'geral',
                'notifi',
                'usuarios',
                'demo',
                'achados',
            ];

            if (!validLevels.includes(level)) {
                Alert.alert(
                    'Erro de autorização',
                    'Nível de acesso inválido.'
                );
                router.back();
                return;
            }

            setAccessLevel(level);

        } catch (error) {
            console.error('Erro ao verificar autorização:', error);

            Alert.alert(
                'Erro',
                'Não foi possível verificar sua autorização.'
            );

            router.back();
        } finally {
            setLoading(false);
        }
    };

    // Verifica se o usuário pode acessar determinada funcionalidade
    const hasAccess = (level: AccessLevel) => {
        return accessLevel === 'geral' || accessLevel === level;
    };

    // Verifica a autorização antes de navegar
    const handleNavigation = (
        level: AccessLevel,
        path: string
    ) => {
        if (!hasAccess(level)) {
            ToastAndroid.show(
                'Você não tem permissão para acessar esta funcionalidade.',
                ToastAndroid.SHORT
            );
            return;
        }

        router.push(path as any);
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <ActivityIndicator size="large" color="#2A5224" />
            </SafeAreaView>
        );
    }

    if (!accessLevel) {
        return null;
    }

    return (
        <SafeAreaView style={styles.container}>
            <BackButton />

            <View style={styles.header}>
                <Text style={styles.title}>Acesso Restrito</Text>

                <Text style={styles.subtitle}>
                    Selecione a funcionalidade que deseja acessar.
                </Text>
            </View>

            <View style={styles.buttonsContainer}>

                {/* Notificações */}
                <TouchableOpacity
                    style={[styles.button, styles.notificationButton]}
                    onPress={() =>
                        handleNavigation(
                            'notifi',
                            '/Screens/Notification/UpdateNotification'
                        )
                    }
                >
                    <Text style={styles.buttonText}>Notificações</Text>
                </TouchableOpacity>

                {/* Usuários */}
                <TouchableOpacity
                    style={[styles.button, styles.usersButton]}
                    onPress={() =>
                        handleNavigation(
                            'usuarios',
                            '/Screens/Notification/UserListScreen'
                        )
                    }
                >
                    <Text style={styles.buttonText}>
                        Usuários do aplicativo
                    </Text>
                </TouchableOpacity>

                {/* Demo Week */}
                <TouchableOpacity
                    style={[styles.button, styles.demoButton]}
                    onPress={() =>
                        handleNavigation(
                            'demo',
                            '/Screens/DemoWeek/DemoLista'
                        )
                    }
                >
                    <Text style={styles.buttonText}>Demo Week</Text>
                </TouchableOpacity>

                {/* Achados e Perdidos */}
                <TouchableOpacity
                    style={[styles.button, styles.lostButton]}
                    onPress={() =>
                        handleNavigation(
                            'achados',
                            '/Screens/AchadosPerdidos'
                        )
                    }
                >
                    <Text style={styles.buttonText}>
                        Achados e Perdidos
                    </Text>
                </TouchableOpacity>

            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F5F5F5',
    },

    header: {
        alignItems: 'center',
        marginTop: 50,
        marginBottom: 35,
        paddingHorizontal: 20,
    },

    title: {
        fontSize: 25,
        fontWeight: 'bold',
        color: '#2A5224',
        marginBottom: 10,
    },

    subtitle: {
        fontSize: 15,
        color: '#666',
        textAlign: 'center',
    },

    buttonsContainer: {
        paddingHorizontal: 25,
        gap: 15,
    },

    button: {
        paddingVertical: 18,
        paddingHorizontal: 15,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },

    notificationButton: {
        backgroundColor: '#2A5224',
    },

    usersButton: {
        backgroundColor: '#2864A5',
    },

    demoButton: {
        backgroundColor: '#8A4DB8',
    },

    lostButton: {
        backgroundColor: '#D17A25',
    },

    buttonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: 'bold',
    },
});
