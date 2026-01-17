import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate, useSearchParams } from 'react-router-dom';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  
  useEffect(() => {
    const token = searchParams.get("token");
    const userId = searchParams.get("user_id");

    if (token && userId) {
      localStorage.setItem('token', token);
      localStorage.setItem('user_id', userId);
      navigate('/dashboard');
    }
  }, [searchParams, navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post('http://localhost:8080/login', {
        email: email,
        password: password
      });
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user_id', response.data.user_id);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response ? err.response.data.error : "Hata oluştu");
    }
  };

  const handleGoogleLogin = () => {
    
    window.location.href = "http://localhost:8080/auth/google";
  };

  return (
    <div style={{ padding: '50px', maxWidth: '400px', margin: '0 auto', textAlign: 'center' }}>
      <h2>Giriş Yap</h2>
      
      {/* GOOGLE BUTONU */}
      <button onClick={handleGoogleLogin} style={{
        marginBottom: '20px', width: '100%', padding: '10px', 
        background: '#DB4437', color: 'white', border: 'none', 
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px'
      }}>
        Google ile Giriş Yap
      </button>

      <div style={{display:'flex', alignItems:'center', margin:'20px 0'}}>
        <hr style={{flex:1}}/> <span style={{padding:'0 10px', color:'#777'}}>VEYA</span> <hr style={{flex:1}}/>
      </div>

      <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
        <input type="email" placeholder="E-posta" value={email} onChange={(e) => setEmail(e.target.value)} required style={{ padding: '10px' }}/>
        <input type="password" placeholder="Şifre" value={password} onChange={(e) => setPassword(e.target.value)} required style={{ padding: '10px' }}/>
        <button type="submit" style={{ padding: '10px', background: '#28a745', color: 'white', border: 'none' }}>Giriş Yap</button>
      </form>
      {error && <p style={{ color: 'red', marginTop: '10px' }}>{error}</p>}
      <p style={{marginTop: '20px'}}>Hesabın yok mu? <a href="/register">Kayıt Ol</a></p>
    </div>
  );
}

export default Login;