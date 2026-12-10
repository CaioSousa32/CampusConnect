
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
import DateTimePicker from '@react-native-community/datetimepicker';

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

const coursePeriods: Record<string, number> = {
    TSI: 6,
    ADM: 8,
    TGQ: 5,
    LOG: 3,
    IPI: 3,
};

const shifts = ['Manhã', 'Tarde'];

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

const formatPhone = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 11);

    if (digits.length === 0) return '';
    if (digits.length <= 2) return `(${digits}`;
    if (digits.length <= 3) {
        return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    }

    if (digits.length <= 7) {
        return `(${digits.slice(0, 2)}) ${digits.slice(2, 3)} ${digits.slice(3)}`;
    }

    return `(${digits.slice(0, 2)}) ${digits.slice(2, 3)} ${digits.slice(3, 7)}-${digits.slice(7)}`;
};

const validateBirthDate = (value: string) => {

    if (!value.trim()) {
        return '';
    }

    const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

    if (!match) {
        return 'Data incorreta. Use DD/MM/AAAA.';
    }

    const day = Number(match[1]);
    const month = Number(match[2]);
    const year = Number(match[3]);

    const birthDate = new Date(year, month - 1, day);

    // Verifica se a data realmente existe
    if (
        birthDate.getFullYear() !== year ||
        birthDate.getMonth() !== month - 1 ||
        birthDate.getDate() !== day
    ) {
        return 'Data de nascimento inválida.';
    }

    const today = new Date();

    // Impede datas futuras
    if (birthDate > today) {
        return 'A data de nascimento não pode ser futura.';
    }

    // Calcula a idade
    let age = today.getFullYear() - year;

    const birthdayNotReached =
        today.getMonth() < month - 1 ||
        (today.getMonth() === month - 1 && today.getDate() < day);

    if (birthdayNotReached) {
        age--;
    }

    if (age < 16) {
        return 'É necessário ter pelo menos 16 anos.';
    }

    return '';
};

