import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

function Dashboard() {
  
  const [connections, setConnections] = useState([]);
  const [form, setForm] = useState({ name: '', host: '', port: '', username: '', password: '' });
  const navigate = useNavigate();

  
  useEffect(() => {
    fetchConnections();
  }, []);

  const fetchConnections = async () => {
    const userId = localStorage.getItem('user_id');
    if (!userId) return; 

    try {
      const res = await axios.get(`http://localhost:8080/connections?user_id=${userId}`);
      
      if (res.data) {
          setConnections(res.data);
      } else {
          setConnections([]);
      }
    } catch (error) {
      console.error("Liste alınamadı", error);
      setConnections([]); 
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const userId = localStorage.getItem('user_id');
    try {
      
      await axios.post('http://localhost:8080/connections', { ...form, user_id: parseInt(userId) });
      alert("Eklendi!");
      setForm({ name: '', host: '', port: '', username: '', password: '' }); 
      fetchConnections(); 
    } catch (error) {
      alert("Hata oluştu: " + (error.response?.data?.error || error.message));
    }
  };

  const handleConnect = (conn) => {    // Terminal sayfasına yönlendir
    navigate(`/terminal/${conn.id}`);
  };

  return (
    <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>Sunucu Kontrol Paneli</h2>
        <button onClick={() => {localStorage.clear(); navigate('/login')}} style={{background:'red', color:'white', border:'none', padding:'5px 10px', cursor:'pointer'}}>Çıkış Yap</button>
      </div>

      {/* --- Sunucu Ekleme Formu --- */}
      <div style={{ background: '#f4f4f4', padding: '15px', borderRadius: '8px', marginBottom: '20px' }}>
        <h3>Yeni Sunucu Ekle</h3>
        <form onSubmit={handleAdd} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <input placeholder="Bağlantı Adı " value={form.name} onChange={e => setForm({...form, name: e.target.value})} required style={{padding:'8px'}}/>
          <input placeholder="Host (IP Adresi)" value={form.host} onChange={e => setForm({...form, host: e.target.value})} required style={{padding:'8px'}}/>
          <input placeholder="Port" value={form.port} onChange={e => setForm({...form, port: e.target.value})} required style={{padding:'8px'}}/>
          <input placeholder="Kullanıcı Adı" value={form.username} onChange={e => setForm({...form, username: e.target.value})} required style={{padding:'8px'}}/>
          <input type="password" placeholder="Şifre" value={form.password} onChange={e => setForm({...form, password: e.target.value})} required style={{padding:'8px'}}/>
          <button type="submit" style={{ gridColumn: 'span 2', padding: '10px', background: '#007bff', color: 'white', border: 'none', cursor:'pointer' }}>Kaydet</button>
        </form>
      </div>

      {/* --- Sunucu Listesi --- */}
      <h3>Sunucularım</h3>
      {/* Burada connections null gelirse çökmesin diye kontrol ekledik */}
      {(!connections || connections.length === 0) ? <p>Henüz sunucu eklemediniz.</p> : (
        <div style={{ display: 'grid', gap: '10px' }}>
          {connections.map(conn => (
            <div key={conn.id} style={{ border: '1px solid #ddd', padding: '15px', borderRadius: '5px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <strong>{conn.name}</strong> <br />
                <small>{conn.username}@{conn.host}:{conn.port}</small>
              </div>
              <button onClick={() => handleConnect(conn)} style={{ background: 'green', color: 'white', border: 'none', padding: '10px 15px', cursor: 'pointer' }}>
                BAĞLAN &gt;_ 
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Dashboard;