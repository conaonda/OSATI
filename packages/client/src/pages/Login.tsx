import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const COUNTRIES = [
  { code: 'US', name: 'United States', lang: 'en' },
  { code: 'KR', name: 'South Korea', lang: 'ko' },
  { code: 'JP', name: 'Japan', lang: 'en' }, // Placeholder for fallback
  { code: 'GB', name: 'United Kingdom', lang: 'en' },
];

export function Login() {
  const { t, i18n } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  
  // Initialize country based on detected language
  const getInitialCountry = () => {
    const lang = i18n.language || 'en';
    if (lang.startsWith('ko')) return 'KR';
    if (lang.startsWith('ja')) return 'JP';
    if (lang === 'en-GB') return 'GB';
    return 'US';
  };

  const [country, setCountry] = useState(getInitialCountry());
  const { login } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  // Update country if language changes externally (e.g. browser setting)
  // But strictly, we want Country -> Language flow during registration.
  // So we only initialize. 

  // Auto-switch language based on country selection
  useEffect(() => {
    const selected = COUNTRIES.find(c => c.code === country);
    if (selected && selected.lang !== i18n.language) {
      i18n.changeLanguage(selected.lang);
    }
  }, [country, i18n]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    const endpoint = isRegister ? '/auth/register' : '/auth/login';
    const selectedCountry = COUNTRIES.find(c => c.code === country);
    const body = isRegister 
      ? { email, password, name, country, language: selectedCountry?.lang || 'en' } 
      : { email, password };

    try {
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || t('auth_fail'));
      
      login(data.token, data.user);
      
      // Update language from user profile on login
      if (data.user.language) {
        i18n.changeLanguage(data.user.language);
      }
      
      navigate('/');
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#000', color: '#fff' }}>
      <div style={{ padding: '30px', background: '#1a1a1a', borderRadius: '8px', border: '1px solid #333', width: '350px' }}>
        <h2 style={{ marginBottom: '20px', textAlign: 'center' }}>{isRegister ? t('register') : t('login')}</h2>
        {error && <div style={{ color: '#ff6b6b', marginBottom: '15px', fontSize: '14px', textAlign: 'center' }}>{error}</div>}
        
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          {isRegister && (
            <>
              <input 
                type="text" placeholder={t('name')} value={name} onChange={e => setName(e.target.value)} required 
                style={{ padding: '10px', background: '#333', border: '1px solid #444', color: '#fff', borderRadius: '4px' }}
              />
              <select 
                value={country} 
                onChange={e => setCountry(e.target.value)}
                style={{ padding: '10px', background: '#333', border: '1px solid #444', color: '#fff', borderRadius: '4px' }}
              >
                {COUNTRIES.map(c => (
                  <option key={c.code} value={c.code}>{c.name}</option>
                ))}
              </select>
            </>
          )}
          <input 
            type="email" placeholder={t('email')} value={email} onChange={e => setEmail(e.target.value)} required 
            style={{ padding: '10px', background: '#333', border: '1px solid #444', color: '#fff', borderRadius: '4px' }}
          />
          <input 
            type="password" placeholder={t('password')} value={password} onChange={e => setPassword(e.target.value)} required 
            style={{ padding: '10px', background: '#333', border: '1px solid #444', color: '#fff', borderRadius: '4px' }}
          />
          <button type="submit" style={{ padding: '10px', background: '#3b82f6', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
            {isRegister ? t('sign_up') : t('sign_in')}
          </button>
        </form>

        <div style={{ marginTop: '15px', textAlign: 'center', fontSize: '14px', color: '#888' }}>
          <button onClick={() => setIsRegister(!isRegister)} style={{ background: 'none', border: 'none', color: '#3b82f6', cursor: 'pointer', textDecoration: 'underline' }}>
            {isRegister ? t('have_account') : t('need_account')}
          </button>
        </div>
        <div style={{ marginTop: '15px', textAlign: 'center', fontSize: '14px' }}>
          <Link to="/" style={{ color: '#888', textDecoration: 'none' }}>{t('back_map')}</Link>
        </div>
      </div>
    </div>
  );
}
