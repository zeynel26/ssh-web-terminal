import { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setError(''); // Her denemede hatayı temizle

    // 1. ÖN KONTROL: Şifre Uzunluğu
    if (password.length < 6) {
      setError("Güvenliğiniz için şifreniz en az 6 karakter olmalıdır.");
      return;
    }

    // 2. ÖN KONTROL: E-posta Formatı (Basit kontrol)
    if (!email.includes("@") || !email.includes(".")) {
      setError("Lütfen geçerli bir e-posta adresi giriniz.");
      return;
    }

    try {
      await axios.post('http://localhost:8080/register', {
        email: email,
        password: password
      });
      alert("Kayıt Başarılı! Giriş sayfasına yönlendiriliyorsunuz.");
      navigate('/login');
    } catch (err) {
      // Backend'den gelen özel hatayı göster
      if (err.response && err.response.data.error) {
        setError(err.response.data.error);
      } else {
        setError("Kayıt başarısız. Sunucu hatası.");
      }
    }
  };

  return (
    <div style={{ padding: '50px', maxWidth: '400px', margin: '0 auto', textAlign: 'center' }}>
      <h2>Kayıt Ol</h2>
      <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
        <input
          type="email"
          placeholder="E-posta"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          style={{ padding: '10px' }}
        />
        <input
          type="password"
          placeholder="Şifre (En az 6 karakter)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          style={{ padding: '10px' }}
        />
        <button type="submit" style={{ padding: '10px', background: '#007bff', color: 'white', border: 'none' }}>
          Kayıt Ol
        </button>
      </form>
      
      {/* Hata Mesajı Kutusu */}
      {error && (
        <div style={{ 
          marginTop: '15px', 
          padding: '10px', 
          background: 'rgba(255, 0, 0, 0.2)', 
          border: '1px solid red', 
          borderRadius: '5px',
          color: '#ff6b6b' 
        }}>
          ⚠️ {error}
        </div>
      )}
      
      <p style={{marginTop: '20px'}}>
        Zaten hesabın var mı? <a href="/login">Giriş Yap</a>
      </p>
    </div>
  );
}

export default Register;