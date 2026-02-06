import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

const resources = {
  en: {
    translation: {
      "login": "Login",
      "register": "Register",
      "email": "Email",
      "password": "Password",
      "name": "Name",
      "country": "Country",
      "select_country": "Select Country",
      "sign_in": "Sign In",
      "sign_up": "Sign Up",
      "have_account": "Already have an account? Login",
      "need_account": "Need an account? Register",
      "back_map": "Back to Map",
      "library": "Library",
      "visualize": "Visualize",
      "recent_images": "Recent Images",
      "logout": "Logout",
      "add_image_fail": "Failed to add image",
      "auth_fail": "Authentication failed",
      "welcome": "Welcome",
      "tip": "Tip: For Sentinel-2, RGB is usually 4, 3, 2. For NIR false color, try 8, 4, 3."
    }
  },
  ko: {
    translation: {
      "login": "로그인",
      "register": "회원가입",
      "email": "이메일",
      "password": "비밀번호",
      "name": "이름",
      "country": "국가",
      "select_country": "국가 선택",
      "sign_in": "로그인",
      "sign_up": "가입하기",
      "have_account": "이미 계정이 있으신가요? 로그인",
      "need_account": "계정이 없으신가요? 회원가입",
      "back_map": "지도로 돌아가기",
      "library": "라이브러리",
      "visualize": "시각화",
      "recent_images": "최근 이미지",
      "logout": "로그아웃",
      "add_image_fail": "이미지 추가 실패",
      "auth_fail": "인증 실패",
      "welcome": "환영합니다",
      "tip": "팁: Sentinel-2의 경우 RGB는 보통 4, 3, 2입니다. NIR 위색(false color)의 경우 8, 4, 3을 시도해보세요."
    }
  }
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false
    }
  });

export default i18n;
