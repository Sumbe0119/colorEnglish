import { api, setAccessToken } from '@/lib/api';
import { AuthResponse, DeviceSession, RegisterResponse, SessionLimits, User } from '@/types/auth';
import { getDeviceId } from '@/lib/device';
import { DashboardData, LessonModule, LevelCode, ModuleType } from '@/types/api';
import type { LearningStyle, LearningStyleScores } from '@/lib/learning-style';
import type { MbtiLetter, MbtiScores } from '@/lib/mbti';

let restorePromise: Promise<AuthResponse | null> | null = null;

export async function login(email: string, password: string) {
  const { data } = await api.post<AuthResponse>('/auth/login', {
    email,
    password,
    deviceId: getDeviceId(),
  });
  return data;
}

/** Төхөөрөмжийн лимит дүүрсэн үед сонгосон төхөөрөмжүүдээс гаргаад нэвтрэх. */
/** Google Identity Services-ийн credential (ID token)-оор нэвтрэх / бүртгүүлэх */
export async function loginWithGoogle(credential: string) {
  const { data } = await api.post<AuthResponse>('/auth/google', {
    credential,
    deviceId: getDeviceId(),
  });
  return data;
}

export async function loginReplace(ticket: string, revokeSessionIds: string[]) {
  const { data } = await api.post<AuthResponse>('/auth/login/replace', { ticket, revokeSessionIds });
  return data;
}

export async function getSessions() {
  const { data } = await api.get<{ sessions: DeviceSession[]; limits: SessionLimits }>('/auth/sessions');
  return data;
}

export async function revokeSession(sessionId: string) {
  const { data } = await api.delete<{ success: boolean; isCurrent: boolean }>(`/auth/sessions/${sessionId}`);
  return data;
}

export async function revokeOtherSessions() {
  const { data } = await api.post<{ revoked: number }>('/auth/sessions/revoke-others');
  return data;
}

/** Бүртгүүлэхэд token өгөхгүй — и-мэйлээр код явуулж, /verify-email-д баталгаажуулна. */
export async function register(firstName: string, email: string, password: string) {
  const { data } = await api.post<RegisterResponse>('/auth/register', { firstName, email, password });
  return data;
}

export async function verifyEmail(email: string, code: string) {
  const { data } = await api.post<AuthResponse>('/auth/verify-email', {
    email,
    code,
    deviceId: getDeviceId(),
  });
  return data;
}

export async function resendVerification(email: string) {
  const { data } = await api.post<{ success: boolean }>('/auth/resend-verification', { email });
  return data;
}

export async function logout() {
  await api.post('/auth/logout');
}

export async function requestPasswordReset(email: string) {
  const { data } = await api.post<{ success: boolean }>('/auth/forgot-password', { email });
  return data;
}

export async function resetPassword(email: string, code: string, newPassword: string) {
  const { data } = await api.post<{ success: boolean }>('/auth/reset-password', {
    email,
    code,
    newPassword,
  });
  return data;
}

export async function restoreSession() {
  if (restorePromise) return restorePromise;

  restorePromise = (async () => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem('ce_access_token') ?? sessionStorage.getItem('ce_access_token') : null;
    if (stored) {
      setAccessToken(stored);
      try {
        const user = await getMe();
        return { user, accessToken: stored };
      } catch {
        // access token хүчингүй — refresh cookie оролдоно
      }
    }

    try {
      const { data } = await api.post<AuthResponse>('/auth/refresh');
      setAccessToken(data.accessToken);
      return data;
    } catch {
      setAccessToken(null);
      return null;
    }
  })();

  try {
    return await restorePromise;
  } finally {
    restorePromise = null;
  }
}

export async function getMe() {
  const { data } = await api.get<{
    user: User & { profile?: { onboardingCompleted: boolean; learningStyleCompletedAt: string | null } };
  }>(
    '/auth/me',
  );
  return data.user;
}

export async function completeOnboarding(payload: {
  interests: string[];
  selfAssessedLevel: LevelCode;
  dailyGoalMinutes: number;
  learningStyleAnswers?: LearningStyle[];
  mbtiAnswers?: MbtiLetter[];
}) {
  const { data } = await api.post<Omit<StudentProfile, 'user'>>('/profile/onboarding', payload);
  return data;
}

