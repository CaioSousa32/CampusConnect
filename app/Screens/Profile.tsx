
import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    TextInput,
    Image,
    ScrollView,
    StyleSheet,
    Pressable,
    Alert,
    ActivityIndicator, Modal, FlatList, BackHandler
} from 'react-native';

import BackButton from "@/components/BackButton2";
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { getAuth } from '@react-native-firebase/auth';
import {
    getFirestore,
    doc,
    getDoc,
    setDoc,
} from '@react-native-firebase/firestore';

import { signOutGoogle } from '@/services/googleAuth';
import { RFValue } from 'react-native-responsive-fontsize';

type ProfileData = {
    displayName: string;
    enrollment: string;
    course: string;
    period: string;
    shift: string;
    birthDate: string;
    sex: string;
    phone: string;
    academicNotifications: boolean;
    eventNotifications: boolean;
    opportunityNotifications: boolean;
};

const initialProfile: ProfileData = {
    displayName: '',
    enrollment: '',
    course: '',
    period: '',
    shift: '',
    birthDate: '',
    sex: 'Prefiro não informar',
    phone: '',
    academicNotifications: true,
    eventNotifications: true,
    opportunityNotifications: true,
};

const avatars = [
    { id: 'avatar1', image: require('@/assets/images/Avatar/avatar1.png') },
    { id: 'avatar2', image: require('@/assets/images/Avatar/avatar2.png') },
    { id: 'avatar3', image: require('@/assets/images/Avatar/avatar3.png') },
    { id: 'avatar4', image: require('@/assets/images/Avatar/avatar4.png') },
    { id: 'avatar5', image: require('@/assets/images/Avatar/avatar5.png') },
    { id: 'avatar6', image: require('@/assets/images/Avatar/avatar6.png') },
    { id: 'avatar7', image: require('@/assets/images/Avatar/avatar7.png') },
    { id: 'avatar8', image: require('@/assets/images/Avatar/avatar8.png') },
    { id: 'avatar9', image: require('@/assets/images/Avatar/avatar9.png') },
    { id: 'avatar10', image: require('@/assets/images/Avatar/avatar10.png') },
    { id: 'avatar11', image: require('@/assets/images/Avatar/avatar11.png') },
];

