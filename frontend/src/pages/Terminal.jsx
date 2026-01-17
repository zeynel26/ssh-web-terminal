import { useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Terminal as XTerminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import 'xterm/css/xterm.css';

function Terminal() {
  const { id } = useParams(); 
  const navigate = useNavigate();
  const terminalRef = useRef(null); // Terminalin HTML'de nereye çizileceğini tutar
  const socketRef = useRef(null);   // WebSocket bağlantısını tutar

  useEffect(() => {
    
    const term = new XTerminal({
      cursorBlink: true,
      theme: {
        background: '#1a1a1a',
        foreground: '#00ff00', 
      },
      fontSize: 14,
    });

    
    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);

   
    term.open(terminalRef.current);
    fitAddon.fit();

    
    const ws = new WebSocket(`ws://localhost:8080/ws/ssh/${id}`);
    socketRef.current = ws;

    
    ws.onopen = () => {
      term.write('\r\n\x1b[32m--- SSH BAĞLANTISI BAŞLATILIYOR... ---\x1b[0m\r\n');
    };

  
    ws.onmessage = (event) => {
       
       if (event.data instanceof Blob) {
           const reader = new FileReader();
           reader.onload = () => {
               term.write(reader.result);
           };
           reader.readAsText(event.data);
       } else {
           
           term.write(event.data);
       }
    };

    // Hata olursa
    ws.onerror = (error) => {
      term.write('\r\n\x1b[31m--- BAĞLANTI HATASI! ---\x1b[0m\r\n');
      console.error(error);
    };

    // Bağlantı koparsa
    ws.onclose = () => {
      term.write('\r\n\x1b[31m--- BAĞLANTI SONLANDI ---\x1b[0m\r\n');
    };

   
    term.onData((data) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(data);
      }
    });

    
    return () => {
      ws.close();
      term.dispose();
    };
  }, [id]);

  return (
    <div style={{ height: '100vh', width: '100vw', background: '#000', display:'flex', flexDirection:'column' }}>
      <div style={{padding:'10px', background:'#333', color:'white', display:'flex', justifyContent:'space-between'}}>
        <span>SSH Terminali - ID: {id}</span>
        <button onClick={() => navigate('/dashboard')} style={{background:'red', padding:'5px 10px', fontSize:'12px'}}>ÇIKIŞ X</button>
      </div>
      {/* Terminal buraya çizilecek */}
      <div ref={terminalRef} style={{ flex: 1, width: '100%' }} />
    </div>
  );
}

export default Terminal;