const formatBirthDate = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 8);

    if (digits.length <= 2) return digits;
    if (digits.length <= 4) {
        return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    }

    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
};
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
    const [showBirthDatePicker, setShowBirthDatePicker] = useState(false);
    const [birthDatePickerDate, setBirthDatePickerDate] = useState(
        new Date(2026, 0, 1)
    );
    const [birthDateError, setBirthDateError] = useState('');

    const updateField = <K extends keyof ProfileData>(
        field: K,
        value: ProfileData[K]
    ) => {
        setProfile(previous => ({
            ...previous,
            [field]: value,
        }));
    };

    const phoneDigits = profile.phone.replace(/\D/g, '');

    const phoneInvalid =
        profile.phone.length > 0 && phoneDigits.length !== 11;

    const renderOptions = (
        label: string,
        field: 'course' | 'period' | 'shift',
        options: string[],
        disabled = false
    ) => (
        <View style={styles.inputGroup}>
            <Text style={styles.label}>{label}</Text>

            {field === 'period' && !profile.course ? (
                <View style={styles.input}>
                    <Text style={{ color: '#888', fontSize: RFValue(14) }}>
                        Selecione o curso
                    </Text>
                </View>
            ) : (
                <View style={styles.optionsContainer}>
                    {options.map(option => (
                        <Pressable
                            key={option}
                            style={[
                                styles.optionButton,
                                profile[field] === option && styles.optionSelected,
                                disabled && { opacity: 0.4 },
                            ]}
                            onPress={() => {
                                if (field === 'course') {
                                    setProfile(previous => ({
                                        ...previous,
                                        course: option,
                                        period: '',
                                    }));
                                } else {
                                    updateField(field, option);
                                }
                            }}
                        >
                            <Text
                                style={[
                                    styles.optionText,
                                    profile[field] === option && styles.optionTextSelected,
                                ]}
                            >
                                {option}
                            </Text>
                        </Pressable>
                    ))}
                </View>
            )}
        </View>
    );

    const openBirthDatePicker = () => {
        if (profile.birthDate) {
            const parts = profile.birthDate.split(/[/-]/);

            if (parts.length === 3) {
                const date = new Date(
                    Number(parts[2]),
                    Number(parts[1]) - 1,
                    Number(parts[0])
                );

                if (!isNaN(date.getTime())) {
                    setBirthDatePickerDate(date);
                }
            }
        }

        setShowBirthDatePicker(true);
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

            const dateError = validateBirthDate(profile.birthDate);

            setBirthDateError(dateError);

            if (dateError) {
                Alert.alert(
                    'Dados incorretos',
                    dateError
                );
                return;
            }

            if (phoneInvalid) {
                Alert.alert(
                    'Dados incorretos',
                    'Verifique o número de telefone antes de salvar.'
                );
                return;
            }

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
                onChangeText={value => {
                    if (field === 'phone') {
                        updateField('phone', formatPhone(value));
                    } else if (field === 'enrollment') {
                        updateField('enrollment', value.toUpperCase());
                    } else {
                        updateField(field, value as never);
                    }
                }} placeholder={placeholder}
                placeholderTextColor="#888"
                keyboardType={keyboardType}
            />
            {field === 'phone' && phoneInvalid && (
                <Text style={styles.errorText}>
                    Telefone incorreto. Informe os 11 números.
                </Text>
            )}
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

                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Data de nascimento</Text>

                    <View
                        style={[
                            styles.input,
                            {
                                flexDirection: 'row',
                                alignItems: 'center',
                                borderColor: birthDateError ? '#D32F2F' : '#d1dfcf',
                            },
                        ]}
                    >
                        <TextInput
                            style={{
                                flex: 1,
                                color: '#222',
                                fontSize: RFValue(14),
                                padding: 0,
                            }}
                            value={profile.birthDate}
                            onChangeText={value => {
                                const formatted = formatBirthDate(value);

                                updateField('birthDate', formatted);

                                setBirthDateError(
                                    formatted.length === 10
                                        ? validateBirthDate(formatted)
                                        : ''
                                );
                            }}
                            placeholder="DD/MM/AAAA"
                            placeholderTextColor="#888"
                            keyboardType="numeric"
                            maxLength={10}
                        />

                        <Pressable
                            onPress={openBirthDatePicker}
                            hitSlop={10}
                        >
                            <MaterialCommunityIcons
                                name="calendar"
                                size={24}
                                color="#35672D"
                            />
                        </Pressable>
                    </View>

                    {!!birthDateError && (
                        <Text style={styles.errorText}>
                            {birthDateError}
                        </Text>
                    )}

                    {showBirthDatePicker && (
                        <DateTimePicker
                            value={birthDatePickerDate}
                            mode="date"
                            display="calendar"
                            maximumDate={new Date()}
                            onChange={(event, selectedDate) => {
                                setShowBirthDatePicker(false);

                                if (selectedDate) {
                                    setBirthDatePickerDate(selectedDate);

                                    const day = String(selectedDate.getDate()).padStart(2, '0');
                                    const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
                                    const year = selectedDate.getFullYear();

                                    const formattedDate = `${day}/${month}/${year}`;

                                    updateField('birthDate', formattedDate);
                                    setBirthDateError(validateBirthDate(formattedDate));
                                }
                            }}
                        />
                    )}
                </View>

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

                {renderInput('Matrícula', 'enrollment', 'Sua matrícula')}

                {renderOptions(
                    'Curso',
                    'course',
                    Object.keys(coursePeriods)
                )}

                {renderOptions(
                    'Período atual',
                    'period',
                    Array.from(
                        { length: coursePeriods[profile.course] || 0 },
                        (_, index) => `${index + 1}º período`
                    ),
                    !profile.course
                )}

                {renderOptions(
                    'Turno',
                    'shift',
                    shifts
                )}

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
        marginTop: RFValue(10),
        color: '#35672D',
    },
    header: {
        height: RFValue(90),
        backgroundColor: '#35672D',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: RFValue(15),
        paddingTop: RFValue(24),
        position: 'relative',
    },
    headerTitle: {
        fontSize: RFValue(20),
        fontWeight: 'bold',
        color: '#fff',
        textAlign: 'center',
    },
    content: {
        padding: RFValue(15),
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
    errorText: {
        color: '#D32F2F',
        fontSize: RFValue(11),
        marginTop: 5,
        marginLeft: 3,
    },
});