export default function ProfileScreen() {
    const router = useRouter();

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [avatarUri, setAvatarUri] = useState<string | null>(null);
    const [googleName, setGoogleName] = useState('');
    const [email, setEmail] = useState('');
    const [profile, setProfile] = useState<ProfileData>(initialProfile);
    const [avatarModalVisible, setAvatarModalVisible] = useState(false);
    const [selectedAvatar, setSelectedAvatar] = useState('google');

    const updateField = <K extends keyof ProfileData>(
        field: K,
        value: ProfileData[K]
    ) => {
        setProfile(previous => ({
            ...previous,
            [field]: value,
        }));
    };
    useEffect(() => {
        const backAction = () => {
            router.push('/Screens/Home');
            return true;
        };

        const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);

        return () => {
            backHandler.remove();
        };
    }, []);

    useEffect(() => {
        loadProfile();
    }, []);

    const loadProfile = async () => {
        try {
            const user = getAuth().currentUser;

            if (!user) {
                Alert.alert(
                    'Login necessário',
                    'Entre com sua conta Google para acessar seu perfil.'
                );
                router.replace('/Screens/StudentLogin');
                return;
            }

            setGoogleName(user.displayName || 'Estudante');
            setEmail(user.email || '');
            setAvatarUri(user.photoURL || null);

            const db = getFirestore();
            const profileRef = doc(db, 'profiles', user.uid);
            const snapshot = await getDoc(profileRef);

            if (snapshot.exists) {
                const data = snapshot.data();
                setSelectedAvatar(data?.avatar || 'google');

                setProfile({
                    ...initialProfile,
                    ...data,
                    academicNotifications:
                        data?.preferences?.academicNotifications ?? true,
                    eventNotifications:
                        data?.preferences?.eventNotifications ?? true,
                    opportunityNotifications:
                        data?.preferences?.opportunityNotifications ?? true,
                });
            } else {
                setSelectedAvatar('google');
                const firstName = user.displayName?.trim().split(/\s+/)[0] || '';

                setProfile(previous => ({
                    ...previous,
                    displayName: firstName,
                }));
            }
        } catch (error) {
            console.error('Erro ao carregar perfil:', error);
            Alert.alert('Erro', 'Não foi possível carregar seu perfil.');
        } finally {
            setLoading(false);
        }
    };

    const selectAvatar = (avatarId: string) => {
        setSelectedAvatar(avatarId);
        setAvatarModalVisible(false);
    };

    const saveProfile = async () => {
        try {
            const user = getAuth().currentUser;

            if (!user) {
                Alert.alert('Erro', 'Você precisa estar conectado.');
                return;
            }

            setSaving(true);

            const db = getFirestore();
            const profileRef = doc(db, 'profiles', user.uid);

            const snapshot = await getDoc(profileRef);

            const profileData = {
                name: user.displayName || '',
                email: user.email || '',
                displayName: profile.displayName.trim(),
                enrollment: profile.enrollment.trim(),
                course: profile.course.trim(),
                period: profile.period.trim(),
                shift: profile.shift.trim(),
                birthDate: profile.birthDate.trim(),
                sex: profile.sex,
                phone: profile.phone.trim(),
                avatar: selectedAvatar,
                photoURL: user.photoURL || null,
                preferences: {
                    academicNotifications: profile.academicNotifications,
                    eventNotifications: profile.eventNotifications,
                    opportunityNotifications: profile.opportunityNotifications,
                },
                updatedAt: new Date(),
                ...(!snapshot.exists ? { createdAt: new Date() } : {}),
            };

            await setDoc(profileRef, profileData, { merge: true });

            await AsyncStorage.setItem(
                'userName',
                profile.displayName.trim() || user.displayName || 'Estudante'
            );

            await AsyncStorage.setItem('userAvatar', selectedAvatar);

            Alert.alert(
                'Sucesso',
                'Seu perfil foi atualizado!',
                [
                    {
                        text: 'OK',
                        onPress: () => router.replace('/Screens/Home'),
                    },
                ]
            );
        } catch (error) {
            console.error('Erro ao salvar perfil:', error);
            Alert.alert(
                'Erro',
                'Não foi possível salvar seus dados. Verifique sua conexão e tente novamente.'
            );
        } finally {
            setSaving(false);
        }
    };

    const handleLogout = () => {
        Alert.alert(
            'Sair da conta',
            'Tem certeza de que deseja sair da sua conta Google?',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Sair',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            // Encerra a sessão Google/Firebase
                            await signOutGoogle();

                            // Remove o avatar salvo localmente
                            await AsyncStorage.removeItem('userAvatar');

                            // Volta para a tela Home
                            router.back();

                        } catch (error) {
                            console.error('Erro ao sair:', error);
                            Alert.alert('Erro', 'Não foi possível sair da conta.');
                        }
                    },
                },
            ]
        );
    };

    const renderInput = (
        label: string,
        field: keyof ProfileData,
        placeholder: string,
        keyboardType: 'default' | 'numeric' | 'phone-pad' = 'default'
    ) => (
        <View style={styles.inputGroup}>
            <Text style={styles.label}>{label}</Text>
            <TextInput
                style={styles.input}
                value={String(profile[field])}
                onChangeText={value => updateField(field, value as never)}
                placeholder={placeholder}
                placeholderTextColor="#888"
                keyboardType={keyboardType}
            />
        </View>
    );

    const renderPreference = (
        label: string,
        field:
            | 'academicNotifications'
            | 'eventNotifications'
            | 'opportunityNotifications'
    ) => (
        <Pressable
            style={styles.preferenceRow}
            onPress={() => updateField(field, !profile[field])}
        >
            <Text style={styles.preferenceText}>{label}</Text>
            <MaterialCommunityIcons
                name={profile[field] ? 'toggle-switch' : 'toggle-switch-off-outline'}
                size={34}
                color={profile[field] ? '#35672D' : '#888'}
            />
        </Pressable>
    );

    const getSelectedAvatarImage = () => {
        if (selectedAvatar === 'google') {
            return avatarUri ? { uri: avatarUri } : null;
        }

        return avatars.find(item => item.id === selectedAvatar)?.image || null;
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#35672D" />
                <Text style={styles.loadingText}>Carregando perfil...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <BackButton onPress={() => router.push('/Screens/Home')} />
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Meu Perfil</Text>
                <View style={{ width: 28 }} />
            </View>

            <ScrollView
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.avatarSection}>
                    <Pressable
                        onPress={() => setAvatarModalVisible(true)}
                        style={styles.avatarButton}
                    >
                        {getSelectedAvatarImage() ? (
                            <Image
                                source={getSelectedAvatarImage()!}
                                style={styles.avatar}
                            />
                        ) : (
                            <View style={styles.avatarFallback}>
                                <MaterialCommunityIcons
                                    name="account"
                                    size={55}
                                    color="#35672D"
                                />
                            </View>
                        )}

                        <View style={styles.editAvatarIcon}>
                            <MaterialCommunityIcons
                                name="camera"
                                size={18}
                                color="#fff"
                            />
                        </View>
                    </Pressable>

                    <Text style={styles.googleName}>{googleName}</Text>
                    <Text style={styles.email}>{email}</Text>
                    <Text style={styles.googleInfo}>Conta conectada pelo Google</Text>
                </View>

                <Text style={styles.sectionTitle}>Informações pessoais</Text>

                {renderInput(
                    'Nome de exibição',
                    'displayName',
                    'Como deseja ser chamado?'
                )}

                {renderInput(
                    'Data de nascimento',
                    'birthDate',
                    'AAAA-MM-DD'
                )}

                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Sexo</Text>
                    <View style={styles.optionsContainer}>
                        {['Masculino', 'Feminino', 'Prefiro não informar'].map(option => (
                            <Pressable
                                key={option}
                                style={[
                                    styles.optionButton,
                                    profile.sex === option && styles.optionSelected,
                                ]}
                                onPress={() => updateField('sex', option)}
                            >
                                <Text
                                    style={[
                                        styles.optionText,
                                        profile.sex === option && styles.optionTextSelected,
                                    ]}
                                >
                                    {option}
                                </Text>
                            </Pressable>
                        ))}
                    </View>
                </View>

                {renderInput('Telefone', 'phone', '(00) 00000-0000', 'phone-pad')}

                <Text style={styles.sectionTitle}>Informações acadêmicas</Text>

                {renderInput('Matrícula', 'enrollment', 'Sua matrícula', 'numeric')}

                {renderInput('Curso', 'course', 'Seu curso')}

                {renderInput('Período atual', 'period', 'Ex.: 3º período')}

                {renderInput('Turno', 'shift', 'Ex.: Manhã, Tarde ou Noite')}

                <Text style={styles.sectionTitle}>Preferências</Text>

                <View style={styles.preferencesContainer}>
                    {renderPreference('Notificações acadêmicas', 'academicNotifications')}
                    {renderPreference('Notificações de eventos', 'eventNotifications')}
                    {renderPreference('Notificações de oportunidades', 'opportunityNotifications')}
                </View>

                <Pressable
                    style={styles.saveButton}
                    onPress={saveProfile}
                    disabled={saving}
                >
                    {saving ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <>
                            <MaterialCommunityIcons
                                name="content-save"
                                size={22}
                                color="#fff"
                            />
                            <Text style={styles.saveButtonText}>Salvar alterações</Text>
                        </>
                    )}
                </Pressable>

                <Pressable style={styles.logoutButton} onPress={handleLogout}>
                    <MaterialCommunityIcons
                        name="logout"
                        size={22}
                        color="#c62828"
                    />
                    <Text style={styles.logoutText}>Sair da conta</Text>
                </Pressable>

            </ScrollView>
            <Modal
                visible={avatarModalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setAvatarModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContainer}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Escolher avatar</Text>

                            <Pressable onPress={() => setAvatarModalVisible(false)}>
                                <MaterialCommunityIcons
                                    name="close"
                                    size={26}
                                    color="#333"
                                />
                            </Pressable>
                        </View>

                        <Text style={styles.modalSubtitle}>
                            Escolha sua foto de perfil
                        </Text>

                        <FlatList
                            data={[
                                { id: 'google', image: null },
                                ...avatars,
                            ]}
                            keyExtractor={item => item.id}
                            numColumns={3}
                            contentContainerStyle={styles.avatarGrid}
                            renderItem={({ item }) => {
                                const isSelected = selectedAvatar === item.id;

                                return (
                                    <Pressable
                                        style={[
                                            styles.avatarOption,
                                            isSelected && styles.avatarOptionSelected,
                                        ]}
                                        onPress={() => selectAvatar(item.id)}
                                    >
                                        {item.id === 'google' ? (
                                            avatarUri ? (
                                                <Image
                                                    source={{ uri: avatarUri }}
                                                    style={styles.avatarOptionImage}
                                                />
                                            ) : (
                                                <MaterialCommunityIcons
                                                    name="account"
                                                    size={42}
                                                    color="#35672D"
                                                />
                                            )
                                        ) : (
                                            <Image
                                                source={item.image!}
                                                style={styles.avatarOptionImage}
                                            />
                                        )}

                                        {isSelected && (
                                            <View style={styles.selectedIcon}>
                                                <MaterialCommunityIcons
                                                    name="check-circle"
                                                    size={22}
                                                    color="#35672D"
                                                />
                                            </View>
                                        )}

                                        <Text style={styles.avatarOptionLabel}>
                                            {item.id === 'google' ? 'Google' : item.id.replace('avatar', 'Avatar ')}
                                        </Text>
                                    </Pressable>
                                );
                            }}
                        />
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#e8f5e9',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#e8f5e9',
    },
    loadingText: {
        marginTop: 12,
        color: '#35672D',
    },
    header: {
        height: 100,
        backgroundColor: '#35672D',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 20,
        paddingTop: 30,
        position: 'relative',
    },
    headerTitle: {
        fontSize: RFValue(20),
        fontWeight: 'bold',
        color: '#fff',
        textAlign: 'center',
    },
    content: {
        padding: 20,
        paddingBottom: 40,
    },
    avatarSection: {
        alignItems: 'center',
        marginBottom: 28,
    },
    avatar: {
        width: 105,
        height: 105,
        borderRadius: 55,
        borderWidth: 3,
        borderColor: '#35672D',
    },
    avatarFallback: {
        width: 105,
        height: 105,
        borderRadius: 55,
        backgroundColor: '#d5e8d2',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: '#35672D',
    },
    googleName: {
        fontSize: RFValue(19),
        fontWeight: 'bold',
        color: '#20351d',
        marginTop: 12,
    },
    email: {
        color: '#555',
        marginTop: 4,
    },
    googleInfo: {
        color: '#35672D',
        fontSize: RFValue(11),
        marginTop: 5,
    },
    sectionTitle: {
        fontSize: RFValue(17),
        fontWeight: 'bold',
        color: '#35672D',
        marginTop: 20,
        marginBottom: 12,
    },
    inputGroup: {
        marginBottom: 15,
    },
    label: {
        fontSize: RFValue(13),
        fontWeight: '600',
        color: '#333',
        marginBottom: 7,
    },
    input: {
        backgroundColor: '#fff',
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 13,
        fontSize: RFValue(14),
        color: '#222',
        borderWidth: 1,
        borderColor: '#d1dfcf',
    },
    optionsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    optionButton: {
        backgroundColor: '#fff',
        borderRadius: 10,
        paddingVertical: 10,
        paddingHorizontal: 12,
        borderWidth: 1,
        borderColor: '#d1dfcf',
    },
    optionSelected: {
        backgroundColor: '#35672D',
        borderColor: '#35672D',
    },
    optionText: {
        color: '#333',
        fontSize: RFValue(12),
    },
    optionTextSelected: {
        color: '#fff',
    },
    preferencesContainer: {
        backgroundColor: '#fff',
        borderRadius: 14,
        paddingHorizontal: 14,
    },
    preferenceRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    preferenceText: {
        color: '#333',
        fontSize: RFValue(13),
    },
    saveButton: {
        backgroundColor: '#35672D',
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 15,
        borderRadius: 13,
        marginTop: 28,
        gap: 9,
    },
    saveButtonText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: RFValue(15),
    },
    logoutButton: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 15,
        marginTop: 12,
        gap: 9,
    },
    logoutText: {
        color: '#c62828',
        fontWeight: 'bold',
        fontSize: RFValue(14),
    },
    avatarButton: {
        position: 'relative',
        alignSelf: 'center',
        marginBottom: 12,
    },

    editAvatarIcon: {
        position: 'absolute',
        right: 0,
        bottom: 0,
        backgroundColor: '#35672D',
        borderRadius: 20,
        padding: 7,
        borderWidth: 2,
        borderColor: '#fff',
    },

    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.55)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },

    modalContainer: {
        width: '100%',
        maxHeight: '75%',
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 20,
    },

    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },

    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#222',
    },

    modalSubtitle: {
        fontSize: 14,
        color: '#777',
        marginTop: 8,
        marginBottom: 20,
    },

    avatarGrid: {
        alignItems: 'center',
    },

    avatarOption: {
        width: '30%',
        alignItems: 'center',
        justifyContent: 'center',
        marginHorizontal: '1.5%',
        marginBottom: 18,
        padding: 8,
        borderWidth: 2,
        borderColor: 'transparent',
        borderRadius: 14,
    },

    avatarOptionSelected: {
        borderColor: '#35672D',
        backgroundColor: '#EFF6ED',
    },

    avatarOptionImage: {
        width: 75,
        height: 75,
        borderRadius: 40,
        resizeMode: 'cover',
    },

    avatarOptionLabel: {
        fontSize: 12,
        color: '#444',
        marginTop: 7,
    },

    selectedIcon: {
        position: 'absolute',
        top: 2,
        right: 2,
        backgroundColor: '#fff',
        borderRadius: 15,
    },
});