export interface StudentProfile {
  id: string;
  userId: string;
  selfAssessedLevel: LevelCode | null;
  placementLevel: LevelCode | null;
  currentLevel: LevelCode;
  interests: string[];
  dailyGoalMinutes: number;
  motivationNote: string | null;
  dominantLearningStyle: LearningStyle | null;
  learningStyleScores: Partial<LearningStyleScores> | null;
  learningStyleCompletedAt: string | null;
  mbtiType: string | null;
  mbtiScores: Partial<MbtiScores> | null;
  mbtiCompletedAt: string | null;
  onboardingCompleted: boolean;
  onboardingCompletedAt: string | null;
  user: {
    email: string;
    firstName: string | null;
    lastName: string | null;
    avatarUrl: string | null;
  };
}

/** Судалгааг бүрэн бөглөсөн хариултаар хадгална (дутуу бөглөсөн хэрэглэгч дахин өгөх) */
export async function submitLearningStyle(answers: LearningStyle[]) {
  const { data } = await api.post<StudentProfile>('/profile/learning-style', { answers });
  return data;
}

/** MBTI тестийг бүрэн хариултаар хадгална (дахин өгөх боломжтой) */
export async function submitMbti(answers: MbtiLetter[]) {
  const { data } = await api.post<StudentProfile>('/profile/mbti', { answers });
  return data;
}

/** Onboarding хийсэн боловч суралцах арга барилын судалгаа дутуу эсэх */
export function needsLearningStyleSurvey(
  profile: { onboardingCompleted?: boolean; learningStyleCompletedAt?: string | null } | null | undefined,
) {
  return Boolean(profile?.onboardingCompleted && !profile.learningStyleCompletedAt);
}

export async function getProfile() {
  const { data } = await api.get<StudentProfile>('/profile');
  return data;
}

export async function getDashboard() {
  const { data } = await api.get<DashboardData>('/progress/dashboard');
  return data;
}

export async function getLevels() {
  const { data } = await api.get('/curriculum/levels');
  return data;
}

export async function getLevel(code: LevelCode) {
  const { data } = await api.get(`/curriculum/levels/${code}`);
  return data;
}

export async function getModulesByType(type: ModuleType, level?: LevelCode) {
  const { data } = await api.get<LessonModule[]>('/curriculum/modules', {
    params: { type, level },
  });
  return data;
}

export async function getModule(moduleId: string) {
  const { data } = await api.get(`/curriculum/modules/${moduleId}`);
  return data;
}

export async function getLesson(lessonId: string) {
  const { data } = await api.get(`/curriculum/lessons/${lessonId}`);
  return data;
}

export async function startLesson(lessonId: string) {
  const { data } = await api.post(`/progress/lessons/${lessonId}/start`);
  return data;
}

export async function submitLesson(
  lessonId: string,
  answers: Array<{ questionId: string; userAnswer: unknown }>,
) {
  const { data } = await api.post(`/progress/lessons/${lessonId}/submit`, { answers });
  return data;
}

export async function getExamByUnit(unitId: string) {
  const { data } = await api.get(`/exams/by-unit/${unitId}`);
  return data;
}

export async function getSpeakingSessions() {
  const { data } = await api.get('/speaking/sessions');
  return data;
}

export async function createSpeakingSession(topic: string, levelCode: LevelCode) {
  const { data } = await api.post('/speaking/sessions', { topic, levelCode });
  return data;
}

export async function getWritingSubmissions() {
  const { data } = await api.get('/writing/submissions');
  return data;
}

export async function submitWriting(prompt: string, originalText: string) {
  const { data } = await api.post('/writing/submissions', { prompt, originalText });
  return data;
}

export async function getVocabularyReview() {
  const { data } = await api.get('/vocabulary/review');
  return data;
}

export async function getNotifications() {
  const { data } = await api.get('/notifications');
  return data;
}

export async function getSubscription() {
  const { data } = await api.get('/subscriptions/me');
  return data;
}
